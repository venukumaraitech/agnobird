# Shepherd

**The visual IDE for [Agno](https://docs.agno.com).** Design agents, teams and workflows on a
canvas and get real, idiomatic Agno Python.

> Status: **M0 (foundation)**. The editor, catalog and document model work. Code generation (M1)
> and running flows through AgentOS (M2) come next. See [PLAN.md](PLAN.md) for the roadmap and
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
