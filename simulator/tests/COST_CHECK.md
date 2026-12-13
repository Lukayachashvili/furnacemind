# Cost-objective check in the frozen simulator

Furnaces 1, 3, 8 (the recorded ore, `kg_ore` and context of each example in `optimizer_examples.json`, read-only; recommendations from `optimizer.optimize.recommend` for those exact inputs, objective `cost` and `mwh`). Three arms per furnace: **usual**, **electricity-only** (`mwh`), **cost**. Same seeds, ore and temperature path in every arm; 500 counted taps per arm (closed loop: 100 warm-up taps first). Frozen v2 physics via `sim_api.run_charge`; `script.py` untouched.

**Prices.** GEL/t = MWh/t × 131 + materials per tonne of metal (ore 540, coke 950, quartzite 110, flux 270 GEL/t). Note: `optimizer/prices.json` currently holds **150** GEL/MWh, and the model chose its recipes with 150, not 131. I did not edit that file. GEL/t savings at 150 are given in brackets. Prices are the model folder's placeholders, not plant contract prices.

**(a) Fixed recipes** = the model's kg of coke, quartzite, flux held fixed. **(b) Closed loop** = the baseline operator with its post-lab reductant correction working to each arm's Si target (as in OPTIMIZER_CHECK (b)); the operator computes its own kg, so (b) can only express the *Si target*, not the model's coke cut. The cost objective's main lever is coke (−3% to −8%), so **(a) is the test of the recipe; (b) is the test of the target.**

Rules (as before): saving REAL if the paired 95% CI (moving-block bootstrap, 50-tap blocks) lies wholly above 0; grade SAFE if in-spec ≥ usual − 1 point and Si < 16 in ≤ 5% of taps.

## (a) Fixed recipes

| Furnace | Arm | Si target | MWh/t | Coke kg/t | Mn recovery | Si mean | Si<16 | In spec | Metal t/tap | GEL/t |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | usual | 17.25 | 4.969 | 378.6 | 79.41% | 17.61 | 0.0% | 100.0% | 8.68 | 2316.9 |
| 1 | electricity-only | 16.81 | 4.941 | 382.7 | 79.48% | 17.30 | 0.0% | 100.0% | 8.65 | 2317.8 |
| 1 | cost objective | 16.81 | 4.919 | 353.5 | 79.49% | 16.69 | 6.0% | 94.0% | 8.58 | 2298.3 |
| 3 | usual | 17.54 | 4.474 | 369.1 | 78.38% | 17.54 | 1.4% | 98.6% | 8.61 | 2294.9 |
| 3 | electricity-only | 17.04 | 4.434 | 355.3 | 78.43% | 16.83 | 4.2% | 95.8% | 8.54 | 2284.6 |
| 3 | cost objective | 17.04 | 4.434 | 355.3 | 78.43% | 16.83 | 4.2% | 95.8% | 8.54 | 2284.6 |
| 8 | usual | 16.97 | 4.607 | 423.3 | 79.86% | 17.05 | 1.4% | 98.6% | 8.61 | 2274.5 |
| 8 | electricity-only | 16.98 | 4.596 | 408.6 | 79.82% | 16.74 | 4.2% | 95.8% | 8.57 | 2264.7 |
| 8 | cost objective | 17.01 | 4.587 | 392.6 | 79.88% | 16.43 | 15.8% | 84.2% | 8.54 | 2254.0 |

Savings vs usual (paired, 95% CI):

| Furnace | Arm | MWh/t saving | GEL/t saving at 131 | at 150 | Real? | Grade safe? |
|---|---|---|---|---|---|---|
| 1 | electricity-only | +0.029 (+0.029 to +0.029) | **-0.9** (-1.0 to -0.9) | [-0.4] | NO | **YES** |
| 1 | cost objective | +0.050 (+0.050 to +0.050) | **+18.6** (+18.6 to +18.7) | [+19.6] | YES | **NO** |
| 3 | electricity-only | +0.040 (+0.040 to +0.040) | **+10.2** (+10.2 to +10.3) | [+11.0] | YES | **NO** |
| 3 | cost objective | +0.040 (+0.040 to +0.040) | **+10.2** (+10.2 to +10.3) | [+11.0] | YES | **NO** |
| 8 | electricity-only | +0.010 (+0.010 to +0.010) | **+9.8** (+9.8 to +9.8) | [+10.0] | YES | **NO** |
| 8 | cost objective | +0.019 (+0.019 to +0.020) | **+20.5** (+20.5 to +20.5) | [+20.9] | YES | **NO** |

