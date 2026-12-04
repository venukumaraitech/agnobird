"""Generated projects are correct Python and real Agno (docs/DECISIONS.md, D9).

The golden projects are written by packages/catalog/test/codegen.test.ts. Here we check:
- `ruff format --check`: the TypeScript printer's output is exactly Ruff's formatting.
- `ruff check` (pyflakes, pycodestyle, isort): no unused imports, undefined names, bad order.
- Each project installs from its own generated pyproject.toml into a fresh venv, and its
  `app.py` imports: every agent, team and workflow constructs and AgentOS builds its app.
"""

from __future__ import annotations

import json
import os
import shutil
import subprocess
import sys
from pathlib import Path

import pytest

GOLDEN = Path(__file__).resolve().parents[2] / "packages" / "catalog" / "test" / "golden"
PROJECTS = sorted(p for p in GOLDEN.iterdir() if p.is_dir()) if GOLDEN.exists() else []
IDS = [p.name for p in PROJECTS]


def ruff(*args: str, cwd: Path) -> subprocess.CompletedProcess[str]:
    return subprocess.run(
        [sys.executable, "-m", "ruff", *args],
        cwd=cwd,
        capture_output=True,
        text=True,
        check=False,
    )


def test_golden_projects_exist() -> None:
    assert len(PROJECTS) >= 4, f"run `pnpm --filter @shepherd/catalog test` to create {GOLDEN}"


@pytest.mark.parametrize("project", PROJECTS, ids=IDS)
def test_ruff_format_is_a_no_op(project: Path) -> None:
    result = ruff("format", "--isolated", "--check", "--diff", ".", cwd=project)
    assert result.returncode == 0, result.stdout + result.stderr


@pytest.mark.parametrize("project", PROJECTS, ids=IDS)
def test_ruff_lint_is_clean(project: Path) -> None:
    result = ruff(
        "check",
        "--isolated",
        "--select",
        "E,F,W,I",
        "--config",
        'src = ["src"]',
        ".",
        cwd=project,
    )
    assert result.returncode == 0, result.stdout + result.stderr


CHECK = """
import importlib, json, sys
from agno.agent import Agent
from agno.os import AgentOS
from agno.team import Team
from agno.workflow import Workflow

app = importlib.import_module("app")
assert isinstance(app.agent_os, AgentOS), type(app.agent_os)
module = importlib.import_module(sys.argv[1])
app.agent_os.get_app()
for kind, cls in (("agents", Agent), ("teams", Team), ("workflows", Workflow)):
    for obj in getattr(module, kind):
        assert isinstance(obj, cls), (kind, type(obj))
print(json.dumps({k: [o.name for o in getattr(module, k)] for k in ("agents", "teams", "workflows")}))
"""


@pytest.mark.slow
@pytest.mark.skipif(shutil.which("uv") is None, reason="uv is not installed")
@pytest.mark.parametrize("project", [p for p in PROJECTS if p.name != "blank"], ids=[i for i in IDS if i != "blank"])
def test_runs_with_real_agno(project: Path, tmp_path: Path) -> None:
    work = tmp_path / project.name
    shutil.copytree(project, work)
    env = {**os.environ, "AGNO_TELEMETRY": "false", "OPENAI_API_KEY": "sk-test-not-used"}
    env.pop("VIRTUAL_ENV", None)
    result = subprocess.run(
        ["uv", "run", "--quiet", "python", "-c", CHECK, flow_module(project)],
        cwd=work,
        env=env,
        capture_output=True,
        text=True,
        timeout=900,
        check=False,
    )
    assert result.returncode == 0, result.stdout + result.stderr
    names = json.loads(result.stdout.strip().splitlines()[-1])
    assert any(names.values()), names


def flow_module(project: Path) -> str:
    (path,) = project.glob("src/*/generated/main.py")
    return f"{path.parents[1].name}.generated.main"
