# AgnoBird — Visual Flow Builder for Agno

A local-first **Electron desktop app** to visually build complete Agno systems
(Agents, Teams, Workflows, Knowledge, Memory, Tools, AgentOS) on a canvas, and
get clean, runnable **Python code instantly** — with an AI copilot and an MCP
server so any AI understands every node on the canvas.

Target: **Agno 3.x** (3.3.0 at time of writing). Source of truth for the Agno
API: the `agno` package itself + the Agno docs MCP (`https://docs.agno.com/mcp`).

---

## 1. Positioning — why this, when Agno has AgentOS Studio?

Agno ships **AgentOS Studio**, a web canvas in their control plane. It is
excellent, but it is a different product:

| | AgentOS Studio | AgnoBird |
|---|---|---|
| Where | Web (os.agno.com), needs a running AgentOS + DB | Desktop app, offline, local files |
| Output | Components stored in a database | **Plain Python project you own** (git-friendly) |
| Components | Only what you pre-register in a `Registry` | **Entire Agno SDK catalog** (all models, ~150 toolkits, vector DBs, DBs…) |
| Code view | No | **Live code panel, synced with the canvas** |
| AI | StudioTools | **Built-in copilot (Agno docs MCP) + our own MCP server** for Claude Code / Cursor / Claude Desktop |
| Lifecycle | Build → publish to an OS | Build → code → run locally on AgentOS → deploy anywhere |

AgnoBird is **"Agno's IDE"**: code-first, everything visual, nothing locked in.
Generated projects stay compatible with AgentOS / Studio / the control plane.

---

## 2. Feature scope (the complete picture)

### 2.1 Canvas & node catalog (all of Agno)
| Category | Nodes |
|---|---|
| **Agents** | `Agent` — model, instructions, tools, knowledge, memory, db, reasoning, structured I/O (Pydantic schema), hooks, guardrails, history/context settings, human-in-the-loop |
| **Teams** | `Team` — members (agents/teams, nestable), mode: `coordinate` · `route` · `broadcast` · `tasks` |
| **Workflows** | `Workflow`, `Step`, `Steps`, `Parallel`, `Condition`, `Loop`, `Router`, function executors, CEL expressions, human review |
| **Models** | Every provider in `agno.models.*` (OpenAI, Anthropic, Google, Groq, Ollama, Mistral, Bedrock, Azure, OpenRouter, LM Studio, vLLM, xAI, DeepSeek, …) + fallback models |
| **Tools** | Every toolkit in `agno.tools.*` (web search, finance, GitHub, Slack, SQL, Python, shell, browser…), **MCPTools**, custom `@tool` Python functions |
| **Knowledge** | `Knowledge`, vector DBs (PgVector, LanceDB, Qdrant, Chroma, Pinecone, Weaviate, Milvus…), embedders, readers, chunking strategies, rerankers, content sources (files, URLs) |
| **Memory & Learning** | `MemoryManager`, `SessionSummaryManager`, `LearningMachine`, culture |
| **Storage** | `SqliteDb`, `PostgresDb`, `MongoDb`, `RedisDb`, `JsonDb`, `InMemoryDb`, … |
| **Safety & Eval** | Guardrails (PII, prompt injection, OpenAI moderation), pre/post hooks, evals (accuracy, performance, reliability, agent-as-judge) |
| **Schemas** | Visual Pydantic model builder for `input_schema` / `output_schema` |
| **AgentOS** | `AgentOS` app node: which agents/teams/workflows to serve, `mcp=True`, tracing, scheduler, interfaces (Slack, Telegram, WhatsApp, AG-UI, A2A) |

### 2.2 Code generation
- Live, read-only **Monaco** code panel; click a node → highlights its code.
- Export a **full Python project**, not one file:
  ```
  my_project/
    agents/  teams/  workflows/  tools/  knowledge/
    app.py              # AgentOS app
    pyproject.toml      # exact deps (agno[...] extras + toolkit deps)
    .env.example        # every API key the flow needs
    README.md
  ```
- Single-file export mode for quick sharing.
- Deterministic, formatted output (ruff), stable variable names.
- **Import (code → canvas)**: parse existing Agno Python with a Python `ast`
  importer so users can open projects they already have.

### 2.3 Run, chat & debug (inside the app)
- App manages its own Python env via **uv** (`agno[os,mcp]` + required extras),
  installs toolkit deps on demand.
- **Run = start the generated AgentOS locally**, then talk to it via its REST/SSE API:
  - chat panel per agent/team/workflow,
  - live **run trace overlaid on the canvas** (which node is active, tool calls,
    workflow step progress, timings, tokens),
  - session history, memories, knowledge search tester.
- Human-in-the-loop prompts (confirmations, user input) shown in the UI.
- Optional: "Open in AgentOS control plane" to connect the local runtime.

### 2.4 AI + MCP layer (the context brain)
1. **AgnoBird MCP server** (built into the app) — so Claude Code, Claude Desktop,
   Cursor, Codex can see and edit the canvas:
   - read: `get_flow`, `get_node`, `list_node_types`, `describe_node_type`
     (params, defaults, docs), `get_generated_code`, `validate_flow`
   - write: `add_node`, `update_node`, `connect_nodes`, `delete_node`, `apply_template`
   - run: `run_flow`, `get_run_trace`
2. **Agno docs MCP** (`https://docs.agno.com/mcp`) — powers node docs and the copilot
   with current, accurate Agno documentation (`search_docs`, docs filesystem).
