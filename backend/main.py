import os
import json
import uuid
import asyncio
import logging
import base64
import io
from typing import Optional, List, Dict, Any, Tuple
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException, Request, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
import httpx
try:
    import pypdf
except ImportError:
    pypdf = None

from config import settings
import database
import brain_service

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("ollama_chat")

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Initialize MySQL schema
    try:
        database.init_db()
        logger.info(f"Database '{settings.DB_NAME}' initialized successfully.")
    except Exception as e:
        logger.error(f"Failed to initialize database: {e}")
    yield

app = FastAPI(title="Local Ollama ChatGPT API", lifespan=lifespan)

# Allow CORS for frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Request Models
class CreateConversationRequest(BaseModel):
    title: Optional[str] = "New Chat"
    model: Optional[str] = None
    system_prompt: Optional[str] = None

class UpdateConversationRequest(BaseModel):
    title: Optional[str] = None
    model: Optional[str] = None

class ChatRequest(BaseModel):
    conversation_id: Optional[str] = None
    message: str = ""
    model: Optional[str] = None
    system_prompt: Optional[str] = None
    files: Optional[List[Dict[str, Any]]] = None

# --- Health & Info Endpoints ---

@app.get("/api/health")
async def health_check():
    # Check MySQL
    db_connected = False
    db_error = None
    try:
        with database.get_db() as conn:
            with conn.cursor() as cursor:
                cursor.execute("SELECT 1")
                db_connected = True
    except Exception as e:
        db_error = str(e)

    # Check Ollama
    ollama_connected = False
    ollama_models = []
    ollama_error = None
    try:
        async with httpx.AsyncClient(timeout=5.0) as client:
            resp = await client.get(f"{settings.OLLAMA_BASE_URL}/api/tags")
            if resp.status_code == 200:
                ollama_connected = True
                ollama_models = [m.get("name") for m in resp.json().get("models", [])]
    except Exception as e:
        ollama_error = str(e)

    return {
        "status": "ok" if (db_connected and ollama_connected) else "degraded",
        "mysql": {
            "connected": db_connected,
            "host": settings.DB_HOST,
            "port": settings.DB_PORT,
            "database": settings.DB_NAME,
            "phpmyadmin_url": settings.PHPMYADMIN_URL,
            "error": db_error
        },
        "ollama": {
            "connected": ollama_connected,
            "base_url": settings.OLLAMA_BASE_URL,
            "available_models": ollama_models,
            "error": ollama_error
        },
        "brain": {
            "database": brain_service.BRAIN_DB_NAME,
            "connected": True
        }
    }

@app.get("/api/brain/stats")
def get_brain_stats():
    """Returns statistics of the Software AI Brain knowledge base."""
    data = brain_service.fetch_brain_knowledge()
    return {
        "database": brain_service.BRAIN_DB_NAME,
        "total_pages": len(data.get("pages", [])),
        "total_fields": len(data.get("fields", [])),
        "total_rules": len(data.get("rules", [])),
        "total_flows": len(data.get("flows", [])),
        "pages": [{"code": p["page_code"], "name": p["page_name"], "route": p.get("route_path")} for p in data.get("pages", [])]
    }

@app.get("/api/models")
async def list_models():
    """Fetch locally available models from Ollama."""
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            resp = await client.get(f"{settings.OLLAMA_BASE_URL}/api/tags")
            if resp.status_code == 200:
                data = resp.json()
                models = data.get("models", [])
                return {
                    "models": [
                        {
                            "name": m.get("name"),
                            "model": m.get("model"),
                            "size": m.get("size"),
                            "parameter_size": m.get("details", {}).get("parameter_size", "Unknown"),
                            "family": m.get("details", {}).get("family", "Unknown"),
                            "quantization_level": m.get("details", {}).get("quantization_level", "Unknown"),
                            "modified_at": m.get("modified_at")
                        }
                        for m in models
                    ]
                }
            else:
                raise HTTPException(status_code=resp.status_code, detail="Failed to fetch models from Ollama")
    except httpx.RequestError as e:
        logger.error(f"Cannot reach Ollama at {settings.OLLAMA_BASE_URL}: {e}")
        # Return fallback with default model
        return {
            "models": [
                {
                    "name": settings.DEFAULT_MODEL,
                    "model": settings.DEFAULT_MODEL,
                    "family": "llama",
                    "parameter_size": "3.2B",
                    "quantization_level": "Q4"
                }
            ],
            "warning": "Could not connect to Ollama. Make sure 'ollama serve' is running."
        }

