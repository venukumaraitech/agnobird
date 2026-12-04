/**
 * The generated Python project for the open document, recomputed on every change.
 * Generation is pure and fast (milliseconds), so it runs on each edit; one shared memo
 * keeps the code panel, save and the status bar from generating twice.
 */
import { codegenOptions } from '@shepherd/catalog'
import { type Catalog, type Flow, type GeneratedProject, generateProject } from '@shepherd/core'
import { type OpenProject, useDoc } from '@/store/document'

let memo: { flow: Flow; catalog: Catalog; project: OpenProject; out: GeneratedProject } | null =
  null

export function generate(flow: Flow, catalog: Catalog, project: OpenProject): GeneratedProject {
  if (memo && memo.flow === flow && memo.catalog === catalog && memo.project === project)
    return memo.out
  const out = generateProject(
    { name: project.name, agno: project.agno, flows: [{ slug: project.slug, flow }] },
    catalog,
    codegenOptions,
  )
  memo = { flow, catalog, project, out }
  return out
}

export function useGenerated(): GeneratedProject | null {
  const flow = useDoc((s) => s.doc.flow)
  const catalog = useDoc((s) => s.catalog)
  const project = useDoc((s) => s.project)
  return catalog && project ? generate(flow, catalog, project) : null
}
