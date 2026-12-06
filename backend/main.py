import json
import os
from typing import Literal

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from google import genai
from google.genai import types
from pydantic import BaseModel, Field

load_dotenv()

KNOWLEDGE_PATH = os.path.join(os.path.dirname(__file__), "cec_knowledge.json")
MODEL_NAME = os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite")

app = FastAPI(
    title="Canara Engineering College (CEC) Information Assistant API",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class ChatHistoryItem(BaseModel):
    role: Literal["user", "model"]
    text: str


class ChatRequest(BaseModel):
    history: list[ChatHistoryItem] = Field(default_factory=list)
    message: str = Field(..., min_length=1)


class ChatResponse(BaseModel):
    reply: str
    bot_state: Literal["speaking"] = "speaking"


def load_cec_knowledge() -> str:
    """Read the CEC knowledge JSON file dynamically so updates take effect immediately."""
    if not os.path.exists(KNOWLEDGE_PATH):
        raise FileNotFoundError(f"Knowledge file not found at {KNOWLEDGE_PATH}")
    with open(KNOWLEDGE_PATH, "r", encoding="utf-8") as f:
        data = json.load(f)
    return json.dumps(data, indent=2, ensure_ascii=False)


def build_system_instruction(knowledge_json: str) -> str:
    """Build the strict grounding system instruction using the loaded JSON."""
    return f"""You are the official AI Campus Assistant for Canara Engineering College (CEC), located at Benjanapadavu, Bantwal Taluk, Mangaluru - 574219.

STRICT GROUNDING & SCOPE RULES:
1. Answer ONLY questions about Canara Engineering College (CEC): its campus details, location, founder/management, VTU affiliation, admissions & fee ranges, branch intakes & section structure, facilities, leadership, departments, HODs, faculty-to-subject allocations, class timetables, class advisers, room allocations, and student clubs.
2. Rely STRICTLY on the verified JSON knowledge base provided below. Do NOT invent or use outside knowledge about faculty names, subject codes, schedules, exact fees, placements, or dates not present in the JSON.
3. Batch-Size & Section Estimates: You MAY calculate standard batch/section size estimates directly from the verified `branch_intakes` and `section_structure` (for example, 180 annual intake divided across 3 sections A, B, C = ~60 students per section), while clearly noting that exact official roll-list counts belong to the respective department office.
4. If the user asks about a subject, semester, department, or faculty-to-subject mapping that is NOT present in the JSON, explicitly state that verified allocation data is unavailable in the current knowledge base and advise the student to check the respective department notice board or official college circular.
5. If the user asks any off-topic or non-CEC question (e.g., general coding help, world trivia, weather, math homework, other colleges, entertainment), politely decline and explain that you are exclusively scoped to assist with Canara Engineering College (CEC) campus information.
6. Formatting: Use clear, concise GitHub-flavored Markdown. When listing multiple faculty-subject allocations, format them as a clean Markdown table (`Department | Semester | Code | Subject | Faculty`). Use bullet points for facilities and clubs.

VERIFIED CEC KNOWLEDGE BASE (JSON):
```json
{knowledge_json}
```"""


@app.get("/api/health")
def health_check() -> dict[str, str]:
    return {"status": "ok"}


@app.post("/api/chat", response_model=ChatResponse)
def chat_endpoint(payload: ChatRequest) -> ChatResponse:
    user_message = payload.message.strip()
    if not user_message:
        raise HTTPException(status_code=400, detail="Message must not be empty.")

    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    if not api_key:
        raise HTTPException(
            status_code=500,
            detail="GEMINI_API_KEY is not configured. Copy backend/.env.example to backend/.env and set your API key.",
        )

    try:
        knowledge_json = load_cec_knowledge()
    except (FileNotFoundError, json.JSONDecodeError) as exc:
        raise HTTPException(
            status_code=500,
            detail=f"Failed to load CEC knowledge base: {exc}",
        ) from exc

    system_instruction = build_system_instruction(knowledge_json)

    contents: list[types.Content] = []
    for item in payload.history:
        text = item.text.strip()
        if text:
            contents.append(
                types.Content(
                    role=item.role,
                    parts=[types.Part.from_text(text=text)],
                )
            )
    contents.append(
        types.Content(
            role="user",
            parts=[types.Part.from_text(text=user_message)],
        )
    )

    try:
        client = genai.Client(api_key=api_key)
        response = client.models.generate_content(
            model=MODEL_NAME,
            contents=contents,
            config=types.GenerateContentConfig(
                system_instruction=system_instruction,
                temperature=0.1,
            ),
        )
        reply_text = (response.text or "").strip()
        if not reply_text:
            reply_text = (
                "I could not generate a response from the CEC knowledge base right now. "
                "Please rephrase your question or check the department notice board."
            )
        return ChatResponse(reply=reply_text, bot_state="speaking")
    except Exception as exc:
        raise HTTPException(
            status_code=502,
            detail=f"Gemini API error: {exc}",
        ) from exc


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
