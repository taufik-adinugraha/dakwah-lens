"""mahasiswa_subscribers.confirmed_at: the SQL the migration renders and the model agree.

An address typed under a comment gets no mail before it confirmed itself
(web/src/lib/room-subscription.ts). No database in the test run, so this checks
the rendered SQL (offline, `--sql`) and the model.
"""

from __future__ import annotations

import io
from pathlib import Path

from alembic.config import Config
from alembic.script import ScriptDirectory

from alembic import command
from api.models.admin import MahasiswaSubscriber

ALEMBIC = Path(__file__).resolve().parents[1] / "alembic"
PREVIOUS = "c8e3f5a7b9d1"
REVISION = "d4f7a1c9e2b6"
COLUMNS = ["confirmed_at", "confirm_sent_at"]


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


def test_old_rows_stay_unconfirmed():
    sql = _sql(PREVIOUS, REVISION)
    for column in COLUMNS:
        assert f"ADD COLUMN IF NOT EXISTS {column} TIMESTAMPTZ" in sql
        assert MahasiswaSubscriber.__table__.c[column].nullable
    assert "DEFAULT" not in sql.upper()
    assert "UPDATE mahasiswa_subscribers" not in sql


def test_sent_mails_lose_their_subject_and_nothing_else():
    sql = _sql(PREVIOUS, REVISION)
    assert "UPDATE usage_events SET meta = meta - 'subject' WHERE provider = 'resend'" in sql
    assert "DELETE" not in sql.upper()


def test_downgrade_drops_every_column_it_added():
    sql = _sql(REVISION, PREVIOUS, down=True)
    for column in COLUMNS:
        assert f"DROP COLUMN IF EXISTS {column}" in sql
