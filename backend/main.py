import os, hmac, sqlite3
from pathlib import Path
from fastapi import FastAPI, Header, HTTPException
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

app = FastAPI(title="VaultGuard API")
ACCESS = os.getenv("APP_ACCESS_PASSWORD", "")
DB = os.getenv("DB_PATH", "./data/vaultguard.db")

def db():
    p = Path(DB); p.parent.mkdir(parents=True, exist_ok=True)
    c = sqlite3.connect(p)
    c.execute("CREATE TABLE IF NOT EXISTS vault (id INTEGER PRIMARY KEY CHECK(id=1), envelope TEXT NOT NULL)")
    return c

def auth(value):
    if not ACCESS:
        raise HTTPException(503, "Server access password is not configured.")
    if not value or not hmac.compare_digest(value, ACCESS):
        raise HTTPException(401, "Incorrect app access password.")

class Envelope(BaseModel):
    version: int = Field(ge=1, le=1)
    salt: str = Field(min_length=16, max_length=128)
    iv: str = Field(min_length=8, max_length=128)
    ciphertext: str = Field(min_length=1, max_length=2_000_000)

@app.get("/api/health")
def health():
    return {"status":"ok"}

@app.get("/api/vault")
def get_vault(x_app_password: str | None = Header(default=None)):
    auth(x_app_password)
    with db() as c:
        row = c.execute("SELECT envelope FROM vault WHERE id=1").fetchone()
    return {"exists": bool(row), "envelope": row[0] if row else None}

@app.put("/api/vault")
def put_vault(payload: Envelope, x_app_password: str | None = Header(default=None)):
    auth(x_app_password)
    with db() as c:
        c.execute("INSERT INTO vault(id,envelope) VALUES(1,?) ON CONFLICT(id) DO UPDATE SET envelope=excluded.envelope", (payload.model_dump_json(),))
    return {"saved": True}

if Path("dist").exists():
    app.mount("/assets", StaticFiles(directory="dist/assets"), name="assets")
    @app.get("/{path:path}")
    def frontend(path: str):
        target = Path("dist") / path
        return FileResponse(target if path and target.is_file() else "dist/index.html")
