# Canara Engineering College (CEC) — AI Campus Assistant
## Full Technical Project Report

**Repository:** `https://github.com/Shrey2104-sys/Simple-chatbot.git` (`main`)  
**Institution:** Canara Engineering College (CEC), Sudheendra Nagar, Benjanapadavu, Bantwal Taluk, Mangaluru – 574219  
**Date:** December 6, 2026

---

## 1. Executive Summary

The **Canara Engineering College (CEC) Information Assistant** is a full-stack, domain-scoped conversational AI web application featuring a split-screen desktop interface (`55%` chat workspace / `45%` real-time 3D stage) built for students, prospective applicants, and faculty at Canara Engineering College.

The system pairs a **Python FastAPI** backend powered by the official `google-genai` SDK (`gemini-3.5-flash-lite` default, configurable via `GEMINI_MODEL`) with a **Vite + React 18 + TypeScript + Tailwind CSS + React Three Fiber** frontend. To prevent hallucinations on sensitive academic records (HOD names, faculty-to-subject mappings, class timetables, fee ranges, and campus transport), the backend implements a **Three-Tier Hybrid Grounding** architecture: verified structured data from [cec_knowledge.json](file:///c:/Users/shrey/Downloads/AIProject/backend/cec_knowledge.json) takes strict priority, followed by scoped Google Search grounding (`types.Tool(google_search=types.GoogleSearch())`) with automatic JSON-only retry fallback, and polite refusal for off-topic or unpublished internal queries.

On the client side, an interactive procedural 3D mascot (**CEC-BOT**) built purely from Three.js geometry primitives (`@react-three/drei`) tracks the user's cursor in real time and transitions visually across `idle`, `thinking`, and `speaking` states inside an obsidian-black and neon-orange cyber-aesthetic UI.

---

## 2. System Architecture & Repository Structure

### 2.1 Monorepo Layout

```text
AIProject/
├── api/
│   └── index.py                     # Vercel Python serverless entrypoint exposing FastAPI app
├── backend/
│   ├── main.py                      # FastAPI routes, hybrid grounding prompt, Gemini client
│   ├── cec_knowledge.json           # Verified CEC campus, leadership, faculty, timetable & fest data
│   ├── requirements.txt             # Backend Python dependencies
│   └── .env.example                 # GEMINI_API_KEY template
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── ChatPanel.tsx        # Glassmorphic chat UI, quick prompts, Markdown GFM tables
│   │   │   └── RobotAssistant.tsx   # Procedural 3D R3F robot, cursor tracking & state emissives
│   │   ├── types/
│   │   │   └── chat.ts              # Shared TypeScript interfaces
│   │   ├── App.tsx                  # Split-screen layout, /api integration & state machine
│   │   ├── index.css                # Tailwind directives, custom scrollbars, Markdown CSS
│   │   ├── main.tsx                 # React 18 root mount
│   │   └── vite-env.d.ts            # Vite client ambient types
│   ├── .env.example                 # VITE_API_URL=http://localhost:8000/api
│   ├── index.html                   # HTML shell (#050505 dark theme)
│   ├── package.json                 # React 18 + R3F v8 + Drei v9 + Tailwind v3 dependencies
│   ├── postcss.config.js
│   ├── tailwind.config.js           # Custom cec obsidian/orange palette tokens
│   ├── tsconfig.json
│   ├── tsconfig.app.json
│   ├── tsconfig.node.json
│   └── vite.config.ts               # Vite dev server (:5173) and production bundler
├── .gitignore                       # Ignores .env, **/.env, node_modules, dist, __pycache__, .vercel
├── README.md                        # Local setup, GitHub push & Vercel deployment guide
├── requirements.txt                 # Root production Python dependencies for Vercel
└── vercel.json                      # Unified Vercel frontend build + /api/* serverless rewrite
```

### 2.2 High-Level Architecture Diagram

```mermaid
flowchart LR
    U["User Browser (Desktop 55/45 or Mobile Stacked)"] --> FE["Vite React 18 SPA (frontend/dist)"]
    FE -->|"useFrame() 60fps"| R3F["Procedural 3D Robot (RobotAssistant.tsx)"]
    FE -->|"POST /api/chat"| VR["Vercel Rewrite / Local Uvicorn"]
    VR -->|"api/index.py -> backend/main.py"| API["FastAPI App (main.py)"]
    API -->|"Dynamic Read (__file__)"| KB["Verified Knowledge Base (cec_knowledge.json)"]
    API -->|"Tier 1+2: System Instruction + GoogleSearch"| GM["Google GenAI SDK (gemini-3.5-flash-lite)"]
    API -->|"429/Tool Error Fallback"| GM2["JSON-Only Grounded Retry"]
```

### 2.3 Chat Request & Bot State Lifecycle

```mermaid
sequenceDiagram
    participant User
    participant ChatPanel
    participant App
    participant FastAPI as "FastAPI (/api/chat)"
    participant Gemini as "google-genai"

    User->>ChatPanel: Click quick-prompt or press Enter
    ChatPanel->>App: onSendMessage(text)
    App->>App: setBotState("thinking"), setIsLoading(true)
    Note over App: Robot visor/eyes pulse dark amber (#D97706/#B45309), antennas spin faster
    App->>FastAPI: POST /api/chat { history, message }
    FastAPI->>FastAPI: Load cec_knowledge.json + build system_instruction
    FastAPI->>Gemini: generate_content(temperature=0.1, tools=[GoogleSearch])
    alt Search grounding error (e.g. 429 quota)
        FastAPI->>Gemini: Retry generate_content(temperature=0.1, no tools)
    end
    Gemini-->>FastAPI: Grounded Markdown reply
    FastAPI-->>App: 200 OK { reply, bot_state: "speaking" }
    App->>App: Append message, setBotState("speaking")
    Note over App: Visor & eyes pulse blazing neon orange (#FF5500, up to 3.5) for 3000ms
    App->>App: setTimeout(3000ms) -> setBotState("idle")
```

---

## 3. Backend Engineering (`/backend` & `/api`)

### 3.1 API Endpoints & Data Contracts

Implemented in [main.py](file:///c:/Users/shrey/Downloads/AIProject/backend/main.py) and exposed to Vercel via [index.py](file:///c:/Users/shrey/Downloads/AIProject/api/index.py):

| Route | Method | Request Schema | Response Schema | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| `/api/health` | `GET` | — | `{"status": "ok"}` | Health check for local dev and Vercel deployment |
| `/api/chat` | `POST` | `ChatRequest { history: ChatHistoryItem[], message: string }` | `ChatResponse { reply: string, bot_state: "speaking" }` | Grounded conversational campus Q&A |

- **CORS Configuration:** Allows `http://localhost:5173` and `http://127.0.0.1:5173` for local Vite development; in production on Vercel, frontend and `/api/*` share the same origin.
- **Path Resolution:** `KNOWLEDGE_PATH = os.path.join(os.path.dirname(__file__), "cec_knowledge.json")` ensures `cec_knowledge.json` resolves reliably regardless of working directory inside Vercel's Python serverless runtime.
- **Dynamic Knowledge Loading:** `load_cec_knowledge()` reads and parses `cec_knowledge.json` per request, so edits to faculty allocations, timetables, or campus info take effect immediately without modifying application code.
- **Model Configuration:** `MODEL_NAME = os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite")` with `temperature=0.1`.

> [!NOTE]
> During initial live API testing, the configured API key returned `404 NOT_FOUND` for `gemini-2.5-flash` (`This model models/gemini-2.5-flash is no longer available to new users. Please update your code to use models/gemini-3.5-flash-lite`). `MODEL_NAME` was updated to default to `gemini-3.5-flash-lite` while remaining overridable via `GEMINI_MODEL`.

### 3.2 Three-Tier Hybrid Grounding & Fallback

`build_system_instruction()` enforces a strict three-tier resolution hierarchy inside `system_instruction`:

1. **Tier 1 — Internal Verified JSON (Highest Priority):**
   - Authoritative source for leadership, department HODs, 5th-semester ISE/CSE subject-to-faculty allocations, Section VB timetable, bus counts, admissions/fee ranges, branch intakes, and campus facilities.
   - Permits calculated batch/section size estimates derived from `branch_intakes` and `section_structure` (e.g., `180` annual intake across `3` sections A, B, C $\approx$ `60` students per section), while noting that exact roll-list counts belong to the respective department office.
   - Never overridden by web search results.
2. **Tier 2 — Public Web Fallback via Google Search:**
   - Uses `tools=[types.Tool(google_search=types.GoogleSearch())]` strictly scoped to `"Canara Engineering College Benjanapadavu"` (`canaraengineering.in`) for public CEC questions not covered in `cec_knowledge.json` (e.g., placement statistics or broader public details).
3. **Tier 3 — Honest Refusal & Off-Topic Guardrail:**
   - Refuses private/unpublished internal data (e.g., cabin numbers or unpublished section timetables) and advises checking the respective department notice board.
   - Politely declines all non-CEC queries (weather, trivia, coding homework, other colleges).
4. **Resilience Retry:**
   - If the grounded call with `tools=[types.Tool(google_search=types.GoogleSearch())]` raises an exception (such as `429 RESOURCE_EXHAUSTED` on keys without Search Grounding quota), `chat_endpoint` logs `Grounding error: ...` and automatically retries once without `tools` using the verified JSON system prompt.

### 3.3 Verified Knowledge Base ([cec_knowledge.json](file:///c:/Users/shrey/Downloads/AIProject/backend/cec_knowledge.json))

| Section | Contents |
| :--- | :--- |
| `college_info` | Name, Sudheendra Nagar (Benjanapadavu) address, established `2001`, parent body (`Canara High School Association`) and founder (`Ammembal Subba Rao Pai`, 1891), VTU affiliation, `NAAC A Grade` / `NBA Accredited` / `AICTE Approved`, CET code `E123`, `26` acres, `admissions_and_fees` (KCET, COMEDK, Management Quota ranges + admissions contact), `section_structure`, `student_metrics` (`664–750` annual intake across 7 branches; `1,500–2,200+` total), `transport` (`18` buses, `11` routes), `facilities` (`8` items), and `annual_fest` (`AAKRITI`) |
| `leadership` | Principal (`Dr. Mahesh Prasanna K`), Dean Academics (`Dr. Demian Antony D'Mello`), HODs: ISE (`Dr. Ganesh Pai`), CSE (`Dr. Rajgopal K T`), AIML (`Dr. Basappa B Kodada`), ECE (`Dr. Raghavendra M Shetty K`) |
| `faculty_subjects` | **9 verified 5th-Sem ISE (Section VB) courses** transcribed from Form-4A (`BCS501`, `BCS502`, `BCS503`, `BAIL504`, `BCS515B`, `BIS586`, `BRMK557`, `BCS508`, `BNSK559 / BPEK559 / BYOK559` with L-T-P-S, credits, and instructors) + **5 editable 5th-Sem CSE placeholders** |
| `timetables` | Complete **ISE Sem 5 Section VB** (`Form - 4A`, AY `2026-27`, Scheme `2022`, effective `07/09/2026`, Room `LH 105`, Class Adviser `Ms. Yashaswini K L`, morning/lunch breaks, Monday–Saturday period schedule) |
| `clubs` | `IEEE Student Branch`, `Coding & Tech Club`, `Cultural & Literary Clubs` |

---

## 4. Frontend Engineering (`/frontend`)

### 4.1 Tech Stack & Dependency Compatibility

Configured in [package.json](file:///c:/Users/shrey/Downloads/AIProject/frontend/package.json):
- **Core:** `react@^18.3.1`, `react-dom@^18.3.1`, `typescript@^5.6.3`, `vite@^5.4.11`
- **3D Graphics:** `@react-three/fiber@^8.17.10` and `@react-three/drei@^9.114.3` paired with `three@^0.169.0` (pinned to R3F v8 / Drei v9 for full React 18 compatibility)
- **UI & Markdown:** `tailwindcss@^3.4.15`, `lucide-react@^0.460.0`, `react-markdown@^9.0.1`, `remark-gfm@^4.0.0`

### 4.2 Split-Screen Layout & Obsidian-Orange Design System

Implemented across [App.tsx](file:///c:/Users/shrey/Downloads/AIProject/frontend/src/App.tsx), [ChatPanel.tsx](file:///c:/Users/shrey/Downloads/AIProject/frontend/src/components/ChatPanel.tsx), [index.css](file:///c:/Users/shrey/Downloads/AIProject/frontend/src/index.css), and [tailwind.config.js](file:///c:/Users/shrey/Downloads/AIProject/frontend/tailwind.config.js):

- **Responsive Viewport (`100vh`):** `lg:w-[55%]` left chat panel and `lg:w-[45%]` right 3D stage on desktop; stacked (`h-[38vh]` 3D stage above `h-[62vh]` chat) on smaller viewports.
- **Color Tokens:**
  - Base Canvas: `#050505` (Pitch Obsidian Black)
  - Glassmorphic Surfaces: `#0E0B09/70` (`backdrop-blur-md`, `border-[#EA580C]/20`) on bot cards and bottom input bar; `#0A0807/80` (`backdrop-blur-xl`) on the top header
  - Primary Accent: `#EA580C` (`#F97316` hover, `rgba(234, 88, 12, 0.35)` glow) on user message bubbles and the Send button
  - Deep Ember & Highlights: `#9A3412` scrollbars, `#FB923C` bold Markdown highlights, `#F5F5F4` primary text, `#A8A29E` timestamps/metadata
- **Layered Ambient Glows (`z-0`, `pointer-events-none`):** Contained inside an `inset-0 overflow-hidden` backdrop behind `bg-transparent relative z-10` message scrolling:
  - Top-left: `-left-20 -top-20 w-96 h-96 bg-[#EA580C]/30 blur-[120px]`
  - Center-right: `top-1/2 -right-24 w-80 h-80 bg-[#9A3412]/35 blur-[110px]`
  - Bottom-left: `-bottom-24 left-10 w-96 h-96 bg-[#7C2D12]/35 blur-[120px]`
- **Cyber-Aesthetic Header Bar:**
  - Glowing `w-10 h-10` graduation-cap emblem (`from-[#EA580C]/25 to-[#431407]/40`, `border-[#EA580C]/50`)
  - Dual-tone title: `Canara Engineering College / AI Campus Assistant` + monospace micro-tags (`BENJANAPADAVU • VTU AFFILIATED • CET: E123`)
  - Centered `1px` neon-orange bottom gradient hairline
  - `Clear Chat` (`RotateCcw`) reset button paired with the telemetry status pill (`IDLE` / `THINKING` / `SPEAKING`) featuring a dual-layer pulsing radar dot.
- **Chat Ergonomics:** Four quick-prompt chips (`5th Sem ISE Faculty`, `Who is the ISE HOD?`, `College Location & Buses`, `Campus Clubs`), GFM Markdown table styling in `.cec-markdown`, `Enter`-to-send input lock during requests, and direct `messageListRef.current.scrollTo(...)` auto-scrolling.

### 4.3 Procedural 3D Robot Mascot ([RobotAssistant.tsx](file:///c:/Users/shrey/Downloads/AIProject/frontend/src/components/RobotAssistant.tsx))

Built without external `.glb` assets using `@react-three/drei` primitives (`RoundedBox`, `Sphere`, `Cylinder`, `Torus`) inside `<Canvas camera={{ position: [0, 0.35, 5.1], fov: 42 }}>`:

- **Chassis & Lighting:** Matte carbon-black metallic armor (`color="#111111"`, `metalness={0.85}`, `roughness={0.25}`), `<Environment preset="city" />`, warm white key light, `#EA580C` directional rim light, dynamic point light, radial dark-orange ambient vignette, and restricted `<OrbitControls enableZoom={false} enablePan={false} />`.
- **Cursor Tracking (`useFrame`):** Tracks `window` `pointermove` coordinates in a mutable `pointerRef` and smoothly interpolates `headGroupRef.current.rotation` (`x` and `y`) using `THREE.MathUtils.lerp`.

#### Robot Animation State Machine

```mermaid
stateDiagram-v2
    [*] --> idle
    idle --> thinking: "User submits prompt"
    thinking --> speaking: "POST /api/chat returns 200 OK"
    thinking --> idle: "Request error"
    speaking --> idle: "3000ms timer expires"
```

| State | Visor / Eyes / Chest Core | Motion Behavior |
| :--- | :--- | :--- |
| `idle` | Steady `#EA580C` (`emissiveIntensity: 1.6`), periodic eye blink every `4.5s` | Gentle sinusoidal hover + cursor tracking |
| `thinking` | Pulsing `#D97706` / `#B45309` (`0.8`–`2.8` intensity) | Faster antenna oscillation + Y-axis rotation + inquisitive head tilt (`rotation.z`) |
| `speaking` | Blazing `#FF5500` / `#EA580C` (`1.8`–`3.5` intensity) | Rhythmic dual-harmonic voice wave synced with eye and visor scale pulses for `3s` |

---

## 5. Deployment, Security & Version Control

### 5.1 Unified Vercel Deployment

- **[vercel.json](file:///c:/Users/shrey/Downloads/AIProject/vercel.json):** Builds the React frontend (`cd frontend && npm install && npm run build` → `frontend/dist`) and rewrites `/api/(.*)` to `/api/index.py`.
- **[requirements.txt](file:///c:/Users/shrey/Downloads/AIProject/requirements.txt) & [backend/requirements.txt](file:///c:/Users/shrey/Downloads/AIProject/backend/requirements.txt):** Lightweight production dependencies (`fastapi`, `google-genai`, `python-dotenv`, `pydantic`).
- **Environment Variable Routing:** [App.tsx](file:///c:/Users/shrey/Downloads/AIProject/frontend/src/App.tsx) resolves `const API_BASE_URL = import.meta.env.VITE_API_URL || "/api";`, allowing seamless same-origin `/api/chat` requests on Vercel while supporting `VITE_API_URL=http://localhost:8000/api` (or `:8001/api`) locally.

### 5.2 Secret Hygiene & Git History

[`.gitignore`](file:///c:/Users/shrey/Downloads/AIProject/.gitignore) strictly excludes `.env`, `**/.env`, `.env.local`, `**/.env.local`, `node_modules/`, `frontend/dist/`, `backend/__pycache__/`, `**/__pycache__/`, `backend/venv/`, `.venv/`, and `.vercel/`. Verified with `git check-ignore -v` prior to the initial commit.

| Commit | Message | Scope |
| :--- | :--- | :--- |
| `67ec75b` | `feat: CEC AI campus assistant with R3F 3D bot` | Initial monorepo, FastAPI, R3F 3D robot, Vercel config |
| `b8346d8` | `fix: wire FastAPI serverless entrypoint at /api/index.py for Vercel` | Added `api/index.py` and updated `vercel.json` rewrite |
| `2b14e2d` | `feat: add CEC founder, fee ranges, and section breakdown to knowledge base` | Added founder, fee estimates, and section-size rules |
| `0154be5` | `feat: add Google Search grounding fallback for public CEC queries` | Three-tier hybrid grounding system prompt & search tool |
| `37171c5` | `fix: use typed GoogleSearch tool with retry fallback and add Aakriti fest info` | Typed `GoogleSearch`, unconditional retry fallback, AAKRITI fest |

---

## 6. Verification & Observed Results

| Check | Outcome | Observed Details |
| :--- | :--- | :--- |
| **Backend Syntax & Knowledge Loader** | Passed | `python -m py_compile backend/main.py`, `api/index.py` route inspection (`/api/health`, `/api/chat`), and JSON validation of `cec_knowledge.json` (`10,876+` chars) all exited `0`. |
| **Frontend TypeScript & Vite Build** | Passed | `npm run build` (`tsc -b && vite build`) compiled `2,417` modules with `0` TypeScript errors. |
| **Local API Verification (`127.0.0.1:8001`)** | Passed | `GET /api/health` returned `{"status": "ok"}`. `POST /api/chat` passed for ISE HOD (`Dr. Ganesh Pai`), CET/intake metrics (`E123`, `26` acres, `18` buses, `180` ISE), founder & fees, Section VB batch estimate (`~60` students), AAKRITI fest summary, and off-topic refusal (`capital of France`). |
| **Browser End-to-End Verification (`localhost:5173`)** | Passed | Verified `1280×800` split-screen layout, obsidian-black/neon-orange theme, ambient glow visibility, `y: 0` pinned header, 3D robot framing, `Clear Chat` reset, Markdown table rendering (`5th Sem ISE Faculty`), `200 OK` `/api/chat` requests, and zero console/network errors. |
| **Google Search Grounding Quota Check** | Partial / Key-Dependent | Live calls with `google_search` attached returned `429 RESOURCE_EXHAUSTED` on the current free-tier Gemini key; the retry fallback automatically recovers and answers using verified JSON grounding. |

---

## 7. Known Limitations & Future Roadmap

1. **Tier 2 Live Web Search Quota:** Enabling billing or Search Grounding quota on the `GEMINI_API_KEY` configured in Google AI Studio / Vercel is required for live `GoogleSearch` web lookups to execute without falling back to Tier 1 JSON.
2. **CSE & Other Branch Timetables:** `faculty_subjects` currently includes editable placeholders for 5th-sem CSE and full Form-4A data for 5th-sem ISE Section VB; additional sections (`VA`, `VC`), semesters, and branches (`CSE`, `AIML`, `ECE`, `CSD`, `CSBS`, `Mechanical`) can be added directly to `backend/cec_knowledge.json`.
3. **Production Deployment Verification:** While the repository is pushed to `main` on GitHub and configured via `vercel.json` and `api/index.py`, live verification on the deployed `*.vercel.app` URL (including `GEMINI_API_KEY` set in Vercel Environment Variables) should be confirmed on Vercel after build completion.
4. **Bundle Code Splitting:** `vite build` reports a standard chunk-size notice (`dist/assets/index-*.js` ~`1.23 MB` raw / `348 kB` gzip due to Three.js); optional `manualChunks` splitting in `vite.config.ts` can further optimize initial page load.
