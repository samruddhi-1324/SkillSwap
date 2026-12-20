import tempfile
import unittest
from pathlib import Path
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event
from sqlalchemy.orm import sessionmaker

from app.core.database import Base, get_db
from app.core.security import hash_password
from app.main import app
from app.models.enums import UserRole
from app.models.user import User


class BaseAPITestCase(unittest.TestCase):
    """Base test case using a fresh temporary SQLite database per test."""

    def setUp(self) -> None:
        self._tmpdir = tempfile.TemporaryDirectory()
        db_path = Path(self._tmpdir.name) / "test_skillswap.db"
        self.engine = create_engine(
            f"sqlite:///{db_path}",
            connect_args={"check_same_thread": False},
            future=True,
        )

        @event.listens_for(self.engine, "connect")
        def _fk_pragma(dbapi_conn, _rec) -> None:
            cur = dbapi_conn.cursor()
            cur.execute("PRAGMA foreign_keys=ON")
            cur.close()

        Base.metadata.create_all(bind=self.engine)
        self.TestingSessionLocal = sessionmaker(
            autocommit=False,
            autoflush=False,
            bind=self.engine,
            future=True,
        )

        def override_get_db():
            db = self.TestingSessionLocal()
            try:
                yield db
            finally:
                db.close()

        app.dependency_overrides[get_db] = override_get_db
        self.client = TestClient(app)

    def tearDown(self) -> None:
        app.dependency_overrides.clear()
        self.engine.dispose()
        self._tmpdir.cleanup()

    def create_admin_and_token(self, email: str = "admin@test.com", password: str = "AdminPass123!") -> tuple[dict, str]:
        with self.TestingSessionLocal() as db:
            admin = User(
                name="Test Admin",
                email=email,
                password_hash=hash_password(password),
                role=UserRole.ADMIN,
            )
            db.add(admin)
            db.commit()

        resp = self.client.post("/api/v1/auth/login", json={"email": email, "password": password})
        self.assertEqual(resp.status_code, 200, resp.text)
        data = resp.json()
        return data["user"], data["access_token"]

    def register_user(
        self,
        name: str,
        email: str,
        password: str = "Password123!",
        location: str = "Pune",
    ) -> tuple[dict, str]:
        resp = self.client.post(
            "/api/v1/auth/register",
            json={"name": name, "email": email, "password": password, "location": location},
        )
        self.assertEqual(resp.status_code, 201, resp.text)
        data = resp.json()
        return data["user"], data["access_token"]

    @staticmethod
    def auth_header(token: str) -> dict[str, str]:
        return {"Authorization": f"Bearer {token}"}
