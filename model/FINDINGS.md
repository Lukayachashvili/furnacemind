# FurnaceMind findings (rebuilt 2026-12-09)

Data: 53,479 taps, 11 furnaces, 2025-03-20 → 2026-12-08. Train < 2026-06-08 (37,693 taps), test = last 6 months (15,786 taps).
Reproduce: `.venv/bin/python train.py`, `.venv/bin/python calibrate.py`, `.venv/bin/python tests/test_physics.py`, then `.venv/bin/python -m optimizer.optimize --furnace 3`.

## 1. Data check (log)
| Check | Rows | Action |
|---|---|---|
| Percent fields outside 0–100 | 0 | would drop |
| Non-positive masses / energy | 0 | would drop |
| Ore oxide sum > 100 % | 0 | would drop |
| Metal Mn+Si+C > 100 % | 0 | would drop |
| Mn in metal > Mn in ore (mass balance broken) | 0 | would drop |
| mwh_per_t ≠ mwh / metal_t | 0 | would drop |
| Duplicate furnace + timestamp | 0 | would drop |
| in_spec disagrees with spec (Mn≥65, Si 16–19, C≤2) | 0 | would recompute |
| Missing ore_P | 518 | kept as NaN |
| Missing slag_MnO / slag_basicity | 527 / 486 | kept as NaN (after-tap fields, audit model only) |
| Gap > 24 h since previous tap on furnace | 79 | flagged (outages); kept |
| days_since_relining resets | 11 | real relining events, one per furnace; kept |

No impossible values were found, so no rows were removed. `in_spec` matches the spec exactly. `mwh_per_t` equals `mwh/metal_t`, so `mwh` and `metal_t` are left out of the audit model because they would leak the target.

## 2. Grey-box textbook model (`textbook.py`)
Fixed parts: stoichiometry, 97 % SiO₂ quartzite, 85 % C coke, and reaction enthalpies. Fitted on training data only:
- Mn recovery **0.750**, held constant. Textbook ordering says MnO reduces before SiO₂ and Mn recovery is limited by slag equilibrium.
- Si recovery **0.486 + 0.027 × (coke ratio − 1)**. The coke ratio is coke carbon divided by the carbon needed, so extra carbon goes to Si.
- Metal C **1.46 %**, and **2.24 MWh per t of slag**.

When both recovery slopes are fitted freely, the data makes coke *dilute* Si through higher Mn recovery. That is most likely a confounding effect: operators add reductant after a low-Si lab result. I therefore use the textbook ordering.

**It does not beat a constant for MWh/t** (test MAE 0.138 for both). On its own it is also worse than a constant for Si (0.52 vs 0.46 pts). As the anchor for a residual model, though, it brings Si error down to 0.28 and fixes the sign of each lever's effect. That is its job here.

## 3. Test MAE (MWh/t, last 6 months)
| Model | MAE |
|---|---|
| Constant (train mean) | 0.138 |
| Grey-box textbook | 0.138 |
| Per-furnace average | 0.095 |
| **Advisor: XGB on textbook residual, monotone on predicted slag** (kept) | **0.0703** |
| Advisor: XGB physics + monotone | 0.0727 |
| **Audit: XGB on residual** (kept) | **0.0679** |
| Audit: XGB physics + monotone | 0.0685 |

Grade models: textbook Si/Mn plus an XGBoost residual. For Si, the monotone +1 constraints are on quartzite kg, SiO₂ input, coke kg, coke ratio and textbook Si. For Mn, they are on coke kg, coke ratio and textbook Mn. Test MAE is **0.28 pts for Si** (textbook alone 0.52, constant 0.46) and **0.52 pts for Mn** (textbook 0.94, constant 1.06).

### Calibrated uncertainty (split conformal / CQR)
Quantile models (10/50/90) are fit on training data before 2026-04-08. The band is widened by the conformal offset computed on the last 2 months of training (2026-04-08 → 2026-06-08).

| Target | p10–p90 test coverage, raw | after conformal | mean band width |
|---|---|---|---|
| MWh/t | 62 % | **77 %** | 0.23 MWh/t |
| metal Si | 73 % | **78 %** | 0.90 pts |
| metal Mn | 68 % | 70 % | 1.35 pts |

MWh/t and Si now sit close to the 80 % target. The small shortfall comes from drift: the test period is less like the calibration window than the calibration window is like itself. **The Mn bands are still too narrow (70 %).** The Mn ≥ 65 margin is less conservative than it looks, but every recommendation tested keeps Mn p10 ≥ 66.9, well clear of the limit.

