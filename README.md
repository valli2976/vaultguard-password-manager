# VaultGuard — Secure Password Manager

A modern password manager built with React, FastAPI, and PostgreSQL, featuring browser-side encryption and a responsive dashboard.

 **Live Demo:** https://vaultguard-password-manager-beta.vercel.app

## Features

- Secure credential storage
- AES-256-GCM encryption
- PBKDF2-SHA-256 key derivation
- Password generator
- Search and manage saved credentials
- Show, hide, and copy passwords
- Responsive dark-themed dashboard

## Tech Stack

- Frontend: React, Vite, JavaScript
- Backend: Python, FastAPI
- Database: PostgreSQL
- Security: Web Crypto API, AES-256-GCM
- Deployment: Docker, Render

  
## System Architecture

```mermaid
flowchart TD
    A[User] --> B[React Frontend]
    B --> C[Master Password]
    C --> D[Browser Web Crypto API]
    D --> E[PBKDF2-SHA-256]
    E --> F[AES-256-GCM Encryption]
    F --> G[Encrypted Vault Data]
    G --> H[FastAPI Backend]
    H --> I[SQLite Database]
    I --> H
    H --> B
```

## How It Works

1. **Application Access:** The user enters the application access password.
2. **Master Password:** The user creates or enters their master password.
3. **Key Derivation:** PBKDF2-SHA-256 derives an encryption key from the master password.
4. **Encryption:** AES-256-GCM encrypts credentials in the browser.
5. **Backend Communication:** The encrypted vault data is sent to the FastAPI backend.
6. **Storage:** SQLite stores the encrypted vault data.
7. **Decryption:** When the vault is unlocked, the browser decrypts the stored data.



## Live Demo

Live application: **To be added after deployment.**

## Run Locally

### Prerequisites

- Python
- Node.js and npm

### 1. Clone the repository

```bash
git clone https://github.com/valli2976/vaultguard-password-manager.git
cd vaultguard-password-manager
```

### 2. Start the backend

```bash
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
```

Set your application access password:

```bash
set APP_ACCESS_PASSWORD=your-long-random-secret
```

Start the backend:

```bash
python -m uvicorn main:app --host 127.0.0.1 --port 8000
```

### 3. Start the frontend

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Open this address in your browser:

http://localhost:5173/

## Run with Docker

1. Copy `.env.example` to `.env`.
2. Set a strong, unique `APP_ACCESS_PASSWORD`.
3. Set `DB_PATH=/var/data/vaultguard.db`.
4. Run:

```bash
docker compose up --build
```

Open:

http://localhost:8000/

## Deployment

The project can be deployed as a Docker Web Service on Render.

Configure:
- `APP_ACCESS_PASSWORD`: A strong, unique secret.
- `DB_PATH`: `/var/data/vaultguard.db`
- Persistent disk mount: `/var/data`

Add your actual public deployment URL to the Live Demo section after deployment.

## Security Disclaimer

VaultGuard is an educational portfolio project and has not undergone a professional security audit. It currently uses a single shared vault. Anyone with the application access password can access that vault.

Do not store real or critical passwords in a public demonstration. Back up encrypted vault data securely. Lost master passwords cannot be recovered.

## Author

GitHub: https://github.com/valli2976
