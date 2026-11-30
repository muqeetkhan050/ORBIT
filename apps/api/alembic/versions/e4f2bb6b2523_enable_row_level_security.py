"""enable row level security

Revision ID: e4f2bb6b2523
Revises: 497832244c33
Create Date: 2026-12-01 01:33:02.108368

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'e4f2bb6b2523'
down_revision: Union[str, Sequence[str], None] = '497832244c33'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None



TABLES = [
    "integrations",
    "tasks",
    "alembic_version",
    # created by LangGraph's checkpointer (agent chat memory)
    "checkpoints",
    "checkpoint_blobs",
    "checkpoint_writes",
    "checkpoint_migrations",
]




def upgrade() -> None:
    """Upgrade schema."""
    for table in TABLES:
        op.execute(f"ALTER TABLE IF EXISTS public.{table} ENABLE ROW LEVEL SECURITY")


def downgrade() -> None:
    """Downgrade schema."""
    for table in TABLES:
        op.execute(f"ALTER TABLE IF EXISTS public.{table} DISABLE ROW LEVEL SECURITY")
