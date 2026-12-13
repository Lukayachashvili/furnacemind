# Data, model and simulator in this repository

Everything the app reads lives in the repo, so a clone runs without any other folder.

```
model/                    the FurnaceMind model (read-only for the app)
  melts.csv               the frozen simulator's v2 melt data (53,479 taps) = data/v2/melts.csv, sha256 in simulator/data/v2/FROZEN.md
  features.py textbook.py train.py train_recovery.py calibrate.py eval_objectives.py   model code
  models/                 trained models, conformal / Mondrian calibration
  results/                summary, drivers, furnace ranking, optimizer examples, objective comparison, predictions
  optimizer/              grade-safe charge optimizer (prices.json holds PLACEHOLDER prices)
simulator/                the frozen simulator (v2) and the checks run on it
  script.py               FROZEN v2: never edit (byte-identical to the frozen snapshot)
  sim_api.py              single-tap API on top of script.py (used by the live twin check)
  tests/                  optimizer_check.py, cost_check.py, make_validation.py and their outputs (json/md)
  app_data/validation.json   simulator vs plant figures
  data/v2/FROZEN.md       date, sha256, calibration output
mvp/backend/              FastAPI: app/design_api.py serves Audit, Advisor and Twin check; scripts/ holds the workers and the data export
mvp/backend/data/design/  audit.json, twin_race.json, built by scripts/export_design_data.py from the files above
mvp/frontend/             Next.js app (Audit, Advisor, Twin check; EN | KA)
```

Run: `cd mvp/backend && pip install -r requirements.txt && uvicorn app.main:app` and `cd mvp/frontend && npm install && npm run build && npm start`.
Rebuild the generated data: `cd mvp/backend && python scripts/export_design_data.py` (reproduces `data/design/*.json` exactly).

Deliberately not included
- `hidden.csv` (the simulator's hidden truth) and the scripts that read it (`recovery_test.py`, `null_world.py`); their results are included as `RECOVERY.md` and `null_world/CHECKS.txt`.
- The demo copy of the model and its edited data (`demo/`, `demo_data/`): the app uses the model trained on the frozen simulator's data only.

Notes
- The data is simulated. The simulator was calibrated to plant figures, so agreement with them is by construction.
- `script.py` is part of the repository because the Advisor's live twin check runs it. The model code never imports it.