3. **In-app Copilot** — itself an **Agno agent** running in the Python sidecar,
   with tools = Agno docs MCP + AgnoBird builder tools. "Build me a research team
   with a web searcher and a writer" → nodes appear on the canvas. Explains any
   node, fixes validation errors, suggests configs.
4. **MCPTools node** — agents in your flow can use any MCP server.
5. **AgentOS `mcp=True` toggle** — the generated app is itself an MCP server.

### 2.5 Project & UX
- Project files: `*.agnobird.json` (graph) next to generated code; git-friendly.
- Templates gallery (research agent, RAG agent, support team, content workflow, …).
- Validation panel (missing model, missing API key, invalid connections, cycles).
- Undo/redo, copy/paste, groups, auto-layout, mini-map, search palette (⌘K).
- Secrets in OS keychain via Electron `safeStorage`.
- Light/dark theme. Packaged installers for macOS, Windows, Linux.

---

## 3. Architecture

```
┌──────────────────────── Electron ────────────────────────┐
│ Renderer (React + React Flow + Zustand + Monaco)          │
│   canvas · inspector · code panel · chat · trace · copilot │
│                 ▲  typed IPC (preload)                      │
│ Main process (Node/TS)                                     │
│   project files · codegen · MCP server (AgnoBird)          │
│   Python sidecar manager (uv) · AgentOS process manager    │
└───────────────┬──────────────────────────────┬────────────┘
                │ JSON-RPC (stdio)              │ HTTP/SSE
      ┌─────────▼──────────┐          ┌─────────▼──────────┐
      │ Python sidecar      │          │ Generated AgentOS   │
      │ catalog introspect  │          │ (the user's app,    │
      │ code→graph import   │          │  run locally)       │
      │ validate (import)   │          └────────────────────┘
      │ Copilot (Agno agent │──── MCP ──► docs.agno.com/mcp
      │  + docs MCP)        │
      └─────────────────────┘
```

### Key design decisions
1. **One graph model is the source of truth.** The canvas, code panel, MCP server and
   copilot all read and write the same typed `Flow` JSON (zod-validated).
2. **The node catalog is generated from Agno itself.** A sidecar script introspects
   the installed `agno` package (class signatures, type hints, defaults, docstrings,
   toolkit list, required pip extras) and emits `catalog.json`. Every model provider
   and toolkit then appears on its own, and upgrading Agno updates the app. Hand-written
   "overlays" add UX polish (icons, groups, which fields are primary, connection ports).
3. **Typed ports** prevent invalid wiring: `model`, `tools`, `knowledge`, `db`,
   `memory`, `member`, `step`, `schema`… Connections map directly to constructor arguments.
4. **Codegen is a pure TS module** (`graph → files`), with snapshot tests, plus a
   Python check that imports every generated file.
5. **Runtime = AgentOS.** We do not build our own runner; we serve the generated app
   and use its API. What runs in AgnoBird is exactly what you deploy.

### Tech stack
Electron + electron-vite · React 19 + TypeScript · `@xyflow/react` · Zustand + immer ·
Monaco · Tailwind + shadcn/ui · zod · `@modelcontextprotocol/sdk` · Vitest + Playwright ·
Python sidecar: uv, agno, pydantic · electron-builder for installers.
Full rationale for every choice: [`docs/DECISIONS.md`](docs/DECISIONS.md).

### Repo layout
```
apps/desktop/
  src/main/        # IPC bridge, files, MCP server, uv/sidecar + AgentOS managers
  src/preload/     # typed, zod-validated API
  src/renderer/    # React UI (canvas, inspector, code, chat, copilot)
packages/core/     # PURE: schema, operations, reducer, validation, codegen, migrations
packages/catalog/  # generated catalog.json per Agno version + UX overlays
sidecar/           # Python: catalog introspection, importer, validation, copilot
templates/         # starter flows
docs/DECISIONS.md  # architecture decisions (read before changing foundations)
```

---

## 4. Roadmap (milestones, each one shippable)

| # | Milestone | Done when |
|---|---|---|
| **M0** | Foundation | Electron app boots; monorepo; flow schema; project open/save; uv sidecar bootstraps Agno; `catalog.json` generated from Agno |
| **M1** | Agents end-to-end | Agent + all models + all toolkits + custom `@tool`; inspector driven by the catalog; live code; project export |
| **M2** | Run & chat | Start local AgentOS from the flow; chat panel; streaming; tool calls shown; API-key manager |
| **M3** | Teams | Team node, 4 modes, nested teams, team chat with member activity on the canvas |
| **M4** | Workflows | Step / Steps / Parallel / Condition / Loop / Router, CEL editor, function executors, step-progress overlay |
| **M5** | Knowledge, Memory, Storage | Vector DBs, embedders, readers, chunking, content loading UI, memory and session inspectors |
| **M6** | MCP + Copilot | AgnoBird MCP server + "connect to Claude Code/Cursor" button; MCPTools node; in-app copilot using the Agno docs MCP |
| **M7** | Pro features | Code → canvas import, guardrails/hooks/evals nodes, schema builder, templates gallery, AgentOS interfaces |
| **M8** | Ship | Installers (mac/win/linux), auto-update, onboarding, docs site |

Build order note: M0–M2 produce a useful product fast (build an agent, see the code, chat
with it). Every later milestone adds node families to the same pipeline.

---

## 5. Open decisions
- Product name: keep **AgnoBird**?
- Copilot model: user brings their own key (default), with a provider picker.
- Licensing / open source?
