/**
 * Golden projects: every template generates a complete project under test/golden/<id>/.
 * The sidecar's test_generated.py then checks those files with `ruff format --check`,
 * `ruff check` and real Agno (imports the flow modules and constructs AgentOS).
 *
 * Update with `pnpm --filter @shepherd/catalog test -u` and review the diff.
 */
import { type Catalog, generateProject } from '@shepherd/core'
import { beforeAll, describe, expect, it } from 'vitest'
import { codegenOptions, loadCatalog, TEMPLATES } from '../src'

let catalog: Catalog
beforeAll(async () => {
  catalog = await loadCatalog()
})

describe('golden projects', () => {
  for (const template of TEMPLATES) {
    it(`generates ${template.id}`, async () => {
      const project = generateProject(
        {
          name: template.title,
          agno: '>=3.3.0,<4',
          flows: [{ slug: 'main', flow: template.build(catalog).flow }],
        },
        catalog,
        codegenOptions,
      )
      expect(project.modules.main?.problems).toEqual([])
      for (const file of project.files) {
        await expect(file.content).toMatchFileSnapshot(`golden/${template.id}/${file.path}`)
      }
    })
  }

  it('is deterministic', () => {
    const template = TEMPLATES.find((t) => t.id === 'research-team')
    if (!template) throw new Error('missing template')
    const run = () =>
      generateProject(
        {
          name: 'X',
          agno: '>=3.3.0,<4',
          flows: [{ slug: 'main', flow: template.build(catalog).flow }],
        },
        catalog,
        codegenOptions,
      ).files
    expect(run()).toEqual(run())
  })
})
