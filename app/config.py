from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    """Centralize business rules so frontend can also display active policy thresholds"""
    APP_NAME: str = "GlassBox AP — Invoice Intelligence Engine"
    DATABASE_URL: str = "sqlite:///./ap_procurement.db"

    GOOGLE_API_KEY: str = ""
    GROQ_API_KEY: str = ""
    LLM_TEXT_MODEL: str = "groq:openai/gpt-oss-20b"
    LLM_VISION_MODEL: str = "groq:qwen/qwen3.8-27b"

    # Procurement Matching & Tolerance Rules
    AMOUNT_TOLERANCE_PCT: float = 0.02       # 2.0% variance allowed
    AMOUNT_TOLERANCE_ABS: float = 50.00      # Or $50.00 flat cap (whichever is smaller)
    DUPLICATE_WINDOW_DAYS: int = 30          # Fuzzy duplicate lookback window
    IMPLICIT_PO_WINDOW_DAYS: int = 45        # Heuristic PO date proximity window
    MIN_EXTRACTION_CONFIDENCE: float = 0.80  # Below this triggers human review

    class Config:
        env_file = ".env"


settings = Settings()