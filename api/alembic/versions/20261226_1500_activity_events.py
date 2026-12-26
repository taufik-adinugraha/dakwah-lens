"""activity_events: what visitors do on a page, besides opening it

Owner 2026-12-26: "about web tracker, we can track all activities right? it's
important for analysis". page_views counts openings only. One row here is one
action: a link pressed, a video started or watched to the end, a download, a
copy or share, a kitab search that found nothing, the seconds a page was read,
and in the atlas a story, an event, a walk or the sound.

What may be stored is the whitelist in web/src/lib/activity.ts. No user id, no
IP, no user agent, never a word somebody typed or the text they copied. Bots
and the site's own admins are not stored at all. The rows start on the date in
that file: the privacy page promises two weeks' notice.

Revision ID: c8e3f5a7b9d1
Revises: b7d2e4f6a8c0
Create Date: 2026-12-26 15:00:00.000000+00:00
"""
from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "c8e3f5a7b9d1"
down_revision: str | None = "b7d2e4f6a8c0"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "activity_events",
        sa.Column("id", sa.BigInteger(), sa.Identity(always=True), primary_key=True),
        sa.Column(
            "occurred_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.text("now()")
        ),
        sa.Column("event", sa.String(24), nullable=False),
        sa.Column("target", sa.String(220)),
        sa.Column("path", sa.String(220), nullable=False),
        sa.Column("locale", sa.String(8)),
        sa.Column("session_id", sa.String(64)),
        sa.Column("seconds", sa.SmallInteger()),
    )
    op.create_index("ix_activity_events_occurred_at", "activity_events", ["occurred_at"])


def downgrade() -> None:
    op.drop_table("activity_events")
