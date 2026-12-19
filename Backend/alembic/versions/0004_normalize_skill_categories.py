"""Normalize legacy skill categories to canonical SkillSwap categories.

Revision ID: 0004_normalize_skill_categories
Revises: 0003_sessions_count_and_badge_skill
Create Date: 2026-12-19 22:02:00
"""

from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa


revision: str = "0004_normalize_skill_categories"
down_revision: Union[str, Sequence[str], None] = "0003_sessions_count_and_badge_skill"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


_CATEGORY_MAP = {
    "Programming": "Software Engineering",
    "Design": "Design & UI/UX",
    "Media": "Photography & Video",
}


def upgrade() -> None:
    conn = op.get_bind()
    for old_cat, new_cat in _CATEGORY_MAP.items():
        conn.execute(
            sa.text('UPDATE "SKILL" SET category = :new_cat WHERE category = :old_cat'),
            {"new_cat": new_cat, "old_cat": old_cat},
        )


def downgrade() -> None:
    conn = op.get_bind()
    for old_cat, new_cat in _CATEGORY_MAP.items():
        conn.execute(
            sa.text('UPDATE "SKILL" SET category = :old_cat WHERE category = :new_cat'),
            {"new_cat": new_cat, "old_cat": old_cat},
        )
