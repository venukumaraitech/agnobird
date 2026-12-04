"""Generate Shepherd's component catalog from the installed Agno package.

The catalog lists every Agno component Shepherd can place on a canvas (agents, teams,
workflow steps, models, toolkits, databases, vector DBs, embedders, ...) with its
constructor parameters, types, defaults, descriptions, pip requirements and environment
variables.

Design notes (see docs/DECISIONS.md, D8):
- We parse Agno's *source* with `ast`. We never import provider modules, so optional SDKs
  (openai, anthropic, qdrant, ...) do not need to be installed.
- Output is deterministic (sorted keys and entries) so catalog diffs between Agno versions
  are reviewable.
- Every component is keyed by its *public import path* (`agno.models.openai.OpenAIChat`),
  which is the `type` used in flow documents and the import emitted by codegen.

Usage:
    python -m shepherd_sidecar.catalog --out ../packages/catalog/data
"""

from __future__ import annotations

import argparse
import ast
import importlib.metadata
import importlib.util
import json
import re
import sys
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any

CATALOG_FORMAT = 1

# Kind of component -> fully-qualified Agno base classes that define it.
# Order matters: the first matching kind wins.
KIND_BASES: list[tuple[str, list[str]]] = [
    ("agent", ["agno.agent.agent.Agent"]),
    ("team", ["agno.team.team.Team"]),
    ("workflow", ["agno.workflow.workflow.Workflow"]),
    (
        "step",
        [
            "agno.workflow.step.Step",
            "agno.workflow.steps.Steps",
            "agno.workflow.parallel.Parallel",
            "agno.workflow.condition.Condition",
            "agno.workflow.loop.Loop",
            "agno.workflow.router.Router",
        ],
    ),
    ("model", ["agno.models.base.Model"]),
    ("toolkit", ["agno.tools.toolkit.Toolkit"]),
    ("db", ["agno.db.base.BaseDb", "agno.db.base.AsyncBaseDb"]),
    ("vectordb", ["agno.vectordb.base.VectorDb"]),
    ("embedder", ["agno.knowledge.embedder.base.Embedder"]),
    ("reader", ["agno.knowledge.reader.base.Reader"]),
    ("chunking", ["agno.knowledge.chunking.strategy.ChunkingStrategy"]),
    ("reranker", ["agno.knowledge.reranker.base.Reranker"]),
    ("knowledge", ["agno.knowledge.knowledge.Knowledge"]),
    ("memory", ["agno.memory.manager.MemoryManager"]),
    ("guardrail", ["agno.guardrails.base.BaseGuardrail"]),
    ("eval", ["agno.eval.base.BaseEval"]),
]

# Base classes are building blocks, not things a user places on a canvas.
ABSTRACT_SKIP = {base for _, bases in KIND_BASES for base in bases} - {
    "agno.agent.agent.Agent",
    "agno.team.team.Team",
    "agno.workflow.workflow.Workflow",
    "agno.workflow.step.Step",
    "agno.workflow.steps.Steps",
    "agno.workflow.parallel.Parallel",
    "agno.workflow.condition.Condition",
    "agno.workflow.loop.Loop",
    "agno.workflow.router.Router",
    "agno.knowledge.knowledge.Knowledge",
    "agno.memory.manager.MemoryManager",
}

# Packages that are internal plumbing or remote proxies rather than user-facing components.
SKIP_MODULE_PREFIXES = (
    "agno.os.",
    "agno.api.",
    "agno.client.",
    "agno.cloud.",
    "agno.utils.",
    "agno.remote.",
    "agno.team.remote",
    "agno.agent.remote",
    "agno.workflow.remote",
    "agno.workflow.agent",
)

ENV_RE = re.compile(r"""(?:getenv|environ\.get|environ\[)\(?\s*["']([A-Z][A-Z0-9_]{2,})["']""")
ARGS_HEADER_RE = re.compile(r"^\s*(Args|Arguments|Parameters|Attributes):\s*$")
ARG_LINE_RE = re.compile(r"^\s*\*{0,2}([A-Za-z_][A-Za-z0-9_]*)\s*(?:\(([^)]*)\))?\s*:\s*(.*)$")


# --------------------------------------------------------------------------------------
# Data model
# --------------------------------------------------------------------------------------


