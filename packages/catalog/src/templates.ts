/**
 * Starter templates. Built with the same core commands as everything else, so templates are
 * always valid documents and never drift from the schema.
 */
import {
  addComponent,
  applyOperations,
  type Catalog,
  type DocumentState,
  emptyFlow,
  emptyLayout,
  type ParamValue,
  V,
} from '@shepherd/core'
import { initialParams } from './index'
import { DEFAULT_MODEL } from './overlays'

export interface Template {
  id: string
  title: string
  description: string
  /** Kinds shown as icons on the card. */
  kinds: Array<'agent' | 'team' | 'workflow' | 'toolkit' | 'db' | 'knowledge'>
  build(catalog: Catalog): DocumentState
}

const MODEL = DEFAULT_MODEL.type

function builder(catalog: Catalog) {
  let state: DocumentState = { flow: emptyFlow('Main'), layout: emptyLayout() }
  const model = (): ParamValue => {
    const entry = catalog.get(MODEL)
    return V.component(MODEL, entry ? (initialParams(entry) as Record<string, ParamValue>) : {})
  }
  return {
    model,
    add(
      type: string,
      params: Record<string, ParamValue>,
      x: number,
      y: number,
      label?: string,
    ): string {
      const entry = catalog.get(type)
      const base = entry ? (initialParams(entry) as Record<string, ParamValue>) : {}
      const result = addComponent(state, {
        type,
        params: { ...base, ...params },
        position: { x, y },
        ...(label ? { label } : {}),
      })
      state = applyOperations(state, result.ops).state
      return result.created[0] as string
    },
    tool: (type: string, params: Record<string, ParamValue> = {}) => V.component(type, params),
    get state() {
      return state
    },
  }
}

export const TEMPLATES: Template[] = [
  {
    id: 'blank',
    title: 'Blank canvas',
    description: 'Start from nothing and drag components in.',
    kinds: [],
    build: () => ({ flow: emptyFlow('Main'), layout: emptyLayout() }),
  },
  {
    id: 'research-agent',
    title: 'Research agent',
    description: 'One agent that searches the web, cites sources and remembers sessions.',
    kinds: ['agent', 'toolkit', 'db'],
    build(catalog) {
      const b = builder(catalog)
      const db = b.add('agno.db.sqlite.SqliteDb', {}, 420, 150, 'Agent storage')
      b.add(
        'agno.agent.Agent',
        {
          name: 'Research Agent',
          model: b.model(),
          tools: [b.tool('agno.tools.websearch.WebSearchTools')],
          instructions: ['Search the web before answering.', 'Always cite your sources.'],
          db: V.ref(db),
          add_history_to_context: true,
        },
        0,
        0,
      )
      return b.state
    },
  },
  {
    id: 'research-team',
    title: 'Investment research team',
    description: 'A team leader coordinating a web researcher and a finance analyst.',
    kinds: ['team', 'agent', 'toolkit'],
    build(catalog) {
      const b = builder(catalog)
      const web = b.add(
        'agno.agent.Agent',
        {
          name: 'Web Researcher',
          role: 'Finds recent news and context on the web',
          model: b.model(),
          tools: [b.tool('agno.tools.websearch.WebSearchTools')],
        },
        440,
        -40,
      )
      const finance = b.add(
        'agno.agent.Agent',
        {
          name: 'Finance Analyst',
          role: 'Pulls prices, fundamentals and analyst ratings',
          model: b.model(),
          tools: [b.tool('agno.tools.yfinance.YFinanceTools')],
        },
        440,
        260,
      )
      b.add(
        'agno.team.Team',
        {
          name: 'Investment Research Team',
          mode: 'coordinate',
          model: b.model(),
          members: [V.ref(web), V.ref(finance)],
          instructions: ['Combine news and financial data into a concise investment brief.'],
        },
        0,
        80,
      )
      return b.state
    },
  },
  {
    id: 'content-workflow',
    title: 'Content workflow',
    description: 'A deterministic pipeline: research a topic, then write the article.',
    kinds: ['workflow', 'agent'],
    build(catalog) {
      const b = builder(catalog)
      const researcher = b.add(
        'agno.agent.Agent',
        {
          name: 'Researcher',
          model: b.model(),
          tools: [b.tool('agno.tools.hackernews.HackerNewsTools')],
        },
        820,
        -40,
      )
      const writer = b.add(
        'agno.agent.Agent',
        {
          name: 'Writer',
          model: b.model(),
          instructions: ['Write a clear, engaging article from the research.'],
        },
        820,
        260,
      )
      const research = b.add(
        'agno.workflow.Step',
        { name: 'Research', agent: V.ref(researcher) },
        420,
        0,
      )
      const write = b.add('agno.workflow.Step', { name: 'Write', agent: V.ref(writer) }, 420, 300)
      b.add(
        'agno.workflow.Workflow',
        {
          name: 'Content Pipeline',
          description: 'Research, then write.',
          steps: [V.ref(research), V.ref(write)],
        },
        0,
        130,
      )
      return b.state
    },
  },
]
