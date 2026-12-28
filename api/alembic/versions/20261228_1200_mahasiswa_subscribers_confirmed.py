"""mahasiswa_subscribers: an address confirms itself before we mail it

"Kabari saya kalau admin balas" takes any address somebody types under a
comment, so a stranger could sign up somebody else. From now on the address
first gets one mail with a button, and only after that press does it get the
room's mails (web/src/lib/room-subscription.ts).

  confirmed_at      when the button in our mail was pressed. NULL = not yet.
  confirm_sent_at   when that mail was last sent.

Old rows keep NULL in both: nobody ever confirmed them. They get no mail, and
the daily clean-up (web/src/lib/housekeeping.ts) deletes them like every
address that stays unconfirmed for a week, except those marked unsubscribed.

Two nullable columns without a default: no table rewrite, and the web version
from before this migration keeps working while the new one is rolled out.

The same step takes the subject out of the records of sent mails
(usage_events.meta): on a contact message that is the visitor's own text, and
the privacy page says that nothing visitors write is in that table. The web app
stopped writing it with this release. Not brought back by a downgrade.

Revision ID: d4f7a1c9e2b6
Revises: c8e3f5a7b9d1
Create Date: 2026-12-28 12:00:00.000000+00:00
"""
from collections.abc import Sequence

from alembic import op

revision: str = "d4f7a1c9e2b6"
down_revision: str | None = "c8e3f5a7b9d1"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.execute(
        "ALTER TABLE mahasiswa_subscribers "
        "ADD COLUMN IF NOT EXISTS confirmed_at TIMESTAMPTZ, "
        "ADD COLUMN IF NOT EXISTS confirm_sent_at TIMESTAMPTZ"
    )
    op.execute(
        "UPDATE usage_events SET meta = meta - 'subject' "
        "WHERE provider = 'resend' AND meta IS NOT NULL"
    )


def downgrade() -> None:
    op.execute(
        "ALTER TABLE mahasiswa_subscribers "
        "DROP COLUMN IF EXISTS confirm_sent_at, "
        "DROP COLUMN IF EXISTS confirmed_at"
    )