@dataclass
class ParamInfo:
    name: str
    annotation: str | None
    default: Any = None
    has_default: bool = False
    default_expr: str | None = None
    description: str | None = None
    source: str = "own"  # "own" | "inherited"
    group: str | None = None
    # Imports of the module declaring the parameter, to resolve annotation names correctly.
    imports: dict[str, str] = field(default_factory=dict, repr=False)

    def to_json(self) -> dict[str, Any]:
        out: dict[str, Any] = {"name": self.name, "type": type_ref(self.annotation, self.imports)}
        if self.has_default:
            if self.default_expr is None:
                out["default"] = self.default
            else:
                out["defaultExpr"] = self.default_expr
        else:
            out["required"] = True
        if self.description:
            out["description"] = self.description
        if self.source != "own":
            out["inherited"] = True
        if self.group:
            out["group"] = self.group
        return out


@dataclass
class ClassInfo:
    module: str
    name: str
    path: Path
    node: ast.ClassDef
    bases: list[str] = field(default_factory=list)  # resolved fully-qualified names (best effort)
    imports: dict[str, str] = field(default_factory=dict)

    @property
    def qualname(self) -> str:
        return f"{self.module}.{self.name}"


# --------------------------------------------------------------------------------------
# Type annotations -> a small, UI-friendly type reference
# --------------------------------------------------------------------------------------


def type_ref(annotation: str | None, imports: dict[str, str] | None = None) -> dict[str, Any]:
    """Normalize a Python annotation string into a compact structure the UI can render.

    The raw annotation is always kept so nothing is lost; `kind` is a best-effort hint.
    `imports` (name -> dotted source) lets names imported from other libraries (e.g.
    SQLAlchemy's `Engine`) not be mistaken for an Agno enum with the same short name.
    """
    global _IMPORTS
    _IMPORTS = imports or {}
    if not annotation:
        return {"kind": "any"}
    raw = annotation.strip().strip("\"'")
    try:
        node = ast.parse(raw, mode="eval").body
    except SyntaxError:
        return {"kind": "any", "raw": raw}
    ref = _type_node(node)
    ref["raw"] = raw
    return ref


_SCALARS = {"str": "string", "int": "integer", "float": "number", "bool": "boolean"}

# Short class name -> {"values": [...], "enumClass": public import path}. Filled by build_catalog
# with Agno's string/int enums (e.g. TeamMode) so annotations become real choices.
ENUMS: dict[str, dict[str, Any]] = {}
_IMPORTS: dict[str, str] = {}


def _type_node(node: ast.expr) -> dict[str, Any]:
    name = _dotted(node)
    if name is not None:
        if name in _SCALARS:
            return {"kind": _SCALARS[name]}
        if name in ("None", "NoneType"):
            return {"kind": "null"}
        if name in ("dict", "Dict"):
            return {"kind": "object"}
        if name in ("list", "List", "Sequence"):
            return {"kind": "array", "items": {"kind": "any"}}
        if name == "Any":
            return {"kind": "any"}
        if name.split(".")[-1] in ("Callable",):
            return {"kind": "callable"}
        short = name.split(".")[-1]
        source = _IMPORTS.get(name.split(".")[0])
        if short in ENUMS and (source is None or source.startswith("agno.")):
            return {"kind": "enum", **ENUMS[short]}
        return {"kind": "class", "name": short}
    if isinstance(node, ast.Constant) and node.value is None:
        return {"kind": "null"}
    if isinstance(node, ast.BinOp) and isinstance(node.op, ast.BitOr):
        return _union([node.left, node.right])
    if isinstance(node, ast.Subscript):
        outer = (_dotted(node.value) or "").split(".")[-1]
        args = node.slice.elts if isinstance(node.slice, ast.Tuple) else [node.slice]
        if outer == "Optional":
            inner = _type_node(args[0])
            inner["optional"] = True
            return inner
        if outer == "Union":
            return _union(args)
        if outer in ("List", "list", "Sequence", "Set", "set", "Tuple", "tuple"):
            return {"kind": "array", "items": _type_node(args[0]) if args else {"kind": "any"}}
        if outer in ("Dict", "dict", "Mapping"):
            return {"kind": "object"}
        if outer == "Literal":
            values = [a.value for a in args if isinstance(a, ast.Constant)]
            return {"kind": "enum", "values": values}
        if outer in ("Type", "type"):
            return {"kind": "class", "name": "type"}
        if outer == "Callable":
            return {"kind": "callable"}
    return {"kind": "any"}


