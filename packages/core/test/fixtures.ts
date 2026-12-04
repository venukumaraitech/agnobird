import { Catalog, type CatalogData, type DocumentState, emptyFlow, emptyLayout } from '../src'

export const catalogData: CatalogData = {
  format: 1,
  agno: '3.3.0',
  components: [
    {
      type: 'agno.agent.Agent',
      kind: 'agent',
      className: 'Agent',
      module: 'agno.agent',
      label: 'Agent',
      params: [
        { name: 'name', type: { kind: 'string', optional: true }, default: null },
        {
          name: 'model',
          type: {
            kind: 'union',
            anyOf: [{ kind: 'class', name: 'Model' }, { kind: 'string' }],
            optional: true,
          },
          default: null,
        },
        {
          name: 'tools',
          type: { kind: 'array', items: { kind: 'class', name: 'Toolkit' }, optional: true },
          default: null,
        },
        { name: 'db', type: { kind: 'class', name: 'BaseDb', optional: true }, default: null },
        { name: 'markdown', type: { kind: 'boolean' }, default: false },
        {
          name: 'instructions',
          type: {
            kind: 'union',
            anyOf: [{ kind: 'string' }, { kind: 'array', items: { kind: 'string' } }],
            optional: true,
          },
          default: null,
        },
      ],
    },
    {
      type: 'agno.team.Team',
      kind: 'team',
      className: 'Team',
      module: 'agno.team',
      label: 'Team',
      params: [
        {
          name: 'members',
          required: true,
          type: {
            kind: 'array',
            items: {
              kind: 'union',
              anyOf: [
                { kind: 'class', name: 'Agent' },
                { kind: 'class', name: 'Team' },
              ],
            },
          },
        },
        { name: 'name', type: { kind: 'string', optional: true }, default: null },
      ],
    },
    {
      type: 'agno.models.openai.OpenAIChat',
      kind: 'model',
      className: 'OpenAIChat',
      module: 'agno.models.openai',
      label: 'OpenAIChat',
      provider: 'OpenAI',
      defaultId: 'gpt-5.4-mini',
      env: ['OPENAI_API_KEY'],
      pip: ['openai'],
      params: [{ name: 'id', type: { kind: 'string' }, default: 'gpt-5.4-mini' }],
    },
    {
      type: 'agno.db.sqlite.SqliteDb',
      kind: 'db',
      className: 'SqliteDb',
      module: 'agno.db.sqlite',
      label: 'Sqlite',
      pip: ['sqlalchemy'],
      params: [{ name: 'db_file', type: { kind: 'string', optional: true }, default: null }],
    },
    {
      type: 'agno.tools.duckduckgo.DuckDuckGoTools',
      kind: 'toolkit',
      className: 'DuckDuckGoTools',
      module: 'agno.tools.duckduckgo',
      label: 'DuckDuckGo',
      pip: ['ddgs'],
      params: [{ name: 'enable_news', type: { kind: 'boolean' }, default: true }],
    },
  ],
}

export const catalog = new Catalog(catalogData)

export function emptyState(): DocumentState {
  return { flow: emptyFlow('Test'), layout: emptyLayout() }
}
