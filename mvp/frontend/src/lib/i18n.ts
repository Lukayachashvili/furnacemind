import type { FurnaceSummary } from "./types";

export type Locale = "en" | "ka";

export const STORAGE_KEY = "furnacemind_lang";

export interface DecisionEntry {
  action: "accepted" | "rejected";
  time: string;
}

export interface Messages {
  metaTitle: string;
  header: {
    title: string;
    subtitle: string;
    navFleet: string;
    navDeepDive: string;
    navDispatch: string;
    navWhatIf: string;
    livePoll: string;
    languageLabel: string;
  };
  system: {
    installedActive: (installed: number, active: number) => string;
    furnacesFallback: string;
    mlPrefix: string;
    secMae: string;
    dispatchPrefix: string;
    readOnlyBadge: string;
  };
  banner: {
    errorPrefix: string;
    errorHint: string;
    retryNow: string;
    disclosureTitle: string;
    disclosureBody: string;
    co2Factor: string;
  };
  roi: {
    ariaLabel: string;
    energySavedLabel: string;
    mlnKwhUnit: string;
    targetSuffix: string;
    energyValueLabel: string;
    tariffAtPrefix: string;
    paybackPrefix: string;
    monthsShort: string;
    mnRecoveryLabel: string;
    mnRecoveryValue: string;
    mnRecoverySub: string;
    co2AvoidedLabel: string;
    co2Unit: string;
    commercialSummary: string;
    loading: string;
  };
  fleet: {
    title: string;
    subtitle: string;
    fleetLoad: string;
    fleetAvgSec: string;
    activeAlerts: string;
    loadingTelemetry: string;
    power: string;
    predSec: string;
    imbalance: string;
    score: string;
    off: string;
    leadSuffix: string;
    mwUnit: string;
    kwhTUnit: string;
  };
  deepDive: {
    titlePrefix: string;
    subtitle: string;
    tapLabel: string;
    tphUnit: string;
    currentsChartTitle: string;
    phaseA: string;
    phaseB: string;
    phaseC: string;
    secChartTitle: string;
    targetLabel: string;
    softSensorSec: string;
    limsLabAssay: string;
    nowLabel: string;
    minSuffix: string;
  };
  engine1: {
    title: string;
    subtitle: string;
    inSpec: string;
    checkSpec: string;
    cokeAdjustment: string;
    quartziteAdjustment: string;
    dolomiteOre: string;
    transformerTap: string;
    basicityPrefix: string;
    tapPrefix: string;
    currentTapPrefix: string;
    kgUnit: string;
    expectedSecCut: string;
    expectedSaving: string;
    predictedGrade: string;
    perHourUnit: string;
    copilotTitle: string;
    sourceGemini: string;
    sourceOffline: string;
    topDriversTitle: string;
    acceptBtn: string;
    rejectBtn: string;
    loadingOpt: string;
  };
  dispatch: {
    title: string;
    subtitle: (bandPct: number) => string;
    perDayUnit: string;
    peakImportChip: (mwh: string) => string;
    peakPauseChip: (hours: number) => string;
    vartsikheHpp: string;
    baselineFleet: string;
    furnaceMindDispatch: string;
    tariffSeries: string;
    summaryNote: string;
    dailyCostLabel: string;
  };
  whatIf: {
    title: string;
    subtitle: string;
    presetHydro: string;
    presetMoisture: string;
    presetImbalance: string;
    oreMoistureShock: string;
    hppDelta: string;
    targetImbalance: string;
    runBtn: string;
    runningBtn: string;
    dailyEnergySaved: string;
    dailyCostSaved: string;
    co2AvoidedLabel: string;
    mwhPerDay: string;
    mwhUnit: string;
    perDayShort: string;
    perYearShort: string;
    tonsPerDay: string;
    tonsCo2PerYear: string;
    barCost: string;
    barMwh: string;
    barCo2: string;
    legendBaseline: string;
    legendFurnaceMind: string;
    summaryHeading: string;
  };
  footer: {
    note: string;
  };
}

