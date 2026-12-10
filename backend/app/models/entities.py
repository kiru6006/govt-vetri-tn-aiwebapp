from datetime import datetime, timezone
from sqlalchemy import (
    Boolean,
    Float,
    ForeignKey,
    Index,
    Integer,
    LargeBinary,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


def utcnow_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


# ── 1. Identity, Anti-Rot Org Graph & Consent ───────────────────────────────


class District(Base):
    __tablename__ = "districts"

    id: Mapped[str] = mapped_column(String(32), primary_key=True)
    code: Mapped[str] = mapped_column(String(16), unique=True, nullable=False)
    name_en: Mapped[str] = mapped_column(String(120), nullable=False)
    name_ta: Mapped[str] = mapped_column(String(120), nullable=False)
    region: Mapped[str] = mapped_column(String(40), nullable=False)
    lat: Mapped[float | None] = mapped_column(Float)
    lng: Mapped[float | None] = mapped_column(Float)


class Department(Base):
    __tablename__ = "departments"

    id: Mapped[str] = mapped_column(String(32), primary_key=True)
    code: Mapped[str] = mapped_column(String(32), unique=True, nullable=False)
    name_en: Mapped[str] = mapped_column(String(200), nullable=False)
    name_ta: Mapped[str] = mapped_column(String(200), nullable=False)
    dept_type: Mapped[str] = mapped_column(String(24), nullable=False, default="SECRETARIAT")
    parent_department_id: Mapped[str | None] = mapped_column(ForeignKey("departments.id"))
    slug: Mapped[str] = mapped_column(String(100), unique=True, nullable=False)
    kyg_legacy_url: Mapped[str | None] = mapped_column(String(255))
    data_fiduciary_name: Mapped[str] = mapped_column(String(160), nullable=False)
    template_config_json: Mapped[str] = mapped_column(Text, default="{}")
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    is_demo: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[str] = mapped_column(String(40), default=utcnow_iso)


class Position(Base):
    __tablename__ = "positions"

    id: Mapped[str] = mapped_column(String(48), primary_key=True)
    title_en: Mapped[str] = mapped_column(String(160), nullable=False)
    title_ta: Mapped[str] = mapped_column(String(160), nullable=False)
    department_id: Mapped[str] = mapped_column(ForeignKey("departments.id"), nullable=False)
    district_id: Mapped[str | None] = mapped_column(ForeignKey("districts.id"))
    role_tier: Mapped[str] = mapped_column(String(24), nullable=False)
    reports_to_position_id: Mapped[str | None] = mapped_column(ForeignKey("positions.id"))
    office_phone: Mapped[str | None] = mapped_column(String(40))
    office_email: Mapped[str | None] = mapped_column(String(160))
    camp_office_phone: Mapped[str | None] = mapped_column(String(40))
    is_vacant: Mapped[bool] = mapped_column(Boolean, default=False)
    is_demo: Mapped[bool] = mapped_column(Boolean, default=False)


class Person(Base):
    __tablename__ = "persons"

    id: Mapped[str] = mapped_column(String(48), primary_key=True)
    full_name_en: Mapped[str] = mapped_column(String(160), nullable=False)
    full_name_ta: Mapped[str | None] = mapped_column(String(160))
    cadre: Mapped[str | None] = mapped_column(String(40))
    cug_mobile: Mapped[str | None] = mapped_column(String(40))
    official_email: Mapped[str | None] = mapped_column(String(160))
    is_demo: Mapped[bool] = mapped_column(Boolean, default=False)


class PositionAssignment(Base):
    __tablename__ = "position_assignments"

    id: Mapped[str] = mapped_column(String(48), primary_key=True)
    position_id: Mapped[str] = mapped_column(ForeignKey("positions.id"), nullable=False)
    person_id: Mapped[str] = mapped_column(ForeignKey("persons.id"), nullable=False)
    is_primary: Mapped[bool] = mapped_column(Boolean, default=True)
    start_date: Mapped[str] = mapped_column(String(32), nullable=False)
    end_date: Mapped[str | None] = mapped_column(String(32))
    go_order_ref: Mapped[str | None] = mapped_column(String(120))
    verified_by_admin_id: Mapped[str | None] = mapped_column(String(48))


class User(Base):
    __tablename__ = "users"

    id: Mapped[str] = mapped_column(String(48), primary_key=True)
    full_name: Mapped[str] = mapped_column(String(160), nullable=False)
    display_alias: Mapped[str | None] = mapped_column(String(80))
    mobile_masked: Mapped[str | None] = mapped_column(String(24))
    mobile_hash: Mapped[str | None] = mapped_column(String(128), unique=True)
    email: Mapped[str | None] = mapped_column(String(160))
    auth_provider: Mapped[str] = mapped_column(String(24), default="DEMO")
    kyc_verified_hash: Mapped[str | None] = mapped_column(String(128), unique=True)
    role: Mapped[str] = mapped_column(String(32), nullable=False, default="CITIZEN_REGISTERED")
    district_id: Mapped[str | None] = mapped_column(ForeignKey("districts.id"))
    department_id: Mapped[str | None] = mapped_column(ForeignKey("departments.id"))
    position_id: Mapped[str | None] = mapped_column(ForeignKey("positions.id"))
    preferred_lang: Mapped[str] = mapped_column(String(8), default="en")
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    created_at: Mapped[str] = mapped_column(String(40), default=utcnow_iso)


class ConsentLog(Base):
    __tablename__ = "consent_logs"

    id: Mapped[str] = mapped_column(String(48), primary_key=True)
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id"), nullable=False)
    purpose: Mapped[str] = mapped_column(String(48), nullable=False)
    policy_version: Mapped[str] = mapped_column(String(24), default="DPDP-2026-v1")
    granted: Mapped[bool] = mapped_column(Boolean, default=True)
    ip_hash: Mapped[str | None] = mapped_column(String(128))
    recorded_at: Mapped[str] = mapped_column(String(40), default=utcnow_iso)


# ── 2. Vetri TN Directory, Schemes, Projects, Assets, GOs ───────────────────


class Scheme(Base):
    __tablename__ = "schemes"

    id: Mapped[str] = mapped_column(String(48), primary_key=True)
    code: Mapped[str] = mapped_column(String(48), unique=True, nullable=False)
    department_id: Mapped[str] = mapped_column(ForeignKey("departments.id"), nullable=False)
    title_en: Mapped[str] = mapped_column(String(220), nullable=False)
    title_ta: Mapped[str] = mapped_column(String(220), nullable=False)
    description_en: Mapped[str] = mapped_column(Text, nullable=False)
    description_ta: Mapped[str] = mapped_column(Text, nullable=False)
    life_event_tags_json: Mapped[str] = mapped_column(Text, default="[]")
    target_beneficiaries_en: Mapped[str | None] = mapped_column(String(240))
    eligibility_en: Mapped[str | None] = mapped_column(Text)
    budget_crore: Mapped[float] = mapped_column(Float, default=0.0)
    status: Mapped[str] = mapped_column(String(24), default="ACTIVE")
    go_reference: Mapped[str | None] = mapped_column(String(120))
    is_demo: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[str] = mapped_column(String(40), default=utcnow_iso)


class Project(Base):
    __tablename__ = "projects"

    id: Mapped[str] = mapped_column(String(48), primary_key=True)
    scheme_id: Mapped[str | None] = mapped_column(ForeignKey("schemes.id"))
    department_id: Mapped[str] = mapped_column(ForeignKey("departments.id"), nullable=False)
    co_owner_dept_ids_json: Mapped[str] = mapped_column(Text, default="[]")
    nodal_position_id: Mapped[str | None] = mapped_column(ForeignKey("positions.id"))
    field_position_id: Mapped[str | None] = mapped_column(ForeignKey("positions.id"))
    district_id: Mapped[str] = mapped_column(ForeignKey("districts.id"), nullable=False)
    taluk: Mapped[str | None] = mapped_column(String(120))
    constituency: Mapped[str | None] = mapped_column(String(120))
    title_en: Mapped[str] = mapped_column(String(240), nullable=False)
    title_ta: Mapped[str] = mapped_column(String(240), nullable=False)
    summary_en: Mapped[str] = mapped_column(Text, nullable=False)
    summary_ta: Mapped[str] = mapped_column(Text, nullable=False)
    implementing_agency: Mapped[str | None] = mapped_column(String(180))
    est_cost_inr: Mapped[float] = mapped_column(Float, default=0.0)
    sanctioned_amount_inr: Mapped[float] = mapped_column(Float, default=0.0)
    financial_progress_pct: Mapped[float] = mapped_column(Float, default=0.0)
    physical_progress_pct: Mapped[float] = mapped_column(Float, default=0.0)
    start_date: Mapped[str | None] = mapped_column(String(32))
    expected_end_date: Mapped[str | None] = mapped_column(String(32))
    completed_at: Mapped[str | None] = mapped_column(String(40))
    archived_at: Mapped[str | None] = mapped_column(String(40))
    status: Mapped[str] = mapped_column(String(24), default="ONGOING")
    geo_lat: Mapped[float | None] = mapped_column(Float)
    geo_lng: Mapped[float | None] = mapped_column(Float)
    avg_rating: Mapped[float] = mapped_column(Float, default=0.0)
    rating_count: Mapped[int] = mapped_column(Integer, default=0)
    support_count: Mapped[int] = mapped_column(Integer, default=0)
    oppose_count: Mapped[int] = mapped_column(Integer, default=0)
    is_demo: Mapped[bool] = mapped_column(Boolean, default=False)
    updated_at: Mapped[str] = mapped_column(String(40), default=utcnow_iso)

    __table_args__ = (
        Index("idx_projects_dept_dist_status", "department_id", "district_id", "status"),
        Index("idx_projects_completed_at", "status", "completed_at"),
    )


class Asset(Base):
    __tablename__ = "assets"

    id: Mapped[str] = mapped_column(String(48), primary_key=True)
    project_id: Mapped[str] = mapped_column(ForeignKey("projects.id"), nullable=False)
    asset_type: Mapped[str] = mapped_column(String(40), nullable=False)
    name_en: Mapped[str] = mapped_column(String(200), nullable=False)
    name_ta: Mapped[str] = mapped_column(String(200), nullable=False)
    geo_lat: Mapped[float | None] = mapped_column(Float)
    geo_lng: Mapped[float | None] = mapped_column(Float)
    condition_status: Mapped[str] = mapped_column(String(32), default="GOOD")
    last_inspected_at: Mapped[str | None] = mapped_column(String(40))
    is_demo: Mapped[bool] = mapped_column(Boolean, default=False)


class GovService(Base):
    __tablename__ = "gov_services"

    id: Mapped[str] = mapped_column(String(48), primary_key=True)
    department_id: Mapped[str] = mapped_column(ForeignKey("departments.id"), nullable=False)
    title_en: Mapped[str] = mapped_column(String(200), nullable=False)
    title_ta: Mapped[str] = mapped_column(String(200), nullable=False)
    life_event_category: Mapped[str] = mapped_column(String(64), nullable=False)
    sla_days: Mapped[int] = mapped_column(Integer, default=15)
    service_url: Mapped[str | None] = mapped_column(String(255))
    linked_go_id: Mapped[str | None] = mapped_column(ForeignKey("go_documents.id"))
    status: Mapped[str] = mapped_column(String(24), default="ACTIVE")
    is_demo: Mapped[bool] = mapped_column(Boolean, default=False)


class GODocument(Base):
    __tablename__ = "go_documents"

    id: Mapped[str] = mapped_column(String(48), primary_key=True)
    go_number: Mapped[str] = mapped_column(String(80), unique=True, nullable=False)
    department_id: Mapped[str] = mapped_column(ForeignKey("departments.id"), nullable=False)
    title_en: Mapped[str] = mapped_column(String(280), nullable=False)
    title_ta: Mapped[str | None] = mapped_column(String(280))
    issued_date: Mapped[str] = mapped_column(String(32), nullable=False)
    status: Mapped[str] = mapped_column(String(24), default="ACTIVE")
    superseded_by_go_id: Mapped[str | None] = mapped_column(ForeignKey("go_documents.id"))
    summary_en: Mapped[str | None] = mapped_column(Text)
    summary_ta: Mapped[str | None] = mapped_column(Text)
    full_text: Mapped[str | None] = mapped_column(Text)
    pdf_url: Mapped[str | None] = mapped_column(String(255))
    is_demo: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[str] = mapped_column(String(40), default=utcnow_iso)


class HistoricalOrgMapping(Base):
    __tablename__ = "historical_org_mappings"

    id: Mapped[str] = mapped_column(String(48), primary_key=True)
    old_name: Mapped[str] = mapped_column(String(200), nullable=False)
    new_department_id: Mapped[str] = mapped_column(ForeignKey("departments.id"), nullable=False)
    effective_date: Mapped[str] = mapped_column(String(32), nullable=False)
    go_ref: Mapped[str | None] = mapped_column(String(120))


# ── 3. Makkal Arangam, Linking & Signatures ─────────────────────────────────


class DemandOrPetition(Base):
    __tablename__ = "demands_petitions"

    id: Mapped[str] = mapped_column(String(48), primary_key=True)
    tracking_id: Mapped[str] = mapped_column(String(40), unique=True, nullable=False)
    author_id: Mapped[str] = mapped_column(ForeignKey("users.id"), nullable=False)
    is_pseudonymous_public: Mapped[bool] = mapped_column(Boolean, default=False)
    submission_type: Mapped[str] = mapped_column(String(32), default="PUBLIC_DEMAND")
    category: Mapped[str] = mapped_column(String(64), nullable=False)
    linked_project_id: Mapped[str | None] = mapped_column(ForeignKey("projects.id"))
    linked_scheme_id: Mapped[str | None] = mapped_column(ForeignKey("schemes.id"))
    department_id: Mapped[str] = mapped_column(ForeignKey("departments.id"), nullable=False)
    co_owner_dept_ids_json: Mapped[str] = mapped_column(Text, default="[]")
    assigned_position_id: Mapped[str | None] = mapped_column(ForeignKey("positions.id"))
    district_id: Mapped[str] = mapped_column(ForeignKey("districts.id"), nullable=False)
    taluk: Mapped[str | None] = mapped_column(String(120))
    title: Mapped[str] = mapped_column(String(260), nullable=False)
    body: Mapped[str] = mapped_column(Text, nullable=False)
    desired_outcome: Mapped[str | None] = mapped_column(Text)
    language: Mapped[str] = mapped_column(String(16), default="en")
    normalized_en: Mapped[str | None] = mapped_column(Text)
    normalized_ta: Mapped[str | None] = mapped_column(Text)
    root_cause_cluster_id: Mapped[str | None] = mapped_column(String(48))
    signature_count: Mapped[int] = mapped_column(Integer, default=0)
    escalation_tier: Mapped[str] = mapped_column(String(32), default="NONE")
    moderation_status: Mapped[str] = mapped_column(String(24), default="APPROVED")
    lifecycle_status: Mapped[str] = mapped_column(String(32), default="SUBMITTED")
    priority_score: Mapped[float] = mapped_column(Float, default=0.0)
    sla_due_at: Mapped[str | None] = mapped_column(String(40))
    sla_breached: Mapped[bool] = mapped_column(Boolean, default=False)
    reopen_count: Mapped[int] = mapped_column(Integer, default=0)
    campaign_end_date: Mapped[str | None] = mapped_column(String(40))
    is_demo: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[str] = mapped_column(String(40), default=utcnow_iso)
    updated_at: Mapped[str] = mapped_column(String(40), default=utcnow_iso)

    __table_args__ = (
        Index("idx_demands_linked_project", "linked_project_id"),
        Index("idx_demands_dept_sla", "department_id", "sla_breached", "priority_score"),
        Index("idx_demands_tier_sigs", "escalation_tier", "signature_count"),
    )


class Signature(Base):
    __tablename__ = "signatures"

    id: Mapped[str] = mapped_column(String(48), primary_key=True)
    demand_id: Mapped[str] = mapped_column(ForeignKey("demands_petitions.id", ondelete="CASCADE"), nullable=False)
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id"), nullable=False)
    kyc_hash_snapshot: Mapped[str] = mapped_column(String(128), nullable=False)
    ip_hash: Mapped[str | None] = mapped_column(String(128))
    device_hash: Mapped[str | None] = mapped_column(String(128))
    anomaly_flagged: Mapped[bool] = mapped_column(Boolean, default=False)
    verified_at: Mapped[str] = mapped_column(String(40), default=utcnow_iso)

    __table_args__ = (UniqueConstraint("demand_id", "user_id", name="uq_signature_demand_user"),)


class FeedbackComment(Base):
    __tablename__ = "feedback_comments"

    id: Mapped[str] = mapped_column(String(48), primary_key=True)
    target_type: Mapped[str] = mapped_column(String(24), nullable=False)  # PROJECT | SCHEME | DEMAND
    target_id: Mapped[str] = mapped_column(String(48), nullable=False)
    author_id: Mapped[str] = mapped_column(ForeignKey("users.id"), nullable=False)
    stance: Mapped[str | None] = mapped_column(String(16))  # SUPPORT | OPPOSE | NEUTRAL
    rating_overall: Mapped[int | None] = mapped_column(Integer)
    rating_quality: Mapped[int | None] = mapped_column(Integer)
    rating_timeliness: Mapped[int | None] = mapped_column(Integer)
    rating_accessibility: Mapped[int | None] = mapped_column(Integer)
    body: Mapped[str] = mapped_column(Text, nullable=False)
    language: Mapped[str] = mapped_column(String(16), default="en")
    sentiment: Mapped[str | None] = mapped_column(String(16))
    sentiment_score: Mapped[float | None] = mapped_column(Float)
    moderation_status: Mapped[str] = mapped_column(String(24), default="APPROVED")
    created_at: Mapped[str] = mapped_column(String(40), default=utcnow_iso)


class Attachment(Base):
    __tablename__ = "attachments"

    id: Mapped[str] = mapped_column(String(48), primary_key=True)
    owner_type: Mapped[str] = mapped_column(String(24), nullable=False)
    owner_id: Mapped[str] = mapped_column(String(48), nullable=False)
    file_name: Mapped[str] = mapped_column(String(200), nullable=False)
    mime_type: Mapped[str] = mapped_column(String(80), nullable=False)
    size_bytes: Mapped[int] = mapped_column(Integer, default=0)
    storage_path: Mapped[str] = mapped_column(String(255), nullable=False)
    sha256_checksum: Mapped[str] = mapped_column(String(128), nullable=False)
    scan_status: Mapped[str] = mapped_column(String(24), default="QUARANTINED")
    uploaded_by: Mapped[str] = mapped_column(ForeignKey("users.id"), nullable=False)
    uploaded_at: Mapped[str] = mapped_column(String(40), default=utcnow_iso)


# ── 4. Workflow, SLA, ATR & Executive Directives ────────────────────────────


class SLAConfiguration(Base):
    __tablename__ = "sla_configurations"

    id: Mapped[str] = mapped_column(String(48), primary_key=True)
    department_id: Mapped[str | None] = mapped_column(ForeignKey("departments.id"))
    category: Mapped[str | None] = mapped_column(String(64))
    first_response_days: Mapped[int] = mapped_column(Integer, default=3)
    resolution_days: Mapped[int] = mapped_column(Integer, default=15)
    tier1_10k_response_days: Mapped[int] = mapped_column(Integer, default=15)
    petition_validity_days: Mapped[int] = mapped_column(Integer, default=90)
    appeal_resolution_days: Mapped[int] = mapped_column(Integer, default=7)
    is_confirmed: Mapped[bool] = mapped_column(Boolean, default=False)
    version: Mapped[int] = mapped_column(Integer, default=1)
    escalation_ladder_json: Mapped[str] = mapped_column(Text, default="[]")


class SubmissionStatusHistory(Base):
    __tablename__ = "submission_status_history"

    id: Mapped[str] = mapped_column(String(48), primary_key=True)
    demand_id: Mapped[str] = mapped_column(ForeignKey("demands_petitions.id"), nullable=False)
    from_status: Mapped[str | None] = mapped_column(String(32))
    to_status: Mapped[str] = mapped_column(String(32), nullable=False)
    actor_user_id: Mapped[str | None] = mapped_column(ForeignKey("users.id"))
    actor_position_id: Mapped[str | None] = mapped_column(ForeignKey("positions.id"))
    remarks: Mapped[str | None] = mapped_column(Text)
    changed_at: Mapped[str] = mapped_column(String(40), default=utcnow_iso)


class ActionTakenReport(Base):
    __tablename__ = "action_taken_reports"

    id: Mapped[str] = mapped_column(String(48), primary_key=True)
    demand_id: Mapped[str] = mapped_column(ForeignKey("demands_petitions.id"), nullable=False)
    nodal_officer_id: Mapped[str] = mapped_column(ForeignKey("users.id"), nullable=False)
    position_id: Mapped[str | None] = mapped_column(ForeignKey("positions.id"))
    summary_en: Mapped[str] = mapped_column(Text, nullable=False)
    summary_ta: Mapped[str | None] = mapped_column(Text)
    evidence_summary: Mapped[str | None] = mapped_column(Text)
    ai_draft_assisted: Mapped[bool] = mapped_column(Boolean, default=False)
    citizen_verification_status: Mapped[str] = mapped_column(String(24), default="PENDING")
    citizen_dispute_reason: Mapped[str | None] = mapped_column(Text)
    published_at: Mapped[str] = mapped_column(String(40), default=utcnow_iso)


class Directive(Base):
    __tablename__ = "directives"

    id: Mapped[str] = mapped_column(String(48), primary_key=True)
    directive_code: Mapped[str] = mapped_column(String(40), unique=True, nullable=False)
    source_type: Mapped[str] = mapped_column(String(24), nullable=False)
    source_id: Mapped[str] = mapped_column(String(48), nullable=False)
    issued_by_position_id: Mapped[str] = mapped_column(ForeignKey("positions.id"), nullable=False)
    assigned_position_id: Mapped[str] = mapped_column(ForeignKey("positions.id"), nullable=False)
    title: Mapped[str] = mapped_column(String(240), nullable=False)
    action_required: Mapped[str] = mapped_column(Text, nullable=False)
    evidence_required: Mapped[str] = mapped_column(Text, nullable=False)
    stage: Mapped[str] = mapped_column(String(32), default="DIRECTIVE_ISSUED")
    due_date: Mapped[str] = mapped_column(String(32), nullable=False)
    readiness_status: Mapped[str] = mapped_column(String(24), default="PENDING_INPUT")
    legal_basis: Mapped[str | None] = mapped_column(String(160))
    completion_claim: Mapped[str | None] = mapped_column(Text)
    verification_result: Mapped[str | None] = mapped_column(String(32))  # VERIFIED | REJECTED | PENDING
    closure_authority_id: Mapped[str | None] = mapped_column(String(48))
    created_at: Mapped[str] = mapped_column(String(40), default=utcnow_iso)


class Escalation(Base):
    __tablename__ = "escalations"

    id: Mapped[str] = mapped_column(String(48), primary_key=True)
    demand_id: Mapped[str] = mapped_column(ForeignKey("demands_petitions.id"), nullable=False)
    escalation_type: Mapped[str] = mapped_column(String(32), nullable=False)
    from_position_id: Mapped[str | None] = mapped_column(ForeignKey("positions.id"))
    to_position_id: Mapped[str | None] = mapped_column(ForeignKey("positions.id"))
    signature_snapshot: Mapped[int | None] = mapped_column(Integer)
    assembly_session_ref: Mapped[str | None] = mapped_column(String(120))
    notes: Mapped[str | None] = mapped_column(Text)
    created_at: Mapped[str] = mapped_column(String(40), default=utcnow_iso)


# ── 5. AI Intelligence, Gap Highlighting & RAG ──────────────────────────────


class ModerationResult(Base):
    __tablename__ = "moderation_results"

    id: Mapped[str] = mapped_column(String(48), primary_key=True)
    entity_type: Mapped[str] = mapped_column(String(24), nullable=False)
    entity_id: Mapped[str] = mapped_column(String(48), nullable=False)
    model_name: Mapped[str] = mapped_column(String(80), default="vetri-deterministic-v1")
    model_version: Mapped[str] = mapped_column(String(32), default="1.0.0")
    input_hash: Mapped[str | None] = mapped_column(String(128))
    prompt_version: Mapped[str] = mapped_column(String(32), default="art19-v1.0")
    detected_language: Mapped[str] = mapped_column(String(16), default="en")
    decision: Mapped[str] = mapped_column(String(24), nullable=False)  # AUTO_APPROVED | HITL_HOLD | AUTO_REJECTED
    reason_code: Mapped[str | None] = mapped_column(String(48))
    confidence_score: Mapped[float] = mapped_column(Float, default=0.95)
    human_reviewer_id: Mapped[str | None] = mapped_column(ForeignKey("users.id"))
    human_decision: Mapped[str | None] = mapped_column(String(24))
    human_notes: Mapped[str | None] = mapped_column(Text)
    appeal_status: Mapped[str] = mapped_column(String(24), default="NONE")
    appeal_reason: Mapped[str | None] = mapped_column(Text)
    created_at: Mapped[str] = mapped_column(String(40), default=utcnow_iso)


class RootCauseCluster(Base):
    __tablename__ = "root_cause_clusters"

    id: Mapped[str] = mapped_column(String(48), primary_key=True)
    district_id: Mapped[str | None] = mapped_column(ForeignKey("districts.id"))
    department_id: Mapped[str | None] = mapped_column(ForeignKey("departments.id"))
    linked_project_id: Mapped[str | None] = mapped_column(ForeignKey("projects.id"))
    blocker_tag: Mapped[str] = mapped_column(String(48), nullable=False)
    title_en: Mapped[str] = mapped_column(String(240), nullable=False)
    title_ta: Mapped[str | None] = mapped_column(String(240))
    member_demand_count: Mapped[int] = mapped_column(Integer, default=0)
    total_signatures: Mapped[int] = mapped_column(Integer, default=0)
    status: Mapped[str] = mapped_column(String(24), default="OPEN")
    updated_at: Mapped[str] = mapped_column(String(40), default=utcnow_iso)


class GapFinding(Base):
    __tablename__ = "gap_findings"

    id: Mapped[str] = mapped_column(String(48), primary_key=True)
    gap_type: Mapped[str] = mapped_column(String(32), nullable=False)
    entity_type: Mapped[str] = mapped_column(String(24), nullable=False)
    entity_id: Mapped[str] = mapped_column(String(48), nullable=False)
    department_id: Mapped[str | None] = mapped_column(ForeignKey("departments.id"))
    district_id: Mapped[str | None] = mapped_column(ForeignKey("districts.id"))
    priority_score: Mapped[float] = mapped_column(Float, nullable=False)
    why_important: Mapped[str] = mapped_column(Text, nullable=False)
    potential_impact: Mapped[str] = mapped_column(Text, nullable=False)
    required_action: Mapped[str] = mapped_column(Text, nullable=False)
    evidence_json: Mapped[str] = mapped_column(Text, default="{}")
    confidence_score: Mapped[float] = mapped_column(Float, default=0.92)
    confidence_state: Mapped[str] = mapped_column(String(40), default="CORROBORATED")
    source_freshness_at: Mapped[str | None] = mapped_column(String(40))
    data_completeness_pct: Mapped[float] = mapped_column(Float, default=100.0)
    status: Mapped[str] = mapped_column(String(32), default="OPEN")
    resolved_note: Mapped[str | None] = mapped_column(Text)
    detected_at: Mapped[str] = mapped_column(String(40), default=utcnow_iso)

    __table_args__ = (Index("idx_gaps_priority", "status", "priority_score"),)


class DocumentChunk(Base):
    __tablename__ = "document_chunks"

    id: Mapped[str] = mapped_column(String(48), primary_key=True)
    source_type: Mapped[str] = mapped_column(String(24), nullable=False)
    source_id: Mapped[str] = mapped_column(String(48), nullable=False)
    chunk_index: Mapped[int] = mapped_column(Integer, default=0)
    language: Mapped[str] = mapped_column(String(16), default="en")
    content: Mapped[str] = mapped_column(Text, nullable=False)
    embedding_blob: Mapped[bytes | None] = mapped_column(LargeBinary)
    metadata_json: Mapped[str] = mapped_column(Text, default="{}")
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)


