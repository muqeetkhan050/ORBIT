"""encrypt saved tokens

A DATA migration: the table doesn't change, the values inside it do.
Tokens saved before encryption existed are plain text; this encrypts them.
Rows that are already encrypted are skipped, so running it twice is safe.

Revision ID: a7c3e9f1b2d4
Revises: e4f2bb6b2523
Create Date: 2026-12-15 12:00:00

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

from api.crypto import FERNET_PREFIX, decrypt, encrypt


revision: str = 'a7c3e9f1b2d4'
down_revision: Union[str, Sequence[str], None] = 'e4f2bb6b2523'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def _rewrite(convert) -> None:
    """Run `convert` on every saved token and save the result back."""
    db = op.get_bind()
    rows = db.execute(sa.text("SELECT id, access_token, refresh_token FROM integrations")).fetchall()
    for row_id, access, refresh in rows:
        db.execute(
            sa.text("UPDATE integrations SET access_token = :a, refresh_token = :r WHERE id = :id"),
            {"a": convert(access), "r": convert(refresh), "id": row_id},
        )


def upgrade() -> None:
    def to_encrypted(value):
        if value is None or value.startswith(FERNET_PREFIX):
            return value  # nothing saved, or already encrypted
        return encrypt(value)

    _rewrite(to_encrypted)


def downgrade() -> None:
    def to_plain(value):
        if value is None or not value.startswith(FERNET_PREFIX):
            return value
        return decrypt(value)

    _rewrite(to_plain)