def _union(nodes: list[ast.expr]) -> dict[str, Any]:
    flat: list[ast.expr] = []
    for n in nodes:
        if isinstance(n, ast.BinOp) and isinstance(n.op, ast.BitOr):
            flat.extend([n.left, n.right])
        else:
            flat.append(n)
    parts = [_type_node(n) for n in flat]
    optional = any(p["kind"] == "null" for p in parts)
    parts = [p for p in parts if p["kind"] != "null"]
    if len(parts) == 1:
        out = parts[0]
    else:
        out = {"kind": "union", "anyOf": parts}
    if optional:
        out["optional"] = True
    return out


def _dotted(node: ast.expr) -> str | None:
    if isinstance(node, ast.Name):
        return node.id
    if isinstance(node, ast.Attribute):
        base = _dotted(node.value)
        return f"{base}.{node.attr}" if base else None
    if isinstance(node, ast.Constant) and isinstance(node.value, str):
        try:
            return _dotted(ast.parse(node.value, mode="eval").body)
        except SyntaxError:
            return None
    return None


# --------------------------------------------------------------------------------------
# Source scanning
# --------------------------------------------------------------------------------------


def module_name(root: Path, path: Path) -> str:
    rel = path.relative_to(root.parent).with_suffix("")
    parts = list(rel.parts)
    if parts[-1] == "__init__":
        parts = parts[:-1]
    return ".".join(parts)


def resolve_relative(module: str, is_package: bool, level: int, target: str | None) -> str:
    parts = module.split(".")
    if not is_package:
        parts = parts[:-1]
    if level > 1:
        parts = parts[: len(parts) - (level - 1)]
    base = ".".join(parts)
    return f"{base}.{target}" if target else base


def collect_imports(tree: ast.Module, module: str, is_package: bool) -> dict[str, str]:
    """Map local names to fully-qualified names for `from x import y [as z]` statements.

    Includes imports guarded by `if TYPE_CHECKING:` and `try:` blocks.
    """
    out: dict[str, str] = {}
    for node in ast.walk(tree):
        if isinstance(node, ast.ImportFrom):
            src = node.module or ""
            if node.level:
                src = resolve_relative(module, is_package, node.level, node.module)
            for alias in node.names:
                if alias.name == "*":
                    continue
                out[alias.asname or alias.name] = f"{src}.{alias.name}"
    return out


def scan(root: Path) -> tuple[dict[str, ClassInfo], dict[str, dict[str, str]], dict[str, str]]:
    """Return (classes by qualname, package exports, module sources)."""
    classes: dict[str, ClassInfo] = {}
    exports: dict[str, dict[str, str]] = {}  # package module -> {exported name: qualname}
    sources: dict[str, str] = {}
    for path in sorted(root.rglob("*.py")):
        module = module_name(root, path)
        try:
            source = path.read_text(encoding="utf-8")
            tree = ast.parse(source)
        except (SyntaxError, UnicodeDecodeError):
            continue
        sources[module] = source
        is_package = path.name == "__init__.py"
        imports = collect_imports(tree, module, is_package)
        if is_package:
            exports[module] = imports
        for node in tree.body:
            if isinstance(node, ast.ClassDef):
                info = ClassInfo(module=module, name=node.name, path=path, node=node, imports=imports)
                for base in node.bases:
                    dotted = _dotted(base.value if isinstance(base, ast.Subscript) else base)
                    if not dotted:
                        continue
                    head, _, rest = dotted.partition(".")
                    if head in imports:
                        resolved = imports[head] + (f".{rest}" if rest else "")
                    elif any(isinstance(n, ast.ClassDef) and n.name == head for n in tree.body):
                        resolved = f"{module}.{dotted}"
                    else:
                        resolved = dotted
                    info.bases.append(resolved)
                classes[info.qualname] = info
    return classes, exports, sources


def canonical(qualname: str, classes: dict[str, ClassInfo], exports: dict[str, dict[str, str]]) -> str:
    """Follow re-exports (`agno.models.openai.OpenAIChat` -> `agno.models.openai.chat.OpenAIChat`)."""
    seen = set()
    while qualname not in classes and qualname not in seen:
        seen.add(qualname)
        module, _, name = qualname.rpartition(".")
        target = exports.get(module, {}).get(name)
        if not target:
            break
        qualname = target
    return qualname


def mro(
    info: ClassInfo, classes: dict[str, ClassInfo], exports: dict[str, dict[str, str]]
) -> list[ClassInfo]:
    """Linearized ancestors (depth-first, left-to-right, de-duplicated), starting with `info`."""
    out: list[ClassInfo] = []
    stack = [info]
    seen: set[str] = set()
    while stack:
        cur = stack.pop(0)
        if cur.qualname in seen:
            continue
        seen.add(cur.qualname)
        out.append(cur)
        for base in cur.bases:
            target = classes.get(canonical(base, classes, exports))
            if target is not None:
                stack.append(target)
    return out


