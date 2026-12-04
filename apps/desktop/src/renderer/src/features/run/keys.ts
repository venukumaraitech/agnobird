/** What Shepherd knows about common keys: who issues them, where to get one, what they look like. */
export interface KeyInfo {
  provider: string
  url?: string
  placeholder?: string
}

const KNOWN: Record<string, KeyInfo> = {
  NVIDIA_API_KEY: {
    provider: 'NVIDIA NIM',
    url: 'https://build.nvidia.com/settings/api-keys',
    placeholder: 'nvapi-…',
  },
  OPENAI_API_KEY: {
    provider: 'OpenAI',
    url: 'https://platform.openai.com/api-keys',
    placeholder: 'sk-…',
  },
  ANTHROPIC_API_KEY: {
    provider: 'Anthropic',
    url: 'https://console.anthropic.com/settings/keys',
    placeholder: 'sk-ant-…',
  },
  GOOGLE_API_KEY: {
    provider: 'Google Gemini',
    url: 'https://aistudio.google.com/apikey',
    placeholder: 'AIza…',
  },
  GROQ_API_KEY: { provider: 'Groq', url: 'https://console.groq.com/keys', placeholder: 'gsk_…' },
  MISTRAL_API_KEY: { provider: 'Mistral', url: 'https://console.mistral.ai/api-keys' },
  DEEPSEEK_API_KEY: { provider: 'DeepSeek', url: 'https://platform.deepseek.com/api_keys' },
  OPENROUTER_API_KEY: {
    provider: 'OpenRouter',
    url: 'https://openrouter.ai/keys',
    placeholder: 'sk-or-…',
  },
  XAI_API_KEY: { provider: 'xAI', url: 'https://console.x.ai' },
  EXA_API_KEY: { provider: 'Exa', url: 'https://dashboard.exa.ai/api-keys' },
  TAVILY_API_KEY: { provider: 'Tavily', url: 'https://app.tavily.com', placeholder: 'tvly-…' },
  FIRECRAWL_API_KEY: {
    provider: 'Firecrawl',
    url: 'https://www.firecrawl.dev/app/api-keys',
    placeholder: 'fc-…',
  },
}

const ACRONYMS = new Set(['AI', 'API', 'AWS', 'LLM', 'URL', 'ID'])

export function keyInfo(name: string): KeyInfo {
  const known = KNOWN[name]
  if (known) return known
  const provider = name
    .replace(/_(API_KEY|API_TOKEN|ACCESS_TOKEN|TOKEN|KEY|SECRET)$/, '')
    .split('_')
    .map((w) => (ACRONYMS.has(w) ? w : w.charAt(0) + w.slice(1).toLowerCase()))
    .join(' ')
  return { provider: provider || name }
}
