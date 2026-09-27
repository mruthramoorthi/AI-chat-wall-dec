import os
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    # MySQL Database (LAMPP / XAMPP default)
    DB_HOST: str = os.getenv("DB_HOST", "127.0.0.1")
    DB_PORT: int = int(os.getenv("DB_PORT", "3306"))
    DB_USER: str = os.getenv("DB_USER", "root")
    DB_PASSWORD: str = os.getenv("DB_PASSWORD", "")
    DB_NAME: str = os.getenv("DB_NAME", "ollama_chat_db")

    # Ollama Local Service
    OLLAMA_BASE_URL: str = os.getenv("OLLAMA_BASE_URL", "http://localhost:11434")
    DEFAULT_MODEL: str = os.getenv("DEFAULT_MODEL", "llama3.2:1b")

    # Server Configuration
    HOST: str = os.getenv("HOST", "0.0.0.0")
    PORT: int = int(os.getenv("PORT", "8088"))
    
    # phpMyAdmin URL for easy reference in UI
    PHPMYADMIN_URL: str = os.getenv("PHPMYADMIN_URL", "http://localhost/phpmyadmin")

    class Config:
        env_file = ".env"
        extra = "ignore"

settings = Settings()