# --------------------------------------------------------------------------------------
# Parameters
# --------------------------------------------------------------------------------------


def literal_default(node: ast.expr) -> tuple[Any, str | None]:
    """Return (value, None) for JSON-able literals, or (None, source) for expressions."""
    try:
        value = ast.literal_eval(node)
        json.dumps(value)
        return value, None
    except (ValueError, TypeError, SyntaxError, RecursionError):
        return None, ast.unparse(node)


def docstring_args(doc: str | None) -> dict[str, str]:
    """Parse Google-style `Args:` sections into {name: description}."""
    if not doc:
        return {}
    out: dict[str, str] = {}
    lines = doc.splitlines()
    in_args = False
    current: str | None = None
    base_indent: int | None = None
    for line in lines:
        if ARGS_HEADER_RE.match(line):
            in_args, current, base_indent = True, None, None
            continue
        if not in_args:
            continue
        if not line.strip():
            current = None
            continue
        indent = len(line) - len(line.lstrip())
        if base_indent is None:
            base_indent = indent
        if indent < base_indent:
            in_args = False
            continue
        m = ARG_LINE_RE.match(line)
        if m and indent == base_indent:
            current = m.group(1)
            out[current] = m.group(3).strip()
        elif current and indent > base_indent:
            out[current] = (out[current] + " " + line.strip()).strip()
    return out


SECTION_RE = re.compile(r"^-{2,}\s*(.+?)\s*-{2,}$")


def field_comments(source_lines: list[str], node: ast.AnnAssign) -> tuple[str | None, str | None]:
    """Collect `# comment` lines directly above a dataclass field.

    Returns (description, section). Agno marks sections with `# --- Agent settings ---`;
    those become parameter groups instead of leaking into the description.
    """
    comments: list[str] = []
    section: str | None = None
    i = node.lineno - 2
    while i >= 0:
        text = source_lines[i].strip()
        if text.startswith("#"):
            comments.insert(0, text.lstrip("#").strip())
            i -= 1
            continue
        break
    kept: list[str] = []
    for c in comments:
        m = SECTION_RE.match(c)
        if m:
            section = m.group(1)
        elif c and not set(c) <= set("-=*"):
            kept.append(c)
    return (" ".join(kept) or None), section


def class_fields(info: ClassInfo) -> dict[str, ParamInfo]:
    """Annotated class-body fields (dataclass / pydantic style)."""
    out: dict[str, ParamInfo] = {}
    lines = info.path.read_text(encoding="utf-8").splitlines()
    group: str | None = None
    for stmt in info.node.body:
        if not (isinstance(stmt, ast.AnnAssign) and isinstance(stmt.target, ast.Name)):
            continue
        name = stmt.target.id
        if name.startswith("_"):
            continue
        ann = ast.unparse(stmt.annotation)
        if "ClassVar" in ann:
            continue
        description, section = field_comments(lines, stmt)
        group = section or group
        p = ParamInfo(name=name, annotation=ann, description=description, group=group)
        if stmt.value is not None:
            value = stmt.value
            if isinstance(value, ast.Call) and (_dotted(value.func) or "").split(".")[-1] == "field":
                kws = {k.arg: k.value for k in value.keywords}
                if isinstance(kws.get("init"), ast.Constant) and kws["init"].value is False:
                    continue
                if "default" in kws:
                    p.default, p.default_expr = literal_default(kws["default"])
                    p.has_default = True
                elif "default_factory" in kws:
                    p.default_expr = f"{ast.unparse(kws['default_factory'])}()"
                    p.has_default = True
            else:
                p.default, p.default_expr = literal_default(value)
                p.has_default = True
        out[name] = p
    return out


