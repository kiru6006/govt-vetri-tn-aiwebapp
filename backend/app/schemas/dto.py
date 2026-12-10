from pydantic import BaseModel, Field


class OTPRequest(BaseModel):
    mobile: str = Field(..., min_length=10, max_length=15)


class OTPVerifyRequest(BaseModel):
    mobile: str = Field(..., min_length=10, max_length=15)
    otp: str = Field(..., min_length=4, max_length=8)
    full_name: str = Field(default="Verified TN Citizen", min_length=2, max_length=120)
    district_id: str | None = "TN-MDU"
    consent_granted: bool = True


class EKYCVerifyRequest(BaseModel):
    aadhaar_last4_or_vid: str = Field(..., min_length=4, max_length=16)
    provider: str = Field(default="AADHAAR_EKYC")


class DemoRoleSwitchRequest(BaseModel):
    role: str


class PIIRevealRequest(BaseModel):
    entity_type: str
    entity_id: str
    reason: str = Field(..., min_length=5, max_length=240)


class ProjectFeedbackCreate(BaseModel):
    stance: str | None = Field(default="NEUTRAL")  # SUPPORT | OPPOSE | NEUTRAL
    rating_overall: int | None = Field(default=None, ge=1, le=5)
    rating_quality: int | None = Field(default=None, ge=1, le=5)
    rating_timeliness: int | None = Field(default=None, ge=1, le=5)
    rating_accessibility: int | None = Field(default=None, ge=1, le=5)
    body: str = Field(..., min_length=5, max_length=2000)
    language: str = "en"


class DemandCreate(BaseModel):
    title: str = Field(..., min_length=5, max_length=260)
    body: str = Field(..., min_length=10, max_length=4000)
    desired_outcome: str = Field(..., min_length=5, max_length=1000)
    submission_type: str = "PUBLIC_DEMAND"
    category: str = "Infrastructure"
    district_id: str = "TN-MDU"
    taluk: str | None = None
    linked_project_id: str | None = None
    department_id: str | None = None
    language: str = "en"
    is_pseudonymous_public: bool = False
    consent_granted: bool = True


class DemandCommentCreate(BaseModel):
    body: str = Field(..., min_length=3, max_length=2000)
    language: str = "en"


class ATRCreate(BaseModel):
    summary_en: str = Field(..., min_length=10, max_length=3000)
    summary_ta: str | None = None
    evidence_summary: str | None = None
    ai_draft_assisted: bool = False


class ATRVerifyRequest(BaseModel):
    status: str = Field(..., pattern="^(CONFIRMED|DISPUTED)$")
    dispute_reason: str | None = None


class DemandStatusUpdate(BaseModel):
    to_status: str
    remarks: str | None = None


class DirectiveCreate(BaseModel):
    source_type: str = "GAP"
    source_id: str
    assigned_position_id: str
    title: str = Field(..., min_length=5, max_length=240)
    action_required: str = Field(..., min_length=10, max_length=2000)
    evidence_required: str = Field(..., min_length=5, max_length=1000)
    due_date: str


class DirectiveStageUpdate(BaseModel):
    stage: str
    readiness_status: str | None = None


class GapAnnotateRequest(BaseModel):
    status: str = Field(..., pattern="^(ACKNOWLEDGED|SATISFACTORILY_EXPLAINED|RESOLVED)$")
    note: str = Field(..., min_length=5, max_length=1000)


class SimilarDemandRequest(BaseModel):
    title: str = ""
    body: str = ""
    district_id: str | None = None
    linked_project_id: str | None = None


class NormalizeVoiceRequest(BaseModel):
    transcript: str = Field(..., min_length=3, max_length=2000)
    district_id: str | None = None


class CopilotChatRequest(BaseModel):
    message: str = Field(..., min_length=2, max_length=2000)
    language: str = "en"
    current_route: str = "/"
    active_entity_type: str | None = None
    active_entity_id: str | None = None


class ExtractDirectiveRequest(BaseModel):
    notes: str = Field(..., min_length=10, max_length=3000)
    source_type: str = "DEMAND"
    source_id: str


class ModerationDecisionRequest(BaseModel):
    decision: str = Field(..., pattern="^(APPROVED|REJECTED)$")
    reason_code: str | None = None
    notes: str | None = None


class AppealCreateRequest(BaseModel):
    appeal_reason: str = Field(..., min_length=5, max_length=1000)


class CMSProjectCreate(BaseModel):
    title_en: str
    title_ta: str
    summary_en: str
    summary_ta: str
    department_id: str
    district_id: str
    scheme_id: str | None = None
    sanctioned_amount_inr: float = 0.0
    status: str = "ONGOING"
    completed_at: str | None = None


class CMSProjectStatusUpdate(BaseModel):
    status: str
    physical_progress_pct: float | None = None
    financial_progress_pct: float | None = None
    completed_at: str | None = None


class GOExtractRequest(BaseModel):
    go_number: str
    department_id: str
    raw_text: str = Field(..., min_length=20)
