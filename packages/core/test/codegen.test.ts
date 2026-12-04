import { describe, expect, it } from 'vitest'
import {
  assignment,
  Catalog,
  type Component,
  FLOW_SCHEMA_VERSION,
  type Flow,
  generateFlowModule,
  generateProject,
  mergeRequirements,
  py,
  pyNumber,
  pyString,
  V,
} from '../src'
import { catalog, catalogData } from './fixtures'

const flowOf = (components: Record<string, Component>, extra: Partial<Flow> = {}): Flow => ({
  schemaVersion: FLOW_SCHEMA_VERSION,
  name: 'Main',
  components,
  ...extra,
})
const agent = (name: string, params: Component['params'] = {}): Component => ({
  type: 'agno.agent.Agent',
  params: { name, ...params },
})
const code = (flow: Flow) => generateFlowModule(flow, catalog).code

describe('python literals', () => {
  it('quotes strings the way Ruff does', () => {
    expect(pyString('plain')).toBe('"plain"')
    expect(pyString('say "hi"')).toBe(`'say "hi"'`)
    expect(pyString(`it's "both"`)).toBe(`"it's \\"both\\""`)
    expect(pyString('a\nb\\c\t')).toBe('"a\\nb\\\\c\\t"')
    expect(pyString('\u0001')).toBe('"\\x01"')
    expect(pyString('héllo ✓')).toBe('"héllo ✓"')
  })

  it('prints numbers as Python', () => {
    expect(pyNumber(3)).toBe('3')
    expect(pyNumber(0.25)).toBe('0.25')
    expect(pyNumber(1e21)).toBe('1e21')
    expect(pyNumber(-2)).toBe('-2')
  })
})

describe('layout', () => {
  it('keeps short calls on one line', () => {
    expect(assignment('x', py.call('Agent', [{ name: 'name', value: py.str('A') }]))).toEqual([
      'x = Agent(name="A")',
    ])
  })

  it('puts call arguments on one indented line when they fit there', () => {
    const args = ['alpha', 'bravo', 'charlie'].map((n) => ({
      name: n,
      value: py.str(`${n}-value-xxxxx`),
    }))
    const body =
      '    alpha="alpha-value-xxxxx", bravo="bravo-value-xxxxx", charlie="charlie-value-xxxxx"'
    expect(body.length).toBeLessThanOrEqual(88)
    expect(assignment('result', py.call('SomeLongClassName', args))).toEqual([
      'result = SomeLongClassName(',
      body,
      ')',
    ])
  })

  it('goes one argument per line, with a trailing comma, when they do not fit', () => {
    const args = ['alpha', 'bravo', 'charlie', 'delta', 'echo'].map((n) => ({
      name: n,
      value: py.str(`${n}-value-xxxxxxx`),
    }))
    const lines = assignment('result', py.call('Thing', args))
    expect(lines).toHaveLength(7)
    expect(lines.slice(1, -1).every((l) => l.startsWith('    ') && l.endsWith(','))).toBe(true)
  })

  it('explodes collections one item per line', () => {
    const items = Array.from({ length: 6 }, (_, i) => py.str(`instruction number ${i}`))
    const lines = assignment(
      'x',
      py.call('Agent', [{ name: 'instructions', value: py.list(items) }]),
    )
    expect(lines[0]).toBe('x = Agent(')
    expect(lines[1]).toBe('    instructions=[')
    expect(lines[2]).toBe('        "instruction number 0",')
    expect(lines.at(-2)).toBe('    ]')
    expect(lines.at(-1)).toBe(')')
  })
})