def init_params(info: ClassInfo) -> tuple[list[ParamInfo], bool] | None:
    """Parameters of `__init__`, and whether it forwards **kwargs. None if no __init__."""
    for stmt in info.node.body:
        if isinstance(stmt, (ast.FunctionDef, ast.AsyncFunctionDef)) and stmt.name == "__init__":
            docs = docstring_args(ast.get_docstring(stmt)) or docstring_args(ast.get_docstring(info.node))
            args = stmt.args
            positional = args.posonlyargs + args.args
            defaults: list[ast.expr | None] = [None] * (len(positional) - len(args.defaults)) + list(
                args.defaults
            )
            params: list[ParamInfo] = []
            for arg, default in list(zip(positional, defaults)) + list(
                zip(args.kwonlyargs, args.kw_defaults)
            ):
                if arg.arg in ("self", "cls"):
                    continue
                p = ParamInfo(
                    name=arg.arg,
                    annotation=ast.unparse(arg.annotation) if arg.annotation else None,
                    description=docs.get(arg.arg),
                )
                if default is not None:
                    p.default, p.default_expr = literal_default(default)
                    p.has_default = True
                params.append(p)
            return params, args.kwarg is not None
    return None


def collect_params(info: ClassInfo, ancestors: list[ClassInfo]) -> list[ParamInfo]:
    """Resolve the user-facing constructor parameters of a class.

    - Explicit `__init__`: its parameters, plus the nearest ancestor's when it forwards **kwargs.
    - No `__init__` (dataclass / pydantic): annotated fields of the class and its ancestors.
    Descriptions fall back to field comments anywhere in the hierarchy.
    """
    comments: dict[str, str] = {}
    groups: dict[str, str] = {}
    for anc in reversed(ancestors):
        for name, p in class_fields(anc).items():
            if p.description:
                comments[name] = p.description
            if p.group:
                groups[name] = p.group

    result: dict[str, ParamInfo] = {}
    forwarding = True
    for depth, anc in enumerate(ancestors):
        if not forwarding:
            break
        init = init_params(anc)
        if init is not None:
            params, forwards = init
            for p in params:
                if p.name not in result:
                    p.source = "own" if depth == 0 else "inherited"
                    p.imports = anc.imports
                    result[p.name] = p
            forwarding = forwards
            continue
        for name, p in class_fields(anc).items():
            if name not in result:
                p.source = "own" if depth == 0 else "inherited"
                p.imports = anc.imports
                result[name] = p

    for p in result.values():
        if not p.description and p.name in comments:
            p.description = comments[p.name]
        if not p.group and p.name in groups:
            p.group = groups[p.name]
    return list(result.values())


# --------------------------------------------------------------------------------------
# Metadata helpers
# --------------------------------------------------------------------------------------


def first_paragraph(doc: str | None) -> str | None:
    if not doc:
        return None
    para = doc.strip().split("\n\n", 1)[0]
    para = " ".join(line.strip() for line in para.splitlines())
    if ARGS_HEADER_RE.match(para) or para.endswith(":"):
        return None
    return para or None


def label_for(class_name: str) -> str:
    """Display label: the class name without its kind suffix (`DuckDuckGoTools` -> `DuckDuckGo`).

    Agno users know class names, so we keep them recognizable; overlays can refine labels.
    """
    for suffix in ("Tools", "Toolkit", "Db", "Embedder", "Reader", "Chunking", "Reranker", "Guardrail"):
        if class_name.endswith(suffix) and class_name != suffix:
            return class_name[: -len(suffix)]
    return class_name


# Import name -> PyPI distribution, for packages whose names differ.
IMPORT_TO_DIST = {
    "bs4": "beautifulsoup4",
    "PIL": "pillow",
    "yaml": "pyyaml",
    "dateutil": "python-dateutil",
    "googleapiclient": "google-api-python-client",
    "google_auth_oauthlib": "google-auth-oauthlib",
    "cv2": "opencv-python",
    "docx": "python-docx",
    "pptx": "python-pptx",
    "dotenv": "python-dotenv",
    "jwt": "pyjwt",
    "sklearn": "scikit-learn",
    "fitz": "pymupdf",
    "telebot": "pyTelegramBotAPI",
    "trello": "py-trello",
    "serpapi": "google-search-results",
    "psycopg": "psycopg[binary]",
    "duckduckgo_search": "duckduckgo-search",
    "github": "PyGithub",
    "slack_sdk": "slack-sdk",
    "pinecone": "pinecone",
    "qdrant_client": "qdrant-client",
    "lancedb": "lancedb",
    "huggingface_hub": "huggingface-hub",
    "google": "google-genai",
    "jupyter_client": "jupyter-client",
}

# Kinds whose install hints are needed whenever the component is used (calling a toolkit,
# reading a file type, talking to a provider). For core kinds (agent, team, workflow steps,
# knowledge, ...) hints describe optional features, e.g. CEL expressions or remote sources.
RUNTIME_REQUIRED_KINDS = {"model", "toolkit", "db", "vectordb", "embedder", "reader", "chunking", "reranker"}

