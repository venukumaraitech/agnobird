# Architecture Decisions

These are the decisions that are expensive to change later. Each one records the
options we considered and why we chose what we chose. Status values:
**Accepted** (build on it), **Proposed** (needs owner sign-off), **Deferred**
(decide when the milestone arrives, but the design already leaves room for it).

Guiding principle: **Shepherd must never trap a user or itself.** Users always own plain
Python; the app's internals are split so any part (UI, host, runtime) can be replaced
without rewriting the rest.

---

## D1. The Flow document is the source of truth; Python is a build output — Accepted

**Options**
- (a) Python code is the truth; the canvas parses it on every change.
- (b) **The graph document is the truth; code is generated from it.**
- (c) Both are editable with two-way sync from day one.

**Decision: (b)**, with a later importer (Python → graph) for onboarding existing projects.

**Why**: parsing arbitrary Python into a graph is lossy and fragile (loops, helper
functions, dynamic config). A typed document makes the canvas, the MCP server, the
copilot and undo/redo reliable. (c) is a research project; we can approach it later
through the importer without changing the document model.

**Consequence: user code must never be overwritten.** See D7.

---

## D2. Document model: component tree with references; edges are derived — Accepted

This is the most important decision in the project.

**Options**
- (a) Classic node graph (Langflow style): every model, tool and setting is a node, and
  every relationship is a stored edge. Edges and node data can disagree; ordering
  (tool order, team member order, workflow step order) needs extra fields; canvases
  turn into spaghetti.
- (b) **Component documents with typed parameter values. A relationship is a
  parameter whose value is a reference to another component. The canvas draws edges
  from those references; edges are never stored.**

**Decision: (b).**

```jsonc
// shape only, not final
{
  "components": {
    "c_7f3k": {
      "type": "agno.agent.Agent",               // fully-qualified Python class
      "name": "Research Agent",
      "params": {
        "model":        { "$component": { "type": "agno.models.openai.OpenAIChat",
                                          "params": { "id": "gpt-5.5" } } },  // inline
        "tools":        [ { "$component": { "type": "agno.tools.websearch.WebSearchTools" } } ],
        "db":           { "$ref": "c_db01" },     // shared component -> drawn as an edge
        "instructions": [ "Always cite sources" ],// plain JSON literal
        "markdown": true
      }
    }
  }
}
```

**Why**
- Maps 1:1 onto Agno constructors (`Agent(model=..., tools=[...])`), so codegen, the
  importer, the MCP tools and Agno's own `to_dict()` all line up.
- Order lives in arrays (tools, `Team.members`, `Workflow.steps`, `Parallel.steps`)
  with no ordering side tables.
- No edge/data inconsistency is possible, because there is only one copy.
- AI edits become simple and reviewable: "set `params.model` of X".

### D2.1 Parameter value kinds (closed set, versioned)
| Kind | Example | Codegen |
|---|---|---|
| literal | `true`, `"gpt-5.5"`, `["a","b"]` | Python literal |
| `$component` | inline model/toolkit/etc. | `OpenAIChat(id="gpt-5.5")` |
| `$ref` | shared component by id | variable name |
| `$env` | `{ "$env": "OPENAI_API_KEY" }` | `getenv("OPENAI_API_KEY")` |
| `$code` | raw Python expression | emitted verbatim (escape hatch, flagged in UI) |
| `$fn` | reference to a user Python function (D7) | import + name |

The escape hatches (`$code`, `$fn`) mean any Agno feature is expressible on day one,
even before we build dedicated UI for it.

### D2.2 Only non-default values are stored
Omitted parameter = Agno's default. When Agno changes a default, flows inherit it,
files stay small, diffs stay readable.

### D2.3 Layout is separate from semantics
`layout: { [componentId]: { x, y, collapsed } }` lives in its own section (sidecar file,
see D3). Moving nodes never touches semantic data, and AI edits never touch layout.

### D2.4 Inline vs shared components (the UX rule)
Things used once (a model, a toolkit) live **inline**, shown as chips inside their
owner's card. Things used by several components (a db, a knowledge base, an agent
that is a member of two teams) are **shared** and drawn as nodes with edges. "Promote
to shared" / "inline" are one-click refactors. This keeps canvases clean: agents,
teams and workflows are the stars, not plumbing.

