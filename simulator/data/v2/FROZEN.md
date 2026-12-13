# Simulator v2 - FROZEN

Date: 2026-12-09

sha256 of melts.csv: `c5c55e49a2a9b1edf2817b35c7a1a582b6d1601addad57bc096fd79d5ccfb4ec`

v2: reopened once to fix realism bugs (dates, downtime, moisture, flux, days_since_relining); physics unchanged; frozen before model v2.

## Calibration output

```
Rows: 53479
Metal t per tap  (target 8-9):      mean 8.46, p10 8.12, p90 8.80
Slag t per tap   (target 6-7):      mean 6.68, p10 6.28, p90 7.08
MWh per t metal  (target 4.5-4.9):  mean 4.71, p10 4.52, p90 4.93
Metal Si %       (spec 16-19):      mean 17.79, p10 17.05, p90 18.56
Metal Mn %       (spec >= 65):      mean 68.29, p10 66.99, p90 69.66
Off-spec share   (target rare):     3.1%
Last record: 2026-12-08 21:18:00 (export date 2026-12-09 )
Negative moisture rows: 0
Flux kg: min 100, mean 261, max 500
Taps lost to downtime: 3.4%
MWh/t by furnace: min 4.55, max 4.93
CALIBRATION: PASS
Saved data/melts.csv and data/hidden.csv
```
