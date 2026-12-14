import os
import psycopg
import secrets

from contextlib import asynccontextmanager
from fastapi import FastAPI, Header, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field


DATABASE_URL = os.getenv("DATABASE_URL", "")


def get_db():
    if not DATABASE_URL:
        raise HTTPException(
            status_code=503,
            detail="Database is not configured."
        )

    return psycopg.connect(DATABASE_URL)


@asynccontextmanager
async def lifespan(app: FastAPI):
    with get_db() as conn:
        conn.execute("""
            CREATE TABLE IF NOT EXISTS public_vaults (
                token TEXT PRIMARY KEY,
                envelope TEXT NOT NULL
            )
        """)
    yield


app = FastAPI(
    title="VaultGuard Public Demo",
    lifespan=lifespan
)


app.add_middleware(
    CORSMiddleware,
    allow_origins=[
    "https://vaultguard-password-manager-beta.vercel.app",
    "https://vaultguard-password-manager-lu4y5xot6-v-6cad.vercel.app"
],
    allow_credentials=False,
    allow_methods=["GET", "PUT", "OPTIONS"],
    allow_headers=["Content-Type", "X-Vault-Token"],
)


class Envelope(BaseModel):
    version: int = Field(ge=1, le=1)
    salt: str = Field(min_length=16, max_length=128)
    iv: str = Field(min_length=8, max_length=128)
    ciphertext: str = Field(
        min_length=1,
        max_length=2_000_000
    )


def check_token(token):
    if not token or len(token) < 40 or len(token) > 200:
        raise HTTPException(
            status_code=401,
            detail="Invalid vault token."
        )


@app.get("/api/health")
def health():
    return {"status": "ok"}


@app.get("/api/vault")
def get_vault(
    x_vault_token: str | None = Header(default=None)
):
    check_token(x_vault_token)

    with get_db() as conn:
        row = conn.execute(
            "SELECT envelope FROM public_vaults WHERE token = %s",
            (x_vault_token,)
        ).fetchone()

    return {
        "exists": bool(row),
        "envelope": row[0] if row else None
    }


@app.put("/api/vault")
def put_vault(
    payload: Envelope,
    x_vault_token: str | None = Header(default=None)
):
    check_token(x_vault_token)

    with get_db() as conn:
        conn.execute(
            """
            INSERT INTO public_vaults (token, envelope)
            VALUES (%s, %s)
            ON CONFLICT (token)
            DO UPDATE SET envelope = EXCLUDED.envelope
            """,
            (x_vault_token, payload.model_dump_json())
        )

    return {"saved": True}


if __import__("pathlib").Path("dist").exists():
    from fastapi.responses import FileResponse
    from fastapi.staticfiles import StaticFiles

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
