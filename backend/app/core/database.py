from pathlib import Path
from typing import Generator
from sqlalchemy import create_engine, event, text
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from app.core.config import settings


def _ensure_sqlite_dir(url: str) -> None:
    if url.startswith("sqlite:///"):
        db_path = Path(url.replace("sqlite:///", "", 1))
        db_path.parent.mkdir(parents=True, exist_ok=True)


_ensure_sqlite_dir(settings.database_url)

connect_args = {"check_same_thread": False} if settings.database_url.startswith("sqlite") else {}
engine = create_engine(settings.database_url, connect_args=connect_args, future=True)


@event.listens_for(engine, "connect")
def _set_sqlite_pragmas(dbapi_connection, _connection_record):
    if settings.database_url.startswith("sqlite"):
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA journal_mode = WAL;")
        cursor.execute("PRAGMA synchronous = NORMAL;")
        cursor.execute("PRAGMA foreign_keys = ON;")
        cursor.execute("PRAGMA busy_timeout = 5000;")
        cursor.execute("PRAGMA cache_size = -32000;")
        cursor.execute("PRAGMA temp_store = MEMORY;")
        cursor.close()


SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine, future=True)


class Base(DeclarativeBase):
    pass


def get_db() -> Generator[Session, None, None]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def init_fts5(db: Session) -> None:
    if not settings.database_url.startswith("sqlite"):
        return
    db.execute(
        text(
            """
            CREATE VIRTUAL TABLE IF NOT EXISTS projects_fts USING fts5(
                project_id UNINDEXED,
                title_en, title_ta, summary_en, summary_ta,
                tokenize='unicode61 remove_diacritics 0'
            );
            """
        )
    )
    db.execute(
        text(
            """
            CREATE VIRTUAL TABLE IF NOT EXISTS demands_fts USING fts5(
                demand_id UNINDEXED,
                title, body, desired_outcome, normalized_en, normalized_ta,
                tokenize='unicode61 remove_diacritics 0'
            );
            """
        )
    )
    db.execute(
        text(
            """
            CREATE VIRTUAL TABLE IF NOT EXISTS chunks_fts USING fts5(
                chunk_id UNINDEXED,
                source_type UNINDEXED,
                source_id UNINDEXED,
                content,
                tokenize='unicode61 remove_diacritics 0'
            );
            """
        )
    )
    db.commit()


def rebuild_fts5(db: Session) -> None:
    if not settings.database_url.startswith("sqlite"):
        return
    db.execute(text("DELETE FROM projects_fts;"))
    db.execute(
        text(
            """
            INSERT INTO projects_fts(project_id, title_en, title_ta, summary_en, summary_ta)
            SELECT id, title_en, title_ta, summary_en, summary_ta FROM projects;
            """
        )
    )
    db.execute(text("DELETE FROM demands_fts;"))
    db.execute(
        text(
            """
            INSERT INTO demands_fts(demand_id, title, body, desired_outcome, normalized_en, normalized_ta)
            SELECT id, title, body, COALESCE(desired_outcome, ''), COALESCE(normalized_en, ''), COALESCE(normalized_ta, '')
            FROM demands_petitions;
            """
        )
    )
    db.execute(text("DELETE FROM chunks_fts;"))
    db.execute(
        text(
            """
            INSERT INTO chunks_fts(chunk_id, source_type, source_id, content)
            SELECT id, source_type, source_id, content FROM document_chunks WHERE is_active = 1;
            """
        )
    )
    db.commit()
