# Shepherd

**The visual IDE for [Agno](https://docs.agno.com).** Design agents, teams and workflows on a
canvas and get real, idiomatic Agno Python.

**[Website](https://venukumaraitech.github.io/agnobird/) · [Download](https://github.com/venukumaraitech/agnobird/releases/latest)**

![Shepherd running a team: the canvas shows who is working while the chat streams the answer](apps/site/public/assets/img/hero-live.webp)

> Status: **M3 (teams)**. Design flows, get real Agno Python live, run them with one click to
> chat with your agents, teams and workflows, and watch the canvas show who is working. See [PLAN.md](PLAN.md) for the roadmap and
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
- **Run and chat.** Press Run (⌘R): Shepherd installs the project's dependencies with uv,
  starts its AgentOS app on this computer and opens a chat that streams answers, tool calls,
  team members at work and workflow steps. Saving restarts it with your changes. Server logs
  are one click away.
- **Live activity on the canvas.** While a run streams, the agent, team member or workflow step
  that is working lights up with what it is doing (thinking, delegating, or the tool it is
  calling), the edge it is working through animates, and each node shows how long it took.
  Click a member or step in the chat to find it on the canvas.
- **Teams.** All four Agno team modes (coordinate, route, broadcast, tasks), each explained in
  the inspector and shown on the node. Teams can be members of other teams.
- **Bring your own key.** New agents use NVIDIA NIM by default. The first Run asks for the keys
  your components need, links to where you get them, and keeps them in the project's
  git-ignored `.env`, never in the flow or the generated code.
- **Verified against real Agno.** Every template's generated project passes `ruff format
  --check` and `ruff check`, installs from its own `pyproject.toml`, and constructs with Agno.
- **Projects are plain folders** (`shepherd.json` + `flows/*.flow.json`), easy to diff and commit.

## Install

Download the installer for your system from the
[latest release](https://github.com/venukumaraitech/agnobird/releases/latest), and install
[uv](https://docs.astral.sh/uv/), which Shepherd uses to run your agents. The builds are not
signed yet: on macOS right-click the app and choose **Open** the first time; on Windows choose
**More info → Run anyway** if SmartScreen warns.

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

```bash
pnpm --filter @shepherd/desktop dist   # installers for this OS, in apps/desktop/dist
```

Releases: push a tag like `v0.1.0` and GitHub Actions builds every OS and publishes the release.

## Layout

| Path               | What                                                            |
| ------------------ | --------------------------------------------------------------- |
| `apps/desktop`     | Electron app (main, preload, React renderer)                    |
| `apps/site`        | The website: a React page (Vite), prerendered and published to GitHub Pages |
| `packages/icons`   | Shepherd's own icon set, shared by the app and the website      |
| `packages/core`    | Host-agnostic document model: schema, operations, history, validation |
| `packages/catalog` | Generated Agno catalog plus hand-written overlays (labels, featured) |
| `sidecar`          | Python: catalog generator now; codegen verification and runtime later |

## License

Apache-2.0. Shepherd is an independent project and is not affiliated with Agno.
