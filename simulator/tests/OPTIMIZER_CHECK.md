# Optimizer check in the frozen simulator (rerun with the recorded ore and context)

Source: `../model/results/optimizer_examples.json` (read-only), furnaces 1, 3 and 8. Every arm uses the same seeds, the same ore and the same furnace temperature path, so comparisons are paired. 500 counted taps per arm through `sim_api.run_charge` (frozen v2 physics).

**Inputs taken from the file** (the ore analysis, `kg_ore` and context of each furnace's last recorded tap): furnace 1: MnO 48.3, SiO₂ 19.5, moisture 3.2, kg_ore 20,337, 497 days since relining; furnace 3: MnO 46.4, SiO₂ 19.4, moisture 2.5, kg_ore 21,008, 244 days since relining; furnace 8: MnO 50.3, SiO₂ 18.4, moisture 3.4, kg_ore 19,585, 163 days since relining. Electrodes auto, metal heel starts at the recorded previous-tap Si.

**Assumption:** the recorded analysis is a *measurement*; its true value is unknowable, so it is used as the true ore. There is therefore no ore sampling error in this test.

**(a) Fixed recipes:** the usual and the recommended kg of coke, quartzite and flux, held fixed for 500 taps. **(b) Closed loop:** the baseline operator (textbook recipe, reductant corrected after every lab result) working to the usual Si target vs the recommended Si target, after 100 warm-up taps. The operator computes its own charge for each target, so (b) tests the Si target rather than the kg numbers in the file.

**Rules, fixed before running.** Saving is *real* if the 95% CI of the paired difference (usual − recommended) lies entirely above 0. Grade is *safe* if the recommended in-spec share is at least the usual share minus 1 percentage point and Si < 16 occurs in at most 5% of taps. CIs: moving-block bootstrap (50-tap blocks), because taps on a furnace are autocorrelated. They cover tap-to-tap noise only; paired arms share all random draws, so the saving CIs are narrow.

## (a) Fixed recipes

| Furnace | Usual MWh/t (95% CI) | Recommended MWh/t (95% CI) | Saving MWh/t (95% CI) | Saving % | Model predicted saving | Real? |
|---|---|---|---|---|---|---|
| 1 | 4.969 (4.962–4.977) | 4.941 (4.933–4.948) | **+0.029** (+0.029 to +0.029) | 0.6% | 0.073 | **YES** |
| 3 | 4.474 (4.467–4.481) | 4.434 (4.427–4.440) | **+0.040** (+0.040 to +0.040) | 0.9% | 0.061 | **YES** |
| 8 | 4.607 (4.601–4.611) | 4.596 (4.590–4.601) | **+0.010** (+0.010 to +0.010) | 0.2% | 0.005 | **YES** |

| Furnace | Recipe | Mean Si % (sd) | Si < 16 | Si > 19 | In spec | Safe? |
|---|---|---|---|---|---|---|
| 1 | usual | 17.61 (0.42) | 0.0% | 0.0% | 100.0% |  |
| 1 | recommended | 17.30 (0.41) | 0.0% | 0.0% | 100.0% | **YES** |
| 3 | usual | 17.54 (0.49) | 1.4% | 0.0% | 98.6% |  |
| 3 | recommended | 16.83 (0.48) | 4.2% | 0.0% | 95.8% | **NO** |
| 8 | usual | 17.05 (0.44) | 1.4% | 0.0% | 98.6% |  |
| 8 | recommended | 16.74 (0.45) | 4.2% | 0.0% | 95.8% | **NO** |

## (b) Closed loop: operating to the Si target with the post-lab reductant correction

| Furnace | Si target usual → recommended | Usual MWh/t (95% CI) | Recommended MWh/t (95% CI) | Saving MWh/t (95% CI) | Saving % | Real? |
|---|---|---|---|---|---|---|
| 1 | 17.25 → 16.81 | 4.958 (4.952–4.964) | 4.927 (4.920–4.933) | **+0.032** (+0.030 to +0.033) | 0.6% | **YES** |
| 3 | 17.54 → 17.04 | 4.473 (4.465–4.482) | 4.443 (4.435–4.452) | **+0.030** (+0.029 to +0.031) | 0.7% | **YES** |
| 8 | 16.97 → 16.98 | 4.619 (4.610–4.625) | 4.620 (4.611–4.626) | **-0.001** (-0.001 to -0.001) | -0.0% | **NO** |

| Furnace | Target | Mean Si % (sd) | Si < 16 | Si > 19 | In spec | Mean coke / quartzite kg | Safe? |
|---|---|---|---|---|---|---|---|
| 1 | usual (17.25) | 17.41 (0.40) | 0.0% | 0.0% | 100.0% | 3222 / 2612 |  |
| 1 | recommended (16.81) | 16.94 (0.38) | 0.2% | 0.0% | 99.8% | 3147 / 2445 | **YES** |
| 3 | usual (17.54) | 17.67 (0.40) | 0.0% | 0.2% | 99.8% | 3281 / 2574 |  |
| 3 | recommended (17.04) | 17.20 (0.40) | 0.0% | 0.0% | 100.0% | 3218 / 2384 | **YES** |
| 8 | usual (16.97) | 17.11 (0.42) | 0.2% | 0.0% | 99.8% | 3550 / 2867 |  |
| 8 | recommended (16.98) | 17.12 (0.43) | 0.2% | 0.0% | 99.8% | 3552 / 2871 | **YES** |

## Si bias: model prediction vs simulated mean

Bias = simulated mean Si − the model's predicted median Si for the same recipe (fixed recipe, (a)). A negative number means the model over-predicts silicon. 'In band' is the share of simulated taps inside the model's predicted p10–p90 Si band (80% expected). The model's own recent-history bias estimate is shown for reference.

| Furnace | Recipe | Model Si p10 / p50 / p90 | Simulated mean Si | Bias (sim − model) | Simulated taps in p10–p90 | Model P(Si<16) | Simulated Si<16 | Model's own recent bias |
|---|---|---|---|---|---|---|---|---|
| 1 | usual | 16.78 / 17.25 / 17.70 | 17.61 | **+0.36** | 54.2% | 0.0% | 0.0% | -0.132 |
| 1 | recommended | 16.33 / 16.81 / 17.25 | 17.30 | **+0.49** | 42.4% | 1.7% | 0.0% | -0.132 |
| 3 | usual | 17.01 / 17.54 / 18.02 | 17.54 | **-0.00** | 73.0% | 0.0% | 1.4% | -0.131 |
| 3 | recommended | 16.51 / 17.04 / 17.52 | 16.83 | **-0.21** | 72.8% | 1.2% | 4.2% | -0.131 |
| 8 | usual | 16.48 / 16.97 / 17.49 | 17.05 | **+0.08** | 77.2% | 1.7% | 1.4% | -0.107 |
| 8 | recommended | 16.49 / 16.98 / 17.49 | 16.74 | **-0.24** | 65.6% | 1.7% | 4.2% | -0.107 |

Operating to a target ((b)): simulated mean Si against the target the operator was aiming at:

| Furnace | Target | Simulated mean Si | Difference |
|---|---|---|---|
| 1 | usual | 17.25 → 17.41 | +0.16 |
| 1 | recommended | 16.81 → 16.94 | +0.13 |
| 3 | usual | 17.54 → 17.67 | +0.13 |
| 3 | recommended | 17.04 → 17.20 | +0.16 |
| 8 | usual | 16.97 → 17.11 | +0.14 |
| 8 | recommended | 16.98 → 17.12 | +0.14 |

MWh/t bias, fixed recipes: furnace 1 usual +0.038, recommended +0.082; furnace 3 usual +0.031, recommended +0.052; furnace 8 usual +0.079, recommended +0.074 (simulated − model).

## Same-product control for (a)

Recommended coke and flux, with quartzite rescaled until mean Si equals the usual recipe's mean Si.

| Furnace | Quartzite kg (recommended → rescaled) | Mean Si usual / rescaled | Si < 16 | In spec | Saving at equal Si (95% CI) |
|---|---|---|---|---|---|
| 1 | 2435 → 2608 (1.071×) | 17.61 / 17.61 | 0.0% | 100.0% | **+0.003** (+0.003 to +0.003) |
| 3 | 2438 → 2859 (1.173×) | 17.54 / 17.54 | 1.4% | 98.6% | **-0.014** (-0.014 to -0.014) |
| 8 | 2734 → 2918 (1.067×) | 17.05 / 17.05 | 1.8% | 98.2% | **-0.015** (-0.015 to -0.014) |

## Verdict

- **Furnace 1.** (a) fixed recipes: saving +0.029 MWh/t (real), grade safe (Si<16 0.0% → 0.0%, in spec 100.0% → 100.0%). (b) closed loop: saving +0.032 MWh/t (real), grade safe (Si<16 0.0% → 0.2%, in spec 100.0% → 99.8%).
- **Furnace 3.** (a) fixed recipes: saving +0.040 MWh/t (real), grade NOT safe (Si<16 1.4% → 4.2%, in spec 98.6% → 95.8%). (b) closed loop: saving +0.030 MWh/t (real), grade safe (Si<16 0.0% → 0.0%, in spec 99.8% → 100.0%).
- **Furnace 8.** (a) fixed recipes: saving +0.010 MWh/t (real), grade NOT safe (Si<16 1.4% → 4.2%, in spec 98.6% → 95.8%). (b) closed loop: saving -0.001 MWh/t (not shown), grade safe (Si<16 0.2% → 0.2%, in spec 99.8% → 99.8%).

### Reading the result

- **Fixed recipes (a): the saving is real but small, and it is the lower silicon.** Savings are 0.029 / 0.040 / 0.010 MWh/t (0.2–0.9%) for furnaces 1 / 3 / 8, against the model's 0.073 / 0.061 / 0.005: about 40% and 66% of the claim on furnaces 1 and 3, twice it on furnace 8. Mean Si falls 17.61 → 17.30, 17.54 → 16.83 and 17.05 → 16.74. In the same-product control (recommended coke and flux, quartzite raised until Si matches the usual recipe) the saving is +0.003, −0.014 and −0.015 MWh/t: nothing is left once Si is held equal.
- **Closed loop (b): lowering the Si target saves about 0.03 MWh/t (0.6–0.7%) and the grade holds.** Furnaces 1 and 3 save 0.032 and 0.030 MWh/t with the target cut by 0.44 and 0.50 points, roughly 0.06–0.07 MWh/t per point of Si. Si < 16 stays at 0.2% or less and in spec stays at 99.8% or more, because the operator's reductant correction pulls Si back toward the target. Furnace 8's recommended target (16.98) is the same as the usual one (16.97), so there is no saving: 0.000 simulated against 0.005 predicted.
- **Grade rule on (a):** the recommended fixed recipe fails the rule on furnaces 3 and 8 (in spec 98.6% → 95.8%, a 2.8-point drop against the 1-point limit), though Si < 16 stays under 5%. It passes on furnace 1.
- **Si bias.** The model's median Si and the simulated mean differ by +0.36 / +0.49 (furnace 1, usual / recommended), 0.00 / −0.21 (furnace 3) and +0.08 / −0.24 (furnace 8). The sign is not consistent and the size reaches half a point, so there is no single correction that fixes it. The operator running to a target ends 0.13–0.16 points above it (the correction only trims when Si is more than 0.8 above target).
- **Bands.** Only 42–77% of simulated taps fall inside the model's p10–p90 Si band (80% expected), and the model's P(Si < 16) for the recommended recipe (1.2–1.7%) is below the simulated 4.2% on furnaces 3 and 8. The simulated Si spread is about 0.4–0.5 points (sd) with the recipe fixed and 0.4 under the operator loop. The bands are too narrow.
- **Energy.** Simulated MWh/t is 0.03–0.08 above the model's prediction on every arm (about 1%).
- **Bottom line.** The optimizer's recipe-level advice does not save energy at equal Si. The supportable claim is that cutting the Si target by about half a point saves about 0.03 MWh/t per tap on furnaces where the target actually moves, with the operator's correction keeping the grade. The model's 0.073 and 0.061 MWh/t on furnaces 1 and 3 are about twice what the closed loop gives, and its Si bands do not hold up as stated.
- The earlier version of this check (default ore, older examples file) is superseded by this one.


Not tested: ore changes within the run, ore sampling error, electrode breaks, other furnaces, other ore batches. The saving CIs reflect tap noise only.
