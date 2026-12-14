# VaultGuard — Secure Password Manager

A modern password manager built with React, FastAPI, and PostgreSQL (Neon), featuring browser-side encryption and a responsive dashboard.

**Live Demo:** https://vaultguard-password-manager-beta.vercel.app/

## Features

- Secure credential storage
- AES-256-GCM encryption
- PBKDF2-SHA-256 key derivation
- Password generator
- Search and manage saved credentials
- Show, hide, and copy passwords
- Separate vault for each browser
- Responsive dark-themed dashboard

## Tech Stack

- Frontend: React, Vite, JavaScript
- Backend: Python, FastAPI
- Database: PostgreSQL (Neon)
- Security: Web Crypto API, AES-256-GCM
- Key Derivation: PBKDF2-SHA-256
- Deployment: Vercel, Render

## System Architecture

```mermaid
flowchart TD
    A[User] --> B[React Frontend - Vercel]
    B --> C[Browser-generated Vault Token]
    C --> D[Master Password]
    D --> E[PBKDF2-SHA-256]
    E --> F[AES-256-GCM Encryption]
    F --> G[Encrypted Vault Data]
    G --> H[FastAPI Backend - Render]
    H --> I[PostgreSQL Database - Neon]
    I --> H
    H --> B
```

## How It Works

1. **Vault Identification:** The browser generates a unique random vault token and stores it locally.
2. **Master Password:** The user creates or enters their master password.
3. **Key Derivation:** PBKDF2-SHA-256 derives an encryption key from the master password.
4. **Encryption:** AES-256-GCM encrypts credentials in the browser.
5. **Backend Communication:** The encrypted vault data is sent to the FastAPI backend using the vault token.
6. **Storage:** PostgreSQL stores the encrypted vault data.
7. **Decryption:** When the vault is unlocked, the browser decrypts the stored data.

## Live Demo

Live application: https://vaultguard-password-manager-beta.vercel.app/

- Frontend hosting: Vercel
- Backend hosting: Render
- Database hosting: Neon PostgreSQL

## Run Locally

### Prerequisites

- Python
- Node.js and npm
- PostgreSQL database

### 1. Clone the repository

```bash
git clone https://github.com/valli2976/vaultguard-password-manager.git
cd vaultguard-password-manager
```

### 2. Configure the database

Set the PostgreSQL connection string using the `DATABASE_URL` environment variable.

For Windows Command Prompt:

```bash
set DATABASE_URL=your_postgresql_connection_string
```

For PowerShell:

```powershell
$env:DATABASE_URL="your_postgresql_connection_string"
```

### 3. Start the backend

```bash
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
python -m uvicorn main:app --host 127.0.0.1 --port 8000
```

### 4. Start the frontend

Open another terminal:

```bash
cd frontend
npm install
```

Create a `.env` file inside the frontend folder:

```env
VITE_API_URL=http://127.0.0.1:8000
```

Start the frontend:

```bash
npm run dev
```

Open this address in your browser:

http://localhost:5173/

## Deployment

The project is deployed using:

- **Frontend:** Vercel
- **Backend:** Render
- **Database:** Neon PostgreSQL

### Backend Environment Variable

Configure the following variable in Render:

- `DATABASE_URL`: PostgreSQL connection string from Neon.

### Frontend Environment Variable

Configure the following variable in Vercel:

- `VITE_API_URL`: Render backend URL.

## Security Disclaimer

VaultGuard is an educational portfolio project and has not undergone an independent professional security audit.

- Vault tokens are generated and stored in the browser.
- Losing browser storage may result in losing access to the vault.
- The master password is not stored on the server.
- Anyone who obtains a vault token may be able to access its encrypted data.
- Lost master passwords cannot be recovered.

Do not store real or critical passwords in this public demonstration. Use dummy credentials only.

## Author

GitHub: https://github.com/valli2976
