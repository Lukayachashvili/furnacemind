"""Grey-box textbook mass and energy balance for SiMn.

Fixed textbook knowledge: stoichiometry of MnO->Mn, SiO2->Si, FeO->Fe by carbon,
quartzite ~97% SiO2, coke ~85% fixed carbon, slag = unreduced oxides + gangue + flux,
standard reaction enthalpies. Fitted on TRAINING data only: Mn recovery,
Si recovery (each linear in coke/required-carbon ratio), metal C content and energy per ton of slag.
"""
import json
import numpy as np
import pandas as pd

MN_MNO, SI_SIO2, FE_FEO = 54.94 / 70.94, 28.09 / 60.08, 55.85 / 71.85
QUARTZ_SIO2, COKE_C = 0.97, 0.85
# Reduction enthalpies with C -> CO (approx. at 298 K), MWh per t of element
DH_MN, DH_SI, DH_FE = 1.45, 6.84, 0.77
SENSIBLE_METAL = 0.38      # MWh/t metal to heat metal to ~1550 C
MOISTURE = 0.75            # MWh/t water (heat + evaporate)


class Textbook:
    def __init__(self, r_mn=0.75, r_si=0.4, c_metal=0.015, e_slag=2.5, b_mn=0.0, b_si=0.0):
        self.r_mn, self.r_si, self.c_metal, self.e_slag = r_mn, r_si, c_metal, e_slag
        # recovery slope vs coke ratio: r = r0 + b * (c_ratio - 1), b >= 0 (more carbon -> more reduction)
        self.b_mn, self.b_si = b_mn, b_si

    def _c_ratio(self, d):
        """Fixed carbon in coke / carbon needed at the base recoveries."""
        mn_in, si_in, _, fe_in = self._inputs(d)
        mn, si = mn_in * self.r_mn, si_in * self.r_si
        metal = (mn + si + fe_in) / (1 - self.c_metal)
        c_req = mn * 12 / 54.94 + si * 24 / 28.09 + fe_in * 12 / 55.85 + metal * self.c_metal
        return d.kg_coke / 1000 * COKE_C / c_req

    @staticmethod
    def _inputs(d):
        t = lambda kg: kg / 1000.0
        mn_in = t(d.kg_ore) * d.ore_MnO / 100 * MN_MNO
        sio2_in = t(d.kg_ore) * d.ore_SiO2 / 100 + t(d.kg_quartzite) * QUARTZ_SIO2
        si_in = sio2_in * SI_SIO2
        fe_in = t(d.kg_ore) * d.ore_FeO / 100 * FE_FEO
        return mn_in, si_in, sio2_in, fe_in

    def fit(self, d):
        mn_in, si_in, _, _ = self._inputs(d)
        self.r_mn = float((d.metal_t * d.metal_Mn / 100).sum() / mn_in.sum())
        self.r_si = float((d.metal_t * d.metal_Si / 100).sum() / si_in.sum())
        self.c_metal = float(d.metal_C.mean() / 100)
        cr = self._c_ratio(d) - 1
        # Textbook ordering: MnO is reduced before SiO2 and Mn recovery is limited by slag
        # equilibrium, so Mn recovery is held constant (b_mn = 0) and extra carbon goes to Si.
        # (Fitting both slopes freely makes coke dilute Si via Mn - likely the operators'
        # post-lab reductant corrections confounding it.)
        for el, inp, attr in [("Si", si_in, "si")]:
            rec = d.metal_t * d[f"metal_{el}"] / 100 / inp
            r0 = getattr(self, f"r_{attr}")
            b = float(((rec - r0) * (cr - cr.mean())).sum() / ((cr - cr.mean()) ** 2).sum())
            setattr(self, f"b_{attr}", max(b, 0.0))
            setattr(self, f"r_{attr}", float(r0 - max(b, 0.0) * cr.mean()))
        p = self.predict(d, _raw=True)
        # energy per t slag: least squares through origin on what reactions don't explain
        rest = d.mwh - p["e_fixed"]
        self.e_slag = float((rest * p["slag_t"]).sum() / (p["slag_t"] ** 2).sum())
        return self

    def predict(self, d, _raw=False):
        mn_in, si_in, sio2_in, fe_in = self._inputs(d)
        cr = self._c_ratio(d) - 1
        r_mn = (self.r_mn + self.b_mn * cr).clip(0, 1)
        r_si = (self.r_si + self.b_si * cr).clip(0, 1)
        mn, si, fe = mn_in * r_mn, si_in * r_si, fe_in
        metal = (mn + si + fe) / (1 - self.c_metal)
        mno_slag = (mn_in - mn) / MN_MNO
        sio2_slag = sio2_in - si / SI_SIO2
        basic = d.kg_ore / 1000 * (d.ore_CaO + d.ore_MgO) / 100 + d.kg_flux / 1000
        slag = mno_slag + sio2_slag + basic + d.kg_ore / 1000 * d.ore_Al2O3 / 100
        c_req = (mn * 12 / 54.94 + si * 24 / 28.09 + fe * 12 / 55.85 + metal * self.c_metal)
        water = d.kg_ore / 1000 * d.ore_moisture / 100
        e_fixed = mn * DH_MN + si * DH_SI + fe * DH_FE + metal * SENSIBLE_METAL + water * MOISTURE
        out = pd.DataFrame({
            "tb_metal_t": metal, "slag_t": slag, "tb_metal_Si": 100 * si / metal,
            "tb_metal_Mn": 100 * mn / metal, "tb_basicity": basic / sio2_slag,
            "tb_c_ratio": self._c_ratio(d), "tb_c_ratio_actual": d.kg_coke / 1000 * COKE_C / c_req,
            "tb_sio2_in_t": sio2_in, "tb_r_si": r_si, "tb_r_mn": r_mn, "e_fixed": e_fixed,
        }, index=d.index)
        if _raw:
            return out
        out = out.rename(columns={"slag_t": "tb_slag_t"})
        out["tb_mwh"] = e_fixed + self.e_slag * out.tb_slag_t
        out["tb_mwh_per_t"] = out.tb_mwh / out.tb_metal_t
        out["tb_slag_per_t"] = out.tb_slag_t / out.tb_metal_t
        return out.drop(columns="e_fixed")

    def params(self):
        return dict(r_mn=self.r_mn, r_si=self.r_si, c_metal=self.c_metal, e_slag_mwh_per_t_slag=self.e_slag,
                    b_mn=self.b_mn, b_si=self.b_si)

    def save(self, path):
        json.dump(self.params(), open(path, "w"), indent=2)

    @classmethod
    def load(cls, path):
        p = json.load(open(path))
        return cls(p["r_mn"], p["r_si"], p["c_metal"], p["e_slag_mwh_per_t_slag"], p.get("b_mn", 0), p.get("b_si", 0))
