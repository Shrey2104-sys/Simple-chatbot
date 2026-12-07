# Canara Engineering College (CEC) — AI Campus Assistant

A full-stack **Canara Engineering College (CEC)** information assistant featuring a split-screen layout:
- **Left Panel (55%):** Interactive grounded chat UI with quick-prompt chips, Markdown table/list rendering, clear-chat control, and live status badge (`Idle` / `Thinking` / `Speaking`).
- **Right Panel (45%):** Real-time procedural 3D robot mascot built with React Three Fiber (`@react-three/fiber` + `@react-three/drei`) featuring smooth cursor tracking, sinusoidal hover, and state-driven animations (`idle` | `thinking` | `speaking`).

---

## Project Structure

```text
AIProject/
├── backend/
│   ├── main.py               # FastAPI server + google-genai (/api/chat, /api/health)
│   ├── cec_knowledge.json    # Grounded CEC campus, leadership, faculty, timetable & clubs data
│   ├── requirements.txt      # Production Python dependencies
│   └── .env.example          # GEMINI_API_KEY template
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── ChatPanel.tsx       # Chat UI, quick prompts, Markdown rendering
│   │   │   └── RobotAssistant.tsx  # Procedural 3D robot & R3F Canvas
│   │   ├── types/
│   │   │   └── chat.ts             # Shared TypeScript interfaces
│   │   ├── App.tsx                 # Split-screen layout & state machine
│   │   ├── index.css               # Tailwind & Markdown styles
│   │   └── main.tsx
│   ├── .env.example          # VITE_API_URL=http://localhost:8000/api
│   ├── package.json
│   └── vite.config.ts
├── .gitignore
├── vercel.json               # Unified Vercel frontend + Python FastAPI deployment config
└── README.md
```

---

## Prerequisites

- **Python 3.10+**
- **Node.js 18+** & **npm**
- **Git**
- A **Google Gemini API key** from Google AI Studio

---

## Local Development

### 1. Backend Setup (`/backend`)

1. Navigate to the backend folder and create a virtual environment:
   ```bash
   cd backend
   python -m venv venv
   ```

2. Activate the virtual environment:
   - **Windows (PowerShell):**
     ```powershell
     .\venv\Scripts\Activate.ps1
     ```
   - **macOS / Linux:**
     ```bash
     source venv/bin/activate
     ```

3. Install dependencies (plus `uvicorn` for local development):
   ```bash
   pip install -r requirements.txt uvicorn
   ```

4. Configure your Gemini API key:
   ```bash
   cp .env.example .env
   ```
   Open `backend/.env` and set:
   ```env
   GEMINI_API_KEY=your_actual_gemini_api_key_here
   ```

5. Start the FastAPI server:
   ```bash
   uvicorn main:app --reload --port 8000
   ```
   - Health check: `GET http://localhost:8000/api/health`
   - Chat endpoint: `POST http://localhost:8000/api/chat`

### 2. Frontend Setup (`/frontend`)

1. Open a new terminal and navigate to `frontend`:
   ```bash
   cd frontend
   ```

2. Install npm packages:
   ```bash
   npm install
   ```

3. Configure the local backend API URL:
   ```bash
   cp .env.example .env
   ```
   This sets `VITE_API_URL=http://localhost:8000/api` for local dev (in production on Vercel, the frontend falls back to `/api`).

4. Start the Vite development server:
   ```bash
   npm run dev
   ```
   Open `http://localhost:5173` in your browser.

---

## Push to GitHub

From the repository root directory:

```bash
git init
git add .
git status
git commit -m "Configure CEC AI Campus Assistant for unified Vercel deployment"
git branch -M main
git remote add origin https://github.com/Shrey2104-sys/Simple-chatbot.git
git push -u origin main
```

> **Note:** Verify `git status` before committing to ensure `.env`, `backend/.env`, `frontend/.env`, `node_modules/`, and `frontend/dist/` are ignored by `.gitignore`.

---

## Deploy on Vercel (Unified Frontend + FastAPI)

This repository includes `vercel.json` at the root to build the Vite React app (`frontend/dist`) and route `/api/*` requests directly to `backend/main.py`.

1. Go to [Vercel Dashboard](https://vercel.com/new) and click **Add New... → Project**.
2. Import your GitHub repository: `Shrey2104-sys/Simple-chatbot`.
3. Keep the **Root Directory** as `./` (repository root). Vercel will automatically read `vercel.json`.
4. Expand **Environment Variables** and add:
   - **Name:** `GEMINI_API_KEY`
   - **Value:** `<your_actual_gemini_api_key>`
   - *(Optional)* **Name:** `GEMINI_MODEL` | **Value:** `gemini-3.5-flash-lite`
5. Do **not** set `VITE_API_URL` in Vercel (the frontend automatically uses `/api` in production).
6. Click **Deploy**.
7. Once deployed, verify:
   - `https://<your-vercel-domain>/api/health` returns `{"status":"ok"}`
   - `https://<your-vercel-domain>/` loads the split-screen UI and responds via `/api/chat`.

### Updating Faculty & Campus Data
Edit `backend/cec_knowledge.json` and push to `main`—Vercel will redeploy automatically and `backend/main.py` resolves `cec_knowledge.json` relative to `__file__`.

---

## Contributors

- **Shrey** ([@Shrey2104-sys](https://github.com/Shrey2104-sys))
- **Shamith A. Naiga** ([@shamithanaiga-gif](https://github.com/shamithanaiga-gif))

