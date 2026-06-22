import os

os.environ["DATABASE_URL"] = "sqlite:///./test_taskflow.db"
os.environ["SECRET_KEY"] = "test-secret"

import pytest
from fastapi.testclient import TestClient

from app.database import Base, engine
from app.main import app


@pytest.fixture(autouse=True)
def clean_db():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    yield
    Base.metadata.drop_all(bind=engine)


@pytest.fixture
def client():
    with TestClient(app) as test_client:
        yield test_client


@pytest.fixture
def users(client):
    result = {}
    for key in ("owner", "member", "outsider"):
        response = client.post(
            "/api/v1/auth/register",
            json={
                "email": f"{key}@example.com",
                "full_name": key.title(),
                "password": "SecurePass123!",
            },
        )
        result[key] = response.json()
    return result
