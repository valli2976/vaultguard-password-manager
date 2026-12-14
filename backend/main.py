import os
import hmac
import psycopg

from contextlib import asynccontextmanager
from fastapi import FastAPI, Header, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field


DATABASE_URL = os.getenv("DATABASE_URL", "")
ACCESS = os.getenv("APP_ACCESS_PASSWORD", "")


def get_db():
    if not DATABASE_URL:
        raise HTTPException(
            status_code=503,
            detail="Database connection is not configured."
        )

    return psycopg.connect(DATABASE_URL)


@asynccontextmanager
async def lifespan(app: FastAPI):
    with get_db() as conn:
        conn.execute("""
            CREATE TABLE IF NOT EXISTS vault (
                id INTEGER PRIMARY KEY CHECK (id = 1),
                envelope TEXT NOT NULL
            )
        """)
    yield


app = FastAPI(
    title="VaultGuard API",
    lifespan=lifespan
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "https://vaultguard-password-manager-beta.vercel.app"
    ],
    allow_credentials=False,
    allow_methods=["GET", "PUT", "OPTIONS"],
    allow_headers=["Content-Type", "X-App-Password"],
)


def auth(value):
    if not ACCESS:
        raise HTTPException(
            503,
            "Server access password is not configured."
        )

    if not value or not hmac.compare_digest(value, ACCESS):
        raise HTTPException(
            401,
            "Incorrect app access password."
        )


class Envelope(BaseModel):
    version: int = Field(ge=1, le=1)
    salt: str = Field(min_length=16, max_length=128)
    iv: str = Field(min_length=8, max_length=128)
    ciphertext: str = Field(
        min_length=1,
        max_length=2_000_000
    )


@app.get("/api/health")
def health():
    return {"status": "ok"}


@app.get("/api/vault")
def get_vault(
    x_app_password: str | None = Header(default=None)
):
    auth(x_app_password)

    with get_db() as conn:
        row = conn.execute(
            "SELECT envelope FROM vault WHERE id = 1"
        ).fetchone()

    return {
        "exists": bool(row),
        "envelope": row[0] if row else None
    }


@app.put("/api/vault")
def put_vault(
    payload: Envelope,
    x_app_password: str | None = Header(default=None)
):
    auth(x_app_password)

    with get_db() as conn:
        conn.execute(
            """
            INSERT INTO vault (id, envelope)
            VALUES (1, %s)
            ON CONFLICT (id)
            DO UPDATE SET envelope = EXCLUDED.envelope
            """,
            (payload.model_dump_json(),)
        )

    return {"saved": True}


if __import__("pathlib").Path("dist").exists():
    app.mount(
        "/assets",
        StaticFiles(directory="dist/assets"),
        name="assets"
    )

    @app.get("/{path:path}")
    def frontend(path: str):
        from pathlib import Path

        target = Path("dist") / path

        return FileResponse(
            target if path and target.is_file()
            else "dist/index.html"
        )