---

## D3. Project on disk = a real Python project — Accepted

```
my-project/
  shepherd.json              # project manifest: schemaVersion, agno version range, settings
  flows/
    research.flow.json       # semantic document (D2)
    research.layout.json     # canvas positions, viewport (separate = cleaner git diffs)
  src/my_project/
    generated/               # 100% owned by Shepherd, regenerated, header-marked
      research.py
    custom/                  # 100% owned by the user, never written after scaffolding
      tools.py
  app.py                     # AgentOS entrypoint (generated)
  pyproject.toml             # generated sections are marked; user deps are preserved
  .env.example
```

**Why**: the project is useful without Shepherd (open it in VS Code, run it, deploy
it). Git-friendly: semantics and layout diff separately, and generated files are
deterministic.

---

## D4. Schema versioning and migrations from day one — Accepted

- Every document carries `schemaVersion` (integer).
- `core/migrations/` holds pure functions `vN -> vN+1`, each with fixtures and tests.
- Files are migrated on open; the original is kept as `.bak` until save.
- Unknown fields are preserved, not dropped (forward compatibility).
- Component ids are opaque, stable and random (`c_` + nanoid); names are
  display-only. Python identifiers are derived at codegen with collision handling, so
  renames never break references.

---

## D5. A pure, host-agnostic `core` package — Accepted

`packages/core` contains schema (zod), operations, reducer, validation, catalog types,
codegen and migrations. It has **zero dependencies on Electron, React, Node or the DOM**.

**Why**: the same core can later power a CLI (`shepherd build`), a VS Code
extension, a web version, CI checks or a hosted service, with no rewrite. It is also
trivially unit-testable.

Enforced with a pnpm workspace plus lint rules (core may not import from `apps/*`).

---

## D6. All changes are operations — Accepted

Every mutation, from any source, is a typed operation applied by a pure reducer:
`addComponent`, `removeComponent`, `setParam`, `unsetParam`, `rename`, `moveLayout`,
`promoteToShared`, …

- **Undo/redo** = inverse operations.
- **AI change review**: the copilot and the MCP server produce operation *batches*
  that the UI can show as a diff ("Accept 6 changes") before applying.
- **Future collaboration**: an operation log maps onto CRDT/OT later without changing
  callers.
- **Audit**: every change is attributable (user, copilot, MCP client).

**Where the authoritative state lives (now)**: in the renderer, per project window.
The main process is a bridge (files, MCP, processes). MCP operations are forwarded to
the window that owns the project. Because the reducer is pure and in core, we can move
authority to the main process or a server later without touching the UI or the MCP tools.

---

## D7. User code lives in user-owned files; generated code is disposable — Accepted

- Custom tools, hooks, workflow functions, Pydantic schemas: written by the user in
  `src/<pkg>/custom/*.py`, referenced from the document with `$fn` / `$code`.
- Shepherd reads those files (via the sidecar) to list functions and signatures, and
  never writes to them after the initial scaffold.
- Generated files carry a header (`# Generated by Shepherd — do not edit`) and are
  overwritten freely.

**Why**: this is the only model where regeneration is always safe. Every
"two-way sync" tool eventually destroys someone's code; this design cannot.

---

## D8. Node catalog is generated from Agno's source, plus hand-written overlays — Accepted

- `sidecar/catalog/` parses the installed `agno` package with Python's `ast` (it does
  not import it, so it needs no optional provider SDKs). Output: every model class,
  toolkit, vector DB, DB, embedder, reader, chunker, with parameters, types,
  defaults, docstring descriptions, required pip packages and environment variables.
- `catalog.json` is keyed by Agno version; the app ships one, and regenerates it for the
  Agno version actually installed in the project.
- **Overlays** (hand-written, small) add UX: icons, categories, which fields are primary,
  friendly labels, port kinds. Missing overlay = still works with generic UI.

**Why**: about 50 model providers and about 170 toolkits cannot be maintained by hand,
and Agno releases often. Generated + overlay keeps full coverage and quality.

---

## D9. Codegen in TypeScript (core), verified by real Python — Accepted