export const MESSAGES: Record<Locale, Messages> = {
  en: {
    metaTitle: "FurnaceMind — Closed-Loop Furnace & Energy Copilot",
    header: {
      title: "FurnaceMind",
      subtitle: "Closed-Loop Furnace & Energy Copilot · Read-Only OT Boundary",
      navFleet: "Fleet Tower",
      navDeepDive: "Deep-Dive",
      navDispatch: "24h Dispatch",
      navWhatIf: "What-If Crisis",
      livePoll: "Live 5s",
      languageLabel: "Interface language",
    },
    system: {
      installedActive: (installed, active) => `${installed} Installed / ${active} Active`,
      furnacesFallback: "12 Furnaces",
      mlPrefix: "Soft-Sensor",
      secMae: "SEC MAE",
      dispatchPrefix: "Dispatch",
      readOnlyBadge: "Zero PLC Write-Back · Human-in-the-Loop",
    },
    banner: {
      errorPrefix: "Backend connection issue:",
      errorHint: "Ensure uvicorn is running on port 8000.",
      retryNow: "Retry Now",
      disclosureTitle: "Synthetic Calibrated Demo [Assumption]:",
      disclosureBody:
        "12-furnace physics simulator calibrated to Zestafoni actuals (4.5–4.9 MWh/t [Contact], 12 installed [Verified] / 11 operating [Contact], 2–4h LIMS delay). Real plant accuracy is validated in the 6-week read-only pilot.",
      co2Factor: "CO₂: 0.18 kg/kWh [Assumption]",
    },
    roi: {
      ariaLabel: "Annual ROI Summary",
      energySavedLabel: "Annual Energy Saved [Assumption]",
      mlnKwhUnit: "mln kWh",
      targetSuffix: "target",
      energyValueLabel: "Annual Energy Value [Assumption]",
      tariffAtPrefix: "At",
      paybackPrefix: "Payback",
      monthsShort: "mo",
      mnRecoveryLabel: "Mn Recovery Upside [To Validate]",
      mnRecoveryValue: "USD 1M+/yr",
      mnRecoverySub: "+1.0–1.5% Mn recovery (less MnO trapped in slag)",
      co2AvoidedLabel: "Annual CO₂ Avoided [Assumption]",
      co2Unit: "t CO₂",
      commercialSummary: "6-week pilot (1–2 furnaces) → USD 5–10k/mo SaaS + 10–15% Year-1 gain-share",
      loading: "Loading...",
    },
    fleet: {
      title: "12-Furnace Control Tower",
      subtitle:
        "Select any furnace to inspect 3-phase telemetry, pre-lab Soft-Sensor SEC, and operator copilot guidance.",
      fleetLoad: "Fleet Load",
      fleetAvgSec: "Fleet Avg SEC",
      activeAlerts: "Active Alerts",
      loadingTelemetry: "Loading 12-furnace live telemetry...",
      power: "Power",
      predSec: "Pred SEC",
      imbalance: "Imbalance",
      score: "Score",
      off: "OFF",
      leadSuffix: "m lead",
      mwUnit: "MW",
      kwhTUnit: "kWh/t",
    },
    deepDive: {
      titlePrefix: "Furnace Deep-Dive",
      subtitle:
        "180-minute 3-phase currents (kA) and Pre-Lab Soft-Sensor SEC vs delayed LIMS lab points (2–4h lag).",
      tapLabel: "Tap",
      tphUnit: "t/h",
      currentsChartTitle: "3-Phase Electrode Currents (I_A, I_B, I_C in kA)",
      phaseA: "Phase A (kA)",
      phaseB: "Phase B (kA)",
      phaseC: "Phase C (kA)",
      secChartTitle: "Pre-Lab Soft-Sensor Predicted SEC (kWh/t) vs Delayed LIMS Lab Assays (2–4h lag)",
      targetLabel: "4,500 Target",
      softSensorSec: "Soft-Sensor SEC (kWh/t)",
      limsLabAssay: "LIMS Lab Assay (Delayed)",
      nowLabel: "Now",
      minSuffix: "m",
    },
    engine1: {
      title: "Engine 1 — Burden Optimizer & Operator Copilot",
      subtitle: "SciPy SLSQP constrained to SiMn65 spec & slag basicity (CaO+MgO)/SiO₂.",
      inSpec: "SiMn65 In Spec",
      checkSpec: "Check Spec",
      cokeAdjustment: "Coke Adjustment",
      quartziteAdjustment: "Quartzite Adjustment",
      dolomiteOre: "Dolomite / Ore",
      transformerTap: "Transformer Tap",
      basicityPrefix: "Basicity B =",
      tapPrefix: "Tap",
      currentTapPrefix: "Current: Tap",
      kgUnit: "kg",
      expectedSecCut: "Expected SEC Cut",
      expectedSaving: "Expected Saving",
      predictedGrade: "Predicted Grade",
      perHourUnit: "/h",
      copilotTitle: "Operator Copilot (English · Advisory)",
      sourceGemini: "Gemini API",
      sourceOffline: "Offline Deterministic",
      topDriversTitle: "Top Detected Drivers",
      acceptBtn: "Accept Recommendation",
      rejectBtn: "Reject / Keep Current",
      loadingOpt: "Loading SLSQP optimization...",
    },
    dispatch: {
      title: "Engine 2 — 24h Multi-Furnace Energy Dispatch",
      subtitle: (bandPct) =>
        `Baseline vs PuLP MILP schedule within ±${bandPct}% thermal band + Vartsikhe HPP & hourly tariffs.`,
      perDayUnit: "/day",
      peakImportChip: (mwh) => `Peak Import −${mwh} MWh`,
      peakPauseChip: (hours) => `${hours} Peak Pause Hrs`,
      vartsikheHpp: "Vartsikhe HPP (MW)",
      baselineFleet: "Baseline Fleet (MW)",
      furnaceMindDispatch: "FurnaceMind Dispatch (MW)",
      tariffSeries: "Tariff ($/kWh)",
      summaryNote:
        "24h MILP dispatch shifts planned technological pauses into evening peaks within the safe ±7% thermal band [Assumption].",
      dailyCostLabel: "Daily cost:",
    },
    whatIf: {
      title: "Interactive What-If Crisis Simulator",
      subtitle:
        "Stress-test hydro drought, wet ore, or phase imbalance — live before/after kWh, USD & CO₂.",
      presetHydro: "Winter Hydro −35 MW",
      presetMoisture: "Wet Ore +4.5%",
      presetImbalance: "F-04 Imbalance 16%",
      oreMoistureShock: "Ore Moisture Shock",
      hppDelta: "Vartsikhe HPP Generation Delta",
      targetImbalance: "Target Furnace Phase Imbalance",
      runBtn: "Run",
      runningBtn: "Running...",
      dailyEnergySaved: "Daily Energy Saved",
      dailyCostSaved: "Daily Cost Saved",
      co2AvoidedLabel: "CO₂ Avoided (0.18 kg/kWh)",
      mwhPerDay: "MWh/d",
      mwhUnit: "MWh",
      perDayShort: "/d",
      perYearShort: "/yr",
      tonsPerDay: "t/d",
      tonsCo2PerYear: "t CO₂/yr",
      barCost: "Daily Cost ($)",
      barMwh: "Daily MWh",
      barCo2: "Daily CO₂ (t)",
      legendBaseline: "Baseline",
      legendFurnaceMind: "FurnaceMind",
      summaryHeading: "Scenario Copilot Brief",
    },
    footer: {
      note: "FurnaceMind MVP · Advisory / Read-Only Architecture · Synthetic data calibrated to Zestafoni [Contact] & [Verified] figures; commercial & environmental factors marked [Assumption] to validate in 6-week pilot.",
    },
  },
  ka: {
    metaTitle: "FurnaceMind — ღუმელებისა და ენერგიის დახურული ციკლის კოპილოტი",
    header: {
      title: "FurnaceMind",
      subtitle: "ღუმელებისა და ენერგიის კოპილოტი · მხოლოდ წაკითხვის OT საზღვარი",
      navFleet: "ღუმელების პანელი",
      navDeepDive: "დეტალური ანალიზი",
      navDispatch: "24სთ დისპეტჩერი",
      navWhatIf: "კრიზისის სიმულატორი",
      livePoll: "ცოცხალი 5წმ",
      languageLabel: "ინტერფეისის ენა",
    },
    system: {
      installedActive: (installed, active) => `${installed} დამონტაჟებული / ${active} მუშა`,
      furnacesFallback: "12 ღუმელი",
      mlPrefix: "სოფტ-სენსორი",
      secMae: "SEC MAE",
      dispatchPrefix: "დისპეტჩერი",
      readOnlyBadge: "PLC-ზე ჩაწერის გარეშე · ოპერატორის კონტროლით",
    },
    banner: {
      errorPrefix: "სერვერთან კავშირის შეცდომა:",
      errorHint: "დარწმუნდით, რომ uvicorn გაშვებულია 8000 პორტზე.",
      retryNow: "თავიდან ცდა",
      disclosureTitle: "კალიბრირებული სინთეზური დემო [Assumption]:",
      disclosureBody:
        "12-ღუმელიანი ფიზიკური სიმულატორი, კალიბრირებული ზესტაფონის მაჩვენებლებზე (4.5–4.9 მგვტ·სთ/ტ [Contact], 12 დამონტაჟებული [Verified] / 11 მუშა [Contact], 2–4სთ LIMS დაყოვნება). რეალური სიზუსტე მოწმდება 6-კვირიან პილოტში.",
      co2Factor: "CO₂: 0.18 კგ/კვტ·სთ [Assumption]",
    },
    roi: {
      ariaLabel: "წლიური ეკონომიკური ეფექტი",
      energySavedLabel: "წლიური ენერგიის დაზოგვა [Assumption]",
      mlnKwhUnit: "მლნ კვტ·სთ",
      targetSuffix: "მიზანი",
      energyValueLabel: "წლიური ენერგიის ეფექტი [Assumption]",
      tariffAtPrefix: "ტარიფით",
      paybackPrefix: "უკუგება",
      monthsShort: "თვე",
      mnRecoveryLabel: "Mn ამოკრეფის პოტენციალი [To Validate]",
      mnRecoveryValue: "USD 1M+/წ",
      mnRecoverySub: "+1.0–1.5% Mn ამოკრეფა (ნაკლები MnO დანაკარგი წიდაში)",
      co2AvoidedLabel: "წლიური CO₂ შემცირება [Assumption]",
      co2Unit: "ტ CO₂",
      commercialSummary: "6-კვირიანი პილოტი (1–2 ღუმელი) → USD 5–10k/თვე SaaS + 10–15% 1-ლი წლის წილი",
      loading: "იტვირთება...",
    },
    fleet: {
      title: "12-ღუმელიანი მართვის ცენტრი",
      subtitle:
        "აირჩიეთ ნებისმიერი ღუმელი 3-ფაზა ტელემეტრიის, ლაბორატორიამდელი სოფტ-სენსორისა და ოპერატორის კოპილოტის სანახავად.",
      fleetLoad: "ჯამური დატვირთვა",
      fleetAvgSec: "საშუალო SEC",
      activeAlerts: "აქტიური გაფრთხილება",
      loadingTelemetry: "იტვირთება 12 ღუმელის ცოცხალი ტელემეტრია...",
      power: "სიმძლავრე",
      predSec: "პროგნ. SEC",
      imbalance: "დისბალანსი",
      score: "ქულა",
      off: "გამორთ.",
      leadSuffix: "წთ წინასწარ",
      mwUnit: "მგვტ",
      kwhTUnit: "კვტ·სთ/ტ",
    },
    deepDive: {
      titlePrefix: "ღუმელის დეტალური ანალიზი",
      subtitle:
        "180-წუთიანი 3-ფაზა დენები (კა) და სოფტ-სენსორის SEC პროგნოზი დაყოვნებულ LIMS ანალიზებთან შედარებით (2–4სთ).",
      tapLabel: "საფეხური",
      tphUnit: "ტ/სთ",
      currentsChartTitle: "3-ფაზა ელექტროდების დენები (I_A, I_B, I_C კა-ში)",
      phaseA: "ფაზა A (კა)",
      phaseB: "ფაზა B (კა)",
      phaseC: "ფაზა C (კა)",
      secChartTitle: "სოფტ-სენსორის პროგნოზირებული SEC (კვტ·სთ/ტ) vs დაყოვნებული LIMS ანალიზი (2–4სთ)",
      targetLabel: "4,500 მიზანი",
      softSensorSec: "სოფტ-სენსორი SEC (კვტ·სთ/ტ)",
      limsLabAssay: "LIMS ლაბორატორია (დაყოვნებული)",
      nowLabel: "ახლა",
      minSuffix: "წთ",
    },
    engine1: {
      title: "ძრავი 1 — შიხტის ოპტიმიზატორი და კოპილოტი",
      subtitle: "SciPy SLSQP ოპტიმიზაცია SiMn65 მარკისა და წიდის ფუძიანობის (CaO+MgO)/SiO₂ დაცვით.",
      inSpec: "SiMn65 სტანდარტშია",
      checkSpec: "შეამოწმეთ სტანდარტი",
      cokeAdjustment: "კოქსის კორექცია",
      quartziteAdjustment: "კვარციტის კორექცია",
      dolomiteOre: "დოლომიტი / მადანი",
      transformerTap: "ტრანსფორმატორის საფეხური",
      basicityPrefix: "ფუძიანობა B =",
      tapPrefix: "საფეხური",
      currentTapPrefix: "მიმდინარე: საფეხური",
      kgUnit: "კგ",
      expectedSecCut: "მოსალოდნელი SEC კლება",
      expectedSaving: "მოსალოდნელი დაზოგვა",
      predictedGrade: "პროგნოზირებული მარკა",
      perHourUnit: "/სთ",
      copilotTitle: "ოპერატორის კოპილოტი (ქართული · სარეკომენდაციო)",
      sourceGemini: "Gemini API",
      sourceOffline: "ოფლაინ დეტერმინისტული",
      topDriversTitle: "ძირითადი გამოვლენილი ფაქტორები",
      acceptBtn: "რეკომენდაციის მიღება",
      rejectBtn: "უარყოფა / მიმდინარის შენარჩუნება",
      loadingOpt: "იტვირთება SLSQP ოპტიმიზაცია...",
    },
    dispatch: {
      title: "ძრავი 2 — 24-საათიანი ენერგიის დისპეტჩერიზაცია",
      subtitle: (bandPct) =>
        `საბაზისო vs PuLP MILP გრაფიკი ±${bandPct}% თერმულ დიაპაზონში + ვარციხის ჰესი და საათობრივი ტარიფები.`,
      perDayUnit: "/დღე",
      peakImportChip: (mwh) => `პიკური იმპორტი −${mwh} მგვტ·სთ`,
      peakPauseChip: (hours) => `${hours} პიკური პაუზის სთ`,
      vartsikheHpp: "ვარციხის ჰესი (მგვტ)",
      baselineFleet: "საბაზისო დატვირთვა (მგვტ)",
      furnaceMindDispatch: "FurnaceMind განრიგი (მგვტ)",
      tariffSeries: "ტარიფი ($/კვტ·სთ)",
      summaryNote:
        "24სთ MILP დისპეტჩერი გეგმურ ტექნოლოგიურ პაუზებს პიკურ საათებში გადააქვს ±7% უსაფრთხო თერმულ ზღვარში [Assumption].",
      dailyCostLabel: "დღიური ხარჯი:",
    },
    whatIf: {
      title: "ინტერაქტიული What-If კრიზისის სიმულატორი",
      subtitle:
        "გამოსცადეთ ჰესის ვარდნა, ტენიანი მადანი ან ფაზური დისბალანსი — ცოცხალი შედარება კვტ·სთ, USD და CO₂.",
      presetHydro: "ზამთრის ჰესი −35 მგვტ",
      presetMoisture: "ტენიანი მადანი +4.5%",
      presetImbalance: "F-04 დისბალანსი 16%",
      oreMoistureShock: "მადნის ტენიანობის ცვლილება",
      hppDelta: "ვარციხის ჰესის გენერაციის ცვლილება",
      targetImbalance: "სამიზნე ღუმელის ფაზური დისბალანსი",
      runBtn: "გაშვება",
      runningBtn: "ითვლება...",
      dailyEnergySaved: "დღიური ენერგიის დაზოგვა",
      dailyCostSaved: "დღიური ხარჯის დაზოგვა",
      co2AvoidedLabel: "CO₂ შემცირება (0.18 კგ/კვტ·სთ)",
      mwhPerDay: "მგვტ·სთ/დ",
      mwhUnit: "მგვტ·სთ",
      perDayShort: "/დღე",
      perYearShort: "/წ",
      tonsPerDay: "ტ/დ",
      tonsCo2PerYear: "ტ CO₂/წ",
      barCost: "დღიური ხარჯი ($)",
      barMwh: "დღიური მგვტ·სთ",
      barCo2: "დღიური CO₂ (ტ)",
      legendBaseline: "საბაზისო",
      legendFurnaceMind: "FurnaceMind",
      summaryHeading: "სცენარის კოპილოტის შეჯამება",
    },
    footer: {
      note: "FurnaceMind MVP · სარეკომენდაციო / მხოლოდ წაკითხვის არქიტექტურა · ზესტაფონის [Contact] და [Verified] მაჩვენებლებზე კალიბრირებული სინთეზური მონაცემები; კომერციული და გარემოსდაცვითი ფაქტორები [Assumption] მოწმდება 6-კვირიან პილოტში.",
    },
  },
};

