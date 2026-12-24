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
import re
import tempfile

import emoji
from bson import Binary
from fastapi import File, Response, UploadFile
from emergentintegrations.llm.chat import LlmChat, StreamDone, TextDelta, UserMessage
from emergentintegrations.llm.openai import OpenAISpeechToText, OpenAITextToSpeech

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

client = AsyncIOMotorClient(os.environ['MONGO_URL'])
db = client[os.environ['DB_NAME']]
logger = logging.getLogger(__name__)

INDEXES: dict[str, list[IndexModel]] = {
    "guestbook": [IndexModel([("created_at", DESCENDING)], name="created_desc")],
    "contacts": [IndexModel([("created_at", DESCENDING)], name="created_desc")],
    "chat_messages": [IndexModel([("session_id", ASCENDING), ("created_at", ASCENDING)], name="session_time"),
                      IndexModel([("id", ASCENDING)], name="id", sparse=True)],
    "tts_audio": [IndexModel([("message_id", ASCENDING)], name="message_id", unique=True)],
    "ideas": [IndexModel([("id", ASCENDING)], name="id", unique=True),
              IndexModel([("votes", DESCENDING), ("created_at", DESCENDING)], name="votes_desc")],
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

# ===== AI TWIN "ECHO" =====
# Echo's personality and the facts it knows about you. Edit this text to teach Echo more about yourself.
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


# ----- Guestbook wall: list and add public notes -----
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


def require_owner(key: str) -> None:
    if not key or key != os.environ["INBOX_KEY"]:
        raise HTTPException(status_code=401, detail="Invalid key")


# ----- Owner only: remove a pin from the wall (needs INBOX_KEY) -----
@api.delete("/guestbook/{entry_id}")
async def delete_guestbook(entry_id: str, x_inbox_key: str = Header(default="")):
    require_owner(x_inbox_key)
    res = await db.guestbook.delete_one({"id": entry_id})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Pin not found")
    return {"ok": True}


# ----- Contact form: saves a message for you -----
@api.post("/contact")
async def add_contact(body: ContactIn):
    msg = ContactMsg(id=str(uuid.uuid4()), created_at=now_iso(), **body.model_dump())
    await db.contacts.insert_one(msg.model_dump())
    return {"ok": True, "id": msg.id}


# ----- Private inbox: returns contact messages, needs the INBOX_KEY -----
@api.get("/inbox", response_model=List[ContactMsg])
async def inbox(x_inbox_key: str = Header(default="")):
    require_owner(x_inbox_key)
    docs = await db.contacts.find({}, {"_id": 0}).sort("created_at", -1).to_list(500)
    return [ContactMsg(**d) for d in docs]


# ----- AI chat: streams Echo's reply. Model is chosen in .with_model(...) below -----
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
            message_id = str(uuid.uuid4())
            await db.chat_messages.insert_one({"id": message_id, "session_id": session_id, "role": "assistant",
                                               "content": "".join(reply), "created_at": now_iso()})
            yield f"data: {json.dumps({'done': True, 'session_id': session_id, 'message_id': message_id})}\n\n"
        except Exception as exc:
            logger.error("chat error: %s", exc)
            yield f"data: {json.dumps({'error': 'Echo is offline for a moment. Try again shortly.'})}\n\n"

    return StreamingResponse(events(), media_type="text/event-stream",
                             headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"})


def clean_for_tts(text: str) -> str:
    text = emoji.replace_emoji(text, replace="")
    text = re.sub(r"https?://\S+", "", text)
    text = re.sub(r"[*_#>~|`]", "", text)
    text = text.replace("Shoyeb", "Show-yeb")
    return re.sub(r"\s+", " ", text).strip()[:4096]


class TTSIn(BaseModel):
    message_id: str = Field(max_length=64)


# ----- Voice input: turns a visitor's recorded question into text -----
@api.post("/transcribe")
async def transcribe(audio: UploadFile = File(...)):
    data = await audio.read()
    if len(data) < 2048:
        return {"text": "", "reason": "too_short"}
    if len(data) > 5 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="Recording too long")
    stt = OpenAISpeechToText(api_key=os.environ["EMERGENT_LLM_KEY"])
    with tempfile.NamedTemporaryFile(suffix=os.path.splitext(audio.filename or "")[1] or ".webm", delete=True) as tmp:
        tmp.write(data)
        tmp.flush()
        try:
            with open(tmp.name, "rb") as f:
                resp = await stt.transcribe(file=f, model="gpt-4o-mini-transcribe", response_format="json",
                                            prompt="Shoyeb, Echo, AI", temperature=0)
        except Exception as exc:
            logger.error("stt error: %s", exc)
            raise HTTPException(status_code=502, detail="Couldn't hear that")
    return {"text": (resp.text or "").strip(), "reason": None}


# ----- AI voice: turns an Echo reply into speech (voice + tone set in generate_speech) -----
@api.post("/tts")
async def create_speech(body: TTSIn):
    if not await db.tts_audio.find_one({"message_id": body.message_id}, {"_id": 1}):
        msg = await db.chat_messages.find_one({"id": body.message_id, "role": "assistant"}, {"_id": 0, "content": 1})
        if not msg:
            raise HTTPException(status_code=404, detail="Message not found")
        tts = OpenAITextToSpeech(api_key=os.environ["EMERGENT_LLM_KEY"])
        try:
            audio = await asyncio.wait_for(tts.generate_speech(
                text=clean_for_tts(msg["content"]), model="gpt-4o-mini-tts", voice="ash", response_format="mp3",
                instructions="Warm, confident, slightly futuristic young male voice. Natural conversational pace, friendly smile in the tone."),
                timeout=45)
        except Exception as exc:
            logger.error("tts error: %s", exc)
            raise HTTPException(status_code=502, detail="Voice unavailable right now")
        await db.tts_audio.update_one({"message_id": body.message_id},
                                      {"$setOnInsert": {"audio": Binary(audio), "created_at": now_iso()}}, upsert=True)
    return {"url": f"/api/tts/{body.message_id}.mp3"}


@api.get("/tts/{message_id}.mp3")
async def get_speech(message_id: str):
    doc = await db.tts_audio.find_one({"message_id": message_id}, {"_id": 0, "audio": 1})
    if not doc:
        raise HTTPException(status_code=404, detail="Not found")
    return Response(content=bytes(doc["audio"]), media_type="audio/mpeg",
                    headers={"Cache-Control": "public, max-age=31536000"})


# ----- Idea Lab: list, submit and upvote AI ideas -----
class IdeaIn(BaseModel):
    name: str = Field(min_length=1, max_length=40)
    title: str = Field(min_length=3, max_length=80)
    details: str = Field(default="", max_length=600)


class Idea(IdeaIn):
    id: str
    votes: int = 0
    created_at: str


class VoteIn(BaseModel):
    voter: str = Field(min_length=8, max_length=64)


@api.get("/ideas", response_model=List[Idea])
async def list_ideas(limit: int = Query(60, ge=1, le=200)):
    docs = await db.ideas.find({}, {"_id": 0, "voters": 0}).sort([("votes", -1), ("created_at", -1)]).limit(limit).to_list(limit)
    return [Idea(**d) for d in docs]


@api.post("/ideas", response_model=Idea)
async def add_idea(body: IdeaIn):
    idea = Idea(id=str(uuid.uuid4()), created_at=now_iso(), name=body.name.strip(),
                title=body.title.strip(), details=body.details.strip())
    await db.ideas.insert_one({**idea.model_dump(), "voters": []})
    return idea


@api.post("/ideas/{idea_id}/vote")
async def vote_idea(idea_id: str, body: VoteIn):
    res = await db.ideas.update_one({"id": idea_id, "voters": {"$ne": body.voter}},
                                    {"$inc": {"votes": 1}, "$push": {"voters": body.voter}})
    doc = await db.ideas.find_one({"id": idea_id}, {"_id": 0, "votes": 1})
    if not doc:
        raise HTTPException(status_code=404, detail="Idea not found")
    return {"votes": doc["votes"], "counted": res.modified_count == 1}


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