## 4. What drives the spread (mean |SHAP|, test set; GEL/yr at 0.15 GEL/kWh, ≈260 kt metal/yr)
GEL/yr here measures how large a swing each driver explains. It is **not** a saving.
| Driver | MWh/t | ≈GEL/yr | Direction | Plant lever? | Cause or correlation |
|---|---|---|---|---|---|
| Previous tap's MWh/t | 0.052 | 2.0 M | persistent | no | correlation: furnace state carries over between taps |
| Furnace identity | 0.030 | 1.2 M | F1 +0.10, F11 +0.06 | maintenance | correlation (equipment, crew, electrodes bundled together) |
| Days since relining | 0.025 | 1.0 M | older lining → more MWh/t | relining schedule | plausible cause (heat loss), not tested |
| Slag basicity (predicted) | 0.015 | 0.6 M | higher → lower MWh/t | flux | likely cause (slag chemistry), partly |
| Ore MnO | 0.014 | 0.6 M | | no (purchasing) | correlation |
| Electrode mode | 0.009 | 0.36 M | manual ≈ +0.20 MWh/t per tap | **yes** | correlation (manual may be used during upsets) |
| Ore moisture | 0.008 | 0.30 M | wetter → more | partly (drying/storage) | likely cause (evaporation energy) |
| Quartzite, flux, coke | 0.002–0.006 each | 0.09–0.25 M | | **yes** | partly physical, partly operator correction |

Furnace ranking (last 365 days, `results/furnace_ranking.json`): the median furnace runs at 4.66 MWh/t. F1 is worst at 4.94, costing ≈ **+1.0 M GEL/yr** over the median. F4 (+0.59 M) and F11 (+0.54 M) follow. F3 (4.54) and F10 (4.56) are best, but F10 and F5 also have the lowest in-spec shares (91 %, 87 %).

## 5. How sure, and correlation vs causation
- **Solid:** the per-furnace and relining-age differences. They are large and stable, and they hold out of sample.
- **Moderate:** the moisture, slag and basicity effects. They point in the direction textbook physics expects, and the slag effect is held by a monotone constraint.
- **Weak:** the effects of the charge levers (coke, quartzite, flux). The plant recalculates the recipe for each ore batch and corrects Si with reductant after the lab result. Charge choices therefore react to conditions instead of being set independently, and the data cannot separate their effect from the reason they were changed. All of this is observational; no driver here is proven causal.
- **Optimizer:** the recommendations are now physics-consistent but still model-based. See section 7.

## 6. What the plant can act on
1. Look into F1, F4 and F11 (electrodes, lining, transformer taps). This is the largest money item, worth about 2.1 M GEL/yr to bring them to the median.
2. Keep electrodes in auto. Find out why taps go to manual.
3. Plan relining by its energy cost. Lining age is the third-largest driver.
4. Drier ore and better ore storage.
5. Recipe changes: the first trial showed that cutting quartzite pushes Si off-spec. Only F1 and F3 show a grade-safe saving (1.3–1.8 %, Si target about 17.0–17.2). F8 has none. See section 7.

## 7. Optimizer (`optimizer/optimize.py`), grade-safe version (2026-12-10)

### What the trial showed
The previous recipes pushed Si below 16 in 8 % (F1), 7 % (F3) and 41 % (F8) of trial taps. The ~1 % saving came mainly from running Si lower, and F8's Si prediction was off by ~0.76 pts.

### Per-furnace Si/Mn bias (`calibrate.py`)
On historical test data, the per-furnace Si bias of the global model is small (−0.05 to +0.09 pts; F8 −0.04). **The 0.76-pt F8 trial bias cannot be reproduced from history.** It most likely comes from what history cannot show: how Si responds to recipe changes the plant does not normally make, and possibly the trial's ore. The bias history *does* show is **drift**. Across all furnaces, residuals move from about +0.15 in June to about −0.13 in Oct–Dec.

Fix: furnace already enters the model as a feature. On top of that, a per-furnace bias term is re-estimated from the **latest 60 days** (deployed values: Si −0.13 on F1, −0.13 on F3, −0.11 on F8). In a rolling backtest on the test period, Si MAE goes from 0.303 to 0.296. The trial's F8 offset sits in `optimizer/trial_corrections.json` (−0.76, assumed to be over-prediction) and is added on top. Add further trial results there.

