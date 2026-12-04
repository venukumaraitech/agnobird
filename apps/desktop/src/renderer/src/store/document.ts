/**
 * The open document: flow + layout, history, selection, diagnostics.
 *
 * Every change goes through `apply`, which runs core operations via the history, so undo,
 * validation and (later) copilot/MCP review work the same for every source (D6).
 */

import type { ProjectSnapshot, SaveResult } from '@shared/host'
import { type BundledAgnoVersion, loadCatalog } from '@shepherd/catalog'
import {
  type Catalog,
  type ChangeSource,
  type CommandResult,
  canRedo,
  canUndo,
  commit,
  createHistory,
  type Diagnostic,
  type DocumentState,
  emptyFlow,
  emptyLayout,
  type History,
  type Operation,
  OperationError,
  readFlow,
  readLayout,
  redo as redoHistory,
  undo as undoHistory,
  validateFlow,
  writeFlow,
  writeLayout,
} from '@shepherd/core'
import { create } from 'zustand'
import { generate } from '@/features/code/generated'
import { host } from '@/host'
import { toast } from './toasts'

export interface OpenProject {
  path: string
  name: string
  /** Flow slug inside the project (one flow per project for now). */
  slug: string
  /** PEP 440 range of Agno versions, from shepherd.json. */
  agno: string
}

interface DocStore {
  catalog: Catalog | null
  catalogError: string | null
  project: OpenProject | null
  doc: DocumentState
  history: History
  revision: number
  savedRevision: number
  diagnostics: Diagnostic[]
  selection: string[]
  /** Bumped to ask the canvas to fit the view (after loading a project). */
  fitRequest: number

  init(version?: BundledAgnoVersion): Promise<void>
  apply(
    change: CommandResult | Operation[],
    meta: { label: string; source?: ChangeSource; coalesceKey?: string },
  ): string[]
  undo(): void
  redo(): void
  select(ids: string[]): void
  openSnapshot(snapshot: ProjectSnapshot): void
  createProject(name: string, initial: DocumentState): Promise<void>
  /** Save the flow and its generated Python. Resolves to null if nothing was saved. */
  save(options?: { quiet?: boolean }): Promise<SaveResult | null>
  closeProject(): void
}

const blank = (): DocumentState => ({ flow: emptyFlow('Main'), layout: emptyLayout() })

function diagnose(catalog: Catalog | null, doc: DocumentState): Diagnostic[] {
  return catalog ? validateFlow(doc.flow, catalog) : []
}

/** Called after every successful save (the runtime restarts when Python files changed). */
export const saveListeners = new Set<(result: SaveResult) => void>()