const STATUS_MAP_KA: Record<FurnaceSummary["status"], string> = {
  OPTIMAL: "ოპტიმალური",
  WATCH: "დაკვირვება",
  ALERT: "განგაში",
  STANDBY: "რეზერვი",
};

const ALERT_BADGE_MAP_KA: Record<string, string> = {
  "Phase Imbalance Risk": "ფაზური დისბალანსის რისკი",
  "Elevated SEC / Drift": "მაღალი SEC / გადახრა",
};

const FURNACE_SUFFIX_KA: Record<string, string> = {
  Legacy: "საბაზისო",
  "Mid-Life": "საშუალო რესურსი",
  "Alert Unit": "განგაშის ერთეული",
  "Watch Unit": "დაკვირვების ქვეშ",
  Upgraded: "განახლებული",
  Modern: "მოდერნიზებული",
  Standby: "რეზერვი",
};

export function getBrowserStorage(
  host: { readonly localStorage?: Storage } | null | undefined = typeof window !== "undefined"
    ? window
    : null
): Storage | null {
  if (!host) return null;
  try {
    return host.localStorage ?? null;
  } catch {
    return null;
  }
}

export function readStoredLocale(
  storage?: Pick<Storage, "getItem"> | null
): Locale {
  const target = storage === undefined ? getBrowserStorage() : storage;
  if (!target) return "en";
  try {
    const raw = target.getItem(STORAGE_KEY);
    return raw === "ka" ? "ka" : "en";
  } catch {
    return "en";
  }
}

