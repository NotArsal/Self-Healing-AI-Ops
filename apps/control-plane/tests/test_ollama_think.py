"""`think` reaches Ollama only when a replay sets it (2026-12-09)."""

from __future__ import annotations

import io
import json
import urllib.request
from typing import Any

import pytest

from kavach.llm.client import OllamaClient


def _sent(monkeypatch: pytest.MonkeyPatch, c: OllamaClient) -> dict[str, Any]:
    seen: dict[str, Any] = {}

    def fake_urlopen(req: Any, timeout: float) -> io.BytesIO:
        seen.update(json.loads(req.data))
        return io.BytesIO(json.dumps({"message": {"content": "{}"}}).encode())

    monkeypatch.setattr(urllib.request, "urlopen", fake_urlopen)
    c.structured("s", "u", {"type": "object"})
    return seen


def test_live_calls_send_no_think_field(monkeypatch: pytest.MonkeyPatch) -> None:
    assert "think" not in _sent(monkeypatch, OllamaClient())


def test_a_replay_can_turn_thinking_off(monkeypatch: pytest.MonkeyPatch) -> None:
    assert _sent(monkeypatch, OllamaClient(think=False))["think"] is False
