"""page_views: where a visit came from (the other site's host, and utm_* tags).

Why: `referer` cannot answer "did the videos bring anyone to the site?". The
page view is sent by a server action, so the Referer header is our own page,
never YouTube or Instagram. The browser still knows the other site
(`document.referrer`), and a link we tag (`?utm_source=instagram&utm_medium=bio`)
carries its own label, so `<PageTracker />` now sends both on the first page of a
visit and these columns keep them.

Only the host is kept (`l.instagram.com`, `www.youtube.com`), not the full
address: the path or query of another site's URL can hold search words or IDs,
and a host is all the question needs (UU PDP data minimisation, as for the IP).

NULL on every later page of the visit and on visits typed in directly.
Adding nullable columns without a default changes only the catalogue, so this
does not rewrite or lock the table for long.

Revision ID: b7d2e4f6a8c0
Revises: a3f9c2e8b5d1
Create Date: 2026-12-12 16:00:00.000000+00:00
"""

from __future__ import annotations

import sqlalchemy as sa

from alembic import op

revision = "b7d2e4f6a8c0"
down_revision = "a3f9c2e8b5d1"
branch_labels = None
depends_on = None

COLUMNS = ("entry_referrer", "utm_source", "utm_medium", "utm_campaign")


def upgrade() -> None:
    op.add_column("page_views", sa.Column("entry_referrer", sa.String(255), nullable=True))
    op.add_column("page_views", sa.Column("utm_source", sa.String(100), nullable=True))
    op.add_column("page_views", sa.Column("utm_medium", sa.String(100), nullable=True))
    op.add_column("page_views", sa.Column("utm_campaign", sa.String(100), nullable=True))


def downgrade() -> None:
    for name in reversed(COLUMNS):
        op.drop_column("page_views", name)