## (b) Closed loop to the Si target

| Furnace | Arm | Si target | MWh/t | Coke kg/t | Mn recovery | Si mean | Si<16 | In spec | Metal t/tap | GEL/t |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | usual | 17.25 | 4.958 | 372.5 | 79.38% | 17.41 | 0.0% | 100.0% | 8.65 | 2312.5 |
| 1 | electricity-only | 16.81 | 4.927 | 365.9 | 79.38% | 16.94 | 0.2% | 99.8% | 8.60 | 2306.7 |
| 1 | cost objective | 16.81 | 4.927 | 365.9 | 79.38% | 16.94 | 0.2% | 99.8% | 8.60 | 2306.7 |
| 3 | usual | 17.54 | 4.473 | 380.5 | 78.38% | 17.67 | 0.0% | 99.8% | 8.63 | 2301.8 |
| 3 | electricity-only | 17.04 | 4.443 | 375.3 | 78.38% | 17.20 | 0.0% | 100.0% | 8.58 | 2297.4 |
| 3 | cost objective | 17.04 | 4.443 | 375.3 | 78.38% | 17.20 | 0.0% | 100.0% | 8.58 | 2297.4 |
| 8 | usual | 16.97 | 4.619 | 413.5 | 79.59% | 17.11 | 0.2% | 99.8% | 8.59 | 2269.4 |
| 8 | electricity-only | 16.98 | 4.620 | 413.6 | 79.59% | 17.12 | 0.2% | 99.8% | 8.59 | 2269.6 |
| 8 | cost objective | 17.01 | 4.622 | 413.8 | 79.58% | 17.15 | 0.2% | 99.8% | 8.59 | 2269.8 |

Savings vs usual (paired, 95% CI):

| Furnace | Arm | MWh/t saving | GEL/t saving at 131 | at 150 | Real? | Grade safe? |
|---|---|---|---|---|---|---|
| 1 | electricity-only | +0.032 (+0.030 to +0.033) | **+5.8** (+4.9 to +7.0) | [+6.4] | YES | **YES** |
| 1 | cost objective | +0.032 (+0.030 to +0.033) | **+5.8** (+4.9 to +7.0) | [+6.4] | YES | **YES** |
| 3 | electricity-only | +0.030 (+0.029 to +0.031) | **+4.4** (+3.5 to +5.2) | [+5.0] | YES | **YES** |
| 3 | cost objective | +0.030 (+0.029 to +0.031) | **+4.4** (+3.5 to +5.2) | [+5.0] | YES | **YES** |
| 8 | electricity-only | -0.001 (-0.001 to -0.001) | **-0.1** (-0.2 to -0.1) | [-0.1] | NO | **YES** |
| 8 | cost objective | -0.002 (-0.003 to -0.002) | **-0.4** (-0.5 to -0.3) | [-0.4] | NO | **YES** |

## What the model predicted for the same recipes (fixed recipes)

| Furnace | Arm | Pred MWh/t | Sim MWh/t | Pred GEL/t (at 150) | Sim GEL/t (at 150) | Pred Mn rec | Sim Mn rec | Pred metal t | Sim metal t | Pred Si p50 | Sim Si mean | Pred P(Si<16) | Sim Si<16 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | usual | 4.932 | 4.969 | 2404 | 2411 | 77.4% | 79.4% | 8.69 | 8.68 | 17.25 | 17.61 | 0.0% | 0.0% |
| 1 | electricity-only | 4.859 | 4.941 | 2402 | 2412 | 77.4% | 79.5% | 8.64 | 8.65 | 16.81 | 17.30 | 1.7% | 0.0% |
| 1 | cost objective | 4.862 | 4.919 | 2370 | 2392 | 77.3% | 79.5% | 8.65 | 8.58 | 16.81 | 16.69 | 1.7% | 6.0% |
| 3 | usual | 4.443 | 4.474 | 2343 | 2380 | 78.4% | 78.4% | 8.78 | 8.61 | 17.54 | 17.54 | 0.0% | 1.4% |
| 3 | electricity-only | 4.381 | 4.434 | 2323 | 2369 | 78.3% | 78.4% | 8.73 | 8.54 | 17.04 | 16.83 | 1.2% | 4.2% |
| 3 | cost objective | 4.381 | 4.434 | 2323 | 2369 | 78.3% | 78.4% | 8.73 | 8.54 | 17.04 | 16.83 | 1.2% | 4.2% |
| 8 | usual | 4.527 | 4.607 | 2382 | 2362 | 75.5% | 79.9% | 8.45 | 8.61 | 16.97 | 17.05 | 1.7% | 1.4% |
| 8 | electricity-only | 4.523 | 4.596 | 2364 | 2352 | 75.6% | 79.8% | 8.45 | 8.57 | 16.98 | 16.74 | 1.7% | 4.2% |
| 8 | cost objective | 4.532 | 4.587 | 2348 | 2341 | 75.6% | 79.9% | 8.46 | 8.54 | 17.01 | 16.43 | 1.5% | 15.8% |

