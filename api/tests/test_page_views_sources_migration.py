"""The page_views sources + bots migration: the SQL it renders and the model agree.

Operator 2026-12-11: "i need this data: Where visitors come from". No database
in the test run, so this checks the rendered SQL (offline, `--sql`) and the
model. That the backfill pattern equals the web's bot list is checked from the
web side (web/src/lib/bot-agent.test.ts).
"""

from __future__ import annotations

import io
from pathlib import Path

from alembic.config import Config
from alembic.script import ScriptDirectory

from alembic import command
from api.models import PageView

ALEMBIC = Path(__file__).resolve().parents[1] / "alembic"
PREVIOUS = "a3f9c2e8b5d1"
REVISION = "b7d2e4f6a8c0"
COLUMNS = ["ref_host", "utm_source", "utm_medium", "utm_campaign", "source", "is_bot"]


def _config() -> Config:
    cfg = Config()
    cfg.set_main_option("script_location", str(ALEMBIC))
    return cfg


def _sql(start: str, end: str, *, down: bool = False) -> str:
    cfg = _config()
    cfg.output_buffer = io.StringIO()
    (command.downgrade if down else command.upgrade)(cfg, f"{start}:{end}", sql=True)
    return cfg.output_buffer.getvalue()


def test_the_revision_follows_the_previous_head_and_history_has_one_head():
    script = ScriptDirectory.from_config(_config())
    assert script.get_revision(REVISION).down_revision == PREVIOUS
    assert len(script.get_heads()) == 1, "two migrations branch from the same parent"


def test_upgrade_adds_nullable_source_columns_and_a_not_null_bot_flag():
    sql = _sql(PREVIOUS, REVISION)
    for column in ["ref_host", "utm_source", "utm_medium", "utm_campaign", "source"]:
        assert f"ADD COLUMN IF NOT EXISTS {column} VARCHAR(" in sql
    assert "ADD COLUMN IF NOT EXISTS is_bot BOOLEAN NOT NULL DEFAULT false" in sql


def test_upgrade_backfills_the_bot_flag_in_one_update():
    sql = _sql(PREVIOUS, REVISION)
    assert sql.count("UPDATE page_views SET is_bot = true") == 1
    assert "user_agent IS NULL" in sql
    assert "user_agent ~* 'bot|crawl|spider|slurp|headless|compatible;|" in sql


def test_downgrade_drops_every_column_it_added():
    sql = _sql(REVISION, PREVIOUS, down=True)
    for column in COLUMNS:
        assert f"DROP COLUMN IF EXISTS {column}" in sql


def test_the_model_has_the_columns():
    columns = PageView.__table__.columns
    for column in COLUMNS:
        assert column in columns, column
    assert columns["is_bot"].nullable is False
    assert all(columns[c].nullable for c in COLUMNS if c != "is_bot")
