"""Add course planning, session mode/meeting/expiration, and payment session_id fields.

Revision ID: 0002_booking_and_session_fields
Revises: 0001_initial_schema
Create Date: 2026-12-19 13:25:00
"""

from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa


revision: str = "0002_booking_and_session_fields"
down_revision: Union[str, Sequence[str], None] = "0001_initial_schema"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

pk_bigint = sa.BigInteger().with_variant(sa.Integer(), "sqlite")


def upgrade() -> None:
    with op.batch_alter_table("LEARNING_REQUEST") as batch_op:
        batch_op.add_column(sa.Column("planned_duration_weeks", sa.Integer(), nullable=True))
        batch_op.add_column(sa.Column("planned_sessions_per_week", sa.Integer(), nullable=True))
        batch_op.alter_column(
            "request_status",
            type_=sa.Enum(
                "PENDING",
                "ACCEPTED",
                "REJECTED",
                "CANCELLED",
                "COMPLETED",
                "EXPIRED",
                name="request_status_enum",
            ),
            existing_nullable=False,
        )

    with op.batch_alter_table("LEARNING_SESSION") as batch_op:
        batch_op.add_column(
            sa.Column(
                "session_mode",
                sa.Enum("ONLINE", "OFFLINE", name="session_mode_enum"),
                nullable=False,
                server_default="ONLINE",
            )
        )
        batch_op.add_column(sa.Column("meeting_link", sa.String(length=500), nullable=True))
        batch_op.add_column(sa.Column("meeting_location", sa.String(length=255), nullable=True))
        batch_op.add_column(
            sa.Column("timezone", sa.String(length=64), nullable=False, server_default="UTC")
        )
        batch_op.add_column(
            sa.Column("confirmation_expires_at", sa.DateTime(timezone=True), nullable=True)
        )
        batch_op.alter_column(
            "session_status",
            type_=sa.Enum(
                "PENDING_CONFIRMATION",
                "PENDING_PAYMENT",
                "SCHEDULED",
                "IN_PROGRESS",
                "COMPLETED",
                "CANCELLED",
                "NO_SHOW",
                "EXPIRED",
                name="session_status_enum",
            ),
            existing_nullable=False,
        )

    with op.batch_alter_table("PAYMENT") as batch_op:
        batch_op.add_column(sa.Column("session_id", pk_bigint, nullable=True))
        batch_op.create_foreign_key(
            "fk_payment_session_id",
            "LEARNING_SESSION",
            ["session_id"],
            ["session_id"],
            ondelete="SET NULL",
        )
        batch_op.create_index("ix_PAYMENT_session_id", ["session_id"], unique=False)


def downgrade() -> None:
    with op.batch_alter_table("PAYMENT") as batch_op:
        batch_op.drop_index("ix_PAYMENT_session_id")
        batch_op.drop_constraint("fk_payment_session_id", type_="foreignkey")
        batch_op.drop_column("session_id")

    with op.batch_alter_table("LEARNING_SESSION") as batch_op:
        batch_op.drop_column("confirmation_expires_at")
        batch_op.drop_column("timezone")
        batch_op.drop_column("meeting_location")
        batch_op.drop_column("meeting_link")
        batch_op.drop_column("session_mode")

    with op.batch_alter_table("LEARNING_REQUEST") as batch_op:
        batch_op.drop_column("planned_sessions_per_week")
        batch_op.drop_column("planned_duration_weeks")
