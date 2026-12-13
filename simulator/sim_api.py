"""Single-tap API on top of the frozen simulator (script.py v2). Does not modify script.py.

    run_charge(furnace_id, recipe, ore, state, seed) -> dict

runs ONE tap through the same hidden physics the history was generated with, so the app can run
"usual recipe" and "recommended recipe" side by side. Calling it twice with the same seed and the
same ore/state gives the same random draws (common random numbers), so differences between two
recipes are paired.

Inputs
  furnace_id  1..11. The furnace's efficiency / recovery offsets are the ones the frozen history used
              (rebuilt by replaying script.py's seeded generator, checked against data/hidden.csv).
  recipe      kg_ore, kg_coke, kg_quartzite, kg_flux, optional form ("sinter" | "briquette" | "lump").
  ore         TRUE ore analysis in %, keys MnO SiO2 FeO CaO MgO Al2O3 moisture (and optionally form).
              An "ore_" prefix on the keys (ore_MnO, ...) is accepted. The plant only sees a measured
              analysis (2.5% sampling error); pass the true one here if you want an exact replay.
  state       optional: days_since_relining (default: half a relining cycle), electrode_broken (0/1) or
              electrode_mode ("auto"/"manual"), temp_state (default 0.0), heel_si (default None).
  seed        int, drives every random draw (process noise, lab noise, weighing noise).

Returns metal_t, slag_t, metal_Si, metal_Mn, metal_C, mwh, mwh_per_t, in_spec (as the plant would record
them: lab values carry lab noise, metal_t carries weighing noise) and heel_si, the metal-heel Si to pass
as state["heel_si"] of the next tap on the same furnace.
"""
import contextlib
import threading

import numpy as np

import script as sim

_LOCK = threading.Lock()       # script.py keeps its random generator in a module global
_FURNACES = None
_ORE_KEYS = ("MnO", "SiO2", "FeO", "CaO", "MgO", "Al2O3", "moisture")


def _furnaces():
    global _FURNACES
    if _FURNACES is None:
        with _LOCK:
            old = sim.rng
            try:
                # simulate() builds ore batches first, then the furnaces, from one seeded stream
                sim.rng = np.random.default_rng(sim.SEED)
                sim.make_ore_batches(sim.DAYS)
                _FURNACES = {f["id"]: f for f in sim.make_furnaces()}
            finally:
                sim.rng = old
    return _FURNACES


def furnace_params(furnace_id):
    """Copy of the frozen furnace parameters (eff, mn_offset, si_offset, reline_every, ...)."""
    return dict(_furnaces()[int(furnace_id)])


@contextlib.contextmanager
def physics_rng(rng):
    """Temporarily replace the generator used inside script.py's physics (e.g. with a zero-noise stub)."""
    with _LOCK:
        old = sim.rng
        sim.rng = rng
        try:
            yield
        finally:
            sim.rng = old


def _ore(ore):
    o = {k.removeprefix("ore_"): v for k, v in ore.items()}
    missing = [k for k in _ORE_KEYS if k not in o]
    if missing:
        raise KeyError(f"ore is missing {missing}")
    return {k: float(o[k]) for k in _ORE_KEYS} | {"form": o.get("form", "sinter")}


def run_charge(furnace_id, recipe, ore, state=None, seed=0):
    state = state or {}
    fz = furnace_params(furnace_id)
    days = state.get("days_since_relining", fz["reline_every"] // 2)
    fz["age_loss"] = 0.04 * days / 365
    broken = int(state.get("electrode_broken", state.get("electrode_mode") == "manual"))
    ore_true = _ore(ore)
    charge = {k: float(recipe[k]) for k in ("kg_ore", "kg_coke", "kg_quartzite", "kg_flux")}
    charge["form"] = recipe.get("form", ore_true["form"])

    rng = np.random.default_rng(seed)
    with physics_rng(rng):
        out = sim.run_furnace_physics(charge, ore_true, fz, broken, float(state.get("temp_state", 0.0)))

    heel = state.get("heel_si")
    if heel is not None:                                   # same heel mixing as the history
        out["metal_Si"] = 0.8 * out["metal_Si"] + 0.2 * heel
    lab_si = out["metal_Si"] + rng.normal(0, 0.15)         # same draw order as script.simulate()
    lab_mn = out["metal_Mn"] + rng.normal(0, 0.3)
    metal_t = out["metal_t"] * (1 + rng.normal(0, 0.01))
    slag_t = out["slag_t"] * (1 + rng.normal(0, 0.03))
    in_spec = bool(lab_mn >= sim.SPEC_MN_MIN and sim.SPEC_SI_MIN <= lab_si <= sim.SPEC_SI_MAX
                   and out["metal_C"] <= sim.SPEC_C_MAX)
    return {"metal_t": float(metal_t), "slag_t": float(slag_t), "metal_Si": float(lab_si),
            "metal_Mn": float(lab_mn), "metal_C": float(out["metal_C"]), "mwh": float(out["mwh"]),
            "mwh_per_t": float(out["mwh"] / metal_t), "in_spec": in_spec,
            "heel_si": float(out["metal_Si"])}