export const useDoc = create<DocStore>((set, get) => ({
  catalog: null,
  catalogError: null,
  project: null,
  doc: blank(),
  history: createHistory(),
  revision: 0,
  savedRevision: 0,
  diagnostics: [],
  selection: [],
  fitRequest: 0,

  async init(version) {
    try {
      const catalog = await loadCatalog(version)
      set({ catalog, diagnostics: diagnose(catalog, get().doc) })
    } catch (e) {
      set({ catalogError: (e as Error).message })
    }
  },

  apply(change, meta) {
    const ops = Array.isArray(change) ? change : change.ops
    const created = Array.isArray(change) ? [] : change.created
    if (ops.length === 0) return created
    const { doc, history, catalog, revision, selection } = get()
    try {
      const result = commit(doc, history, ops, meta)
      const alive = selection.filter((id) => result.state.flow.components[id])
      set({
        doc: result.state,
        history: result.history,
        revision: revision + 1,
        diagnostics: diagnose(catalog, result.state),
        ...(alive.length !== selection.length ? { selection: alive } : {}),
      })
      return created
    } catch (e) {
      if (e instanceof OperationError) {
        toast.error('That change could not be applied', e.message)
        return []
      }
      throw e
    }
  },

  undo() {
    const { doc, history, catalog, revision } = get()
    if (!canUndo(history)) return
    const label = history.past[history.past.length - 1]?.label
    const next = undoHistory(doc, history)
    set({
      doc: next.state,
      history: next.history,
      revision: revision + 1,
      diagnostics: diagnose(catalog, next.state),
    })
    if (label) toast.quiet(`Undo: ${label}`)
  },

  redo() {
    const { doc, history, catalog, revision } = get()
    if (!canRedo(history)) return
    const label = history.future[0]?.label
    const next = redoHistory(doc, history)
    set({
      doc: next.state,
      history: next.history,
      revision: revision + 1,
      diagnostics: diagnose(catalog, next.state),
    })
    if (label) toast.quiet(`Redo: ${label}`)
  },

  select(ids) {
    const current = get().selection
    if (current.length === ids.length && current.every((id, i) => id === ids[i])) return
    set({ selection: ids })
  },

  openSnapshot(snapshot) {
    const slug = snapshot.manifest.flows[0] ?? 'main'
    const files = snapshot.flows[slug]
    if (!files) {
      toast.error('Could not open project', `Flow "${slug}" is missing.`)
      return
    }
    const flow = readFlow(files.flow)
    if (!flow.ok) {
      toast.error('Could not open project', flow.error)
      return
    }
    const layout = files.layout ? readLayout(files.layout) : null
    const doc: DocumentState = {
      flow: flow.value,
      layout: layout?.ok ? layout.value : emptyLayout(),
    }
    if (layout && !layout.ok) toast.warning('Canvas layout was reset', layout.error)
    if (flow.migratedFrom)
      toast.info(
        'Project upgraded',
        `Converted from format v${flow.migratedFrom}. Save to keep it.`,
      )
    set((s) => ({
      project: {
        path: snapshot.path,
        name: snapshot.manifest.name,
        slug,
        agno: snapshot.manifest.agno,
      },
      doc,
      history: createHistory(),
      revision: 0,
      savedRevision: flow.migratedFrom ? -1 : 0,
      diagnostics: diagnose(s.catalog, doc),
      selection: [],
      fitRequest: s.fitRequest + 1,
    }))
  },

  async createProject(name, initial) {
    const doc: DocumentState = { ...initial, flow: { ...initial.flow, name: 'Main' } }
    const snapshot = await host.createProject({
      name,
      flow: writeFlow(doc.flow),
      layout: writeLayout(doc.layout),
    })
    if (snapshot) get().openSnapshot(snapshot)
  },

  async save(options) {
    const { project, doc, revision, catalog } = get()
    if (!project) return null
    try {
      const files = catalog
        ? generate(doc.flow, catalog, project).files.map(({ path, content, owner }) => ({
            path,
            content,
            owner,
          }))
        : []
      const result = await host.saveFlow({
        projectPath: project.path,
        slug: project.slug,
        flow: writeFlow(doc.flow),
        layout: writeLayout(doc.layout),
        files,
      })
      set({ savedRevision: revision })
      if (result.skipped.length) {
        toast.warning(
          `Saved, but ${result.skipped.length} file${result.skipped.length > 1 ? 's were' : ' was'} not updated`,
          result.skipped.map((s) => `${s.path}: ${s.reason}`).join('\n'),
        )
      } else if (!options?.quiet) {
        toast.quiet(
          result.written.length
            ? `Saved · ${result.written.length} Python file${result.written.length > 1 ? 's' : ''} updated`
            : 'Saved',
        )
      }
      for (const listener of saveListeners) listener(result)
      return result
    } catch (e) {
      toast.error('Save failed', (e as Error).message)
      return null
    }
  },

  closeProject() {
    set((s) => ({
      project: null,
      doc: blank(),
      history: createHistory(),
      revision: 0,
      savedRevision: 0,
      selection: [],
      diagnostics: [],
      fitRequest: s.fitRequest + 1,
    }))
  },
}))

export const useIsDirty = () => useDoc((s) => s.revision !== s.savedRevision)