### Per-furnace (Mondrian) conformal bands
- Residual quantiles are computed per furnace from the 60 days before each month.
- They are widened for drift by factors tuned out-of-sample on 2026-04-08 → 06-08 (models fit before 2026-02-07): Si ×1.16 for the 80 % band and ×1.28 for the 2 % tail; MWh ×1.10 / ×1.14.
- Test-period evaluation uses models fit before 2026-04-08.

| Furnace | Si 80 % band coverage (raw → widened) | Si below calibrated p2 (target ≤ 2 %) | MWh/t 80 % coverage | Mn 80 % coverage |
|---|---|---|---|---|
| 1 | 76.5 → 83.0 % | 0.98 % | 77.9 % | 70.1 % |
| 2 | 76.7 → 82.0 % | 1.45 % | 81.6 % | 75.1 % |
| 3 | 76.9 → 82.6 % | 1.64 % | 81.6 % | 71.1 % |
| 4 | 78.1 → 83.8 % | 1.33 % | 79.5 % | 72.6 % |
| 5 | 73.1 → 80.6 % | 1.19 % | 81.8 % | 70.4 % |
| 6 | 76.9 → 83.2 % | 0.69 % | 80.3 % | 72.4 % |
| 7 | 77.3 → 83.9 % | 1.37 % | 78.0 % | 72.8 % |
| 8 | 78.3 → 83.5 % | 1.02 % | 80.9 % | 72.2 % |
| 9 | 77.3 → 83.9 % | 1.74 % | 79.3 % | 68.4 % |
| 10 | 77.4 → 84.3 % | 1.25 % | 79.9 % | 71.2 % |
| 11 | 79.9 → 84.6 % | 1.05 % | 79.5 % | 72.5 % |
| **mean** | 77.1 → **83.2 %** | **1.2 %** | **80.0 %** | 71.7 % |

The Si lower tail is now conservative on every furnace. Mn bands remain too narrow, because the tuning period under-estimated drift. The optimizer therefore uses the larger Si widening factor (×1.28) for Mn tails as well. Mn sits around 67–69, so this constraint is not binding.

### Grade-safe objective
The optimizer minimises predicted MWh/t subject to calibrated **P(Si<16) ≤ 2 %, P(Si>19) ≤ 2 % and P(Mn<65) ≤ 2 %**. These probabilities are simulated from the furnace's recent paired (Si, Mn) residuals. The search stays within the ±8 % / P5–P95 trust region. Its output is a **per-furnace Si target** (the predicted mean Si of the chosen recipe) plus the recipe. It also reports `min_safe_si_target`: the lowest mean Si that keeps P(Si<16) ≤ 2 % on that furnace, which is **16.8 (F1), 16.9 (F3) and 16.95 (F8)**. If no recipe is safe, it says so explicitly and returns no recommendation.

### Results
Ore = plant-wide median of sinter taps over the last 60 days:
- MnO 49.01, SiO₂ 16.74, FeO 7.64, CaO 2.64, MgO 1.17, Al₂O₃ 1.63, P 0.129 (%)
- moisture 2.87 %, kg_ore 20,032
- context = each furnace's last recorded tap

All inputs are stored in `results/optimizer_examples.json` under `inputs`.

| Furnace | Usual coke/quartzite/flux (kg) | Recommended (change) | Si target, p50 [p10–p90] usual → rec. | P(Si<16) usual → rec. | Off-spec share usual → rec. | MWh/t usual → rec. [p10–p90] | Saving |
|---|---|---|---|---|---|---|---|
| 1 | 3202 / 3301 / 274 | 3066 / 3037 / 262 (−4/−8/−4 %) | 17.65 [17.2–18.1] → **17.04** [16.6–17.5] | 0.0 → 0.4 % | 0.0 → 0.4 % | 4.97 → 4.89 [4.77–5.00] | 0.089 MWh/t (1.8 %), ≈0.31 M GEL/yr |
| 3 | 3175 / 3391 / 299 | 3034 / 3120 / 275 (−4/−8/−8 %) | 17.91 [17.4–18.4] → **17.24** [16.7–17.7] | 0.0 → 0.6 % | 1.0 → 0.6 % | 4.49 → 4.44 [4.34–4.53] | 0.056 MWh/t (1.3 %), ≈0.20 M GEL/yr |
| 8 (with trial −0.76) | 3500 / 3347 / 168 | 3220 / 3331 / 155 (−8/−0.5/−8 %) | 17.11 [16.6–17.6] → **17.00** [16.5–17.5] | 1.0 → 1.5 % | 1.3 → 1.5 % | 4.67 → 4.65 | 0.020 MWh/t (0.4 %), ≈0.07 M GEL/yr: **no meaningful safe saving** |
| 8 (history only, no trial offset) | same | 3220 / 3080 / 180 (−8/−8/+7 %) | 17.87 → 17.21 | 0.2 → 1.0 % | 1.3 → 1.3 % | 4.67 → 4.52 | 0.148 (3.2 %), **contradicted by the trial; do not use** |

