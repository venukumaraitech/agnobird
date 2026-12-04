/**
 * Project folders on disk (docs/DECISIONS.md, D3).
 *
 * The main process only reads and writes the files of a project the user opened or created,
 * and only at paths it builds itself from validated slugs, never from renderer-supplied paths.
 */
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { basename, join, resolve } from 'node:path'
import {
  type CreateProjectRequest,
  type ProjectManifest,
  type ProjectSnapshot,
  projectManifestSchema,
} from '@shared/host'
import { PRODUCT } from '@shared/product'

export const DEFAULT_AGNO_RANGE = '>=3.3.0,<4'

const flowPath = (root: string, slug: string) => join(root, PRODUCT.flowsDir, `${slug}.flow.json`)
const layoutPath = (root: string, slug: string) =>
  join(root, PRODUCT.flowsDir, `${slug}.layout.json`)

/** Write via a temp file + rename so a crash never leaves a half-written document. */
async function atomicWrite(path: string, text: string): Promise<void> {
  const tmp = `${path}.${process.pid}.tmp`
  await writeFile(tmp, text, 'utf8')
  await rename(tmp, path)
}

export async function readProject(folder: string): Promise<ProjectSnapshot> {
  const root = resolve(folder)
  let manifestText: string
  try {
    manifestText = await readFile(join(root, PRODUCT.manifestFile), 'utf8')
  } catch {
    throw new Error(
      `"${basename(root)}" is not a ${PRODUCT.name} project (no ${PRODUCT.manifestFile} found).`,
    )
  }
  const parsed = projectManifestSchema.safeParse(JSON.parse(manifestText))
  if (!parsed.success)
    throw new Error(`${PRODUCT.manifestFile} is invalid: ${parsed.error.issues[0]?.message}`)
  const manifest = parsed.data
  const flows: ProjectSnapshot['flows'] = {}
  for (const slug of manifest.flows) {
    const flow = await readFile(flowPath(root, slug), 'utf8')
    const layout = await readFile(layoutPath(root, slug), 'utf8').catch(() => null)
    flows[slug] = { flow, layout }
  }
  return { path: root, manifest, flows }
}

export function slugify(name: string): string {
  return (
    name
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'project'
  )
}

export async function createProject(
  parent: string,
  request: CreateProjectRequest,
): Promise<ProjectSnapshot> {
  const root = join(resolve(parent), slugify(request.name))
  await mkdir(join(root, PRODUCT.flowsDir), { recursive: true })
  const manifest: ProjectManifest = {
    schemaVersion: 1,
    name: request.name,
    agno: DEFAULT_AGNO_RANGE,
    flows: ['main'],
  }
  try {
    await writeFile(join(root, PRODUCT.manifestFile), `${JSON.stringify(manifest, null, 2)}\n`, {
      flag: 'wx',
    })
  } catch {
    throw new Error(`A project already exists at ${root}.`)
  }
  await atomicWrite(flowPath(root, 'main'), request.flow)
  await atomicWrite(layoutPath(root, 'main'), request.layout)
  await writeFile(join(root, '.gitignore'), '.venv/\n__pycache__/\n*.pyc\n.env\ntmp/\n', {
    flag: 'wx',
  }).catch(() => {})
  return readProject(root)
}

export async function saveFlow(
  root: string,
  slug: string,
  flow: string,
  layout: string,
): Promise<void> {
  await mkdir(join(root, PRODUCT.flowsDir), { recursive: true })
  await atomicWrite(flowPath(root, slug), flow)
  await atomicWrite(layoutPath(root, slug), layout)
}
