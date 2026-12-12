"""24-hour electricity tariff schedule and Vartsikhe HPP generation curve.

All hourly profiles are synthetic/calibrated [Assumption]:
- Vartsikhe HPP cascade rated 184 MW, ~1.0 bln kWh/yr projected, run-of-river [Verified].
- Weighted electricity tariff calibrated to USD 0.055–0.065/kWh [Assumption].
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import List, Literal


@dataclass(frozen=True)
class HourlyEnergyPoint:
    hour: int
    label: str
    period: Literal["night", "day", "peak"]
    tariff_usd_kwh: float
    vartsikhe_hpp_mw: float


# Diurnal Georgian industrial tariff curve (USD/kWh) [Assumption]
# Night (00–06): 0.042–0.044 | Day (07–16, 22–23): 0.056–0.062 | Peak (17–21): 0.086–0.092
# Weighted average across 24h ≈ USD 0.0598/kWh (within USD 0.055–0.065/kWh SSOT band)
_BASE_TARIFFS: List[tuple[Literal["night", "day", "peak"], float]] = [
    ("night", 0.042),
    ("night", 0.042),
    ("night", 0.042),
    ("night", 0.042),
    ("night", 0.043),
    ("night", 0.044),
    ("night", 0.046),
    ("day", 0.056),
    ("day", 0.058),
    ("day", 0.060),
    ("day", 0.060),
    ("day", 0.059),
    ("day", 0.058),
    ("day", 0.058),
    ("day", 0.059),
    ("day", 0.061),
    ("day", 0.064),
    ("peak", 0.086),
    ("peak", 0.092),
    ("peak", 0.092),
    ("peak", 0.088),
    ("peak", 0.084),
    ("day", 0.058),
    ("night", 0.046),
]

# Run-of-river Vartsikhe HPP output profile (MW, rated 184 MW [Verified]) [Assumption]
# Models typical autumn/winter moderate flow where plant fleet (~225–245 MW) exceeds hydro
# especially during evening peaks, requiring market power imports.
_BASE_VARTSIKHE_MW: List[float] = [
    152.0, 150.0, 148.0, 147.0, 146.0, 148.0,
    152.0, 156.0, 160.0, 162.0, 160.0, 158.0,
    155.0, 153.0, 150.0, 146.0, 142.0, 134.0,
    128.0, 126.0, 130.0, 136.0, 144.0, 150.0,
]


def get_24h_energy_profile(hydro_delta_mw: float = 0.0, peak_tariff_multiplier: float = 1.0) -> List[HourlyEnergyPoint]:
    """Return 24-hour tariff and Vartsikhe HPP generation profile."""
    points: List[HourlyEnergyPoint] = []
    for hour in range(24):
        period, base_tariff = _BASE_TARIFFS[hour]
        tariff = base_tariff * peak_tariff_multiplier if period == "peak" else base_tariff
        hpp_mw = max(35.0, min(184.0, _BASE_VARTSIKHE_MW[hour] + hydro_delta_mw))
        points.append(
            HourlyEnergyPoint(
                hour=hour,
                label=f"{hour:02d}:00",
                period=period,
                tariff_usd_kwh=round(tariff, 4),
                vartsikhe_hpp_mw=round(hpp_mw, 1),
            )
        )
    return points


def get_weighted_tariff_usd_kwh(hydro_delta_mw: float = 0.0) -> float:
    """Mean 24h tariff (USD/kWh)."""
    profile = get_24h_energy_profile(hydro_delta_mw=hydro_delta_mw)
    return round(sum(p.tariff_usd_kwh for p in profile) / len(profile), 4)
