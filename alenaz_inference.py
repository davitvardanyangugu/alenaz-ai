"""Alenaz's optional self-hosted text inference gateway.

This is not a newly trained model. It connects the existing Alenaz-owned
Flask API to an Ollama-compatible model server. It never falls back to a paid
provider silently. Only server-side configuration can select a backend.
"""
import os
from dataclasses import dataclass
from urllib.parse import urlsplit

from openai import OpenAI

BACKENDS = frozenset({"openai", "ollama"})
DEFAULT_OLLAMA_MODEL = "qwen3:8b"
DEFAULT_OLLAMA_URL = "http://127.0.0.1:11434/v1"


@dataclass(frozen=True)
class InferenceSettings:
    backend: str
    model: str
    base_url: str
    api_key: str
    vision: bool = False


def chat_backend():
    return os.getenv("ALENAZ_CHAT_BACKEND", "openai").strip().lower()


def get_ollama_settings():
    """Read settings at runtime, never from a client-supplied URL or header."""
    url = os.getenv("ALENAZ_OLLAMA_BASE_URL", DEFAULT_OLLAMA_URL).strip()
    model = os.getenv("ALENAZ_OLLAMA_MODEL", DEFAULT_OLLAMA_MODEL).strip()
    if not model or len(model) > 100 or any(ord(c) < 33 or ord(c) > 126 for c in model):
        raise ValueError("ALENAZ_OLLAMA_MODEL is invalid.")

    try:
        parsed = urlsplit(url)
        host = (parsed.hostname or "").lower()
        local = host in {"localhost", "127.0.0.1", "::1"}
        valid = (
            parsed.scheme in {"http", "https"}
            and bool(host)
            and parsed.port != 0
            and parsed.path.rstrip("/") == "/v1"
            and not parsed.username and not parsed.password
            and not parsed.query and not parsed.fragment
        )
    except ValueError:
        valid = False
        local = False

    if not valid:
        raise ValueError("ALENAZ_OLLAMA_BASE_URL must be an HTTPS /v1 endpoint or local Ollama URL.")
    if parsed.scheme == "http" and not local:
        raise ValueError("A remote model server must use HTTPS.")
    if local and os.getenv("VERCEL"):
        raise ValueError("Vercel cannot access your laptop's localhost model. Configure a secure remote GPU endpoint.")
    key = os.getenv("ALENAZ_OLLAMA_API_KEY", "").strip()
    if not local and not key:
        raise ValueError("A remote model server requires ALENAZ_OLLAMA_API_KEY and authenticated HTTPS.")
    return InferenceSettings(
        backend="ollama",
        model=model,
        base_url=url.rstrip("/") + "/",
        api_key=key or "ollama",
        vision=os.getenv("ALENAZ_OLLAMA_VISION", "").strip().lower() == "enabled",
    )


def self_hosted_configured():
    if chat_backend() != "ollama":
        return False
    try:
        get_ollama_settings()
        return True
    except ValueError:
        return False


def create_ollama_client(settings):
    """Python OpenAI SDK speaks Ollama's compatible /v1/chat/completions API."""
    return OpenAI(
        base_url=settings.base_url,
        api_key=settings.api_key,
        timeout=55.0,
        max_retries=0,
    )


def to_chat_messages(validated_input, instructions, *, allow_vision=False):
    """Convert the validated Responses input to Chat Completions format.

    Reject, never silently discard, modalities that the selected local model
    has not been explicitly configured to support.
    """
    messages = [{"role": "system", "content": instructions}]
    for entry in validated_input:
        role = entry.get("role")
        if role not in {"user", "assistant"}:
            continue
        content = entry.get("content")
        if isinstance(content, str):
            if content:
                messages.append({"role": role, "content": content})
            continue
        if not isinstance(content, list):
            raise ValueError("Invalid content for local inference.")

        parts = []
        for part in content:
            if not isinstance(part, dict):
                raise ValueError("Unsupported local chat attachment.")
            kind = part.get("type")
            if kind == "input_text":
                parts.append({"type": "text", "text": part.get("text", "")})
            elif kind == "input_image":
                if not allow_vision:
                    raise ValueError(
                        "Local text model does not support images. Configure a vision-capable model "
                        "and enable ALENAZ_OLLAMA_VISION, or use a hosted image-capable provider."
                    )
                parts.append({
                    "type": "image_url",
                    "image_url": {"url": part["image_url"]},
                })
            elif kind == "input_file":
                raise ValueError(
                    "Local model document analysis is not configured. Send text instead, "
                    "or use the existing hosted document model."
                )
            else:
                raise ValueError("Unsupported content for local inference.")
        if parts:
            messages.append({"role": role, "content": parts})
    if len(messages) <= 1:
        raise ValueError("Message is empty.")
    return messages


def stream_ollama(client, settings, messages):
    """Yield streamed text; leave errors to the Flask route's safe error wrapper."""
    chunks = client.chat.completions.create(
        model=settings.model,
        messages=messages,
        stream=True,
        max_tokens=2048,
    )
    for chunk in chunks:
        for choice in getattr(chunk, "choices", []) or []:
            token = getattr(getattr(choice, "delta", None), "content", None)
            if isinstance(token, str) and token:
                yield token


def complete_ollama(client, settings, messages):
    response = client.chat.completions.create(
        model=settings.model,
        messages=messages,
        stream=False,
        max_tokens=2048,
    )
    choices = getattr(response, "choices", []) or []
    if not choices:
        raise RuntimeError("The local model returned no completion.")
    answer = getattr(choices[0].message, "content", None)
    if not isinstance(answer, str):
        raise RuntimeError("The local model returned no text.")
    return answer
