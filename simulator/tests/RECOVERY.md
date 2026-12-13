# Recovery test: did the audit find what we planted?

Model outputs: `../model/results/` (read-only). Truth: `data/hidden.csv`. Test window: taps from 2026-06-08 (15,786 taps). Furnace ranking window: last 365 days (30,805 taps, reproduced exactly from melts.csv).

**How the true effects were measured.** Each tap was replayed through the frozen physics with one hidden driver switched off (same charge, same ore, no random noise). True effect = MWh/t as it happened minus MWh/t with the driver off. Replay check: correlation with the recorded MWh/t is 0.87, mean difference -0.002 MWh/t (the replay uses the measured ore, not the true ore).

**How the model's estimate is read.** Mean |SHAP| is the size of the tap-to-tap swing a feature explains, so the true effect is also given as a swing: mean |effect − mean effect| over the same test taps. 'Avg cost' is what the driver costs on average versus switching it off (for furnace efficiency it is about zero by construction: the average furnace has efficiency 1).

Verdict rule (fixed before running): **FOUND** = the model has a feature for it, the sign is right, and estimate/true is within 0.5–2×; **FOUND, SIZE OFF** = same but outside 0.5–2×; **NOT FOUND** = no feature, or wrong sign. SHAP values of correlated features share credit, so a ratio below 1 can mean the effect was credited to a neighbouring feature rather than missed.

## 1. Hidden drivers

| Hidden driver | Model feature | Model est. (mean abs SHAP, MWh/t) | True swing (MWh/t) | est / true | True avg cost vs off (MWh/t) | Verdict |
|---|---|---|---|---|---|---|
| furnace_eff | furnace_id | 0.0303 | 0.0930 | 0.33 | 0.007 | **FOUND, SIZE OFF** |
| age_loss (days since relining) | days_since_relining | 0.0257 | 0.0496 | 0.52 | 0.107 | **FOUND** |
| electrode_broken | electrode_mode | 0.0091 | 0.0107 | 0.85 | 0.005 | **FOUND** |
| coke_ratio / Si overshoot | si_above_16 | 0.0025 | 0.0146 | 0.17 | 0.044 | **FOUND, SIZE OFF** |
| temp_state (furnace temperature state) | none | none | 0.0048 | n/a | -0.000 | **NOT FOUND (no feature), but the true effect is negligible** |

Notes:
- furnace_eff: furnace_id bundles equipment, crew habit and efficiency.
- electrode_broken: manual minus auto: model +0.203, true +0.296.
- coke_ratio / Si overshoot: also kg_coke 0.0024, kg_quartzite 0.0065 (SHAP, mean abs).
- Furnace effect, per furnace (model SHAP vs true efficiency effect, both centred on the average furnace): furnace 1: model +0.100, true +0.205; furnace 11: model +0.064, true +0.112; furnace 4: model +0.016, true +0.074. The model's three worst furnaces are [1, 11, 4]; the true three worst by efficiency effect are [1, 11, 4]. The model gets the right furnaces and order but about half the size, because furnace-level persistence is also credited to prev_mwh_per_t and days_since_relining.
- Furnace identity also carries per-furnace recovery offsets and the crew's slag-basicity habit, which are not in the 'furnace_eff' driver, so some of furnace_id's SHAP is legitimately something else.
- Coke / Si overshoot: judged on si_above_16 alone (the feature that names the driver). The three charge levers together (si_above_16 + kg_coke + kg_quartzite) sum to 0.0114, ratio 0.78 to the true swing. True average cost of landing Si at 16.5 instead of where it lands: 0.044 MWh/t.

