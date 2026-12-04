/**
 * Hand-written UX overlays on top of the generated catalog (docs/DECISIONS.md, D8).
 *
 * The generated catalog is complete but neutral. Overlays add what only humans know:
 * which parameters matter most, which components to feature, how each kind looks and
 * where it lives on the canvas. A component without an overlay still works everywhere.
 *
 * Tests (test/overlays.test.ts) check that every type and parameter named here exists in the
 * catalog, so an Agno upgrade that renames something fails CI instead of breaking the UI.
 */
import type { ComponentKind } from '@shepherd/core'

/** Where a kind lives on the canvas by default (D2.4). */
export type Placement = 'node' | 'inline'

export interface KindMeta {
  label: string
  plural: string
  /** lucide-react icon name. */
  icon: string
  /** Design-token suffix: the UI uses `var(--kind-<accent>)`. */
  accent: string
  placement: Placement
  /** One-line explanation shown in the palette and empty states. */
  blurb: string
  /** Parameters shown first, in this order, in the inspector. */
  primary: string[]
}

export const KINDS: Record<ComponentKind, KindMeta> = {
  agent: {
    label: 'Agent',
    plural: 'Agents',
    icon: 'scan-face',
    accent: 'agent',
    placement: 'node',
    blurb: 'An LLM with instructions, tools, knowledge and memory.',
    primary: [
      'name',
      'model',
      'instructions',
      'tools',
      'description',
      'role',
      'knowledge',
      'db',
      'markdown',
    ],
  },
  team: {
    label: 'Team',
    plural: 'Teams',
    icon: 'users',
    accent: 'team',
    placement: 'node',
    blurb: 'Agents (and teams) working together under a leader.',
    primary: ['name', 'mode', 'model', 'members', 'instructions', 'description', 'db', 'markdown'],
  },
  workflow: {
    label: 'Workflow',
    plural: 'Workflows',
    icon: 'workflow',
    accent: 'workflow',
    placement: 'node',
    blurb: 'A deterministic pipeline of steps.',
    primary: ['name', 'description', 'steps', 'db'],
  },
  step: {
    label: 'Step',
    plural: 'Steps',
    icon: 'git-commit-horizontal',
    accent: 'workflow',
    placement: 'node',
    blurb: 'One unit of a workflow: run, branch, loop, route or parallelize.',
    primary: [
      'name',
      'agent',
      'team',
      'executor',
      'steps',
      'evaluator',
      'selector',
      'end_condition',
      'max_iterations',
    ],
  },
  model: {
    label: 'Model',
    plural: 'Models',
    icon: 'sparkles',
    accent: 'model',
    placement: 'inline',
    blurb: 'The LLM provider and model id.',
    primary: ['id', 'temperature', 'max_tokens', 'api_key', 'base_url'],
  },
  toolkit: {
    label: 'Tool',
    plural: 'Tools',
    icon: 'wrench',
    accent: 'tool',
    placement: 'inline',
    blurb: 'Abilities an agent can call: search, code, APIs, MCP.',
    primary: [],
  },
  knowledge: {
    label: 'Knowledge',
    plural: 'Knowledge',
    icon: 'book-open',
    accent: 'knowledge',
    placement: 'node',
    blurb: 'Documents an agent can search (RAG).',
    primary: ['name', 'description', 'vector_db', 'contents_db', 'max_results'],
  },
  vectordb: {
    label: 'Vector DB',
    plural: 'Vector DBs',
    icon: 'boxes',
    accent: 'knowledge',
    placement: 'inline',
    blurb: 'Stores embeddings for knowledge search.',
    primary: ['table_name', 'collection', 'uri', 'db_url', 'embedder', 'search_type'],
  },
  embedder: {
    label: 'Embedder',
    plural: 'Embedders',
    icon: 'binary',
    accent: 'knowledge',
    placement: 'inline',
    blurb: 'Turns text into vectors.',
    primary: ['id', 'dimensions', 'api_key'],
  },
  reader: {
    label: 'Reader',
    plural: 'Readers',
    icon: 'file-text',
    accent: 'knowledge',
    placement: 'inline',
    blurb: 'Loads a file type or source into documents.',
    primary: ['chunk', 'chunking_strategy'],
  },
  chunking: {
    label: 'Chunking',
    plural: 'Chunking strategies',
    icon: 'scissors',
    accent: 'knowledge',
    placement: 'inline',
    blurb: 'How documents are split before embedding.',
    primary: ['chunk_size', 'overlap'],
  },
  reranker: {
    label: 'Reranker',
    plural: 'Rerankers',
    icon: 'list-ordered',
    accent: 'knowledge',
    placement: 'inline',
    blurb: 'Re-orders search results by relevance.',
    primary: ['model', 'top_n'],
  },
  db: {
    label: 'Database',
    plural: 'Databases',
    icon: 'database',
    accent: 'storage',
    placement: 'node',
    blurb: 'Persists sessions, memories and runs.',
    primary: ['db_file', 'db_url', 'db_path', 'id'],
  },
  memory: {
    label: 'Memory',
    plural: 'Memory managers',
    icon: 'brain',
    accent: 'storage',
    placement: 'node',
    blurb: 'Decides what the agent remembers about users.',
    primary: ['model', 'db', 'additional_instructions'],
  },
  guardrail: {
    label: 'Guardrail',
    plural: 'Guardrails',
    icon: 'shield-check',
    accent: 'safety',
    placement: 'inline',
    blurb: 'Checks input or output before it reaches the model or the user.',
    primary: [],
  },
  eval: {
    label: 'Eval',
    plural: 'Evals',
    icon: 'gauge',
    accent: 'safety',
    placement: 'inline',
    blurb: 'Scores runs for quality.',
    primary: [],
  },
}

