# SkillSwap Backend

Python backend for **SkillSwap** built with **FastAPI**, **SQLAlchemy 2.x**, **Alembic**, **Pydantic v2**, **Argon2**, and **PyJWT**.

## Project Structure

```
Backend/
├── alembic/                 # Database migrations
├── app/
│   ├── core/                # Config, DB session, Argon2/JWT security, error handling
│   ├── middleware/          # Auth & RBAC dependencies
│   ├── models/              # All 11 relational ORM entities & enums
│   ├── routers/             # REST API endpoints (/api/v1/*)
│   ├── schemas/             # Pydantic request/response schemas
│   ├── services/            # Business logic & validation
│   ├── main.py              # FastAPI application entrypoint
│   └── seed.py              # Idempotent sample data seeder
├── docs/API_DOCUMENTATION.md
├── tests/                   # Automated unit & end-to-end journey tests
├── .env.example
├── alembic.ini
└── requirements.txt
```

## Setup & Run

1. **Create environment file**
   ```bash
   cd Backend
   copy .env.example .env
   ```

2. **Install dependencies**
   ```bash
   pip install -r requirements.txt
   ```

3. **Run database migrations**
   ```bash
   alembic upgrade head
   ```
   This applies the full migration chain from `0001_initial_schema` through `0005_user_skill_desc_price`, including booking/session fields, badge metadata, skill category normalization, and user skill descriptions and prices.

   The default SQLite database is `Backend/skillswap.db` (or the path configured by `DATABASE_URL`). This repository currently tracks that populated development database. Preserve a backup before database work, and do not include local database changes in feature commits. For a reproducible database, use the tracked Alembic migrations and optional seed script rather than relying on developer-specific records.

4. **Seed sample data (optional)**
   ```bash
   python -m app.seed
   ```
   Run this only when you want the sample records in your selected database.

5. **Start the API server**
   ```bash
   uvicorn app.main:app --reload --port 8000
   ```
   Interactive OpenAPI docs are available at `http://localhost:8000/docs`.

## Running Tests

```bash
cd Backend
python -m unittest discover -s tests -v
```

## Real Email 2FA (Free via Gmail SMTP)

To send real 6-digit OTP emails for 2FA:
1. Enable 2-Step Verification on your Gmail account and create an **App Password**.
2. Set these values in `Backend/.env`:
   ```env
   SMTP_HOST=smtp.gmail.com
   SMTP_PORT=587
   SMTP_USER=your.email@gmail.com
   SMTP_PASSWORD=your-16-char-app-password
   SMTP_FROM=your.email@gmail.com
   SMTP_USE_TLS=true
   ```
3. When `SMTP_USER` / `SMTP_PASSWORD` are left blank, `/api/v1/auth/2fa/send` automatically runs in `mock` mode and returns `dev_otp` in development.
