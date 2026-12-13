#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BACKEND_DIR="$ROOT_DIR/backend"
FRONTEND_DIR="$ROOT_DIR/frontend"
BACKEND_PORT="${BACKEND_PORT:-8001}"
FRONTEND_PORT="${FRONTEND_PORT:-3001}"

cleanup() {
  echo ""
  echo "Shutting down FurnaceMind demo..."
  if [[ -n "${BACKEND_PID:-}" ]]; then kill "$BACKEND_PID" 2>/dev/null || true; fi
  if [[ -n "${FRONTEND_PID:-}" ]]; then kill "$FRONTEND_PID" 2>/dev/null || true; fi
}
trap cleanup EXIT INT TERM

if [[ ! -x "$BACKEND_DIR/.venv/bin/python" ]]; then
  echo "Creating backend virtualenv (first run)..."
  PYTHON_BIN="${PYTHON_BIN:-}"
  if [[ -z "$PYTHON_BIN" ]]; then
    if command -v python3.13 >/dev/null 2>&1; then PYTHON_BIN=python3.13
    elif command -v python3.12 >/dev/null 2>&1; then PYTHON_BIN=python3.12
    else PYTHON_BIN=python3; fi
  fi
  (cd "$BACKEND_DIR" && "$PYTHON_BIN" -m venv .venv && .venv/bin/pip install -q --upgrade pip && .venv/bin/pip install -q -r requirements.txt)
fi

if [[ ! -f "$BACKEND_DIR/artifacts/soft_sensor.joblib" ]]; then
  echo "Training synthetic soft-sensor models (first run)..."
  (cd "$BACKEND_DIR" && .venv/bin/python -m app.sim.generate && .venv/bin/python -m app.ml.train)
fi

if [[ ! -d "$FRONTEND_DIR/.next" ]]; then
  echo "Building Next.js frontend (first run)..."
  (cd "$FRONTEND_DIR" && NEXT_PUBLIC_API_URL="http://127.0.0.1:$BACKEND_PORT" npm install && NEXT_PUBLIC_API_URL="http://127.0.0.1:$BACKEND_PORT" npm run build)
fi

echo "Starting FurnaceMind Backend (FastAPI) on http://127.0.0.1:$BACKEND_PORT ..."
(
  cd "$BACKEND_DIR"
  exec .venv/bin/uvicorn app.main:app --host 127.0.0.1 --port "$BACKEND_PORT"
) &
BACKEND_PID=$!

# Wait until backend health check passes
for i in $(seq 1 30); do
  if curl -fsS "http://127.0.0.1:$BACKEND_PORT/api/health" >/dev/null 2>&1; then
    echo "Backend healthy on http://127.0.0.1:$BACKEND_PORT"
    break
  fi
  sleep 0.5
done

echo "Starting FurnaceMind Frontend (Next.js) on http://127.0.0.1:$FRONTEND_PORT ..."
(
  cd "$FRONTEND_DIR"
  export NEXT_PUBLIC_API_URL="http://127.0.0.1:$BACKEND_PORT"
  exec npm run start -- -p "$FRONTEND_PORT"
) &
FRONTEND_PID=$!

echo ""
echo "=========================================================="
echo " FurnaceMind Demo Running (100% offline capable)"
echo " Dashboard : http://127.0.0.1:$FRONTEND_PORT"
echo " API Docs  : http://127.0.0.1:$BACKEND_PORT/docs"
echo " Press Ctrl+C to stop both services."
echo "=========================================================="

wait