NOT_INSTALLED_RE = re.compile(r"`([A-Za-z0-9_.\-]+)` (?:package )?(?:is )?not installed")
PIP_SPEC_RE = re.compile(
    r"pip install\s+(?:-U\s+)?((?:'[^']+'|\"[^\"]+\"|[A-Za-z0-9_.\-\[\]]+)(?:\s+(?:'[^']+'|\"[^\"]+\"|[A-Za-z0-9_.\-\[\]]+))*)"
)
REQ_NAME_RE = re.compile(r"^([A-Za-z0-9][A-Za-z0-9_.\-]*)")


HINT_STOPWORDS = {"agno", "install", "pip", "using", "the", "and", "or", "it", "via"}


def req_name(req: str) -> str:
    """Normalized distribution name of a requirement string (`mcp>=2,<3` -> `mcp`)."""
    m = REQ_NAME_RE.match(req.strip())
    return re.sub(r"[-_.]+", "-", m.group(1)).lower() if m else req.lower()


def pip_from_messages(source: str) -> set[str]:
    """Requirements named in install hints (`pip install 'mcp>=2.1.0,<3.0.0'`, "`openai` not installed")."""
    out: set[str] = set()
    for m in PIP_SPEC_RE.finditer(source):
        for token in re.findall(r"'[^']+'|\"[^\"]+\"|\S+", m.group(1)):
            token = token.strip("'\"`.,)")
            if (
                token
                and not token.startswith("-")
                and REQ_NAME_RE.match(token)
                and req_name(token) not in HINT_STOPWORDS
            ):
                out.add(token)
    stdlib = set(sys.stdlib_module_names)
    for m in NOT_INSTALLED_RE.finditer(source):
        name = m.group(1)
        if name.split(".")[0] in stdlib:
            continue
        out.add(IMPORT_TO_DIST.get(name, name))
    return {r for r in out if req_name(r).split("[")[0] not in stdlib}


def module_level_import_names(source: str) -> set[str]:
    """Fully-qualified modules imported at module level (including inside try/if blocks)."""
    try:
        tree = ast.parse(source)
    except SyntaxError:
        return set()
    names: set[str] = set()

    def visit(stmts: list[ast.stmt]) -> None:
        for st in stmts:
            if isinstance(st, ast.Import):
                names.update(a.name for a in st.names)
            elif isinstance(st, ast.ImportFrom) and st.level == 0 and st.module:
                names.add(st.module)
                names.update(f"{st.module}.{a.name}" for a in st.names)
            elif isinstance(st, ast.Try):
                # `try: import x / except ImportError: raise ...` means x is required;
                # a handler that swallows the error means x is optional.
                if any(isinstance(n, ast.Raise) for h in st.handlers for n in ast.walk(h)):
                    visit(st.body)
            elif isinstance(st, ast.If):
                test = ast.unparse(st.test)
                if "TYPE_CHECKING" not in test:
                    visit(st.body)

    visit(tree.body)
    return names


def module_level_imports(source: str) -> set[str]:
    """Third-party import roots at module level."""
    stdlib = set(sys.stdlib_module_names)
    roots = {n.split(".")[0] for n in module_level_import_names(source)}
    return {r for r in roots if r not in stdlib and r not in ("agno", "__future__")}


def pip_packages(source: str, base_deps: set[str], dists: dict[str, list[str]]) -> set[str]:
    reqs = pip_from_messages(source)
    named = {req_name(r) for r in reqs}
    for root in module_level_imports(source):
        dist = IMPORT_TO_DIST.get(root) or (dists.get(root) or [root])[0]
        if req_name(dist) not in named:
            reqs.add(dist)
            named.add(req_name(dist))
    return {r for r in reqs if req_name(r) not in base_deps}


def merge_requirements(reqs: set[str]) -> list[str]:
    """One entry per distribution; prefer the most specific spec (`mcp>=2,<3` over `mcp`)."""
    best: dict[str, str] = {}
    for r in reqs:
        key = req_name(r) + ("[" + r.split("[", 1)[1] if "[" in r.split(">")[0].split("=")[0] else "")
        if key not in best or len(r) > len(best[key]):
            best[key] = r
    return sorted(best.values(), key=str.lower)


def env_vars(source: str) -> list[str]:
    return sorted(set(ENV_RE.findall(source)))