describe('generateFlowModule', () => {
  it('emits dependencies before their users and exports only roots', () => {
    const flow = flowOf({
      c_team000001: {
        type: 'agno.team.Team',
        params: { name: 'Squad', members: [V.ref('c_agent00001')] },
      },
      c_agent00001: agent('Scout', { db: V.ref('c_db00000001') }),
      c_db00000001: {
        type: 'agno.db.sqlite.SqliteDb',
        params: { db_file: 'tmp/a.db' },
        label: 'Storage',
      },
    })
    const out = generateFlowModule(flow, catalog)
    const order = ['storage =', 'scout =', 'squad ='].map((s) => out.code.indexOf(s))
    expect(order).toEqual([...order].sort((a, b) => a - b))
    expect(out.exports).toEqual({ agents: [], teams: ['squad'], workflows: [] })
    expect(out.problems).toEqual([])
  })

  it('nests teams: the inner team is defined first and only the outer one is served', () => {
    const team = (name: string, members: string[], mode?: string): Component => ({
      type: 'agno.team.Team',
      params: { name, ...(mode ? { mode } : {}), members: members.map((m) => V.ref(m)) },
    })
    const flow = flowOf({
      c_team000001: team('Company', ['c_team000002', 'c_agent00002'], 'route'),
      c_team000002: team('Research', ['c_agent00001']),
      c_agent00001: agent('Scout'),
      c_agent00002: agent('Writer'),
    })
    const out = generateFlowModule(flow, catalog)
    const order = ['scout =', 'research = Team(', 'company = Team('].map((s) => out.code.indexOf(s))
    expect(order.every((i) => i >= 0)).toBe(true)
    expect(order).toEqual([...order].sort((a, b) => a - b))
    expect(out.code).toMatch(/members=\[research, writer\]/)
    expect(out.exports).toEqual({ agents: [], teams: ['company'], workflows: [] })
    expect(out.problems).toEqual([])
  })

  it('maps every value kind', () => {
    const out = code(
      flowOf({
        c_agent00001: agent('Coder', {
          model: V.component('agno.models.openai.OpenAIChat', {
            id: 'gpt-x',
            api_key: V.env('MY_KEY'),
          }),
          tools: [
            V.component('agno.tools.duckduckgo.DuckDuckGoTools'),
            V.fn('my_app.custom.tools', 'lookup'),
          ],
          markdown: true,
          instructions: V.code('dedent(PROMPT)', [
            'from textwrap import dedent',
            'from my_app.custom import PROMPT',
          ]),
          extra_data: { a: 1, b: [null, false] },
        }),
      }),
    )
    expect(out).toContain('model=OpenAIChat(id="gpt-x", api_key=getenv("MY_KEY"))')
    expect(out).toContain('tools=[DuckDuckGoTools(), lookup]')
    expect(out).toContain('instructions=dedent(PROMPT)')
    expect(out).toContain('extra_data={"a": 1, "b": [None, False]}')
    expect(out).toContain('from os import getenv\nfrom textwrap import dedent\n')
    expect(out).toContain(
      'from my_app.custom import PROMPT\nfrom my_app.custom.tools import lookup',
    )
  })

  it('orders parameters by catalog declaration, unknown ones last', () => {
    const out = code(flowOf({ c_agent00001: agent('A', { zeta: 1, markdown: true, model: 'x' }) }))
    expect(out).toContain('a = Agent(name="A", model="x", markdown=True, zeta=1)')
  })

  it('derives unique, safe variable names', () => {
    const out = generateFlowModule(
      flowOf({
        c_agent00001: agent('Helper'),
        c_agent00002: agent('helper'),
        c_agent00003: agent('agents'),
        c_agent00004: agent('class'),
      }),
      catalog,
    )
    expect(Object.values(out.names)).toEqual(['helper', 'helper_2', 'agents_2', 'class_'])
  })

  it('aliases clashing class names', () => {
    const data = structuredCloneish(catalogData)
    data.components.push({
      ...data.components[2],
      type: 'agno.models.other.OpenAIChat',
      module: 'agno.models.other',
    } as never)
    const out = generateFlowModule(
      flowOf({
        c_agent00001: agent('A', { model: V.component('agno.models.openai.OpenAIChat') }),
        c_agent00002: agent('B', { model: V.component('agno.models.other.OpenAIChat') }),
      }),
      new Catalog(data),
    ).code
    expect(out).toContain('from agno.models.other import OpenAIChat as OtherOpenAIChat')
    expect(out).toContain('model=OtherOpenAIChat()')
  })

  it('reports cycles and missing references instead of throwing', () => {
    const out = generateFlowModule(
      flowOf({
        c_agent00001: agent('A', { db: V.ref('c_agent00002') }),
        c_agent00002: agent('B', { db: V.ref('c_agent00001') }),
        c_agent00003: agent('C', { db: V.ref('c_missing001') }),
      }),
      catalog,
    )
    expect(out.problems.map((p) => p.message)).toEqual([
      expect.stringContaining('Reference cycle'),
      expect.stringContaining('missing component'),
    ])
  })

  it('maps each component to its lines', () => {
    const out = generateFlowModule(
      flowOf({ c_agent00001: agent('A'), c_agent00002: agent('B') }),
      catalog,
    )
    const lines = out.code.split('\n')
    expect(lines[(out.spans.c_agent00001?.start ?? 0) - 1]).toBe('a = Agent(name="A")')
    expect(lines[(out.spans.c_agent00002?.start ?? 0) - 1]).toBe('b = Agent(name="B")')
  })

  it('collects requirements and env vars of everything used', () => {
    const out = generateFlowModule(
      flowOf({ c_agent00001: agent('A', { model: V.component('agno.models.openai.OpenAIChat') }) }),
      catalog,
    )
    expect(out.requirements).toEqual(['openai'])
    expect(out.env).toEqual(['OPENAI_API_KEY'])
    expect(out.keys).toEqual(['OPENAI_API_KEY'])
  })

  it('turns flow descriptions and notes into docstring and comments', () => {
    const out = code(
      flowOf(
        { c_agent00001: { ...agent('A'), notes: 'Checks facts.\nBe strict.' } },
        { description: 'Fact "checking".' },
      ),
    )
    expect(out).toContain('"""Fact "checking"."""')
    expect(out).toContain('# Checks facts.\n# Be strict.\na = Agent(name="A")')
  })
})

