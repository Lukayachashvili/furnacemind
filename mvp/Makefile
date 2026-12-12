.PHONY: setup data train test build-fe demo clean

PYTHON ?= python3.13

setup:
	cd backend && $(PYTHON) -m venv .venv && .venv/bin/pip install -r requirements.txt
	cd frontend && npm install

data:
	cd backend && .venv/bin/python -m app.sim.generate

train:
	cd backend && .venv/bin/python -m app.ml.train

test:
	cd backend && .venv/bin/pytest -v

build-fe:
	cd frontend && npm run build

demo:
	chmod +x start_demo.sh && ./start_demo.sh

clean:
	rm -rf backend/data/*.sqlite backend/data/*.json backend/artifacts/* frontend/.next