/** Palette order. Kinds not listed are reachable through search. */
export const PALETTE_KINDS: ComponentKind[] = [
  'agent',
  'team',
  'workflow',
  'step',
  'model',
  'toolkit',
  'knowledge',
  'db',
  'memory',
  'guardrail',
]

/** Components surfaced first in pickers; everything else is a search away. */
/**
 * The model new agents and teams start with (owner decision P4): NVIDIA NIM, which serves
 * open models such as Llama behind an OpenAI-compatible API. Reads NVIDIA_API_KEY.
 */
export const DEFAULT_MODEL = {
  type: 'agno.models.nvidia.Nvidia',
  id: 'meta/llama-3.3-70b-instruct',
} as const

const defaultModel = { $component: { type: DEFAULT_MODEL.type, params: { id: DEFAULT_MODEL.id } } }

export const FEATURED: Partial<Record<ComponentKind, string[]>> = {
  model: [
    DEFAULT_MODEL.type,
    'agno.models.openai.OpenAIResponses',
    'agno.models.anthropic.Claude',
    'agno.models.google.Gemini',
    'agno.models.openai.OpenAIChat',
    'agno.models.groq.Groq',
    'agno.models.ollama.Ollama',
    'agno.models.openrouter.OpenRouter',
    'agno.models.aws.AwsBedrock',
    'agno.models.azure.AzureOpenAI',
    'agno.models.xai.xAI',
    'agno.models.deepseek.DeepSeek',
    'agno.models.mistral.MistralChat',
  ],
  toolkit: [
    'agno.tools.websearch.WebSearchTools',
    'agno.tools.duckduckgo.DuckDuckGoTools',
    'agno.tools.mcp.MCPTools',
    'agno.tools.yfinance.YFinanceTools',
    'agno.tools.calculator.CalculatorTools',
    'agno.tools.wikipedia.WikipediaTools',
    'agno.tools.hackernews.HackerNewsTools',
    'agno.tools.arxiv.ArxivTools',
    'agno.tools.github.GithubTools',
    'agno.tools.slack.SlackTools',
    'agno.tools.python.PythonTools',
    'agno.tools.shell.ShellTools',
    'agno.tools.file.FileTools',
    'agno.tools.workspace.Workspace',
    'agno.tools.newspaper4k.Newspaper4kTools',
    'agno.tools.tavily.TavilyTools',
    'agno.tools.exa.ExaTools',
    'agno.tools.firecrawl.FirecrawlTools',
  ],
  db: ['agno.db.sqlite.SqliteDb', 'agno.db.postgres.PostgresDb', 'agno.db.in_memory.InMemoryDb'],
  vectordb: ['agno.vectordb.lancedb.LanceDb', 'agno.vectordb.pgvector.PgVector'],
  embedder: ['agno.knowledge.embedder.openai.OpenAIEmbedder'],
}

/** Per-type refinements. Only add what the generated catalog cannot know. */
export interface ComponentOverlay {
  label?: string
  /** Replaces the kind's primary list for this type. */
  primary?: string[]
  /** Defaults applied when the component is created from the palette. */
  initialParams?: Record<string, unknown>
}

export const OVERLAYS: Record<string, ComponentOverlay> = {
  'agno.agent.Agent': { initialParams: { name: 'New Agent', model: defaultModel, markdown: true } },
  'agno.team.Team': {
    initialParams: { name: 'New Team', mode: 'coordinate', model: defaultModel, members: [] },
  },
  [DEFAULT_MODEL.type]: { label: 'NVIDIA NIM' },
  'agno.workflow.Workflow': { initialParams: { name: 'New Workflow', steps: [] } },
  'agno.models.openai.OpenAIResponses': { label: 'OpenAI' },
  'agno.models.openai.OpenAIChat': { label: 'OpenAI Chat Completions' },
  'agno.models.anthropic.Claude': { label: 'Anthropic Claude' },
  'agno.models.google.Gemini': { label: 'Google Gemini' },
  'agno.models.aws.AwsBedrock': { label: 'AWS Bedrock' },
  'agno.models.azure.AzureOpenAI': { label: 'Azure OpenAI' },
  'agno.models.mistral.MistralChat': { label: 'Mistral' },
  'agno.tools.websearch.WebSearchTools': { label: 'Web Search' },
  'agno.tools.mcp.MCPTools': {
    label: 'MCP Server',
    primary: ['command', 'url', 'transport', 'env'],
  },
  'agno.tools.yfinance.YFinanceTools': { label: 'Yahoo Finance' },
  'agno.tools.hackernews.HackerNewsTools': { label: 'Hacker News' },
  'agno.tools.github.GithubTools': { label: 'GitHub' },
  'agno.db.sqlite.SqliteDb': { label: 'SQLite', initialParams: { db_file: 'tmp/agents.db' } },
  'agno.db.postgres.PostgresDb': { label: 'PostgreSQL' },
  'agno.db.in_memory.InMemoryDb': { label: 'In-memory' },
}

/**
 * Parameters never shown in the inspector: internal bookkeeping that Agno sets itself.
 * Users can still set them through a `$code` value if they really need to.
 */
export const HIDDEN_PARAMS: Partial<Record<ComponentKind, RegExp[]>> = {
  model: [/^name$/, /^provider$/, /^supports_/, /^_/],
  toolkit: [/^tools$/, /^async_tools$/, /^auto_register$/],
}
