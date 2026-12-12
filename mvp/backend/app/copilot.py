"""Georgian-language operator copilot (offline deterministic + optional Gemini hook).

Works 100% offline with zero API keys or internet access using deterministic metallurgical
templates in natural Georgian. If GEMINI_API_KEY is explicitly configured in the environment,
an optional lightweight Gemini REST call can polish the explanation while falling back cleanly
to the deterministic template on any error or timeout.
"""

from __future__ import annotations

import json
import os
import urllib.request
from typing import Dict, Any, Literal, Tuple


def _fmt_signed(val: float, unit: str) -> str:
    sign = "+" if val >= 0 else "−"
    return f"{sign}{abs(val):.1f} {unit}"


def generate_georgian_recommendation(
    furnace_code: str,
    deltas: Dict[str, Any],
    recommended_tap: int,
    delta_kwh_t: float,
    saving_usd_h: float,
    mn_delta_pct: float,
    alloy_si_pct: float,
    slag_basicity: float,
    phase_imbalance_pct: float,
    alert_badge: str | None,
    is_active: bool = True,
) -> Tuple[str, Literal["deterministic_offline", "gemini_api"]]:
    """Generate clear Georgian operator recommendation text."""
    if not is_active:
        return (
            f"{furnace_code}: გეგმური რეზერვი / ფუტეროვკა (0.0 მგვტ). "
            f"შიხტის ან ტრანსფორმატორის საფეხურის კორექცია არ არის საჭირო გაშვებამდე (მხოლოდ სარეკომენდაციო რეჟიმი).",
            "deterministic_offline",
        )

    parts = []
    if abs(deltas["coke_kg"]) >= 1.0:
        parts.append(f"კოქსი {_fmt_signed(deltas['coke_kg'], 'კგ')}")
    if abs(deltas["quartzite_kg"]) >= 1.0:
        parts.append(f"კვარციტი {_fmt_signed(deltas['quartzite_kg'], 'კგ')}")
    if abs(deltas["dolomite_kg"]) >= 1.0:
        parts.append(f"დოლომიტი {_fmt_signed(deltas['dolomite_kg'], 'კგ')}")
    if abs(deltas["ore_kg"]) >= 1.0:
        parts.append(f"მადანი {_fmt_signed(deltas['ore_kg'], 'კგ')}")
    parts.append(f"ტრანსფორმატორის საფეხური {recommended_tap}")

    action_str = ", ".join(parts)

    if alert_badge == "Phase Imbalance Risk":
        lead = (
            f"ყურადღება ({furnace_code}): დაფიქსირდა ფაზური დისბალანსი ({phase_imbalance_pct:.1f}%) — "
            f"მაღალია შიხტის ჩამოშლისა და ენერგიის გადახარჯვის რისკი მომდევნო 30–60 წუთში. "
        )
    elif alert_badge == "Elevated SEC / Drift":
        lead = (
            f"დაკვირვება ({furnace_code}): დაფიქსირდა მომატებული SEC / რეჟიმის გადახრა "
            f"(ფაზური დისბალანსი {phase_imbalance_pct:.1f}%). "
        )
    elif phase_imbalance_pct >= 5.0:
        lead = f"{furnace_code}: ელექტრული რეჟიმი საჭიროებს დაკვირვებას (ფაზური დისბალანსი {phase_imbalance_pct:.1f}%). "
    elif delta_kwh_t > 0:
        lead = f"{furnace_code}: მუშაობს სტაბილურად, თუმცა შიხტის კორექციით შესაძლებელია ენერგიის დაზოგვა. "
    else:
        lead = f"{furnace_code}: მუშაობს სტაბილურად. "

    if delta_kwh_t > 0:
        body = (
            f"რეკომენდაცია მომდევნო ჩატვირთვაზე (მხოლოდ სარეკომენდაციო რეჟიმი): {action_str}. "
            f"მოსალოდნელი ეფექტი: −{delta_kwh_t:.0f} კვტ·სთ/ტ (~${saving_usd_h:.1f}/სთ დაზოგვა), "
            f"მანგანუმის ამოკრეფა +{max(0.0, mn_delta_pct):.2f}%-ით. "
            f"SiMn65 მარკა დაცულია (პროგნოზირებული Si {alloy_si_pct:.1f}%, წიდის ფუძიანობა {slag_basicity:.2f})."
        )
    else:
        body = (
            f"ამჟამინდელი რეცეპტი და საფეხური ({recommended_tap}) ახლოსაა ოპტიმუმთან "
            f"(Si {alloy_si_pct:.1f}%, წიდის ფუძიანობა {slag_basicity:.2f}). შენარჩუნდეს მიმდინარე რეჟიმი."
        )

    deterministic_text = lead + body

    api_key = os.environ.get("GEMINI_API_KEY", "").strip()
    if not api_key:
        return deterministic_text, "deterministic_offline"

    # Optional Gemini hook (only executes if GEMINI_API_KEY is explicitly set)
    try:
        prompt = (
            "Rewrite this ferroalloy furnace operator advisory in 2 concise, professional Georgian sentences "
            "keeping all numbers unchanged and reminding that it is advisory-only:\n"
            + deterministic_text
        )
        url = (
            "https://generativelanguage.googleapis.com/v1beta/models/"
            f"gemini-2.0-flash:generateContent?key={api_key}"
        )
        payload = json.dumps({"contents": [{"parts": [{"text": prompt}]}]}).encode("utf-8")
        req = urllib.request.Request(
            url,
            data=payload,
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        with urllib.request.urlopen(req, timeout=4.0) as resp:
            data = json.loads(resp.read().decode("utf-8"))
            text = data["candidates"][0]["content"]["parts"][0]["text"].strip()
            if text:
                return text, "gemini_api"
    except Exception:
        pass

    return deterministic_text, "deterministic_offline"


def generate_english_recommendation(
    furnace_code: str,
    deltas: Dict[str, Any],
    recommended_tap: int,
    delta_kwh_t: float,
    saving_usd_h: float,
    mn_delta_pct: float,
    alloy_si_pct: float,
    slag_basicity: float,
    phase_imbalance_pct: float,
    alert_badge: str | None,
    is_active: bool = True,
) -> str:
    """Generate clear English operator recommendation text (100% offline deterministic)."""
    if not is_active:
        return (
            f"{furnace_code}: scheduled standby / relining (0.0 MW). "
            f"No burden or transformer tap adjustments required until restart (advisory only)."
        )

    parts = []
    if abs(deltas["coke_kg"]) >= 1.0:
        parts.append(f"coke {_fmt_signed(deltas['coke_kg'], 'kg')}")
    if abs(deltas["quartzite_kg"]) >= 1.0:
        parts.append(f"quartzite {_fmt_signed(deltas['quartzite_kg'], 'kg')}")
    if abs(deltas["dolomite_kg"]) >= 1.0:
        parts.append(f"dolomite {_fmt_signed(deltas['dolomite_kg'], 'kg')}")
    if abs(deltas["ore_kg"]) >= 1.0:
        parts.append(f"ore {_fmt_signed(deltas['ore_kg'], 'kg')}")
    parts.append(f"transformer tap {recommended_tap}")

    action_str = ", ".join(parts)

    if alert_badge == "Phase Imbalance Risk":
        lead = (
            f"Attention ({furnace_code}): phase imbalance detected ({phase_imbalance_pct:.1f}%) — "
            f"elevated risk of burden slip and energy overrun within the next 30–60 minutes. "
        )
    elif alert_badge == "Elevated SEC / Drift":
        lead = (
            f"Watch ({furnace_code}): elevated SEC / regime drift detected "
            f"(phase imbalance {phase_imbalance_pct:.1f}%). "
        )
    elif phase_imbalance_pct >= 5.0:
        lead = f"{furnace_code}: electrical regime requires close monitoring (phase imbalance {phase_imbalance_pct:.1f}%). "
    elif delta_kwh_t > 0:
        lead = f"{furnace_code}: operating steadily, with room to trim specific energy via burden adjustment. "
    else:
        lead = f"{furnace_code}: operating steadily. "

    if delta_kwh_t > 0:
        body = (
            f"Next-charge recommendation (advisory only): {action_str}. "
            f"Expected impact: −{delta_kwh_t:.0f} kWh/t (~${saving_usd_h:.1f}/h saved), "
            f"Mn recovery +{max(0.0, mn_delta_pct):.2f}%. "
            f"SiMn65 grade stays in spec (predicted Si {alloy_si_pct:.1f}%, slag basicity {slag_basicity:.2f})."
        )
    else:
        body = (
            f"Current recipe and tap ({recommended_tap}) are near optimum "
            f"(Si {alloy_si_pct:.1f}%, slag basicity {slag_basicity:.2f}). Maintain current operating settings."
        )

    return lead + body


def generate_whatif_georgian_summary(
    furnace_code: str,
    moisture_delta: float,
    hydro_delta: float,
    imbalance_pct: float,
    delta_kwh_day: float,
    delta_usd_day: float,
    delta_co2_kg_day: float,
) -> str:
    """Deterministic Georgian summary for What-If crisis simulator."""
    return (
        f"კრიზისის სცენარი (ტენიანობა {_fmt_signed(moisture_delta, '%')}, ვარციხის ჰესი {_fmt_signed(hydro_delta, 'მგვტ')}, "
        f"{furnace_code} დისბალანსი {imbalance_pct:.1f}%): FurnaceMind-ის ორივე ძრავის ერთობლივი მუშაობა "
        f"დღეში ზოგავს {delta_kwh_day:,.0f} კვტ·სთ-ს, ${delta_usd_day:,.0f}-ს და {delta_co2_kg_day:,.0f} კგ CO₂-ს "
        f"(შეფასება ეფუძნება კალიბრირებულ სინთეზურ მოდელს [Assumption])."
    )


def generate_whatif_english_summary(
    furnace_code: str,
    moisture_delta: float,
    hydro_delta: float,
    imbalance_pct: float,
    delta_kwh_day: float,
    delta_usd_day: float,
    delta_co2_kg_day: float,
) -> str:
    """Deterministic English summary for What-If crisis simulator."""
    return (
        f"Crisis scenario (ore moisture {_fmt_signed(moisture_delta, '%')}, Vartsikhe HPP {_fmt_signed(hydro_delta, 'MW')}, "
        f"{furnace_code} imbalance {imbalance_pct:.1f}%): both FurnaceMind engines together save "
        f"{delta_kwh_day:,.0f} kWh/day, ${delta_usd_day:,.0f}/day, and {delta_co2_kg_day:,.0f} kg CO₂/day "
        f"(calibrated synthetic model estimate [Assumption])."
    )


def generate_bilingual_actions(
    status: str,
    furnace_code: str,
    deltas: Dict[str, Any],
    recommended_tap: int,
    current_tap: int,
    phase_imbalance_pct: float,
    ore_moisture_pct: float,
    electrode_depth_m: float,
    predicted_sec: float,
    delta_kwh_t: float,
    slag_basicity: float,
) -> Tuple[list[str], list[str]]:
    """Build concrete bilingual operator actions tailored to status and out-of-place parameters."""
    if status == "STANDBY":
        return (
            [
                f"{furnace_code} is in reserve (0.0 MW) — do not apply burden or tap changes.",
                "Verify refractory lining, electrode column, and pre-heat checklist before restart.",
                "Keep unit ready on reserve slot to back up active furnaces if needed.",
            ],
            [
                f"{furnace_code} რეზერვშია (0.0 მგვტ) — არ შეცვალოთ შიხტი და საფეხური.",
                "გაშვებამდე შეამოწმეთ ფუტეროვკა, ელექტროდები და გახურების მზადყოფნა.",
                "შეინარჩუნეთ რეზერვის სლოტი მზადყოფნაში აქტიური ღუმელების ჩასანაცვლებლად.",
            ],
        )

    adj_en: list[str] = []
    adj_ka: list[str] = []
    if abs(deltas["coke_kg"]) >= 1.0:
        adj_en.append(f"coke {_fmt_signed(deltas['coke_kg'], 'kg')}")
        adj_ka.append(f"კოქსი {_fmt_signed(deltas['coke_kg'], 'კგ')}")
    if abs(deltas["quartzite_kg"]) >= 1.0:
        adj_en.append(f"quartzite {_fmt_signed(deltas['quartzite_kg'], 'kg')}")
        adj_ka.append(f"კვარციტი {_fmt_signed(deltas['quartzite_kg'], 'კგ')}")
    if abs(deltas["dolomite_kg"]) >= 1.0:
        adj_en.append(f"dolomite {_fmt_signed(deltas['dolomite_kg'], 'kg')}")
        adj_ka.append(f"დოლომიტი {_fmt_signed(deltas['dolomite_kg'], 'კგ')}")
    if recommended_tap != current_tap:
        adj_en.append(f"tap {current_tap} → {recommended_tap}")
        adj_ka.append(f"საფეხური {current_tap} → {recommended_tap}")

    adj_str_en = ", ".join(adj_en) if adj_en else f"hold tap {recommended_tap}"
    adj_str_ka = ", ".join(adj_ka) if adj_ka else f"შეინარჩუნეთ საფეხური {recommended_tap}"

    if status == "ALERT":
        actions_en = [
            f"Rebalance 3-phase electrodes now — phase imbalance is high ({phase_imbalance_pct:.1f}%).",
            f"Apply next-charge correction immediately: {adj_str_en}.",
        ]
        actions_ka = [
            f"დაუყოვნებლივ დააბალანსეთ 3-ფაზა ელექტროდები — მაღალი დისბალანსია ({phase_imbalance_pct:.1f}%).",
            f"მომდევნო ჩატვირთვაზე შეიტანეთ კორექცია: {adj_str_ka}.",
        ]
        if electrode_depth_m < 1.35:
            actions_en.append(
                f"Increase shallow electrode immersion ({electrode_depth_m:.2f} m → ≥1.35 m) to stabilize arc."
            )
            actions_ka.append(
                f"გაზარდეთ ელექტროდის ჩაძირვა ({electrode_depth_m:.2f} მ → ≥1.35 მ) რკალის სტაბილიზაციისთვის."
            )
        else:
            actions_en.append(
                f"Verify slag basicity ({slag_basicity:.2f}) and SiMn65 assay on next tap."
            )
            actions_ka.append(
                f"მომდევნო ჩამოსხმაზე გადაამოწმეთ წიდის ფუძიანობა ({slag_basicity:.2f}) და SiMn65."
            )
        return actions_en, actions_ka

    if status == "WATCH":
        actions_en = [
            f"Trim regime drift (SEC {predicted_sec:.0f} kWh/t, imbalance {phase_imbalance_pct:.1f}%) with: {adj_str_en}.",
        ]
        actions_ka = [
            f"შეასწორეთ რეჟიმის გადახრა (SEC {predicted_sec:.0f} კვტ·სთ/ტ, დისბალანსი {phase_imbalance_pct:.1f}%): {adj_str_ka}.",
        ]
        if ore_moisture_pct >= 8.0:
            actions_en.append(
                f"Compensate elevated ore moisture ({ore_moisture_pct:.1f}%) and verify charge weighing."
            )
            actions_ka.append(
                f"გაითვალისწინეთ მადნის მაღალი ტენიანობა ({ore_moisture_pct:.1f}%) და გადაამოწმეთ დოზირება."
            )
        elif electrode_depth_m < 1.35:
            actions_en.append(
                f"Deepen electrode immersion ({electrode_depth_m:.2f} m) to prevent escalation to Alert."
            )
            actions_ka.append(
                f"გააღრმავეთ ელექტროდის ჩაძირვა ({electrode_depth_m:.2f} მ), რომ გადახრა განგაშში არ გადაიზარდოს."
            )
        else:
            actions_en.append("Monitor 3-phase current symmetry over the next 30 minutes.")
            actions_ka.append("აკონტროლეთ 3-ფაზა დენების სიმეტრია მომდევნო 30 წუთში.")
        actions_en.append("Confirm SEC trends downward toward 4,500 kWh/t target after charge.")
        actions_ka.append("გადაამოწმეთ SEC-ის კლება 4,500 კვტ·სთ/ტ მიზნისკენ ჩატვირთვის შემდეგ.")
        return actions_en, actions_ka

    # OPTIMAL
    actions_en = [
        "All key electrical and thermal parameters are within normal limits — keep current regime.",
    ]
    actions_ka = [
        "ყველა ძირითადი ელექტრული და თერმული პარამეტრი ნორმაშია — შეინარჩუნეთ მიმდინარე რეჟიმი.",
    ]
    if delta_kwh_t >= 5.0 and adj_en:
        actions_en.append(
            f"Optional efficiency trim on next charge: {adj_str_en} (−{delta_kwh_t:.0f} kWh/t)."
        )
        actions_ka.append(
            f"არასავალდებულო ოპტიმიზაცია მომდევნო ჩატვირთვაზე: {adj_str_ka} (−{delta_kwh_t:.0f} კვტ·სთ/ტ)."
        )
    else:
        actions_en.append("Continue routine 3-phase current and LIMS assay monitoring.")
        actions_ka.append("გააგრძელეთ 3-ფაზა დენებისა და LIMS ანალიზების გეგმური მონიტორინგი.")
    return actions_en, actions_ka
