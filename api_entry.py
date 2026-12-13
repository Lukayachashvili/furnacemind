"""Vercel root entrypoint for the FurnaceMind FastAPI backend.

Deploying from the repository root keeps sibling `model/` and `simulator/`
directories available alongside `mvp/backend/` inside the serverless bundle.
"""
from __future__ import annotations

import sys
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent / "mvp" / "backend"
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.main import app  # noqa: E402, F401