def public_path(qualname: str, exports: dict[str, dict[str, str]], classes: dict[str, ClassInfo]) -> str:
    """The import path an Agno developer would write, following Agno's own docs.

    Agno classes live in private-ish modules (`agno.db.postgres.postgres`) and are re-exported
    by the package that owns them (`agno.db.postgres`). We use that immediate parent package
    when it re-exports the class, and the defining module otherwise
    (`agno.tools.duckduckgo.DuckDuckGoTools`). We deliberately do not climb further: shortcuts
    such as `agno.db.PostgresDb` (a lazy `__getattr__`) work but are not idiomatic.
    """
    module, _, name = qualname.rpartition(".")
    parent = module.rpartition(".")[0]
    if module not in exports and parent:
        target = exports.get(parent, {}).get(name)
        if target and canonical(target, classes, exports) == qualname:
            return f"{parent}.{name}"
    return qualname


# --------------------------------------------------------------------------------------
# Build
# --------------------------------------------------------------------------------------


def collect_enums(classes: dict[str, ClassInfo], exports: dict[str, dict[str, str]]) -> None:
    """Register Agno enums whose members are literal values, keyed by unique short name."""
    ENUMS.clear()
    seen: dict[str, int] = {}
    found: dict[str, dict[str, Any]] = {}
    for qualname, info in classes.items():
        if qualname.startswith(SKIP_MODULE_PREFIXES) or not any(
            b.split(".")[-1] in ("Enum", "StrEnum", "IntEnum") for b in info.bases
        ):
            continue
        values = []
        names = []
        for stmt in info.node.body:
            if (
                isinstance(stmt, ast.Assign)
                and len(stmt.targets) == 1
                and isinstance(stmt.targets[0], ast.Name)
                and isinstance(stmt.value, ast.Constant)
                and isinstance(stmt.value.value, (str, int))
            ):
                values.append(stmt.value.value)
                names.append(stmt.targets[0].id)
        if values:
            seen[info.name] = seen.get(info.name, 0) + 1
            found[info.name] = {
                "values": values,
                # Member names, parallel to values, so codegen can emit `TeamMode.route`.
                "names": names,
                "enumClass": public_path(qualname, exports, classes),
            }
    # Ambiguous short names (two enums called the same) are left as plain classes.
    ENUMS.update({k: v for k, v in found.items() if seen[k] == 1})


def import_probe(module: str, class_name: str) -> tuple[bool, str | None]:
    """Try importing a component in this environment (which has only `agno` installed).

    Returns (imports_cleanly, missing_top_level_module). Ground truth beats static analysis:
    a component that imports here needs no extra packages to be constructed.
    """
    import contextlib
    import io
    import logging

    logging.disable(logging.CRITICAL)
    try:
        with contextlib.redirect_stdout(io.StringIO()), contextlib.redirect_stderr(io.StringIO()):
            mod = importlib.import_module(module)
            getattr(mod, class_name)
        return True, None
    except ModuleNotFoundError as ex:
        root = (ex.name or "").split(".")[0]
        return False, (root if root and root != "agno" else None)
    except Exception:  # noqa: BLE001 - any failure means "needs something we don't have"
        return False, None
    finally:
        logging.disable(logging.NOTSET)


def agno_base_dependencies() -> set[str]:
    """Distributions that `pip install agno` already brings (never listed as extra requirements)."""
    out = {"agno", "typing-extensions", "pydantic-core"}
    for req in importlib.metadata.requires("agno") or []:
        if "extra ==" not in req:
            out.add(req_name(req))
    return out


def find_agno_root() -> Path:
    spec = importlib.util.find_spec("agno")
    if spec is None or not spec.submodule_search_locations:
        raise SystemExit("agno is not installed in this environment")
    return Path(next(iter(spec.submodule_search_locations)))


