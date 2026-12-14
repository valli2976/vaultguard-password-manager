# VaultGuard — Secure Password Manager

Premium dark-themed password manager portfolio project.

## Stack
React + Vite, FastAPI, browser Web Crypto API (PBKDF2-SHA-256 + AES-256-GCM), SQLite, Docker.

## Run with Docker
1. Copy `.env.example` to `.env` and set a long random `APP_ACCESS_PASSWORD`.
2. Run `docker compose up --build`.
3. Open http://localhost:8000.

## Run without Docker
Backend: `cd backend && pip install -r requirements.txt` then set `APP_ACCESS_PASSWORD` and run `uvicorn main:app --reload --port 8000`.
Frontend: `cd frontend && npm install && npm run dev`. Set `VITE_API_URL=http://127.0.0.1:8000` in `frontend/.env`.

## Deploy on Render
Push to GitHub, create a Docker Web Service, set `APP_ACCESS_PASSWORD`, and attach a persistent disk mounted at `/var/data`. Set `DB_PATH=/var/data/vaultguard.db`. Check current Render pricing and persistent disk availability.

## Security scope
Educational single-shared-vault portfolio MVP, not an audited production password manager. Anyone with the app access password can access the same vault. Do not store real or critical credentials in a public demo. The master password is used in the browser and is never sent to the backend. The server stores only encrypted data. Lost master passwords cannot be recovered. Back up encrypted vault data securely. Use a unique access password and HTTPS.
