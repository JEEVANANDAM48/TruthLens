from functools import lru_cache
from typing import Annotated, Literal

from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, NoDecode, SettingsConfigDict


class Settings(BaseSettings):
    """Application configuration loaded strictly from environment variables."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    env: Literal["development", "staging", "production", "test"] = Field(
        default="development",
        validation_alias="TRUTHLENS_ENV",
    )
    app_name: str = Field(default="TruthLens API", validation_alias="TRUTHLENS_APP_NAME")
    app_version: str = Field(default="0.1.0", validation_alias="TRUTHLENS_APP_VERSION")
    api_host: str = Field(default="127.0.0.1", validation_alias="TRUTHLENS_API_HOST")
    api_port: int = Field(default=8000, validation_alias="TRUTHLENS_API_PORT")
    cors_origins: Annotated[list[str], NoDecode] = Field(
        default_factory=lambda: ["http://localhost:5173", "http://127.0.0.1:5173"],
        validation_alias="TRUTHLENS_CORS_ORIGINS",
    )
    cors_origin_regex: str | None = Field(
        default=None,
        validation_alias="TRUTHLENS_CORS_ORIGIN_REGEX",
    )
    rate_limit_per_minute: int = Field(
        default=60,
        ge=1,
        le=10000,
        validation_alias="TRUTHLENS_RATE_LIMIT_PER_MINUTE",
    )

    # Supabase integration
    supabase_url: str = Field(default="", validation_alias="SUPABASE_URL")
    supabase_publishable_key: str = Field(
        default="",
        validation_alias="SUPABASE_PUBLISHABLE_KEY",
    )
    supabase_anon_key: str = Field(default="", validation_alias="SUPABASE_ANON_KEY")
    supabase_service_role_key: str = Field(
        default="",
        validation_alias="SUPABASE_SERVICE_ROLE_KEY",
    )
    supabase_jwt_secret: str = Field(default="", validation_alias="SUPABASE_JWT_SECRET")
    supabase_storage_bucket: str = Field(
        default="truthlens-uploads",
        validation_alias="SUPABASE_STORAGE_BUCKET",
    )

    # Upload limits (bytes)
    max_image_bytes: int = 15 * 1024 * 1024
    max_audio_bytes: int = 25 * 1024 * 1024
    max_video_bytes: int = 100 * 1024 * 1024

    # AI Inference configuration
    inference_mode: Literal["auto", "local", "huggingface_api"] = Field(
        default="auto",
        validation_alias="TRUTHLENS_INFERENCE_MODE",
    )
    hf_api_token: str = Field(default="", validation_alias="HF_API_TOKEN")
    image_model_id: str = Field(
        default="prithivMLmods/Deep-Fake-Detector-v2-Model",
        validation_alias="TRUTHLENS_IMAGE_MODEL_ID",
    )
    audio_model_id: str = Field(
        default="MelodyMachine/Deepfake-audio-detection-V2",
        validation_alias="TRUTHLENS_AUDIO_MODEL_ID",
    )
    inference_timeout_seconds: float = Field(
        default=45.0,
        ge=5.0,
        le=300.0,
        validation_alias="TRUTHLENS_INFERENCE_TIMEOUT_SECONDS",
    )

    @field_validator("cors_origins", mode="before")
    @classmethod
    def parse_cors_origins(cls, value: str | list[str]) -> list[str]:
        if isinstance(value, str):
            return [origin.strip().rstrip("/") for origin in value.split(",") if origin.strip()]
        return [str(origin).strip().rstrip("/") for origin in value if str(origin).strip()]

    @property
    def supabase_public_key(self) -> str:
        return self.supabase_publishable_key or self.supabase_anon_key

    @property
    def supabase_configured(self) -> bool:
        return bool(self.supabase_url and (self.supabase_public_key or self.supabase_jwt_secret))

    @property
    def supabase_admin_configured(self) -> bool:
        return bool(self.supabase_url and self.supabase_service_role_key)


@lru_cache
def get_settings() -> Settings:
    """Return cached settings instance."""
    return Settings()
