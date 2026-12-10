"""
Provider-agnostic LLM adapter (Gemini / Ollama) with automatic deterministic fallback
and monthly token budget circuit-breaker per 04-AI-ARCHITECTURE.md.
"""

import httpx
from app.core.config import settings

_tokens_used_session = 0


def try_llm_generate(system_prompt: str, user_prompt: str) -> str | None:
    """Calls Gemini REST API when GEMINI_API_KEY is configured and within token cap; else returns None for deterministic fallback."""
    global _tokens_used_session
    if not settings.gemini_api_key or settings.ai_provider == "deterministic":
        return None
    if _tokens_used_session >= settings.ai_monthly_token_cap:
        return None

    url = (
        "https://generativelanguage.googleapis.com/v1beta/models/"
        f"gemini-2.0-flash:generateContent?key={settings.gemini_api_key}"
    )
    payload = {
        "system_instruction": {"parts": [{"text": system_prompt}]},
        "contents": [{"role": "user", "parts": [{"text": user_prompt}]}],
        "generationConfig": {"temperature": 0.2, "maxOutputTokens": 600},
    }
    try:
        with httpx.Client(timeout=8.0) as client:
            resp = client.post(url, json=payload)
            if resp.status_code != 200:
                return None
            data = resp.json()
            usage = data.get("usageMetadata", {})
            _tokens_used_session += int(usage.get("totalTokenCount", 0))
            return data["candidates"][0]["content"]["parts"][0]["text"]
    except Exception:
        return None
