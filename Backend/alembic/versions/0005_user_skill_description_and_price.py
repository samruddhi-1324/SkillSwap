"""Add description and price columns to USER_SKILL.

Revision ID: 0005_user_skill_desc_price
Revises: 0004_normalize_skill_categories
Create Date: 2026-12-19 23:46:00
"""

from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa


revision: str = "0005_user_skill_desc_price"
down_revision: Union[str, Sequence[str], None] = "0004_normalize_skill_categories"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("USER_SKILL", sa.Column("description", sa.Text(), nullable=True))
    op.add_column("USER_SKILL", sa.Column("price", sa.Numeric(10, 2), nullable=True))


def downgrade() -> None:
    with op.batch_alter_table("USER_SKILL") as batch_op:
        batch_op.drop_column("price")
        batch_op.drop_column("description")
