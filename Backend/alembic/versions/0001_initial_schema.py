"""Initial schema for all 11 SkillSwap entities.

Revision ID: 0001_initial_schema
Revises:
Create Date: 2026-12-19 11:30:00
"""

from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa


revision: str = "0001_initial_schema"
down_revision: Union[str, Sequence[str], None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

pk_bigint = sa.BigInteger().with_variant(sa.Integer(), "sqlite")


def upgrade() -> None:
    op.create_table(
        "USER",
        sa.Column("user_id", pk_bigint, autoincrement=True, nullable=False),
        sa.Column("name", sa.String(length=100), nullable=False),
        sa.Column("email", sa.String(length=255), nullable=False),
        sa.Column("password_hash", sa.String(length=255), nullable=False),
        sa.Column("phone", sa.String(length=20), nullable=True),
        sa.Column("bio", sa.Text(), nullable=True),
        sa.Column("location", sa.String(length=150), nullable=True),
        sa.Column("role", sa.Enum("USER", "ADMIN", name="user_role_enum"), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.PrimaryKeyConstraint("user_id"),
        sa.UniqueConstraint("email"),
    )
    op.create_index("ix_USER_email", "USER", ["email"], unique=True)
    op.create_index("ix_USER_location", "USER", ["location"], unique=False)

    op.create_table(
        "SKILL",
        sa.Column("skill_id", pk_bigint, autoincrement=True, nullable=False),
        sa.Column("skill_name", sa.String(length=100), nullable=False),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("category", sa.String(length=100), nullable=True),
        sa.PrimaryKeyConstraint("skill_id"),
        sa.UniqueConstraint("skill_name"),
    )
    op.create_index("ix_SKILL_skill_name", "SKILL", ["skill_name"], unique=True)
    op.create_index("ix_SKILL_category", "SKILL", ["category"], unique=False)

    op.create_table(
        "BADGE",
        sa.Column("badge_id", pk_bigint, autoincrement=True, nullable=False),
        sa.Column("badge_name", sa.String(length=100), nullable=False),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("points", sa.Integer(), nullable=False),
        sa.CheckConstraint("points >= 0", name="ck_badge_nonnegative_points"),
        sa.PrimaryKeyConstraint("badge_id"),
        sa.UniqueConstraint("badge_name"),
    )
    op.create_index("ix_BADGE_badge_name", "BADGE", ["badge_name"], unique=True)

    op.create_table(
        "USER_SKILL",
        sa.Column("user_skill_id", pk_bigint, autoincrement=True, nullable=False),
        sa.Column("user_id", pk_bigint, nullable=False),
        sa.Column("skill_id", pk_bigint, nullable=False),
        sa.Column("skill_type", sa.Enum("TEACHING", "LEARNING", name="skill_type_enum"), nullable=False),
        sa.Column(
            "proficiency_level",
            sa.Enum("BEGINNER", "INTERMEDIATE", "ADVANCED", "EXPERT", name="proficiency_level_enum"),
            nullable=False,
        ),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["skill_id"], ["SKILL.skill_id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["user_id"], ["USER.user_id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("user_skill_id"),
        sa.UniqueConstraint("user_id", "skill_id", "skill_type", name="uq_user_skill_type"),
    )
    op.create_index("ix_USER_SKILL_user_id", "USER_SKILL", ["user_id"], unique=False)
    op.create_index("ix_USER_SKILL_skill_id", "USER_SKILL", ["skill_id"], unique=False)
    op.create_index(
        "ix_user_skill_lookup",
        "USER_SKILL",
        ["skill_id", "skill_type", "proficiency_level"],
        unique=False,
    )

    op.create_table(
        "USER_AVAILABILITY",
        sa.Column("availability_id", pk_bigint, autoincrement=True, nullable=False),
        sa.Column("user_id", pk_bigint, nullable=False),
        sa.Column(
            "day_of_week",
            sa.Enum(
                "MONDAY",
                "TUESDAY",
                "WEDNESDAY",
                "THURSDAY",
                "FRIDAY",
                "SATURDAY",
                "SUNDAY",
                name="day_of_week_enum",
            ),
            nullable=False,
        ),
        sa.Column("start_time", sa.Time(), nullable=False),
        sa.Column("end_time", sa.Time(), nullable=False),
        sa.Column("timezone", sa.String(length=64), nullable=False),
        sa.CheckConstraint("end_time > start_time", name="ck_availability_time_order"),
        sa.ForeignKeyConstraint(["user_id"], ["USER.user_id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("availability_id"),
    )
    op.create_index("ix_USER_AVAILABILITY_user_id", "USER_AVAILABILITY", ["user_id"], unique=False)
    op.create_index("ix_user_availability_user_day", "USER_AVAILABILITY", ["user_id", "day_of_week"], unique=False)

    op.create_table(
        "LEARNING_REQUEST",
        sa.Column("request_id", pk_bigint, autoincrement=True, nullable=False),
        sa.Column("learner_id", pk_bigint, nullable=False),
        sa.Column("teacher_id", pk_bigint, nullable=False),
        sa.Column("skill_id", pk_bigint, nullable=False),
        sa.Column("offered_skill_id", pk_bigint, nullable=True),
        sa.Column("request_message", sa.Text(), nullable=True),
        sa.Column(
            "request_status",
            sa.Enum("PENDING", "ACCEPTED", "REJECTED", "CANCELLED", "COMPLETED", name="request_status_enum"),
            nullable=False,
        ),
        sa.Column("request_type", sa.Enum("SWAP", "PAID", name="request_type_enum"), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint("learner_id <> teacher_id", name="ck_request_distinct_users"),
        sa.ForeignKeyConstraint(["learner_id"], ["USER.user_id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["offered_skill_id"], ["SKILL.skill_id"], ondelete="RESTRICT"),
        sa.ForeignKeyConstraint(["skill_id"], ["SKILL.skill_id"], ondelete="RESTRICT"),
        sa.ForeignKeyConstraint(["teacher_id"], ["USER.user_id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("request_id"),
    )
    op.create_index("ix_LEARNING_REQUEST_learner_id", "LEARNING_REQUEST", ["learner_id"], unique=False)
    op.create_index("ix_LEARNING_REQUEST_teacher_id", "LEARNING_REQUEST", ["teacher_id"], unique=False)
    op.create_index("ix_LEARNING_REQUEST_skill_id", "LEARNING_REQUEST", ["skill_id"], unique=False)
    op.create_index("ix_LEARNING_REQUEST_offered_skill_id", "LEARNING_REQUEST", ["offered_skill_id"], unique=False)
    op.create_index("ix_LEARNING_REQUEST_request_status", "LEARNING_REQUEST", ["request_status"], unique=False)
    op.create_index("ix_LEARNING_REQUEST_request_type", "LEARNING_REQUEST", ["request_type"], unique=False)
    op.create_index(
        "ix_learning_request_participants",
        "LEARNING_REQUEST",
        ["learner_id", "teacher_id", "request_status"],
        unique=False,
    )

    op.create_table(
        "LEARNING_SESSION",
        sa.Column("session_id", pk_bigint, autoincrement=True, nullable=False),
        sa.Column("request_id", pk_bigint, nullable=False),
        sa.Column("session_skill_id", pk_bigint, nullable=False),
        sa.Column("teacher_id", pk_bigint, nullable=False),
        sa.Column("learner_id", pk_bigint, nullable=False),
        sa.Column("session_date", sa.Date(), nullable=False),
        sa.Column("start_time", sa.Time(), nullable=False),
        sa.Column("end_time", sa.Time(), nullable=False),
        sa.Column(
            "session_status",
            sa.Enum("SCHEDULED", "COMPLETED", "CANCELLED", "NO_SHOW", name="session_status_enum"),
            nullable=False,
        ),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint("end_time > start_time", name="ck_session_time_order"),
        sa.CheckConstraint("teacher_id <> learner_id", name="ck_session_distinct_users"),
        sa.ForeignKeyConstraint(["learner_id"], ["USER.user_id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["request_id"], ["LEARNING_REQUEST.request_id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["session_skill_id"], ["SKILL.skill_id"], ondelete="RESTRICT"),
        sa.ForeignKeyConstraint(["teacher_id"], ["USER.user_id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("session_id"),
    )
    op.create_index("ix_LEARNING_SESSION_request_id", "LEARNING_SESSION", ["request_id"], unique=False)
    op.create_index("ix_LEARNING_SESSION_session_skill_id", "LEARNING_SESSION", ["session_skill_id"], unique=False)
    op.create_index("ix_LEARNING_SESSION_teacher_id", "LEARNING_SESSION", ["teacher_id"], unique=False)
    op.create_index("ix_LEARNING_SESSION_learner_id", "LEARNING_SESSION", ["learner_id"], unique=False)
    op.create_index(
        "ix_learning_session_schedule",
        "LEARNING_SESSION",
        ["session_date", "session_status"],
        unique=False,
    )

    op.create_table(
        "PAYMENT",
        sa.Column("payment_id", pk_bigint, autoincrement=True, nullable=False),
        sa.Column("request_id", pk_bigint, nullable=False),
        sa.Column("payer_id", pk_bigint, nullable=False),
        sa.Column("payee_id", pk_bigint, nullable=False),
        sa.Column("amount", sa.Numeric(precision=10, scale=2), nullable=False),
        sa.Column("currency", sa.CHAR(length=3), nullable=False),
        sa.Column("gateway_name", sa.String(length=50), nullable=True),
        sa.Column("transaction_reference", sa.String(length=255), nullable=True),
        sa.Column(
            "payment_status",
            sa.Enum("PENDING", "SUCCESS", "FAILED", "REFUNDED", "CANCELLED", name="payment_status_enum"),
            nullable=False,
        ),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("paid_at", sa.DateTime(timezone=True), nullable=True),
        sa.CheckConstraint("amount > 0", name="ck_payment_positive_amount"),
        sa.ForeignKeyConstraint(["payee_id"], ["USER.user_id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["payer_id"], ["USER.user_id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["request_id"], ["LEARNING_REQUEST.request_id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("payment_id"),
        sa.UniqueConstraint("transaction_reference"),
    )
    op.create_index("ix_PAYMENT_request_id", "PAYMENT", ["request_id"], unique=False)
    op.create_index("ix_PAYMENT_payer_id", "PAYMENT", ["payer_id"], unique=False)
    op.create_index("ix_PAYMENT_payee_id", "PAYMENT", ["payee_id"], unique=False)
    op.create_index("ix_PAYMENT_payment_status", "PAYMENT", ["payment_status"], unique=False)
    op.create_index("ix_payment_request_status", "PAYMENT", ["request_id", "payment_status"], unique=False)

    op.create_table(
        "MESSAGE",
        sa.Column("message_id", pk_bigint, autoincrement=True, nullable=False),
        sa.Column("sender_id", pk_bigint, nullable=False),
        sa.Column("receiver_id", pk_bigint, nullable=False),
        sa.Column("request_id", pk_bigint, nullable=True),
        sa.Column("message_content", sa.Text(), nullable=False),
        sa.Column("sent_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("is_read", sa.Boolean(), nullable=False),
        sa.CheckConstraint("sender_id <> receiver_id", name="ck_message_distinct_users"),
        sa.ForeignKeyConstraint(["receiver_id"], ["USER.user_id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["request_id"], ["LEARNING_REQUEST.request_id"], ondelete="SET NULL"),
        sa.ForeignKeyConstraint(["sender_id"], ["USER.user_id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("message_id"),
    )
    op.create_index("ix_MESSAGE_sender_id", "MESSAGE", ["sender_id"], unique=False)
    op.create_index("ix_MESSAGE_receiver_id", "MESSAGE", ["receiver_id"], unique=False)
    op.create_index("ix_MESSAGE_request_id", "MESSAGE", ["request_id"], unique=False)
    op.create_index(
        "ix_message_conversation",
        "MESSAGE",
        ["sender_id", "receiver_id", "sent_at"],
        unique=False,
    )

    op.create_table(
        "REVIEW",
        sa.Column("review_id", pk_bigint, autoincrement=True, nullable=False),
        sa.Column("session_id", pk_bigint, nullable=False),
        sa.Column("reviewer_id", pk_bigint, nullable=False),
        sa.Column("reviewee_id", pk_bigint, nullable=False),
        sa.Column("rating", sa.SmallInteger(), nullable=False),
        sa.Column("comment", sa.Text(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint("rating >= 1 AND rating <= 5", name="ck_review_rating_range"),
        sa.CheckConstraint("reviewer_id <> reviewee_id", name="ck_review_distinct_users"),
        sa.ForeignKeyConstraint(["reviewee_id"], ["USER.user_id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["reviewer_id"], ["USER.user_id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["session_id"], ["LEARNING_SESSION.session_id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("review_id"),
        sa.UniqueConstraint("session_id", "reviewer_id", name="uq_review_session_reviewer"),
    )
    op.create_index("ix_REVIEW_session_id", "REVIEW", ["session_id"], unique=False)
    op.create_index("ix_REVIEW_reviewer_id", "REVIEW", ["reviewer_id"], unique=False)
    op.create_index("ix_REVIEW_reviewee_id", "REVIEW", ["reviewee_id"], unique=False)

    op.create_table(
        "USER_BADGE",
        sa.Column("user_badge_id", pk_bigint, autoincrement=True, nullable=False),
        sa.Column("user_id", pk_bigint, nullable=False),
        sa.Column("badge_id", pk_bigint, nullable=False),
        sa.Column("awarded_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["badge_id"], ["BADGE.badge_id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["user_id"], ["USER.user_id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("user_badge_id"),
        sa.UniqueConstraint("user_id", "badge_id", name="uq_user_badge"),
    )
    op.create_index("ix_USER_BADGE_user_id", "USER_BADGE", ["user_id"], unique=False)
    op.create_index("ix_USER_BADGE_badge_id", "USER_BADGE", ["badge_id"], unique=False)


def downgrade() -> None:
    op.drop_table("USER_BADGE")
    op.drop_table("REVIEW")
    op.drop_table("MESSAGE")
    op.drop_table("PAYMENT")
    op.drop_table("LEARNING_SESSION")
    op.drop_table("LEARNING_REQUEST")
    op.drop_table("USER_AVAILABILITY")
    op.drop_table("USER_SKILL")
    op.drop_table("BADGE")
    op.drop_table("SKILL")
    op.drop_table("USER")
