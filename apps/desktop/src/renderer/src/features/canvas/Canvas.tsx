/**
 * The flow canvas. Nodes and edges are derived from the document (graph.ts); interactions
 * compile to core commands through the document store.
 *
 * Drags are local while the pointer moves and committed once on release, so history gets one
 * entry per drag and validation stays off the hot path.
 */
import { connect, deleteComponents, disconnect, moveNodes } from '@shepherd/core'
import {
  Background,
  BackgroundVariant,
  type Connection,
  type EdgeChangeset,
  type FitViewOptions,
  type IsValidConnection,
  MiniMap,
  NodeChangeset,
  ReactFlow,
  ReactFlowProvider,
  useNodesInitialized,
  useReactFlow,
} from '@xyflow/react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { IconButton } from '@/components/ui/button'
import { Tooltip } from '@/components/ui/tooltip'
import { Maximize2, Minus, Plus } from '@/lib/ui-icons'
import { useDoc } from '@/store/document'
import { canvasBridge } from './bridge'
import { ComponentNode } from './ComponentNode'
import { getDragPayload } from './dnd'
import { buildGraph, type ComponentNode as ComponentNodeType, slotsFor } from './graph'
import { placeComponent } from './placement'
import { RefEdge } from './RefEdge'

const nodeTypes = { component: ComponentNode }

/** Fit the flow into the part of the canvas a floating panel does not cover. */
function fitOptions(duration: number): FitViewOptions {
  const right = canvasBridge.inset
  return {
    duration,
    maxZoom: 1,
    // Pixels: xyflow reads a bare number as px, not a fraction.
    padding: { top: 56, bottom: 72, left: 48, right: right + 48 },
  }
}
const edgeTypes = { ref: RefEdge }

function ZoomControls() {
  const { zoomIn, zoomOut, fitView } = useReactFlow()
  return (
    <div className="absolute bottom-3 left-3 z-10 flex items-center gap-0.5 rounded-[10px] bg-surface p-0.5 shadow-[var(--shadow-popover)]">
      <Tooltip content="Zoom out" side="top">
        <IconButton size="sm" onClick={() => zoomOut({ duration: 160 })} aria-label="Zoom out">
          <Minus size={14} />
        </IconButton>
      </Tooltip>
      <Tooltip content="Zoom in" side="top">
        <IconButton size="sm" onClick={() => zoomIn({ duration: 160 })} aria-label="Zoom in">
          <Plus size={14} />
        </IconButton>
      </Tooltip>
      <Tooltip content="Fit to screen" shortcut="shift+1" side="top">
        <IconButton size="sm" onClick={() => fitView(fitOptions(240))} aria-label="Fit to screen">
          <Maximize2 size={13} />
        </IconButton>
      </Tooltip>
    </div>
  )
}

