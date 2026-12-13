FurnaceMind model brief

Context: Silicomanganese plant with 11 submerged arc furnaces, about 8 taps per furnace per day. Energy per ton of metal ranges from about 4.5 to 4.9 MWh/t. The recipe is recalculated for each ore batch; silicon is corrected with reductant after the lab result. Goal: find what drives MWh/t and recommend charges that lower it while keeping the grade in spec.

Data: melts.csv, one row per tap, as exported from the plant's records. Columns: timestamp, furnace_id, melt_id, ore analysis (ore_MnO, ore_SiO2, ore_FeO, ore_CaO, ore_MgO, ore_Al2O3, ore_P, ore_moisture, ore_form), charge (kg_ore, kg_coke, kg_quartzite, kg_flux), electrode_mode, metal_t, slag_t, metal_Mn, metal_Si, metal_C, slag_MnO, slag_basicity, mwh, mwh_per_t, in_spec. Some values are missing.

Spec: Mn ≥ 65%, Si 16–19%, C ≤ 2%.

Allowed knowledge: textbook metallurgy only (mass balance of Mn, Si, Fe; MnO→Mn and SiO₂→Si reduction by carbon; slag = unreduced oxides; quartzite ≈ 97% SiO₂; coke ≈ 85% fixed carbon). Do not assume anything else about how the data was produced.

Tasks:

textbook.py: textbook mass and energy balance predicting slag t, metal Si and MWh/t from the charge and ore analysis.
features.py: physics features (predicted slag mass, Si above 16%, slag basicity, coke vs required carbon, furnace, electrode mode, ore form, previous melt on the same furnace).
train.py: XGBoost on actual minus textbook MWh/t, a monotone constraint on slag mass, train before 2026-09-20, test after. Report test MAE.
explain.py: SHAP top drivers, MWh/t histogram, average MWh/t per furnace. Save figures.
Write a short FINDINGS.md: what drives the spread, how sure you are, and what the plant could change.
