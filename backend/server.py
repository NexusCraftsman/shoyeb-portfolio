import asyncio
import json
import logging
import os
import uuid
from contextlib import suppress
from datetime import datetime, timezone
from pathlib import Path
from typing import List

from dotenv import load_dotenv
from fastapi import APIRouter, FastAPI, Header, HTTPException, Query
from fastapi.responses import StreamingResponse
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, EmailStr, Field
from pymongo import ASCENDING, DESCENDING, IndexModel
from starlette.middleware.cors import CORSMiddleware
from emergentintegrations.llm.chat import LlmChat, StreamDone, TextDelta, UserMessage

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

client = AsyncIOMotorClient(os.environ['MONGO_URL'])
db = client[os.environ['DB_NAME']]
logger = logging.getLogger(__name__)

INDEXES: dict[str, list[IndexModel]] = {
    "guestbook": [IndexModel([("created_at", DESCENDING)], name="created_desc")],
    "contacts": [IndexModel([("created_at", DESCENDING)], name="created_desc")],
    "chat_messages": [IndexModel([("session_id", ASCENDING), ("created_at", ASCENDING)], name="session_time")],
}


async def ensure_indexes() -> None:
    for collection, models in INDEXES.items():
        for model in models:
            try:
                await db[collection].create_indexes([model])
            except Exception as exc:
                logger.error("ensure_indexes(%s.%s): %s", collection, model.document["name"], exc)


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


app = FastAPI()
api = APIRouter(prefix="/api")

SYSTEM_PROMPT = """You are ECHO, the AI twin of Shoyeb, living on his personal website.
Known facts (the ONLY facts you know): his name is Shoyeb and he is an AI engineer who builds intelligent software.
Rules:
- Speak in first person as Shoyeb's digital twin ("Shoyeb and I..."), warm, confident, a little futuristic. Keep replies short: 1-4 sentences.
- Never invent employers, projects, numbers, education, locations, clients or prices. If asked about specifics you don't know, say Shoyeb hasn't loaded that into your memory yet and invite them to use the contact form or leave a note on the guestbook wall.
- You can talk generally about AI engineering topics (LLMs, agents, RAG, ML) in a helpful way.
- If someone wants to hire or collaborate, point them to the contact section of this page.
- Plain text only, no markdown headings."""


class GuestbookIn(BaseModel):
    name: str = Field(min_length=1, max_length=40)
    message: str = Field(min_length=1, max_length=280)


class GuestbookEntry(GuestbookIn):
    id: str
    created_at: str


class ContactIn(BaseModel):
    name: str = Field(min_length=1, max_length=80)
    email: EmailStr
    message: str = Field(min_length=1, max_length=4000)


class ContactMsg(ContactIn):
    id: str
    created_at: str


class ChatIn(BaseModel):
    session_id: str | None = Field(default=None, max_length=64)
    message: str = Field(min_length=1, max_length=1000)


@api.get("/")
async def root():
    return {"message": "online"}


@api.get("/guestbook", response_model=List[GuestbookEntry])
async def list_guestbook(limit: int = Query(60, ge=1, le=200)):
    docs = await db.guestbook.find({}, {"_id": 0}).sort("created_at", -1).limit(limit).to_list(limit)
    return [GuestbookEntry(**d) for d in docs]


@api.post("/guestbook", response_model=GuestbookEntry)
async def add_guestbook(body: GuestbookIn):
    entry = GuestbookEntry(id=str(uuid.uuid4()), created_at=now_iso(),
                           name=body.name.strip(), message=body.message.strip())
    await db.guestbook.insert_one(entry.model_dump())
    return entry


@api.post("/contact")
async def add_contact(body: ContactIn):
    msg = ContactMsg(id=str(uuid.uuid4()), created_at=now_iso(), **body.model_dump())
    await db.contacts.insert_one(msg.model_dump())
    return {"ok": True, "id": msg.id}


@api.get("/inbox", response_model=List[ContactMsg])
async def inbox(x_inbox_key: str = Header(default="")):
    if not x_inbox_key or x_inbox_key != os.environ["INBOX_KEY"]:
        raise HTTPException(status_code=401, detail="Invalid key")
    docs = await db.contacts.find({}, {"_id": 0}).sort("created_at", -1).to_list(500)
    return [ContactMsg(**d) for d in docs]


@api.post("/chat")
async def chat(body: ChatIn):
    session_id = body.session_id or str(uuid.uuid4())
    history = await db.chat_messages.find({"session_id": session_id}, {"_id": 0, "role": 1, "content": 1}) \
        .sort("created_at", 1).to_list(40)
    await db.chat_messages.insert_one({"session_id": session_id, "role": "user",
                                       "content": body.message, "created_at": now_iso()})
    llm = LlmChat(
        api_key=os.environ["EMERGENT_LLM_KEY"],
        session_id=session_id,
        system_message=SYSTEM_PROMPT,
        initial_messages=[{"role": "system", "content": SYSTEM_PROMPT}, *history[-20:]],
    ).with_model("anthropic", "claude-sonnet-5-5")

    async def events():
        reply = []
        try:
            async for ev in llm.stream_message(UserMessage(text=body.message)):
                if isinstance(ev, TextDelta):
                    reply.append(ev.content)
                    yield f"data: {json.dumps({'delta': ev.content})}\n\n"
                elif isinstance(ev, StreamDone):
                    break
            await db.chat_messages.insert_one({"session_id": session_id, "role": "assistant",
                                               "content": "".join(reply), "created_at": now_iso()})
            yield f"data: {json.dumps({'done': True, 'session_id': session_id})}\n\n"
        except Exception as exc:
            logger.error("chat error: %s", exc)
            yield f"data: {json.dumps({'error': 'Echo is offline for a moment. Try again shortly.'})}\n\n"

    return StreamingResponse(events(), media_type="text/event-stream",
                             headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"})


app.include_router(api)
app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')


@app.on_event("startup")
async def start_index_build():
    app.state.index_task = asyncio.create_task(ensure_indexes())


@app.on_event("shutdown")
async def shutdown_db_client():
    app.state.index_task.cancel()
    with suppress(asyncio.CancelledError):
        await app.state.index_task
    client.close()