# --- Conversations Endpoints ---

@app.get("/api/conversations")
def get_conversations():
    return database.get_all_conversations()

@app.post("/api/conversations")
def create_conversation(req: CreateConversationRequest):
    conv_id = str(uuid.uuid4())
    model = req.model or settings.DEFAULT_MODEL
    conv = database.create_conversation(conv_id, req.title or "New Chat", model, req.system_prompt)
    return conv

@app.get("/api/conversations/{conv_id}")
def get_conversation(conv_id: str):
    conv = database.get_conversation_by_id(conv_id)
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found")
    messages = database.get_conversation_messages(conv_id)
    return {
        "conversation": conv,
        "messages": messages
    }

@app.patch("/api/conversations/{conv_id}")
def update_conversation(conv_id: str, req: UpdateConversationRequest):
    updated = database.update_conversation(conv_id, title=req.title, model=req.model)
    if not updated:
        raise HTTPException(status_code=404, detail="Conversation not found or nothing changed")
    return database.get_conversation_by_id(conv_id)

@app.delete("/api/conversations/{conv_id}")
def delete_conversation(conv_id: str):
    deleted = database.delete_conversation(conv_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Conversation not found")
    return {"success": True, "message": "Conversation deleted"}

# --- Streaming Chat Completion ---

def process_file_attachment(file_info: Dict[str, Any]) -> Tuple[str, Optional[str]]:
    """
    Takes a file dictionary: { "name": ..., "type": ..., "size": ..., "content": ... }
    Returns (formatted_text_representation, base64_image_if_image).
    """
    file_name = file_info.get("name", "uploaded_file")
    file_type = file_info.get("type", "")
    content = file_info.get("content", "")
    size = file_info.get("size", 0)

    size_str = f"{size / 1024:.1f} KB" if size >= 1024 else f"{size} bytes"
    raw_b64 = None

    if isinstance(content, str) and content.startswith("data:") and ";base64," in content:
        header, raw_b64 = content.split(";base64,", 1)
        mime = header.replace("data:", "")
        if not file_type:
            file_type = mime
    elif isinstance(content, str) and (file_name.lower().endswith(".pdf") or file_type == "application/pdf"):
        raw_b64 = content

    extracted_text = ""
    image_b64 = None

    # Handle PDF with pypdf
    if (file_type == "application/pdf" or file_name.lower().endswith(".pdf")) and raw_b64:
        if pypdf:
            try:
                pdf_bytes = base64.b64decode(raw_b64)
                reader = pypdf.PdfReader(io.BytesIO(pdf_bytes))
                pages_text = []
                for idx, page in enumerate(reader.pages):
                    txt = page.extract_text() or ""
                    if txt.strip():
                        pages_text.append(f"[Page {idx + 1}]\n{txt}")
                extracted_text = "\n\n".join(pages_text) if pages_text else "[PDF file attached but contained no selectable text or scanned images]"
            except Exception as e:
                logger.warning(f"Error parsing PDF {file_name}: {e}")
                extracted_text = f"[Error reading PDF content: {e}]"
        else:
            extracted_text = "[PDF parser not available]"

    # Handle Image files
    elif file_type.startswith("image/") or any(file_name.lower().endswith(ext) for ext in [".png", ".jpg", ".jpeg", ".webp", ".gif"]):
        image_b64 = raw_b64
        extracted_text = f"[Image File Attached: {file_name} ({size_str})]"

    # Handle Plain Text / Code / CSV / JSON / Markdown / etc.
    else:
        if raw_b64:
            try:
                extracted_text = base64.b64decode(raw_b64).decode("utf-8", errors="replace")
            except Exception:
                extracted_text = content
        else:
            extracted_text = str(content)

    # Context window guard: truncate oversized files to 40,000 characters
    if len(extracted_text) > 40000:
        extracted_text = extracted_text[:40000] + "\n\n...[Content truncated for context window limits]..."

    formatted_block = f"--- [ATTACHED FILE: {file_name} ({size_str})] ---\n{extracted_text}\n--- [END ATTACHED FILE] ---"
    return formatted_block, image_b64

def generate_title(user_prompt: str, file_name: Optional[str] = None) -> str:
    """Generate a clean, instant 3-5 word conversation title without LLM overhead."""
    if user_prompt and user_prompt.strip():
        words = user_prompt.strip().split()
        clean_words = [w.strip('?"\'.,!@#$%^&*()[]{}:;') for w in words[:5]]
        clean_title = " ".join([w for w in clean_words if w])
        if clean_title:
            return clean_title.title()[:45]
    if file_name:
        return f"File: {file_name}"[:45]
    return "Chat Session"

@app.post("/api/chat")
async def chat_stream(req: ChatRequest):
    """
    Receives user prompt and optional attached files, records message and attachments in MySQL,
    streams response chunks from Ollama, stores assistant answer in MySQL.
    """
    user_message = req.message.strip() if req.message else ""
    first_file_name = None

    if req.files and len(req.files) > 0:
        first_file_name = req.files[0].get("name")
        if not user_message:
            user_message = f"Please analyze and explain the attached file: {first_file_name}"

    if not user_message:
        raise HTTPException(status_code=400, detail="Message or file attachment is required")

    # 1. Resolve or create conversation
    conv_id = req.conversation_id
    is_new_chat = False
    selected_model = req.model or settings.DEFAULT_MODEL

    if not conv_id:
        conv_id = str(uuid.uuid4())
        is_new_chat = True
        database.create_conversation(conv_id, "New Chat", selected_model, req.system_prompt)
    else:
        existing = database.get_conversation_by_id(conv_id)
        if not existing:
            conv_id = str(uuid.uuid4())
            is_new_chat = True
            database.create_conversation(conv_id, "New Chat", selected_model, req.system_prompt)
        else:
            if existing.get("title") in ("New Chat", "New chat", ""):
                is_new_chat = True
            if not req.model and existing.get("model"):
                selected_model = existing.get("model")

    # 2. Process file attachments if any
    file_context_blocks = []
    image_list = []
    attachments_meta = []

    if req.files:
        for f in req.files:
            block, img = process_file_attachment(f)
            file_context_blocks.append(block)
            data_url = None
            if img:
                image_list.append(img)
                mime = f.get("type") or "image/png"
                data_url = f.get("content") if str(f.get("content", "")).startswith("data:image/") else f"data:{mime};base64,{img}"

            attachments_meta.append({
                "name": f.get("name", "attachment"),
                "size": f.get("size", 0),
                "type": f.get("type", ""),
                "dataUrl": data_url
            })

    # 3. Save user message to MySQL with attachments metadata (including image thumbnails)
    user_msg_id = str(uuid.uuid4())
    user_msg_record = database.add_message(
        user_msg_id, 
        conv_id, 
        "user", 
        user_message, 
        attachments=attachments_meta if attachments_meta else None
    )

    # 4. Construct prompt for Ollama
    full_prompt_content = user_message
    if file_context_blocks:
        full_prompt_content = "\n\n".join(file_context_blocks) + f"\n\nUser Question/Instruction:\n{user_message}"

    # Vision model capability check
    def is_vision_model(model_name: str) -> bool:
        name_lower = model_name.lower()
        return any(v in name_lower for v in ["vision", "llava", "moondream", "minicpm", "bakllava", "multimodal", "vl"])

    has_vision = is_vision_model(selected_model)

    # If the user uploaded images while on a text-only model, auto-route to an installed vision model (like ChatGPT)
    if image_list and not has_vision:
        try:
            async with httpx.AsyncClient(timeout=5.0) as client:
                tags_resp = await client.get(f"{settings.OLLAMA_BASE_URL}/api/tags")
                if tags_resp.status_code == 200:
                    installed = [m.get("name", "") for m in tags_resp.json().get("models", [])]
                    vision_candidate = next((m for m in installed if is_vision_model(m)), None)
                    if vision_candidate:
                        logger.info(f"Auto-routing image request from '{selected_model}' to vision model '{vision_candidate}'")
                        selected_model = vision_candidate
                        has_vision = True
        except Exception as e:
            logger.warning(f"Could not auto-detect vision model: {e}")

    if image_list and not has_vision:
        img_names = [f.get("name", "image") for f in (req.files or []) if f.get("type", "").startswith("image/") or any(f.get("name", "").lower().endswith(ext) for ext in [".png", ".jpg", ".jpeg", ".webp"])]
        img_note = (
            f"\n\n[User uploaded {len(image_list)} image(s): {', '.join(img_names)}]. "
            f"NOTE: Currently no local vision model is installed in Ollama. "
            f"Run `ollama pull moondream` in your terminal to enable local visual image analysis."
        )
        full_prompt_content += img_note

    # Build system prompt: incorporate Software AI Brain context if relevant, else helpful AI
    prev_messages = database.get_conversation_messages(conv_id) if conv_id else []
    history_context = " ".join([m.get("content", "") for m in prev_messages[-4:]])
    combined_context = f"{user_message} {history_context}".lower()
    
    # Check if inquiry relates to Software AI Brain
    brain_indicators = [
        "brain", "software ai brain", "bank master", "pg-bnk", "pg-exc", "pg-pay", "pg-siz",
        "ifsc", "reconciliation", "dual-truth", "approval locking"
    ]
    if any(k in combined_context for k in brain_indicators):
        system_instruction = brain_service.build_brain_system_prompt(user_message, history_context)
    else:
        system_instruction = req.system_prompt or (
            "You are a helpful, knowledgeable, fast, and concise local AI assistant. "
            "Format your answers with clean markdown, bullet points, and code blocks with syntax tags when appropriate. "
            "If the user attaches files or images, examine their contents thoroughly and answer their questions or provide actionable insights."
        )

    # Prepare Ollama messages list
    ollama_messages = [
        {"role": "system", "content": system_instruction}
    ]
    for m in prev_messages[:-1]:
        ollama_messages.append({
            "role": m["role"],
            "content": m["content"]
        })
    
    # Add current user message with attached file content (send images only if model supports vision)
    current_user_msg_payload: Dict[str, Any] = {
        "role": "user",
        "content": full_prompt_content
    }
    if image_list and has_vision:
        current_user_msg_payload["images"] = image_list

    ollama_messages.append(current_user_msg_payload)

    async def event_generator():
        assistant_msg_id = str(uuid.uuid4())
        full_response = []
        new_title = None

        # Send initial event confirming user message & conversation
        init_payload = {
            "type": "init",
            "conversation_id": conv_id,
            "user_message": user_msg_record,
            "assistant_message_id": assistant_msg_id,
            "model": selected_model
        }
        yield f"data: {json.dumps(init_payload)}\n\n"

        async with httpx.AsyncClient(timeout=180.0) as client:
            try:
                # Call Ollama streaming chat API
                async with client.stream(
                    "POST",
                    f"{settings.OLLAMA_BASE_URL}/api/chat",
                    json={
                        "model": selected_model,
                        "messages": ollama_messages,
                        "stream": True,
                        "options": {
                            "num_thread": 4,
                            "num_ctx": 2048,
                            "num_predict": 600,
                            "temperature": 0.4
                        },
                        "keep_alive": "60m"
                    }
                ) as response:
                    if response.status_code != 200:
                        err_content = await response.aread()
                        err_msg = f"Ollama error ({response.status_code}): {err_content.decode('utf-8', errors='ignore')}"
                        yield f"data: {json.dumps({'type': 'error', 'message': err_msg})}\n\n"
                        return

                    async for line in response.aiter_lines():
                        if not line:
                            continue
                        try:
                            chunk_data = json.loads(line)
                            message_chunk = chunk_data.get("message", {}).get("content", "")
                            if message_chunk:
                                full_response.append(message_chunk)
                                chunk_payload = {
                                    "type": "chunk",
                                    "delta": message_chunk,
                                    "done": False
                                }
                                yield f"data: {json.dumps(chunk_payload)}\n\n"

                            if chunk_data.get("done", False):
                                break
                        except json.JSONDecodeError:
                            continue

                # Stream completed. Store assistant answer in MySQL
                final_content = "".join(full_response)
                assistant_record = database.add_message(
                    assistant_msg_id,
                    conv_id,
                    "assistant",
                    final_content
                )

                # Generate title instantly without extra LLM overhead
                if is_new_chat:
                    new_title = generate_title(user_message, first_file_name)
                    database.update_conversation(conv_id, title=new_title)

                done_payload = {
                    "type": "done",
                    "conversation_id": conv_id,
                    "assistant_message": assistant_record,
                    "title": new_title
                }
                yield f"data: {json.dumps(done_payload)}\n\n"

            except httpx.RequestError as e:
                err_msg = f"Could not communicate with Ollama at {settings.OLLAMA_BASE_URL}: {str(e)}"
                logger.error(err_msg)
                yield f"data: {json.dumps({'type': 'error', 'message': err_msg})}\n\n"
            except Exception as e:
                logger.error(f"Unexpected error in streaming: {e}")
                yield f"data: {json.dumps({'type': 'error', 'message': str(e)})}\n\n"

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no"
        }
    )

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host=settings.HOST, port=settings.PORT, reload=True)
