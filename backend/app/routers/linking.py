from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_optional_user
from app.models.entities import Department, District, Notification, Project, User

router = APIRouter(prefix="/linking", tags=["Cross-Platform Linking"])


@router.get("/projects/search")
def search_linkable_projects(
    q: str = Query(default=""),
    district_id: str | None = None,
    db: Session = Depends(get_db),
):
    query = db.query(Project).filter(Project.status != "ARCHIVED")
    if district_id:
        query = query.filter(Project.district_id == district_id)
    rows = query.all()
    if q.strip():
        ql = q.lower().strip()
        rows = [
            p for p in rows
            if ql in p.title_en.lower() or ql in p.title_ta.lower() or ql in p.id.lower() or ql in p.summary_en.lower()
        ]
    results = []
    for p in rows[:10]:
        dept = db.get(Department, p.department_id)
        dist = db.get(District, p.district_id)
        results.append(
            {
                "id": p.id,
                "title_en": p.title_en,
                "title_ta": p.title_ta,
                "status": p.status,
                "department_id": p.department_id,
                "department_name_en": dept.name_en if dept else p.department_id,
                "district_id": p.district_id,
                "district_name_en": dist.name_en if dist else p.district_id,
            }
        )
    return results


@router.get("/notifications")
def list_notifications(user: User | None = Depends(get_optional_user), db: Session = Depends(get_db)):
    if not user:
        return []
    rows = (
        db.query(Notification)
        .filter(Notification.user_id == user.id)
        .order_by(Notification.created_at.desc())
        .limit(20)
        .all()
    )
    return [
        {
            "id": n.id,
            "title_en": n.title_en,
            "title_ta": n.title_ta,
            "body_en": n.body_en,
            "body_ta": n.body_ta,
            "deep_link": n.deep_link,
            "is_read": n.is_read,
            "created_at": n.created_at,
        }
        for n in rows
    ]
