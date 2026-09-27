import json
import pymysql
import pymysql.cursors
from contextlib import contextmanager
from typing import List, Dict, Any, Optional
from config import settings
import logging

logger = logging.getLogger("database")

def get_raw_connection(select_db: bool = True):
    """Establish connection to MySQL server."""
    return pymysql.connect(
        host=settings.DB_HOST,
        port=settings.DB_PORT,
        user=settings.DB_USER,
        password=settings.DB_PASSWORD,
        database=settings.DB_NAME if select_db else None,
        charset="utf8mb4",
        cursorclass=pymysql.cursors.DictCursor,
        autocommit=True
    )

@contextmanager
def get_db():
    conn = get_raw_connection(select_db=True)
    try:
        yield conn
    finally:
        conn.close()

def init_db():
    """Ensure database and tables exist in MySQL / phpMyAdmin."""
    # First connect without database selected to ensure DB exists
    root_conn = get_raw_connection(select_db=False)
    try:
        with root_conn.cursor() as cursor:
            cursor.execute(
                f"CREATE DATABASE IF NOT EXISTS `{settings.DB_NAME}` "
                "CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
            )
    finally:
        root_conn.close()

    # Now connect with database to create tables
    with get_db() as conn:
        with conn.cursor() as cursor:
            # Conversations table
            cursor.execute("""
            CREATE TABLE IF NOT EXISTS `conversations` (
                `id` VARCHAR(36) NOT NULL,
                `title` VARCHAR(255) NOT NULL DEFAULT 'New Chat',
                `model` VARCHAR(100) NOT NULL,
                `system_prompt` TEXT NULL,
                `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                PRIMARY KEY (`id`),
                INDEX `idx_updated_at` (`updated_at` DESC)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
            """)

            # Messages table
            cursor.execute("""
            CREATE TABLE IF NOT EXISTS `messages` (
                `id` VARCHAR(36) NOT NULL,
                `conversation_id` VARCHAR(36) NOT NULL,
                `role` VARCHAR(20) NOT NULL,
                `content` MEDIUMTEXT NOT NULL,
                `tokens` INT NOT NULL DEFAULT 0,
                `attachments` LONGTEXT NULL,
                `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                PRIMARY KEY (`id`),
                INDEX `idx_conv_time` (`conversation_id`, `created_at` ASC),
                CONSTRAINT `fk_messages_conversation`
                    FOREIGN KEY (`conversation_id`)
                    REFERENCES `conversations` (`id`)
                    ON DELETE CASCADE
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
            """)

            # Ensure attachments column exists if table was created previously
            try:
                cursor.execute("ALTER TABLE `messages` ADD COLUMN IF NOT EXISTS `attachments` LONGTEXT NULL;")
            except Exception:
                pass

# --- Conversation operations ---

def create_conversation(conv_id: str, title: str, model: str, system_prompt: Optional[str] = None) -> Dict[str, Any]:
    with get_db() as conn:
        with conn.cursor() as cursor:
            cursor.execute(
                "INSERT INTO conversations (id, title, model, system_prompt) VALUES (%s, %s, %s, %s)",
                (conv_id, title, model, system_prompt)
            )
            cursor.execute("SELECT * FROM conversations WHERE id = %s", (conv_id,))
            return cursor.fetchone()

def get_all_conversations() -> List[Dict[str, Any]]:
    with get_db() as conn:
        with conn.cursor() as cursor:
            cursor.execute("""
                SELECT 
                    c.id, 
                    c.title, 
                    c.model, 
                    c.system_prompt,
                    c.created_at, 
                    c.updated_at,
                    COUNT(m.id) as message_count,
                    (SELECT content FROM messages WHERE conversation_id = c.id ORDER BY created_at DESC LIMIT 1) as last_message
                FROM conversations c
                LEFT JOIN messages m ON c.id = m.conversation_id
                GROUP BY c.id
                ORDER BY c.updated_at DESC
            """)
            rows = cursor.fetchall()
            # Convert datetime to iso strings for JSON serialization
            for row in rows:
                if row.get("created_at"):
                    row["created_at"] = row["created_at"].isoformat()
                if row.get("updated_at"):
                    row["updated_at"] = row["updated_at"].isoformat()
            return rows

def get_conversation_by_id(conv_id: str) -> Optional[Dict[str, Any]]:
    with get_db() as conn:
        with conn.cursor() as cursor:
            cursor.execute("SELECT * FROM conversations WHERE id = %s", (conv_id,))
            row = cursor.fetchone()
            if row:
                if row.get("created_at"):
                    row["created_at"] = row["created_at"].isoformat()
                if row.get("updated_at"):
                    row["updated_at"] = row["updated_at"].isoformat()
            return row

def update_conversation(conv_id: str, title: Optional[str] = None, model: Optional[str] = None) -> bool:
    with get_db() as conn:
        with conn.cursor() as cursor:
            updates = []
            values = []
            if title is not None:
                updates.append("title = %s")
                values.append(title)
            if model is not None:
                updates.append("model = %s")
                values.append(model)
            if not updates:
                return False
            values.append(conv_id)
            cursor.execute(f"UPDATE conversations SET {', '.join(updates)} WHERE id = %s", tuple(values))
            return cursor.rowcount > 0

def delete_conversation(conv_id: str) -> bool:
    with get_db() as conn:
        with conn.cursor() as cursor:
            cursor.execute("DELETE FROM conversations WHERE id = %s", (conv_id,))
            return cursor.rowcount > 0

# --- Message operations ---

def add_message(msg_id: str, conv_id: str, role: str, content: str, tokens: int = 0, attachments: Optional[Any] = None) -> Dict[str, Any]:
    with get_db() as conn:
        with conn.cursor() as cursor:
            att_json = json.dumps(attachments) if attachments else None
            cursor.execute(
                "INSERT INTO messages (id, conversation_id, role, content, tokens, attachments) VALUES (%s, %s, %s, %s, %s, %s)",
                (msg_id, conv_id, role, content, tokens, att_json)
            )
            # Update updated_at of conversation
            cursor.execute("UPDATE conversations SET updated_at = NOW() WHERE id = %s", (conv_id,))
            cursor.execute("SELECT * FROM messages WHERE id = %s", (msg_id,))
            row = cursor.fetchone()
            if row:
                if row.get("created_at"):
                    row["created_at"] = row["created_at"].isoformat()
                if row.get("attachments") and isinstance(row["attachments"], str):
                    try:
                        row["attachments"] = json.loads(row["attachments"])
                    except Exception:
                        pass
            return row

def get_conversation_messages(conv_id: str) -> List[Dict[str, Any]]:
    with get_db() as conn:
        with conn.cursor() as cursor:
            cursor.execute(
                "SELECT * FROM messages WHERE conversation_id = %s ORDER BY created_at ASC",
                (conv_id,)
            )
            rows = cursor.fetchall()
            for row in rows:
                if row.get("created_at"):
                    row["created_at"] = row["created_at"].isoformat()
                if row.get("attachments") and isinstance(row["attachments"], str):
                    try:
                        row["attachments"] = json.loads(row["attachments"])
                    except Exception:
                        pass
            return rows

def clear_all_data():
    """Clear all conversations and messages (for development/testing)."""
    with get_db() as conn:
        with conn.cursor() as cursor:
            cursor.execute("DELETE FROM conversations")
