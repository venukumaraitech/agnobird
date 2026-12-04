# Shepherd

**The visual IDE for [Agno](https://docs.agno.com).** Design agents, teams and workflows on a
canvas and get real, idiomatic Agno Python.

> Status: **M1 (code generation)**. Design flows and get real, Ruff-formatted Agno Python live.
> Running flows through AgentOS (M2) comes next. See [PLAN.md](PLAN.md) for the roadmap and
> [docs/DECISIONS.md](docs/DECISIONS.md) for why things are the way they are.

## What works today

- **All of Agno, generated from Agno itself.** 342 components (models, tools, vector DBs,
  embedders, readers, ...), extracted from the Agno 3.3.0 source by AST, with parameters, types,
  defaults, docs, required pip packages and env vars.
- **Canvas editor.** Drag agents, teams, workflows and databases in, wire members, storage and
  knowledge, and drop models or tools straight onto an agent.
- **Inspector.** Every Agno parameter, grouped the way Agno groups them, with "Essentials" first.
- **Undo/redo for everything**, live validation, templates, and a ⌘K command palette that can add
  any component by name.
- **Live Python.** A code panel shows the generated Agno code as you edit. Select a component
  to see its code; click code to select the component. Saving writes a runnable project:
  `app.py` (AgentOS), `pyproject.toml` with exactly the packages your components need, and
  `.env.example` with the API keys they read. Run it with `uv run --env-file .env app.py`.
- **Verified against real Agno.** Every template's generated project passes `ruff format
  --check` and `ruff check`, installs from its own `pyproject.toml`, and constructs with Agno.
- **Projects are plain folders** (`shepherd.json` + `flows/*.flow.json`), easy to diff and commit.

## Develop

Requirements: Node 22+, pnpm 10, and [uv](https://docs.astral.sh/uv/) for the Python sidecar.

```bash
pnpm install
```

```bash
pnpm dev          # the Electron app, with hot reload
```

```bash
pnpm --filter @shepherd/desktop web   # the UI in a browser (in-memory projects)
```

```bash
pnpm test && pnpm typecheck && pnpm lint
```

```bash
pnpm catalog      # regenerate packages/catalog/data from the installed Agno
```

## Layout

| Path               | What                                                            |
| ------------------ | --------------------------------------------------------------- |
| `apps/desktop`     | Electron app (main, preload, React renderer)                    |
| `packages/core`    | Host-agnostic document model: schema, operations, history, validation |
| `packages/catalog` | Generated Agno catalog plus hand-written overlays (labels, featured) |
| `sidecar`          | Python: catalog generator now; codegen verification and runtime later |

## License

Apache-2.0. Shepherd is an independent project and is not affiliated with Agno.
