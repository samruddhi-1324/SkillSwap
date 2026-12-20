"""Add planned_sessions_count to LEARNING_REQUEST and skill badge fields to BADGE/USER_BADGE.

Revision ID: 0003_sessions_count_and_badge_skill
Revises: 0002_booking_and_session_fields
Create Date: 2026-12-19 21:20:00
"""

from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa


revision: str = "0003_sessions_count_and_badge_skill"
down_revision: Union[str, Sequence[str], None] = "0002_booking_and_session_fields"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

pk_bigint = sa.BigInteger().with_variant(sa.Integer(), "sqlite")


def upgrade() -> None:
    with op.batch_alter_table("LEARNING_REQUEST") as batch_op:
        batch_op.add_column(sa.Column("planned_sessions_count", sa.Integer(), nullable=True))

    with op.batch_alter_table("BADGE") as batch_op:
        batch_op.add_column(sa.Column("skill_id", pk_bigint, nullable=True))
        batch_op.add_column(
            sa.Column(
                "badge_level",
                sa.Enum("BRONZE", "SILVER", "GOLD", name="badge_level_enum"),
                nullable=True,
            )
        )
        batch_op.create_foreign_key(
            "fk_badge_skill_id",
            "SKILL",
            ["skill_id"],
            ["skill_id"],
            ondelete="SET NULL",
        )
        batch_op.create_index("ix_BADGE_skill_id", ["skill_id"], unique=False)

    with op.batch_alter_table("USER_BADGE") as batch_op:
        batch_op.add_column(
            sa.Column(
                "achieved_proficiency",
                sa.Enum("BEGINNER", "INTERMEDIATE", "ADVANCED", "EXPERT", name="achieved_proficiency_enum"),
                nullable=True,
            )
        )


def downgrade() -> None:
    with op.batch_alter_table("USER_BADGE") as batch_op:
        batch_op.drop_column("achieved_proficiency")

    with op.batch_alter_table("BADGE") as batch_op:
        batch_op.drop_index("ix_BADGE_skill_id")
        batch_op.drop_constraint("fk_badge_skill_id", type_="foreignkey")
        batch_op.drop_column("badge_level")
        batch_op.drop_column("skill_id")

    with op.batch_alter_table("LEARNING_REQUEST") as batch_op:
        batch_op.drop_column("planned_sessions_count")