# ── 6. Outbox, Notifications, CMS & Audit ───────────────────────────────────


class OutboxEvent(Base):
    __tablename__ = "outbox_events"

    id: Mapped[str] = mapped_column(String(48), primary_key=True)
    event_type: Mapped[str] = mapped_column(String(64), nullable=False)
    aggregate_id: Mapped[str] = mapped_column(String(48), nullable=False)
    payload_json: Mapped[str] = mapped_column(Text, default="{}")
    status: Mapped[str] = mapped_column(String(24), default="PENDING")
    retry_count: Mapped[int] = mapped_column(Integer, default=0)
    created_at: Mapped[str] = mapped_column(String(40), default=utcnow_iso)
    processed_at: Mapped[str | None] = mapped_column(String(40))

    __table_args__ = (Index("idx_outbox_pending", "status", "created_at"),)


class Notification(Base):
    __tablename__ = "notifications"

    id: Mapped[str] = mapped_column(String(48), primary_key=True)
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id"), nullable=False)
    channel: Mapped[str] = mapped_column(String(16), default="IN_APP")
    title_en: Mapped[str] = mapped_column(String(200), nullable=False)
    title_ta: Mapped[str | None] = mapped_column(String(200))
    body_en: Mapped[str] = mapped_column(Text, nullable=False)
    body_ta: Mapped[str | None] = mapped_column(Text)
    deep_link: Mapped[str | None] = mapped_column(String(255))
    dedup_key: Mapped[str | None] = mapped_column(String(160), unique=True)
    is_read: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[str] = mapped_column(String(40), default=utcnow_iso)