## Reading the result

- **Grade does not hold on the cost recipes as fixed recipes (a).** Si < 16 rises to 6.0% (furnace 1), 4.2% (furnace 3) and 15.8% (furnace 8), against 0%, 1.4% and 1.4% usual; in spec falls to 94.0%, 95.8% and 84.2% (usual 100%, 98.6%, 98.6%). By the 1-point rule all three fail, and furnace 8 also fails the 5% Si < 16 limit. The model predicted Si < 16 of 1.5–1.7% for these recipes (furnace 8 cost recipe: mean Si predicted 17.01, simulated 16.43).
- **The (a) savings come with lower silicon.** Mean Si falls 17.61 → 16.69, 17.54 → 16.83 and 17.05 → 16.43. The cost objective cuts coke by 7.6%, 4.5% and 8.0% (furnaces 1, 3, 8; furnaces 1 and 3 sit at the 3,034 kg lower bound), and the simulator answers with less Si in the metal, not with a cheaper tonne of the same product. GEL/t savings at 131 are +18.6, +10.2 and +20.5 (real as numbers, tap noise only), but they are bought partly with off-spec metal, which this GEL/t does not price.
- **Closed loop (b) is the claim that keeps the grade.** Cost and electricity-only give the same result on furnaces 1 and 3 (same Si target, so the operator makes the same charge): +0.032 and +0.030 MWh/t, +5.8 and +4.4 GEL/t (0.25% and 0.19%), with Si < 16 at 0.2% or less and in spec at 99.8% or more. On furnace 8 the target barely moves (16.97 → 17.01) and the saving is nil or slightly negative (−0.4 GEL/t). The model's own cost savings for these examples were 33.6, 19.5 and 33.5 GEL/t (at its price of 150), so (b) gives about 17%, 23% and 0% of them.
- **Cost objective vs electricity-only.** On furnace 3 the two recommendations are identical. On furnace 1 the cost recipe is cheaper than the electricity-only one by 19.5 GEL/t in (a) (4.919 vs 4.941 MWh/t, coke 354 vs 383 kg/t) but loses the grade (Si < 16 6.0% vs 0.0%). On furnace 8 it is 10.7 GEL/t cheaper and Si < 16 goes 4.2% → 15.8%. In the electricity-only arm, the GEL/t saving on furnace 1 is −0.9 (it adds coke): the model's electricity-only recipe is not cheaper there.
- **Mn recovery barely moves.** Cost arm vs usual, fixed recipes: +0.08, +0.05 and +0.02 points (the model said −0.06, +0.06, −0.05, all tiny). Metal per tap drops 0.10, 0.07 and 0.07 t on furnaces 1, 3, 8 in (a) (lower Si), consistent with the lower silicon. The model predicts Mn recovery 2 points lower than simulated on furnace 1 and 4 points lower on furnace 8 (75.6% vs 79.9%), and matches on furnace 3, so its absolute GEL/t is off but the differences between arms matter here.
- **Bottom line.** The cost objective's headline saving is mostly lower silicon. Where the grade holds (closed loop, Si target only) the saving is 4–6 GEL/t on furnaces 1 and 3 and zero on 8, roughly a fifth of what the model reports. The cost recipes themselves (coke −4.5% to −8%) are not grade-safe in the simulator on any of the three furnaces. The model needs a higher minimum Si target (its `min_safe_si_target` is not enough: simulated Si sits 0.1–0.6 below its prediction on the recommended recipes) before the coke cut is usable.
- **Caveats.** Electricity price: the model chose its recipes with 150 GEL/MWh (`prices.json`); savings here use 131 as instructed, with 150 in brackets (the ranking does not change). Prices are placeholders. Tested: one ore and context per furnace, electrodes auto, tap noise only. The bounds were hit (coke at the −8% limit), so a wider search could go further, but not safely by this evidence.