export function persistLocale(
  locale: Locale,
  storage?: Pick<Storage, "setItem"> | null
): void {
  const target = storage === undefined ? getBrowserStorage() : storage;
  if (!target) return;
  try {
    target.setItem(STORAGE_KEY, locale);
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function localizeStatus(status: FurnaceSummary["status"], locale: Locale): string {
  if (locale === "ka") {
    return STATUS_MAP_KA[status] ?? status;
  }
  return status;
}

export function localizeAlertBadge(badge: string, locale: Locale): string {
  if (locale === "ka") {
    return ALERT_BADGE_MAP_KA[badge] ?? badge;
  }
  return badge;
}

export function localizeFurnaceName(name: string, locale: Locale): string {
  if (locale !== "ka") return name;
  const match = /^Furnace #(\d+)\s*\((.+)\)$/.exec(name.trim());
  if (!match) return name;
  const [, num, suffix] = match;
  const localizedSuffix = FURNACE_SUFFIX_KA[suffix];
  if (!localizedSuffix) return name;
  return `ღუმელი #${num} (${localizedSuffix})`;
}

export function formatDecisionLog(entry: DecisionEntry, locale: Locale): string {
  if (locale === "ka") {
    if (entry.action === "accepted") {
      return `მიღებულია ${entry.time}-ზე (ჩანიშნულია გადასწავლებისთვის; PLC-ზე ჩაწერა გამორთულია)`;
    }
    return `უარყოფილია ცვლის ოპერატორის მიერ ${entry.time}-ზე`;
  }
  if (entry.action === "accepted") {
    return `ACCEPTED at ${entry.time} (logged for retraining; zero PLC write)`;
  }
  return `REJECTED by shift operator at ${entry.time}`;
}

export function formatSignedDelta(value: number, unit: string): string {
  const sign = value > 0 ? "+" : value < 0 ? "−" : "";
  return `${sign}${Math.abs(value).toFixed(1)} ${unit}`;
}