class AuditLog(Base):
    __tablename__ = "audit_logs"

    id: Mapped[str] = mapped_column(String(48), primary_key=True)
    actor_user_id: Mapped[str | None] = mapped_column(ForeignKey("users.id"))
    actor_role: Mapped[str | None] = mapped_column(String(32))
    action: Mapped[str] = mapped_column(String(64), nullable=False)
    entity_type: Mapped[str] = mapped_column(String(48), nullable=False)
    entity_id: Mapped[str] = mapped_column(String(48), nullable=False)
    before_json: Mapped[str | None] = mapped_column(Text)
    after_json: Mapped[str | None] = mapped_column(Text)
    request_id: Mapped[str | None] = mapped_column(String(64))
    prev_hash: Mapped[str | None] = mapped_column(String(128))
    entry_hash: Mapped[str | None] = mapped_column(String(128))
    created_at: Mapped[str] = mapped_column(String(40), default=utcnow_iso)


class ContentPage(Base):
    __tablename__ = "content_pages"

    id: Mapped[str] = mapped_column(String(48), primary_key=True)
    department_id: Mapped[str | None] = mapped_column(ForeignKey("departments.id"))
    slug: Mapped[str] = mapped_column(String(120), unique=True, nullable=False)
    title_en: Mapped[str] = mapped_column(String(220), nullable=False)
    title_ta: Mapped[str] = mapped_column(String(220), nullable=False)
    body_en: Mapped[str] = mapped_column(Text, nullable=False)
    body_ta: Mapped[str] = mapped_column(Text, nullable=False)
    workflow_status: Mapped[str] = mapped_column(String(24), default="PUBLISHED")
    version: Mapped[int] = mapped_column(Integer, default=1)
    updated_by: Mapped[str | None] = mapped_column(ForeignKey("users.id"))
    updated_at: Mapped[str] = mapped_column(String(40), default=utcnow_iso)


