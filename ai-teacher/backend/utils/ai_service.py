"""
AI service abstraction layer.
Supports both OpenAI and Anthropic depending on settings.AI_PROVIDER.
"""
from __future__ import annotations

import json
import logging
from typing import Any

from django.conf import settings

logger = logging.getLogger(__name__)


def _openai_complete(prompt: str, system: str = "", max_tokens: int = 2000) -> str:
    import openai

    client = openai.OpenAI(api_key=settings.OPENAI_API_KEY)
    messages = []
    if system:
        messages.append({"role": "system", "content": system})
    messages.append({"role": "user", "content": prompt})

    response = client.chat.completions.create(
        model=settings.OPENAI_MODEL,
        messages=messages,
        max_tokens=max_tokens,
        temperature=0.7,
    )
    return response.choices[0].message.content


def _anthropic_complete(prompt: str, system: str = "", max_tokens: int = 2000) -> str:
    import anthropic

    client = anthropic.Anthropic(api_key=settings.ANTHROPIC_API_KEY)
    kwargs: dict[str, Any] = {
        "model": settings.ANTHROPIC_MODEL,
        "max_tokens": max_tokens,
        "messages": [{"role": "user", "content": prompt}],
    }
    if system:
        kwargs["system"] = system

    message = client.messages.create(**kwargs)
    return message.content[0].text


def ai_complete(prompt: str, system: str = "", max_tokens: int = 2000) -> str:
    """Call the configured AI provider and return the text response."""
    provider = settings.AI_PROVIDER
    try:
        if provider == "anthropic":
            return _anthropic_complete(prompt, system, max_tokens)
        return _openai_complete(prompt, system, max_tokens)
    except Exception as exc:
        logger.error("AI completion failed: %s", exc)
        raise


def ai_json(prompt: str, system: str = "", max_tokens: int = 3000) -> Any:
    """Convenience: call AI and parse JSON from the response."""
    json_system = (system + "\n\n" if system else "") + (
        "Always respond with valid JSON only. No markdown fences, no preamble."
    )
    raw = ai_complete(prompt, json_system, max_tokens)
    # strip accidental ```json fences
    raw = raw.strip()
    if raw.startswith("```"):
        raw = raw.split("\n", 1)[-1]
        raw = raw.rsplit("```", 1)[0]
    return json.loads(raw)