**Options**: generate in Python (sidecar) vs **TypeScript (core)**.

**Decision: TypeScript**, because:
- Instant (every keystroke) without a Python process, and works before Python is set up.
- The MCP server and a future CLI or web version can use it directly.

Safety net: a CI suite generates code for every golden flow, then **imports it with the
real Agno version in a uv venv** and checks that the objects construct. Output is
formatted deterministically (our own printer, ruff-compatible style).

---

## D10. Runtime = the user's generated AgentOS app — Accepted

Shepherd does not run agents itself. "Run" generates the project, syncs its venv with
**uv**, starts `app.py` (AgentOS) on a free localhost port, and the UI talks to the
AgentOS REST/SSE API for chat, traces, sessions and memories.

**Why**: what you test is exactly what you deploy, and every AgentOS feature (MCP,
interfaces, tracing, approvals) comes for free as Agno ships it.

---

## D11. Python environment: bundled `uv`, per-project `.venv` — Accepted

- Ship the `uv` binary inside the app (MIT/Apache-2.0). uv installs Python itself when
  needed, so users don't need any Python setup.
- Each project gets its own `.venv` (standard, so VS Code and the terminal see the same env).
- Never modify the user's global Python.
- The sidecar (catalog, importer, validation, copilot) runs in an app-managed venv with a
  pinned Agno, separate from the project's.

---

## D12. MCP surfaces — Accepted (built in M6, designed now)

1. **Shepherd MCP server**: Streamable HTTP on `127.0.0.1`, random port, per-install
   bearer token. A tiny stdio bridge (`shepherd mcp`) serves clients that need stdio.
   Tools are thin wrappers over core operations (D6), so they get validation, undo
   and review for free.
2. **Agno docs MCP** (`https://docs.agno.com/mcp`): used by the copilot and the
   inspector's "Docs" tab.
3. **MCPTools** components in user flows (normal catalog entries).
4. **AgentOS `mcp=True`** toggle in generated apps.

---

## D13. Copilot is an Agno agent in the sidecar — Accepted (M6)

The copilot is built with Agno itself (dogfooding): tools = Agno docs MCP + Shepherd
operations; it returns operation batches (D6) that the user reviews. The user brings their
own model API key; no Shepherd servers are involved.

---

## D14. Agno interoperability: adapter, not coupling — Accepted

Agno has a native config format (`Agent.to_dict()` / `from_dict()`, used by Studio). It is
partial today: tools, knowledge and memory managers are stored as registry ids, and some
parts are still TODO. We **do not** use it as our file format. We add an adapter in core:
`flow → Agno config dicts + Registry` (export to Studio/AgentOS DB) and the reverse,
when it stabilizes.

---

## D15. Desktop stack — Accepted

| Concern | Choice | Notes |
|---|---|---|
| Shell | Electron (latest stable) | Proven for IDEs (VS Code); full Node for uv/process management |
| Build | electron-vite + electron-builder | fast HMR; mature signed installers and auto-update |
| UI | React 19 + TypeScript (strict) | |
| Canvas | `@xyflow/react` (MIT) | custom node renderers, our own styling |
| State | Zustand + immer (UI state); core reducer (document) | |
| Styling | Tailwind v4 + CSS variables as design tokens | theming without rewrites |
| Components | Radix primitives, our own components (shadcn approach: copied, owned) | no UI-kit lock-in |
| Editor | Monaco, bundled locally | no CDN, works offline |
| Fonts/icons | Geist + Geist Mono (bundled, OFL), Shepherd's own icon set (D16) | |
| Validation | zod (document schema, IPC payloads) | |
| Lint/format | Biome | single fast tool |
| Tests | Vitest (core), Playwright for Electron (e2e), pytest (sidecar + generated code) | |
| Monorepo | pnpm workspaces | `apps/desktop`, `packages/core`, `sidecar/` |

**Security defaults**: `contextIsolation`, `sandbox`, no `nodeIntegration`, strict CSP,
a typed preload API validated with zod, API keys in OS keychain via `safeStorage` and
injected as environment variables at run time, never written to flow files.

---

## D16. Visual identity — Accepted (revised three times)

Shepherd has **its own look**, light only. It does not copy agno.com or any other product.