class DataQualityException(Base):
    __tablename__ = "data_quality_exceptions"

    id: Mapped[str] = mapped_column(String(48), primary_key=True)
    exception_type: Mapped[str] = mapped_column(String(48), nullable=False)
    entity_type: Mapped[str] = mapped_column(String(32), nullable=False)
    entity_id: Mapped[str] = mapped_column(String(48), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    status: Mapped[str] = mapped_column(String(24), default="OPEN")
    detected_at: Mapped[str] = mapped_column(String(40), default=utcnow_iso)


# ── 7. Phase A/B/C Governance, Compliance, Evidence & Execution Tables ───────


class FeatureFlag(Base):
    __tablename__ = "feature_flags"

    key: Mapped[str] = mapped_column(String(64), primary_key=True)
    value: Mapped[bool] = mapped_column(Boolean, default=False)
    scope: Mapped[str] = mapped_column(String(32), default="GLOBAL")
    description: Mapped[str | None] = mapped_column(String(240))
    changed_by: Mapped[str | None] = mapped_column(String(48))
    updated_at: Mapped[str] = mapped_column(String(40), default=utcnow_iso)


class DataPrincipalRequest(Base):
    __tablename__ = "data_principal_requests"

    id: Mapped[str] = mapped_column(String(48), primary_key=True)
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id"), nullable=False)
    request_type: Mapped[str] = mapped_column(String(24), nullable=False)  # ACCESS | CORRECTION | ERASURE | GRIEVANCE
    description: Mapped[str] = mapped_column(Text, nullable=False)
    status: Mapped[str] = mapped_column(String(24), default="OPEN")  # OPEN | IN_PROGRESS | COMPLETED | REJECTED
    due_date: Mapped[str] = mapped_column(String(40), nullable=False)
    resolution_note: Mapped[str | None] = mapped_column(Text)
    created_at: Mapped[str] = mapped_column(String(40), default=utcnow_iso)


class BreachIncident(Base):
    __tablename__ = "breach_incidents"

    id: Mapped[str] = mapped_column(String(48), primary_key=True)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    severity: Mapped[str] = mapped_column(String(24), default="HIGH")
    detected_at: Mapped[str] = mapped_column(String(40), default=utcnow_iso)
    cert_in_due_at: Mapped[str] = mapped_column(String(40), nullable=False)  # +6h statutory timer
    reported_at: Mapped[str | None] = mapped_column(String(40))
    status: Mapped[str] = mapped_column(String(24), default="OPEN")
    summary: Mapped[str] = mapped_column(Text, nullable=False)


class NotificationPreference(Base):
    __tablename__ = "notification_preferences"

    user_id: Mapped[str] = mapped_column(ForeignKey("users.id"), primary_key=True)
    in_app: Mapped[bool] = mapped_column(Boolean, default=True)
    sms: Mapped[bool] = mapped_column(Boolean, default=True)
    email: Mapped[bool] = mapped_column(Boolean, default=False)
    whatsapp: Mapped[bool] = mapped_column(Boolean, default=False)
    updated_at: Mapped[str] = mapped_column(String(40), default=utcnow_iso)


class ContentPageVersion(Base):
    __tablename__ = "content_page_versions"

    id: Mapped[str] = mapped_column(String(48), primary_key=True)
    page_id: Mapped[str] = mapped_column(ForeignKey("content_pages.id"), nullable=False)
    version: Mapped[int] = mapped_column(Integer, nullable=False)
    title_en: Mapped[str] = mapped_column(String(220), nullable=False)
    title_ta: Mapped[str] = mapped_column(String(220), nullable=False)
    body_en: Mapped[str] = mapped_column(Text, nullable=False)
    body_ta: Mapped[str] = mapped_column(Text, nullable=False)
    saved_by: Mapped[str | None] = mapped_column(String(48))
    saved_at: Mapped[str] = mapped_column(String(40), default=utcnow_iso)


class EvidenceRecord(Base):
    __tablename__ = "evidence_records"

    id: Mapped[str] = mapped_column(String(48), primary_key=True)
    entity_type: Mapped[str] = mapped_column(String(24), nullable=False)
    entity_id: Mapped[str] = mapped_column(String(48), nullable=False)
    evidence_class: Mapped[str] = mapped_column(String(8), nullable=False)  # E1..E6
    source_dept: Mapped[str] = mapped_column(String(120), nullable=False)
    source_ref: Mapped[str] = mapped_column(String(160), nullable=False)
    verified_at: Mapped[str | None] = mapped_column(String(40))
    integrity_hash: Mapped[str] = mapped_column(String(128), nullable=False)
    access_class: Mapped[str] = mapped_column(String(24), default="OFFICIAL")


class CrossDepartmentCase(Base):
    __tablename__ = "cross_department_cases"

    id: Mapped[str] = mapped_column(String(48), primary_key=True)
    title: Mapped[str] = mapped_column(String(240), nullable=False)
    lead_department_id: Mapped[str] = mapped_column(ForeignKey("departments.id"), nullable=False)
    lead_position_id: Mapped[str | None] = mapped_column(ForeignKey("positions.id"))
    supporting_dept_ids_json: Mapped[str] = mapped_column(Text, default="[]")
    blocker_summary: Mapped[str] = mapped_column(Text, nullable=False)
    recovery_plan: Mapped[str | None] = mapped_column(Text)
    escalation_level: Mapped[str] = mapped_column(String(24), default="DISTRICT")
    status: Mapped[str] = mapped_column(String(24), default="OPEN")
    closure_evidence_id: Mapped[str | None] = mapped_column(String(48))
    created_at: Mapped[str] = mapped_column(String(40), default=utcnow_iso)


class DecisionRecord(Base):
    __tablename__ = "decision_records"

    id: Mapped[str] = mapped_column(String(48), primary_key=True)
    meeting_ref: Mapped[str] = mapped_column(String(80), nullable=False)
    authority_position_id: Mapped[str | None] = mapped_column(ForeignKey("positions.id"))
    issue: Mapped[str] = mapped_column(Text, nullable=False)
    decision: Mapped[str] = mapped_column(Text, nullable=False)
    conditions: Mapped[str | None] = mapped_column(Text)
    dissent: Mapped[str | None] = mapped_column(Text)
    next_review_date: Mapped[str | None] = mapped_column(String(32))
    linked_directive_id: Mapped[str | None] = mapped_column(String(48))
    created_at: Mapped[str] = mapped_column(String(40), default=utcnow_iso)


class DataSource(Base):
    __tablename__ = "data_sources"

    id: Mapped[str] = mapped_column(String(48), primary_key=True)
    system_name: Mapped[str] = mapped_column(String(160), nullable=False)
    department_id: Mapped[str] = mapped_column(ForeignKey("departments.id"), nullable=False)
    steward_name: Mapped[str] = mapped_column(String(120), nullable=False)
    frequency: Mapped[str] = mapped_column(String(32), default="DAILY")
    last_success_at: Mapped[str | None] = mapped_column(String(40))
    record_count: Mapped[int] = mapped_column(Integer, default=0)
    status: Mapped[str] = mapped_column(String(24), default="HEALTHY")  # HEALTHY | DELAYED | FAILED


class FieldVerification(Base):
    __tablename__ = "field_verifications"

    id: Mapped[str] = mapped_column(String(48), primary_key=True)
    entity_type: Mapped[str] = mapped_column(String(24), nullable=False)
    entity_id: Mapped[str] = mapped_column(String(48), nullable=False)
    inspector_position_id: Mapped[str | None] = mapped_column(ForeignKey("positions.id"))
    checklist_json: Mapped[str] = mapped_column(Text, default="{}")
    geo_lat: Mapped[float | None] = mapped_column(Float)
    geo_lng: Mapped[float | None] = mapped_column(Float)
    notes: Mapped[str] = mapped_column(Text, nullable=False)
    recommendation: Mapped[str] = mapped_column(String(32), default="PROCEED")
    supervisor_status: Mapped[str] = mapped_column(String(24), default="PENDING_REVIEW")
    created_at: Mapped[str] = mapped_column(String(40), default=utcnow_iso)