function CanvasInner() {
  const doc = useDoc((s) => s.doc)
  const catalog = useDoc((s) => s.catalog)
  const diagnostics = useDoc((s) => s.diagnostics)
  const selection = useDoc((s) => s.selection)
  const fitRequest = useDoc((s) => s.fitRequest)
  const select = useDoc((s) => s.select)
  const flow = useReactFlow()

  const graph = useMemo(
    () => (catalog ? buildGraph(doc, catalog, diagnostics, selection) : { nodes: [], edges: [] }),
    [doc, catalog, diagnostics, selection],
  )

  // Local node state so drags render at full frame rate; re-seeded whenever the document changes.
  const [nodes, setNodes] = useState<ComponentNodeType[]>(graph.nodes)
  useEffect(() => setNodes(graph.nodes), [graph.nodes])

  useEffect(
    () =>
      canvasBridge.register(
        () => {
          const el = document.querySelector('.react-flow') as HTMLElement | null
          const r = el?.getBoundingClientRect()
          return r
            ? flow.screenToFlowPosition({
                x: r.left + (r.width - canvasBridge.inset) / 2,
                y: r.top + r.height / 2,
              })
            : { x: 0, y: 0 }
        },
        () => void flow.fitView(fitOptions(240)),
        (p) => {
          const el = document.querySelector('.react-flow') as HTMLElement | null
          const r = el?.getBoundingClientRect()
          if (!r) return
          const tl = flow.screenToFlowPosition({ x: r.left + 24, y: r.top + 24 })
          const br = flow.screenToFlowPosition({
            x: r.right - canvasBridge.inset - 24,
            y: r.bottom - 24,
          })
          const inside = p.x >= tl.x && p.y >= tl.y && p.x + 288 <= br.x && p.y + 150 <= br.y
          if (!inside) {
            void flow.setCenter(p.x + 144, p.y + 75, { zoom: flow.getZoom(), duration: 280 })
          }
        },
        () => {
          const el = document.querySelector('.react-flow') as HTMLElement | null
          const r = el?.getBoundingClientRect()
          const all = flow.getNodes()
          if (!r || !all.length) return
          const b = flow.getNodesBounds(all)
          const tl = flow.screenToFlowPosition({ x: r.left + 24, y: r.top + 24 })
          const br = flow.screenToFlowPosition({
            x: r.right - canvasBridge.inset - 24,
            y: r.bottom - 24,
          })
          const hidden = b.x < tl.x || b.y < tl.y || b.x + b.width > br.x || b.y + b.height > br.y
          if (hidden) void flow.fitView(fitOptions(280))
        },
      ),
    [flow],
  )

  // Fit once nodes have their real sizes: fitting earlier frames node origins, not their boxes.
  const measured = useNodesInitialized()
  useEffect(() => {
    if (fitRequest === 0 || !measured) return
    const t = setTimeout(() => flow.fitView(fitOptions(0)), 30)
    return () => clearTimeout(t)
  }, [fitRequest, measured, flow])

  const onNodesChange = useCallback((changes: NodeChangeset<ComponentNodeType>) => {
    // Selection and removal are owned by the document store; positions are local until drop.
    const local = new NodeChangeset<ComponentNodeType>([
      ...changes.getByType('position'),
      ...changes.getByType('dimensions'),
    ])
    if (!local.isEmpty()) setNodes((ns) => local.applyTo(ns))
    // Clicks and box-selection arrive as 'select' changes; route them into the document store.
    const picks = changes.getByType('select')
    if (picks.length) {
      const next = new Set(useDoc.getState().selection)
      for (const c of picks) c.selected ? next.add(c.id) : next.delete(c.id)
      useDoc.getState().select([...next])
    }
  }, [])

  // Edge selection is view state only (edges are derived from references, D2.2).
  const [selectedEdges, setSelectedEdges] = useState<ReadonlySet<string>>(new Set())
  const edges = useMemo(
    () =>
      selectedEdges.size
        ? graph.edges.map((e) => (selectedEdges.has(e.id) ? { ...e, selected: true } : e))
        : graph.edges,
    [graph.edges, selectedEdges],
  )
  const onEdgesChange = useCallback((changes: EdgeChangeset<(typeof graph.edges)[number]>) => {
    const picks = changes.getByType('select')
    if (!picks.length) return
    setSelectedEdges((prev) => {
      const next = new Set(prev)
      for (const c of picks) c.selected ? next.add(c.id) : next.delete(c.id)
      return next
    })
  }, [])

  const onNodeDragStop = useCallback((_: unknown, __: unknown, dragged: ComponentNodeType[]) => {
    const positions = Object.fromEntries(
      dragged.map((n) => [n.id, { x: Math.round(n.position.x), y: Math.round(n.position.y) }]),
    )
    const state = useDoc.getState()
    state.apply(moveNodes(state.doc, positions), {
      label: dragged.length > 1 ? 'Move nodes' : 'Move node',
    })
  }, [])

  const isValidConnection: IsValidConnection = useCallback((c) => {
    const state = useDoc.getState()
    if (
      !state.catalog ||
      !c.source ||
      !c.target ||
      c.source === c.target ||
      !c.sourceHandle?.startsWith('slot:')
    )
      return false
    const source = state.doc.flow.components[c.source]
    const target = state.doc.flow.components[c.target]
    const sourceEntry = source && state.catalog.get(source.type)
    const targetKind = target && state.catalog.kindOf(target.type)
    const slot =
      sourceEntry && slotsFor(sourceEntry).find((s) => `slot:${s.key}` === c.sourceHandle)
    return Boolean(slot && targetKind && slot.accepts.includes(targetKind))
  }, [])

  const onConnect = useCallback((c: Connection) => {
    const state = useDoc.getState()
    if (!c.sourceHandle) return
    const key = c.sourceHandle.replace(/^slot:/, '')
    state.apply(connect(state.doc, state.catalog ?? undefined, c.source, key, c.target), {
      label: 'Connect',
    })
  }, [])

  const onDelete = useCallback(
    ({
      nodes: deadNodes,
      edges: deadEdges,
    }: {
      nodes: ComponentNodeType[]
      edges: Array<{ source: string; target: string; sourceHandle?: string | null }>
    }) => {
      const state = useDoc.getState()
      if (deadNodes.length) {
        state.apply(
          deleteComponents(
            state.doc,
            deadNodes.map((n) => n.id),
          ),
          {
            label:
              deadNodes.length > 1 ? `Delete ${deadNodes.length} components` : 'Delete component',
          },
        )
        return
      }
      const ops = deadEdges.flatMap(
        (e) =>
          disconnect(
            useDoc.getState().doc,
            e.source,
            e.target,
            e.sourceHandle?.replace(/^slot:/, ''),
          ).ops,
      )
      state.apply(ops, { label: deadEdges.length > 1 ? 'Remove connections' : 'Remove connection' })
    },
    [],
  )

  const onDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.dataTransfer.dropEffect = 'copy'
  }, [])

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      const type = getDragPayload(e)
      if (!type) return
      e.preventDefault()
      const position = flow.screenToFlowPosition({ x: e.clientX - 144, y: e.clientY - 24 })
      const nodeEl = (e.target as HTMLElement).closest('.react-flow__node')
      const targetId = nodeEl?.getAttribute('data-id') ?? undefined
      placeComponent(type, { position, ...(targetId ? { targetId } : {}) })
    },
    [flow],
  )

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: drop target for palette drags; the palette and ⌘K offer keyboard equivalents
    <div className="relative h-full w-full" onDragOver={onDragOver} onDrop={onDrop}>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onEdgesChange={onEdgesChange}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        onNodesChange={onNodesChange}
        onNodeDragStop={onNodeDragStop}
        onPaneClick={() => select([])}
        onConnect={onConnect}
        isValidConnection={isValidConnection}
        onDelete={onDelete}
        deleteKeyCode={['Backspace', 'Delete']}
        multiSelectionKeyCode={['Meta', 'Control', 'Shift']}
        selectionOnDrag
        panOnDrag={[1, 2]}
        panOnScroll
        zoomOnPinch
        minZoom={0.2}
        maxZoom={2}
        snapToGrid
        snapGrid={[10, 10]}
        proOptions={{ hideAttribution: true }}
        fitView
        fitViewOptions={fitOptions(0)}
        forceColorMode="light"
      >
        <Background
          variant={BackgroundVariant.Dots}
          gap={20}
          size={1.2}
          color="rgb(28 25 23 / 0.16)"
        />
        <MiniMap
          position="bottom-right"
          pannable
          zoomable
          nodeColor={(n) => (n.selected ? 'var(--color-brand)' : '#d6d3d1')}
          nodeStrokeWidth={0}
          nodeBorderRadius={6}
          maskColor="rgb(247 246 244 / 0.7)"
          className="minimap"
          style={{ width: 168, height: 108 }}
        />
        <ZoomControls />
      </ReactFlow>
    </div>
  )
}

export function Canvas() {
  return (
    <ReactFlowProvider>
      <CanvasInner />
    </ReactFlowProvider>
  )
}