- **Palette**: warm stone neutrals (canvas `#f7f6f4`, ink `#1c1917`) and one ember accent
  (`#e8590c`). Each component kind has its own color (agent ember, team violet, workflow teal,
  model indigo, tool blue, knowledge green, storage stone, safety amber), so a flow reads at a
  glance. The three primitives (agent, team, workflow) are solid tiles; the rest are tinted.
- **Type**: Geist for text, Geist Mono for code (both OFL, bundled). Buttons are sentence case.
- **Icons**: an original set drawn for Shepherd, in the `@shepherd/icons` package shared by the
  app and the website: 24px grid, round caps and joins, 1.75 stroke. Each icon uses the plainest
  picture of its idea (robot head for an agent, people for a team, chip for a model, wrench for a
  tool, open book for knowledge, shield for a guardrail) so it reads at 14px. No third-party icon set.
- **Logo**: Shep, a sheepdog's head, drawn from the parts in `packages/icons/src/shep.tsx`. The favicon and
  the desktop app icon are rendered from that component by `apps/site/scripts/logo.mjs`.
  Below 40px the logo uses a bolder cut (thicker outlines, no fine details) so it stays crisp.
- **Screenshots are real**: captured from the app's web build (`pnpm --filter @shepherd/desktop
  web`). Numbers on the page are checked against the bundled catalog.
- **Progressive disclosure**: the inspector shows only what a kind needs (an agent: name, model,
  instructions, tools) plus anything required or already set; every other setting is behind
  "Show all settings", which is remembered. Nested cards (a model) show required and set fields,
  the rest behind "more options". Empty connection slots appear only on the selected card. A
  blank canvas asks what to build; then a dismissable three-step checklist leads to the first run.
- **App defaults**: the code panel starts closed so the canvas has room; panels toggle from one
  neutral segmented control, and Run is the only filled button in the title bar.
- **Website**: product first. The hero is a real screenshot of a team mid-run, then the three
  takeaways, then one row per job (design, configure, code), each shown with a crop of the app.
  Headlines are Geist with an Instrument Serif italic accent. Shep is the logo; the cartoon
  scenes were removed because they made the page read as a toy rather than a tool.
- **Light only**: no dark theme. One well-made theme beats two half-made ones.

Shepherd uses Agno's name only to say what it builds on, never Agno's logo, wordmark or
screens, and the landing page and README say it is an independent project, not affiliated with
Agno. All tokens live in `styles/app.css`; the website (`apps/site`, a React page built with Vite
and prerendered) uses the same tokens, fonts and icon package.

---

## D17. Generated code is Ruff-formatted by construction — Accepted (M1)

The TypeScript printer reproduces Black/Ruff line wrapping (fits on one line; else a call's
arguments on one indented line; else one per line with a trailing comma; collections always
explode). Imports follow Ruff's isort layout. A fuzz run of 33,000 lines was byte-identical
to `ruff format`, and the golden projects are checked with `ruff format --check` and
`ruff check --select E,F,W,I` in CI.

**Why**: generated code people read, diff and commit must look hand-written, and running
`ruff format` on a Shepherd project must never produce a diff.

---

## D18. Generated files: ownership by marker — Accepted (M1)

- Shepherd-owned files (`generated/*.py`, `app.py`, `pyproject.toml`, `.env.example`) carry
  "Generated by Shepherd" and are rewritten on save only when their content changed, so
  `--reload` servers see no churn.
- A file at a Shepherd-owned path **without** the marker was written by a person: it is
  never overwritten, and the save reports it.
- User-owned files (`custom/`, package `__init__.py`, README) are created once, then never
  touched. `.env` is written only by the API keys dialog (D20), never by saving.
- `pyproject.toml` is fully generated from the components in use. Extra dependencies will be
  declared in `shepherd.json` (planned), not by editing the file.

---

## D19. Read-only code view without Monaco — Accepted (M1)

The live code panel uses a small line-based highlighter (Python, TOML, dotenv, Markdown)
instead of Monaco: instant on every keystroke, about 6 KB instead of megabytes, and it can
map lines to components (click code to select, select to highlight). Monaco arrives when
people edit their own code in `custom/` (M7).

---

## D20. Run and chat: a runtime in the main process, bring your own key — Accepted (M2)

- **Run** (⌘R) saves quietly (writing the generated project if it is new), checks keys, runs
  `uv sync`, then `uv run --no-sync uvicorn app:app` on a free `127.0.0.1` port, and polls
  `/health`. States: stopped, preparing, starting, running, stopping, error, each shown in plain
  words with the server logs one click away. One project runs at a time; quitting, closing the
  project or opening another stops it (the whole process group).
- **Restart on save**: a save that changed Python files restarts the server, so the chat
  always talks to what the canvas shows. Unsaved changes are flagged in the chat.
- **Chat** goes through main (the sandboxed UI never touches the network): `GET /agents|teams|
  workflows` lists what can be chatted with, and `POST …/runs` streams Server-Sent Events back
  over IPC. A pure reducer turns events into a message: streamed text, reasoning, and activity
  (tool calls, team members, workflow steps labeled with the agent running them). It is tested
  on streams recorded from real AgentOS. Conversations keep their AgentOS `session_id`.
- **Bring your own key.** Codegen reports, per component, the one key it cannot work without
  (`keys`: the first `*_API_KEY`/`*_TOKEN`-like variable of its catalog `env`); other `env`
  names are optional settings and never block a run. Missing keys open the API keys dialog,
  which says where to get each key and writes them to the project's `.env` (git-ignored, mode
  0600). Key values never leave main: the UI only learns which names are set.
- uv is found on `PATH` and the usual install locations (`SHEPHERD_UV` overrides). Bundling it
  (D11) happens when the app is packaged (M8); the lookup is the seam for that.
- The browser build (`pnpm web`) cannot run Python, and says so.

---

## D21. Installers, releases and the landing page — Accepted

- **Installers** are built by electron-builder from `apps/desktop/electron-builder.yml`:
  macOS dmg + zip (arm64, x64), Windows NSIS (x64), Linux AppImage + deb (x64). Everything the
  app runs is bundled by electron-vite into `out/`, so all npm packages are dev dependencies
  and no `node_modules` ship.
- File names carry no version (`Shepherd-mac-arm64.dmg`), so
  `releases/latest/download/<file>` always points at the newest build and the website needs no
  update per release.
- **Releases** come from `.github/workflows/release.yml`: push a `v*` tag (or run it by hand).
  Each OS builds on its own runner with `--publish never`; one final job creates the GitHub
  Release with every file, so parallel uploads can't race.
- Builds are **unsigned** for now (no Apple Developer ID or Windows certificate). The release
  notes and the site explain the one-time Open / Run anyway step. Signing slots into the same
  workflow later through electron-builder's `CSC_*` secrets.
- **Website**: `apps/site`, a React page (Vite, Tailwind, the shared `@shepherd/icons`) that the
  build prerenders to static HTML, so it loads with its full content and then hydrates. Self-hosted
  fonts, real screenshots, no third-party requests or trackers. Built and deployed by
  `.github/workflows/pages.yml` to GitHub Pages (Source: GitHub Actions, switched on once by a
  repo admin: the workflow token is not allowed to create the Pages site).

---

## Owner decisions

- **P1. Name — Accepted: Shepherd** ("the visual IDE for Agno"). A shepherd guides a flock:
  you guide your agents. No "Agno" in the product name (trademark-safe); "for Agno" is used
  descriptively. The display name, app id and bundle ids are defined in one config file. Before
  public launch: trademark and domain check (the name is also used by an unrelated JS library,
  Shepherd.js, a product-tour tool; it's a different category, so low risk).
- **P2. License — Accepted: Apache-2.0** (same as Agno). Generated code carries no license
  header: users own their output outright.
- **P3. Telemetry — Accepted: none.** Local-first. No data leaves the machine except calls to
  model and tool APIs the user configures. No analytics SDKs as dependencies.
- **P4. Default model — Accepted: NVIDIA NIM** (`agno.models.nvidia.Nvidia`,
  `meta/llama-3.3-70b-instruct`). New agents and teams, and every template, use it. Keys are
  bring-your-own: Shepherd asks for `NVIDIA_API_KEY` on the first Run (D20).
