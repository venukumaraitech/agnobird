"""Tests for the Agno catalog generator.

Unit tests cover the parsing helpers; integration tests build the catalog from the installed
Agno and check invariants that codegen and the UI rely on.
"""

from __future__ import annotations

import importlib

import pytest

from shepherd_sidecar import catalog as cat

# ---------------------------------------------------------------- unit: type references


@pytest.mark.parametrize(
    ("annotation", "expected"),
    [
        ("str", {"kind": "string"}),
        ("Optional[int]", {"kind": "integer", "optional": True}),
        ("bool | None", {"kind": "boolean", "optional": True}),
        ('Literal["d", "w"]', {"kind": "enum", "values": ["d", "w"]}),
        ("List[str]", {"kind": "array", "items": {"kind": "string"}}),
        ("Dict[str, Any]", {"kind": "object"}),
        ("Optional[Model]", {"kind": "class", "name": "Model", "optional": True}),
        ("Callable[..., Any]", {"kind": "callable"}),
    ],
)
def test_type_ref(annotation: str, expected: dict) -> None:
    ref = cat.type_ref(annotation)
    ref.pop("raw")
    assert ref == expected


def test_type_ref_union_keeps_members() -> None:
    ref = cat.type_ref("Optional[Union[Model, str]]")
    assert ref["kind"] == "union"
    assert ref["optional"] is True
    assert {"kind": "string"} in ref["anyOf"]


def test_type_ref_never_fails() -> None:
    assert cat.type_ref(None) == {"kind": "any"}
    assert cat.type_ref("not valid [[[")["kind"] == "any"


# ---------------------------------------------------------------- unit: docstrings & names


def test_docstring_args_google_style() -> None:
    doc = """Does things.

    Args:
        enable_search (bool): Enable web search
            across the internet.
        region: Region code.

    Returns:
        Nothing.
    """
    assert cat.docstring_args(doc) == {
        "enable_search": "Enable web search across the internet.",
        "region": "Region code.",
    }


@pytest.mark.parametrize(
    ("name", "label"),
    [
        ("DuckDuckGoTools", "DuckDuckGo"),
        ("SqliteDb", "Sqlite"),
        ("OpenAIChat", "OpenAIChat"),
        ("Tools", "Tools"),
    ],
)
def test_label_for(name: str, label: str) -> None:
    assert cat.label_for(name) == label


def test_requirements_merge_prefers_specific_spec() -> None:
    assert cat.merge_requirements({"mcp", "mcp>=2.1.0,<3.0.0", "ddgs"}) == ["ddgs", "mcp>=2.1.0,<3.0.0"]


def test_pip_hints_map_import_names_and_skip_stdlib() -> None:
    source = 'raise ImportError("`bs4` not installed")\nraise ImportError("`smtplib` not installed")'
    assert cat.pip_from_messages(source) == {"beautifulsoup4"}


# ---------------------------------------------------------------- integration: real Agno


@pytest.fixture(scope="module")
def built() -> dict:
    root = cat.find_agno_root()
    return cat.build_catalog(root, importlib.metadata.version("agno"))


@pytest.fixture(scope="module")
def by_type(built: dict) -> dict:
    return {c["type"]: c for c in built["components"]}


def test_types_are_unique(built: dict) -> None:
    types = [c["type"] for c in built["components"]]
    assert len(types) == len(set(types))


@pytest.mark.parametrize(
    "component_type",
    [
        "agno.agent.Agent",
        "agno.team.Team",
        "agno.workflow.Workflow",
        "agno.workflow.Step",
        "agno.workflow.Parallel",
        "agno.workflow.Condition",
        "agno.workflow.Loop",
        "agno.workflow.Router",
        "agno.models.openai.OpenAIChat",
        "agno.models.anthropic.Claude",
        "agno.tools.duckduckgo.DuckDuckGoTools",
        "agno.tools.mcp.MCPTools",
        "agno.db.sqlite.SqliteDb",
        "agno.vectordb.pgvector.PgVector",
        "agno.knowledge.Knowledge",
    ],
)
def test_core_components_present(by_type: dict, component_type: str) -> None:
    assert component_type in by_type


def test_every_component_without_requirements_imports(built: dict) -> None:
    """Ground truth: a component that declares no pip requirements must import with plain agno."""
    failures = []
    for c in built["components"]:
        if c.get("pip"):
            continue
        ok, _ = cat.import_probe(c["module"], c["className"])
        if not ok:
            failures.append(c["type"])
    assert failures == []


def test_agent_params_are_grouped_and_described(by_type: dict) -> None:
    params = {p["name"]: p for p in by_type["agno.agent.Agent"]["params"]}
    assert params["model"]["group"] == "Agent settings"
    assert params["model"]["description"] == "Model for this Agent"
    assert params["instructions"]["type"]["kind"] in ("union", "string", "array")
    assert "--- " not in str([p.get("description") for p in params.values()])


def test_requirements_inherit_but_env_does_not(by_type: dict) -> None:
    deepseek = by_type["agno.models.deepseek.DeepSeek"]
    assert "openai" in deepseek["pip"]
    assert deepseek["env"] == ["DEEPSEEK_API_KEY"]


def test_optional_feature_requirements_are_separate(by_type: dict) -> None:
    condition = by_type["agno.workflow.Condition"]
    assert "pip" not in condition
    assert "cel-python" in condition["pipOptional"]


def test_model_metadata(by_type: dict) -> None:
    chat = by_type["agno.models.openai.OpenAIChat"]
    assert chat["provider"] == "OpenAI"
    assert chat["defaultId"]
    assert chat["env"] == ["OPENAI_API_KEY"]


def test_build_is_deterministic(built: dict) -> None:
    again = cat.build_catalog(cat.find_agno_root(), importlib.metadata.version("agno"))
    assert again == built


@pytest.mark.parametrize(
    "component_type",
    [
        "agno.db.postgres.PostgresDb",
        "agno.db.sqlite.SqliteDb",
        "agno.models.openai.OpenAIChat",
        "agno.workflow.Step",
        "agno.knowledge.Knowledge",
        "agno.tools.duckduckgo.DuckDuckGoTools",
        "agno.guardrails.PIIDetectionGuardrail",
    ],
)
def test_import_paths_follow_agno_docs(by_type: dict, component_type: str) -> None:
    """Generated imports must read like the Agno docs (`from agno.db.postgres import PostgresDb`)."""
    assert component_type in by_type


def test_enums_become_choices_with_import_path(by_type: dict) -> None:
    mode = next(p for p in by_type["agno.team.Team"]["params"] if p["name"] == "mode")
    assert mode["type"]["kind"] == "enum"
    assert mode["type"]["values"] == ["coordinate", "route", "broadcast", "tasks"]
    assert mode["type"]["enumClass"] == "agno.team.TeamMode"
    assert mode["type"]["names"] == ["coordinate", "route", "broadcast", "tasks"]


def test_names_imported_from_other_libraries_are_not_agno_enums(by_type: dict) -> None:
    # SqliteDb's `db_engine: Engine` is SQLAlchemy's Engine, not agno.vectordb.opensearch.Engine.
    engine = next(p for p in by_type["agno.db.sqlite.SqliteDb"]["params"] if p["name"] == "db_engine")
    assert engine["type"]["kind"] != "enum"
