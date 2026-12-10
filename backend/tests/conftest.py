from pathlib import Path
import pytest

from app.core.database import Base, engine


@pytest.fixture(scope="session", autouse=True)
def clean_test_db():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    yield