describe('generateProject', () => {
  it('produces a runnable project layout', () => {
    const flow = flowOf({
      c_agent00001: agent('A', { model: V.component('agno.models.openai.OpenAIChat') }),
    })
    const project = generateProject(
      { name: 'My Project', agno: '>=3.3.0,<4', flows: [{ slug: 'main', flow }] },
      catalog,
    )
    expect(project.packageName).toBe('my_project')
    const byPath = Object.fromEntries(project.files.map((f) => [f.path, f]))
    expect(Object.keys(byPath).sort()).toEqual([
      '.env.example',
      'README.md',
      'app.py',
      'pyproject.toml',
      'src/my_project/__init__.py',
      'src/my_project/custom/__init__.py',
      'src/my_project/generated/__init__.py',
      'src/my_project/generated/main.py',
    ])
    expect(byPath['src/my_project/custom/__init__.py']?.owner).toBe('user')
    expect(byPath['app.py']?.content).toContain(
      'agent_os = AgentOS(name="My Project", agents=main.agents)',
    )
    expect(byPath['pyproject.toml']?.content).toContain('"agno[os]>=3.3.0,<4",\n    "openai",')
    expect(byPath['.env.example']?.content).toContain('\nOPENAI_API_KEY=\n')
  })

  it('combines several flows in app.py', () => {
    const one = flowOf({ c_agent00001: agent('A') })
    const two = flowOf({ c_agent00002: agent('B') })
    const app = generateProject(
      {
        name: 'p',
        agno: '>=3',
        flows: [
          { slug: 'one', flow: one },
          { slug: 'two', flow: two },
        ],
      },
      catalog,
    ).files.find((f) => f.path === 'app.py')?.content
    expect(app).toContain('from p.generated import one, two')
    expect(app).toContain('agents=[*one.agents, *two.agents]')
  })

  it('merges requirements by distribution name', () => {
    expect(mergeRequirements(['openai', 'OpenAI>=1', 'ddgs', 'agno[os]>=3'])).toEqual([
      'agno[os]>=3',
      'ddgs',
      'OpenAI>=1',
    ])
  })
})

function structuredCloneish<T>(v: T): T {
  return JSON.parse(JSON.stringify(v)) as T
}
