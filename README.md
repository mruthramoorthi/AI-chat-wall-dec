# 🤖 Local ChatGPT Application (React + Python FastAPI + MySQL + phpMyAdmin + Ollama)

A high-performance, privacy-focused ChatGPT-like conversational web application that runs 100% locally on your machine using **Ollama** (`llama3.2:latest`), with persistent chat storage in **MySQL/MariaDB** viewable directly in **phpMyAdmin**, a **Python FastAPI** streaming backend, and a modern **React (Vite)** interface with authentic ChatGPT aesthetics.

---

## 🌟 Key Features

1. **ChatGPT-Inspired User Interface (React + Vite)**:
   - **Collapsible Sidebar**: Grouped conversation history (*Today*, *Yesterday*, *Previous 7 Days*, *Older*).
   - **Real-Time Streaming**: Token-by-token streaming animation with blinking cursor.
   - **Live Auto-Titling**: Automatically summarizes the first question into a crisp 3-5 word conversation title using local Ollama.
   - **Rich Markdown & Code Highlighting**: Supports markdown formatting (bold, lists, blockquotes, tables) and code blocks with language tags and 1-click **Copy Code** buttons.
   - **Model Selector Dropdown**: Automatically detects and displays locally installed Ollama models (`llama3.2:latest`, etc.).
   - **Ecosystem Launchers Suite**: Responsive, animated one-click launchers for **FastAPI Swagger API Docs** (`http://localhost:8088/docs`), **Ollama Neural Core** (`http://localhost:11434`), and **Wall-Dec Studio** (`http://localhost:5173`) with live port tags, silky hover transitions, and mobile drawer support.
   - **Theme Toggle**: Smooth dark and light mode toggle.
   - **Prompt Starter Suggestions**: Quick-start prompt cards on new chats.

2. **Python Backend (FastAPI)**:
   - Asynchronous SSE (`text/event-stream`) streaming endpoint at `POST /api/chat`.
   - Direct integration with local Ollama (`http://localhost:11434/api/chat` and `/api/tags`).
   - MySQL database layer with auto-migration and connection resilience.
   - Conversation management: create, rename, delete, and list conversations.

3. **Database & phpMyAdmin (MySQL)**:
   - Database name: `ollama_chat_db`
   - Tables:
     - `conversations`: stores conversation UUID, title, model, system prompt, and timestamps.
     - `messages`: stores conversation ID, role (`user`, `assistant`), message content, token count, and timestamps with foreign key cascade.
   - Seamlessly inspectable at: [http://localhost/phpmyadmin/index.php?route=/database/structure&db=ollama_chat_db](http://localhost/phpmyadmin/index.php?route=/database/structure&db=ollama_chat_db)

---

## 🚀 Running the Project

### One-Command Start
From the project root directory:
```bash
./start.sh
```
This starts both the FastAPI backend (port `8088`) and the Vite React frontend (port `5174`).

### Manual Start

#### 1. Backend (Python FastAPI)
```bash
cd backend
source venv/bin/activate
python -m uvicorn main:app --host 0.0.0.0 --port 8088 --reload
```
- **Backend Health Check**: [http://localhost:8088/api/health](http://localhost:8088/api/health)
- **Interactive Swagger API Docs**: [http://localhost:8088/docs](http://localhost:8088/docs)

#### 2. Frontend (React + Vite)
```bash
cd frontend
npm run dev
```
- Open [http://localhost:5174](http://localhost:5174) in your browser.

---

## 🗄️ Database Structure in phpMyAdmin

Navigate to [http://localhost/phpmyadmin](http://localhost/phpmyadmin) in your web browser and select the **`ollama_chat_db`** database from the left navigation tree.

### 1. `conversations` Table
| Column | Type | Description |
|---|---|---|
| `id` | `VARCHAR(36)` | Unique conversation UUID (Primary Key) |
| `title` | `VARCHAR(255)` | Conversation title (auto-generated or custom) |
| `model` | `VARCHAR(100)` | Ollama model used (e.g. `llama3.2:latest`) |
| `system_prompt`| `TEXT` | Optional custom system prompt instructions |
| `created_at` | `DATETIME` | Creation timestamp |
| `updated_at` | `DATETIME` | Last message timestamp |

### 2. `messages` Table
| Column | Type | Description |
|---|---|---|
| `id` | `VARCHAR(36)` | Unique message UUID (Primary Key) |
| `conversation_id` | `VARCHAR(36)` | Foreign key to `conversations.id` |
| `role` | `VARCHAR(20)` | `user` or `assistant` |
| `content` | `MEDIUMTEXT` | Complete message markdown content |
| `tokens` | `INT` | Estimated token length |
| `attachments` | `LONGTEXT` | Optional JSON stringified media or document metadata |
| `created_at` | `DATETIME` | Creation timestamp |

A complete ready-to-import SQL script is available at [`backend/schema.sql`](file:///opt/lampp/htdocs/ollama-chatgpt/backend/schema.sql).

---

## 🛠️ Project Architecture

```
ollama-chatgpt/
├── start.sh                 # Unified script to start backend & frontend
├── README.md                # Documentation & quick-start guide
├── backend/
│   ├── .env                 # Environment variables (DB, Ollama URL, Port)
│   ├── config.py            # Pydantic settings
│   ├── database.py          # PyMySQL connection pool & table migrations
│   ├── main.py              # FastAPI server, SSE streaming & CRUD endpoints
│   └── venv/                # Python virtual environment
└── frontend/
    ├── package.json
    ├── vite.config.js       # Vite dev server & /api proxy to port 8088
    ├── index.html
    └── src/
        ├── main.jsx         # React DOM root
        ├── App.jsx          # Master application state & SSE event stream handler
        ├── index.css        # ChatGPT design system (dark/light themes)
        └── components/
            ├── ChatArea.jsx         # Message feed, streaming cursor & floating prompt bar
            ├── Sidebar.jsx          # History drawer, rename/delete & phpMyAdmin link
            ├── SettingsModal.jsx    # Model parameters, temperature & system prompt
            ├── MarkdownRenderer.jsx # Code blocks, syntax styling & copy buttons
            └── Icons.jsx            # High-performance SVG vector icons
```