### How to read this
- **F8:** once the trial's bias is applied, there is **no worthwhile grade-safe saving**. Running F8 at its usual Si target of about 17.1 is already close to the 2 % risk limit. Its earlier "savings" were Si margin being spent, which the trial exposed.
- **F1 and F3:** the safe saving is 1.3–1.8 %, and it **still comes mainly from lower Si** (about −0.6 to −0.7 pts, toward a target of about 17.0–17.2). The objective now stops that at a calibrated 2 % risk instead of at the spec line, so this is a deliberate grade-margin-for-energy trade. Every saving is smaller than the 80 % MWh/t band, so it shows only as an average over many taps.
- **Why the trial missed:** the calibration is validated only on recipes the plant actually ran. The recommended recipes move quartzite by −8 %, which history rarely shows for a given ore. The trial bias showed the model's Si response to such moves can be wrong by about 0.5–0.8 pts.
- **Recommended trial protocol:** use the new Si targets, not just the recipes, and keep the operators' post-lab reductant correction aimed at the target. Log the trial taps and refit the per-furnace corrections in `trial_corrections.json` weekly. Stop a furnace if Si < 16 exceeds 2 % over 50 taps.

Tests (`tests/test_physics.py`): quartzite → Si up, coke → Si up, slag → MWh/t never down, and recommendations meet the 2 % grade-risk limit on F1, F3 and F8. All **PASS**.

## 8. Cost objective, GEL per tonne (2026-12-13)
The optimizer now minimises **cost per tonne of metal** by default (`objective="cost"`; `"mwh"` keeps the old behaviour):

cost/t = MWh/t × power price + (ore + coke + quartzite + flux cost per tap) / predicted metal t

Predicted metal t = Mn charged × predicted Mn recovery ÷ predicted metal Mn %, so Mn lost to slag is costed through ore. The grade-safety constraints are unchanged. **Prices are placeholders** in `optimizer/prices.json` (GEL/t: ore 540, coke 950, quartzite 110, flux 270; power 150/MWh) and must be replaced with contract prices, because the result depends on them.

**Mn recovery model** (`train_recovery.py`): the textbook constant 0.75 plus an XGBoost residual, constrained so recovery rises with basicity and with coke. Each furnace gets a bias from the latest 60 days. What the data says:
- Measured slag basicity raises recovery weakly: +1.25 points per +0.1 basicity (correlation 0.12).
- **Flux does not move basicity or recovery in this data** (correlations −0.02). Basicity follows ore chemistry and quartzite (−0.39). The flux-basicity-Mn trade-off therefore runs through quartzite and coke here, not flux.
- Recovery swings 0.739–0.763 from quarter to quarter, unexplained by the recipe. Before tapping, recovery is **not predictable better than a constant** (test error 0.024 against 0.021). Mn effects in the cost objective are therefore weakly supported.

**Result:** 275 recent taps, 25 per furnace, each with its recorded ore.

| Objective | MWh/t saving | Cost saving | Mn recovery | Si target | Coke / quartzite / flux |
|---|---|---|---|---|---|
| Electricity only | **1.32 %** | 0.41 % (9.9 GEL/t, ≈2.6 M GEL/yr) | +0.05 pts | −0.46 | −1.5 / −6.4 / −2.4 % |
| Cost (GEL/t) | 1.00 % | **1.06 %** (25.3 GEL/t, ≈6.6 M GEL/yr) | −0.01 pts | −0.32 | −5.5 / −3.9 / −3.2 % |

Reading it:
- At these prices the cost optimum shifts the saving from electricity to **coke**, and keeps a larger Si margin (−0.32 instead of −0.46).
- Mn recovery barely changes under either objective (±0.05 points). The model cannot claim a measurable Mn effect from these recipe moves.
- This has to be verified on the plant or simulator: log Mn recovery as well as MWh/t in the next trial.
