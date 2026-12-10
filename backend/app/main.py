from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.ai.engine import recompute_gap_findings
from app.core.audit import check_production_safety
from app.core.config import settings
from app.core.database import Base, SessionLocal, engine
from app.core.middleware import SecurityAndRequestIdMiddleware
from app.models import entities  # noqa: F401
from app.routers import auth, cockpit, compliance_admin, linking, makkal, phase_b_analytics_admin, phase_c_accountability, vetri
from app.routers.workflow_cms_ai import ai_router, cms_router, workflow_router
from app.seeds.seed_data import seed_all


@asynccontextmanager
async def lifespan(_app: FastAPI):
    check_production_safety()
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_all(db)
        recompute_gap_findings(db)
    finally:
        db.close()
    yield


app = FastAPI(
    title=settings.app_name,
    version="1.0.0",
    description="AI-Native Civic Problem-Solver, Gap Highlighter & People's Forum — Government of Tamil Nadu (G.O.(Ms) No. 31)",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173", "*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.add_middleware(SecurityAndRequestIdMiddleware)

app.include_router(auth.router, prefix=settings.api_prefix)
app.include_router(vetri.router, prefix=settings.api_prefix)
app.include_router(makkal.router, prefix=settings.api_prefix)
app.include_router(linking.router, prefix=settings.api_prefix)
app.include_router(cockpit.router, prefix=settings.api_prefix)
app.include_router(workflow_router, prefix=settings.api_prefix)
app.include_router(cms_router, prefix=settings.api_prefix)
app.include_router(ai_router, prefix=settings.api_prefix)
app.include_router(compliance_admin.router, prefix=settings.api_prefix)
app.include_router(phase_b_analytics_admin.router, prefix=settings.api_prefix)
app.include_router(phase_c_accountability.router, prefix=settings.api_prefix)


@app.get("/health")
def health():
    return {"status": "ok", "service": settings.app_name, "api_prefix": settings.api_prefix}