### Temperature state (latent, never observed)
- True temp_state is autocorrelated within a furnace (lag-1 0.85) but its effect on MWh/t is tiny: swing 0.0048 MWh/t, average -0.0002. It nudges Si recovery, which barely moves energy per ton.
- The model's top driver prev_mwh_per_t is NOT a temperature proxy: its correlation with the true temp_state is -0.05 and with the true temp effect -0.05. Its correlation with the true efficiency + aging effect is +0.81: it carries furnace persistence (and ore-batch persistence, since an ore batch lasts about 2 days), which the audit already labels 'not controllable (input/context)'.
- Model residual vs true temp effect: correlation -0.02. Nothing recoverable is left on the table.

## 2. Truly least efficient furnace vs furnace ranked worst

- Highest hidden furnace_eff (least efficient): **furnace 1** (efficiency factor 1.0444, +4.4% energy). Ranked worst by the model's furnace ranking: **furnace 1** (4.940 MWh/t, last 365 days). **They are the same furnace.**
- Order by true efficiency (worst first): [1, 11, 4, 7, 8, 6, 2, 9, 5, 10, 3]. Order in the model's ranking (worst first): [1, 4, 11, 8, 7, 2, 9, 6, 5, 10, 3].
- Spearman of the ranking vs true efficiency factor: +0.95; of the ranking vs efficiency + aging effect: +0.97.

Each furnace's mean MWh/t over the ranking window, relative to the average furnace, split into counterfactual effects (MWh/t; other = ore exposure, crew habit, recovery offsets, noise):

| Furnace | Rank (1 = best) | Mean MWh/t | vs average | Efficiency | Aging | Electrode | Temp | Si overshoot | Other | eff factor | Avg days since reline |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 11 | 4.940 | +0.235 | +0.203 | +0.046 | +0.000 | -0.001 | +0.002 | -0.015 | 1.0444 | 314 |
| 4 | 10 | 4.829 | +0.124 | +0.073 | +0.045 | -0.001 | +0.001 | +0.006 | +0.000 | 1.0169 | 319 |
| 11 | 9 | 4.818 | +0.114 | +0.113 | +0.002 | +0.003 | -0.000 | -0.001 | -0.003 | 1.0256 | 233 |
| 8 | 8 | 4.755 | +0.051 | +0.059 | +0.016 | +0.004 | +0.001 | -0.004 | -0.024 | 1.0141 | 265 |
| 7 | 7 | 4.739 | +0.035 | +0.066 | -0.013 | +0.000 | +0.000 | -0.005 | -0.014 | 1.0157 | 207 |
| 2 | 6 | 4.664 | -0.040 | -0.023 | -0.022 | +0.003 | -0.000 | -0.004 | +0.005 | 0.9966 | 193 |
| 9 | 5 | 4.653 | -0.052 | -0.049 | -0.022 | -0.000 | +0.000 | -0.006 | +0.026 | 0.9911 | 192 |
| 6 | 4 | 4.650 | -0.054 | -0.003 | -0.025 | -0.003 | -0.000 | -0.005 | -0.018 | 1.0010 | 187 |
| 5 | 3 | 4.607 | -0.097 | -0.115 | -0.017 | -0.004 | -0.000 | +0.012 | +0.026 | 0.9771 | 206 |
| 10 | 2 | 4.555 | -0.149 | -0.146 | -0.009 | -0.003 | -0.001 | +0.008 | -0.000 | 0.9705 | 225 |
| 3 | 1 | 4.538 | -0.166 | -0.179 | -0.002 | +0.000 | +0.001 | -0.002 | +0.016 | 0.9636 | 240 |

**Does aging explain it?** Furnace 1's excess over the average furnace is +0.235 MWh/t: efficiency +0.203 (86%), aging +0.046 (20%), everything else -0.014. So its place at the bottom is mostly true inefficiency, with aging adding a second, smaller share (it is also late in its relining cycle).
Where the ranking departs from pure efficiency: efficiency alone would put [1, 11, 4] at the bottom, the ranking puts [1, 4, 11]. The difference is aging: a furnace late in its relining cycle looks worse than its efficiency alone, and a freshly relined one looks better.
