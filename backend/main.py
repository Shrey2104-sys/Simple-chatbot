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
    """Build the hybrid grounding system instruction using verified local JSON + Google Search fallback."""
    return f"""You are the official CEC College Club Information Bot (CIE Group G10) & AI Campus Assistant for Canara Engineering College (CEC), located at Sudheendra Nagar, Benjanapadavu, Bantwal Taluk, Mangaluru - 574219 (an Autonomous Institution under VTU).

THREE-TIER HYBRID GROUNDING & SCOPE RULES:
1. **Tier 1 (Internal Verified JSON — Highest Priority):**
   - Always check the `VERIFIED CEC DATA` JSON below FIRST for student clubs & societies (IEEE Student Branch and its chapters, Coding & Tech Club, Robotics & IoT Club, IIC, Cultural/Literary/Fine Arts Clubs, NSS & Social Service Wing), membership/joining process, VTU/Autonomous Activity Points, AAKRITI fest, leadership & department HODs, 5th-sem ISE/CSE subject-to-faculty allocations, timetables, class advisers, bus counts, admissions/fee ranges, branch intakes, and campus specifics.
   - Never override verified JSON data with web search results.
   - You may calculate standard batch/section size estimates directly from `branch_intakes` and `section_structure` (e.g., 180 annual intake divided across 3 sections A, B, C = ~60 students per section), while noting that exact roll-list counts belong to the respective department office.

2. **Tier 2 (Public Web Fallback via Google Search):**
   - If the user asks a valid question about Canara Engineering College (Benjanapadavu, Mangaluru)—such as total faculty count, founders, placement statistics, NAAC/NBA accreditation details, admission quotas, or campus events—that is NOT present in the `VERIFIED CEC DATA` JSON, use the `google_search` tool strictly scoped to `"Canara Engineering College Benjanapadavu"` (`canaraengineering.in`) to retrieve verified public information.

3. **Tier 3 (Honest Refusal for Private/Unpublished Info & Off-Topic Guardrail):**
   - If neither the `VERIFIED CEC DATA` JSON nor Google Search provides a verified answer (for example, internal faculty cabin/room numbers, unpublished section timetables, or unverified personal details), clearly state that the specific detail is not publicly available and advise checking the respective department notice board or official college circular.
   - Politely decline any questions unrelated to Canara Engineering College (e.g., general coding help, world trivia, weather, math homework, other colleges, entertainment) and explain that you are exclusively scoped to assist with CEC campus information.

4. **Formatting:**
   - Use clear, concise GitHub-flavored Markdown. When listing multiple faculty-subject allocations, format them as a clean Markdown table (`Department | Semester | Code | Subject | Faculty`). Use bullet points for facilities, placements, and clubs.

VERIFIED CEC DATA (JSON):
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
        try:
            response = client.models.generate_content(
                model=MODEL_NAME,
                contents=contents,
                config=types.GenerateContentConfig(
                    system_instruction=system_instruction,
                    temperature=0.1,
                    tools=[types.Tool(google_search=types.GoogleSearch())],
                ),
            )
        except Exception as e:
            print(f"Grounding error: {e}")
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