def build_catalog(root: Path, agno_version: str) -> dict[str, Any]:
    classes, exports, sources = scan(root)
    collect_enums(classes, exports)
    base_deps = agno_base_dependencies()
    dists = importlib.metadata.packages_distributions()
    pip_cache: dict[str, set[str]] = {}

    def module_pip(module: str) -> set[str]:
        """Requirements to import `module`, following Agno's own module-level imports."""
        if module in pip_cache:
            return pip_cache[module]
        pip_cache[module] = set()  # cycle guard
        source = sources.get(module, "")
        out = pip_packages(source, base_deps, dists)
        for name in module_level_import_names(source):
            if not name.startswith("agno."):
                continue
            target = name if name in sources else name.rpartition(".")[0]
            if target in sources and target != module:
                out |= module_pip(target)
        pip_cache[module] = out
        return out

    def kind_of(info: ClassInfo) -> tuple[str, str] | None:
        chain = [c.qualname for c in mro(info, classes, exports)]
        for kind, bases in KIND_BASES:
            for base in bases:
                if base in chain:
                    return kind, base
        return None

    components: list[dict[str, Any]] = []
    for qualname, info in sorted(classes.items()):
        if info.name.startswith("_") or qualname.startswith(SKIP_MODULE_PREFIXES):
            continue
        if qualname in ABSTRACT_SKIP:
            continue
        found = kind_of(info)
        if not found:
            continue
        kind, _ = found
        # Skip abstract intermediates (e.g. OpenAILike is fine, but Base* helpers are not).
        if info.name.startswith("Base") or (info.name.startswith("Async") and kind == "db"):
            continue
        if any(
            isinstance(d, ast.Name) and d.id == "abstractmethod"
            for n in ast.walk(info.node)
            if isinstance(n, ast.FunctionDef)
            for d in n.decorator_list
        ):
            continue
        ancestors = mro(info, classes, exports)
        params = collect_params(info, ancestors)
        fields = {p.name: p for p in params}

        entry: dict[str, Any] = {
            "type": public_path(qualname, exports, classes),
            "kind": kind,
            "className": info.name,
            "module": public_path(qualname, exports, classes).rpartition(".")[0],
            "label": label_for(info.name),
            "params": [p.to_json() for p in params],
        }
        summary = first_paragraph(ast.get_docstring(info.node))
        if summary:
            entry["description"] = summary
        # pip requirements are inherited: DeepSeek(OpenAILike) still needs `openai`.
        # Requirements: verified empirically where possible (see import_probe).
        imports_cleanly, missing = import_probe(entry["module"], info.name)
        pkgs: set[str] = set()
        hints: set[str] = set()
        for anc in ancestors:
            if imports_cleanly:
                # Importable with plain `agno`: only this hierarchy's own install hints apply
                # (lazy imports used at call time, e.g. VisualizationTools -> matplotlib).
                hints.update(pip_packages(sources.get(anc.module, ""), base_deps, dists))
            else:
                pkgs.update(module_pip(anc.module))
        if missing:
            pkgs.add(IMPORT_TO_DIST.get(missing) or (dists.get(missing) or [missing])[0])
        if kind in RUNTIME_REQUIRED_KINDS:
            pkgs |= hints
            hints = set()
        if pkgs:
            entry["pip"] = merge_requirements(pkgs)
        if hints:
            entry["pipOptional"] = merge_requirements(hints)
        # env vars are not: DeepSeek uses DEEPSEEK_API_KEY, not OPENAI_API_KEY. Fall back to the
        # nearest ancestor only when the class itself names none.
        for anc in ancestors:
            envs = env_vars(sources.get(anc.module, ""))
            if envs:
                entry["env"] = envs
                break
        if kind == "model":
            for key in ("provider", "id", "name"):
                p = fields.get(key)
                if p and p.has_default and isinstance(p.default, str):
                    entry[
                        "provider" if key == "provider" else "defaultId" if key == "id" else "modelName"
                    ] = p.default
        components.append(entry)

    components.sort(key=lambda c: (c["kind"], c["type"]))
    # Guarantee unique keys: if two classes share a public path, keep the first (deterministic).
    unique: dict[str, dict[str, Any]] = {}
    for c in components:
        unique.setdefault(c["type"], c)

    return {
        "format": CATALOG_FORMAT,
        "agno": agno_version,
        "components": list(unique.values()),
    }


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--out", type=Path, required=True, help="Directory to write agno-<version>.json into")
    parser.add_argument(
        "--agno-root", type=Path, default=None, help="Path to the agno package (default: installed)"
    )
    args = parser.parse_args(argv)

    root = args.agno_root or find_agno_root()
    version = importlib.metadata.version("agno")
    catalog = build_catalog(root, version)
    args.out.mkdir(parents=True, exist_ok=True)
    out = args.out / f"agno-{version}.json"
    out.write_text(json.dumps(catalog, indent=1, sort_keys=True, ensure_ascii=False) + "\n", encoding="utf-8")

    counts: dict[str, int] = {}
    for c in catalog["components"]:
        counts[c["kind"]] = counts.get(c["kind"], 0) + 1
    summary = ", ".join(f"{k}={v}" for k, v in sorted(counts.items()))
    print(f"wrote {out} ({len(catalog['components'])} components: {summary})", file=sys.stderr)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
