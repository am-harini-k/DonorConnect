# BloodFlow Backend (FastAPI + Supabase PostgreSQL + PostGIS)

Backend service for **BloodFlow – Emergency Blood Donation Coordination**.
Currently scaffolded for **Phase 1** (database schema, SQL migrations, FastAPI app skeleton, configuration, and JWT security utilities).

## Folder Layout

```text
backend/
├── .env.example
├── pyproject.toml
├── requirements.txt
├── migrations/
│   ├── 001_extensions_and_enums.sql
│   ├── 002_profiles_hospitals_staff.sql
│   ├── 003_rls_policies.sql
│   └── 004_seed_dev_hospitals.sql
├── app/
│   ├── main.py
│   ├── core/
│   │   ├── config.py
│   │   ├── logging.py
│   │   └── security.py
│   ├── models/
│   │   └── enums.py
│   ├── schemas/
│   ├── services/
│   └── api/
│       └── v1/
│           ├── router.py
│           └── routes/
│               └── health.py
└── tests/
    ├── conftest.py
    └── test_phase1_setup.py
```

## Local Setup (Without Real Supabase Credentials Yet)

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
copy .env.example .env
uvicorn app.main:app --reload --port 8000
```

## Running Tests

```powershell
cd backend
.\.venv\Scripts\python.exe -m pytest -v
```

## Applying SQL Migrations to Supabase (When Ready)

Run the files in `migrations/` in order (`001` through `004`) via the Supabase SQL Editor or `supabase db push` / `psql "$DATABASE_URL"`.
