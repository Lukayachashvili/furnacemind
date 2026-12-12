import type { FurnaceSummary } from "./types";

export type Locale = "en" | "ka";
export type DashboardTab = "furnaces" | "dispatch" | "simulator";

export const STORAGE_KEY = "furnacemind_lang";
// 5 furnaces covering all 4 status variants: Optimal (10, 1), Watch (7), Alert (4), Reserve (12)
export const VISIBLE_FURNACE_IDS = [10, 1, 7, 4, 12] as const;

export interface DecisionEntry {
  action: "accepted" | "rejected";
  time: string;
}

export interface Messages {
  metaTitle: string;
  header: {
    title: string;
    tabFurnaces: string;
    tabDispatch: string;
    tabSimulator: string;
    live: string;
    languageLabel: string;
    navLabel: string;
  };
  banner: {
    errorPrefix: string;
    retryNow: string;
  };
  fleet: {
    title: string;
    selectHint: string;
    loading: string;
    furnaceAria: (num: string, status: string) => string;
    closeDetails: string;
    power: string;
    predSec: string;
    imbalance: string;
    score: string;
    mnRecovery: string;
    tap: string;
    resistance: string;
    cosPhi: string;
    production: string;
    off: string;
    leadSuffix: string;
    mwUnit: string;
    kwhTUnit: string;
    tphUnit: string;
  };
  deepDive: {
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
    actionsTitle: string;
    topDriversTitle: string;
    acceptBtn: string;
    rejectBtn: string;
    loadingOpt: string;
  };
  dispatch: {
    title: string;
    perDayUnit: string;
    peakImportChip: (mwh: string) => string;
    peakPauseChip: (hours: number) => string;
    vartsikheHpp: string;
    baselineFleet: string;
    furnaceMindDispatch: string;
    tariffSeries: string;
    dailyCostLabel: string;
  };
  whatIf: {
    title: string;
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
  };
}

export const MESSAGES: Record<Locale, Messages> = {
  en: {
    metaTitle: "FurnaceMind",
    header: {
      title: "FurnaceMind",
      tabFurnaces: "Furnaces",
      tabDispatch: "Dispatch",
      tabSimulator: "Simulator",
      live: "Live",
      languageLabel: "Language",
      navLabel: "Views",
    },
    banner: {
      errorPrefix: "Connection error:",
      retryNow: "Retry",
    },
    fleet: {
      title: "Furnaces",
      selectHint: "Click one or more furnaces to inspect details.",
      loading: "Loading furnaces...",
      furnaceAria: (num, status) => `Furnace ${num} — ${status}`,
      closeDetails: "Close",
      power: "Power",
      predSec: "Pred SEC",
      imbalance: "Imbalance",
      score: "Score",
      mnRecovery: "Mn Recov.",
      tap: "Tap",
      resistance: "Resist.",
      cosPhi: "cosφ",
      production: "Output",
      off: "OFF",
      leadSuffix: "m",
      mwUnit: "MW",
      kwhTUnit: "kWh/t",
      tphUnit: "t/h",
    },
    deepDive: {
      currentsChartTitle: "3-Phase Currents (kA)",
      phaseA: "Phase A",
      phaseB: "Phase B",
      phaseC: "Phase C",
      secChartTitle: "Soft-Sensor SEC vs LIMS (kWh/t)",
      targetLabel: "4,500",
      softSensorSec: "Soft-Sensor",
      limsLabAssay: "LIMS Lab",
      nowLabel: "Now",
      minSuffix: "m",
    },
    engine1: {
      title: "Burden Optimizer & Copilot",
      inSpec: "SiMn65 OK",
      checkSpec: "Check Spec",
      cokeAdjustment: "Coke",
      quartziteAdjustment: "Quartzite",
      dolomiteOre: "Dolomite / Ore",
      transformerTap: "Tap",
      basicityPrefix: "B =",
      tapPrefix: "Tap",
      currentTapPrefix: "Now:",
      kgUnit: "kg",
      expectedSecCut: "SEC Cut",
      expectedSaving: "Saving",
      predictedGrade: "Grade",
      perHourUnit: "/h",
      copilotTitle: "Operator Copilot",
      actionsTitle: "What To Do",
      topDriversTitle: "Detected Drivers",
      acceptBtn: "Accept",
      rejectBtn: "Reject",
      loadingOpt: "Optimizing...",
    },
    dispatch: {
      title: "24h Energy Dispatch",
      perDayUnit: "/day",
      peakImportChip: (mwh) => `Peak −${mwh} MWh`,
      peakPauseChip: (hours) => `${hours}h Pause`,
      vartsikheHpp: "Vartsikhe HPP",
      baselineFleet: "Baseline (MW)",
      furnaceMindDispatch: "Optimized (MW)",
      tariffSeries: "Tariff ($/kWh)",
      dailyCostLabel: "Daily cost:",
    },
    whatIf: {
      title: "What-If Simulator",
      presetHydro: "Hydro −35 MW",
      presetMoisture: "Moisture +4.5%",
      presetImbalance: "F-04 16%",
      oreMoistureShock: "Ore Moisture",
      hppDelta: "Vartsikhe HPP",
      targetImbalance: "Phase Imbalance",
      runBtn: "Run",
      runningBtn: "...",
      dailyEnergySaved: "Energy Saved",
      dailyCostSaved: "Cost Saved",
      co2AvoidedLabel: "CO₂ Avoided",
      mwhPerDay: "MWh/d",
      mwhUnit: "MWh",
      perDayShort: "/d",
      perYearShort: "/yr",
      tonsPerDay: "t/d",
      tonsCo2PerYear: "t/yr",
      barCost: "Cost ($)",
      barMwh: "MWh",
      barCo2: "CO₂ (t)",
      legendBaseline: "Baseline",
      legendFurnaceMind: "Optimized",
    },
  },
  ka: {
    metaTitle: "FurnaceMind",
    header: {
      title: "FurnaceMind",
      tabFurnaces: "ღუმელები",
      tabDispatch: "განრიგი",
      tabSimulator: "სიმულატორი",
      live: "ცოცხალი",
      languageLabel: "ენა",
      navLabel: "განყოფილებები",
    },
    banner: {
      errorPrefix: "კავშირის შეცდომა:",
      retryNow: "ცდა",
    },
    fleet: {
      title: "ღუმელები",
      selectHint: "აირჩიეთ ერთი ან მეტი ღუმელი დეტალების სანახავად.",
      loading: "იტვირთება...",
      furnaceAria: (num, status) => `ღუმელი ${num} — ${status}`,
      closeDetails: "დახურვა",
      power: "სიმძლავრე",
      predSec: "SEC",
      imbalance: "დისბალანსი",
      score: "ქულა",
      mnRecovery: "Mn ამოკრ.",
      tap: "საფეხური",
      resistance: "წინაღობა",
      cosPhi: "cosφ",
      production: "წარმადობა",
      off: "გამორთ.",
      leadSuffix: "წთ",
      mwUnit: "მგვტ",
      kwhTUnit: "კვტ·სთ/ტ",
      tphUnit: "ტ/სთ",
    },
    deepDive: {
      currentsChartTitle: "3-ფაზა დენები (კა)",
      phaseA: "ფაზა A",
      phaseB: "ფაზა B",
      phaseC: "ფაზა C",
      secChartTitle: "სოფტ-სენსორი SEC vs LIMS",
      targetLabel: "4,500",
      softSensorSec: "სოფტ-სენსორი",
      limsLabAssay: "LIMS ლაბ.",
      nowLabel: "ახლა",
      minSuffix: "წთ",
    },
    engine1: {
      title: "შიხტის ოპტიმიზატორი",
      inSpec: "SiMn65 OK",
      checkSpec: "სტანდარტი",
      cokeAdjustment: "კოქსი",
      quartziteAdjustment: "კვარციტი",
      dolomiteOre: "დოლომ. / მადანი",
      transformerTap: "საფეხური",
      basicityPrefix: "B =",
      tapPrefix: "საფ.",
      currentTapPrefix: "ახლა:",
      kgUnit: "კგ",
      expectedSecCut: "SEC კლება",
      expectedSaving: "დაზოგვა",
      predictedGrade: "მარკა",
      perHourUnit: "/სთ",
      copilotTitle: "ოპერატორის კოპილოტი",
      actionsTitle: "რა უნდა გაკეთდეს",
      topDriversTitle: "ფაქტორები",
      acceptBtn: "მიღება",
      rejectBtn: "უარყოფა",
      loadingOpt: "ითვლება...",
    },
    dispatch: {
      title: "24სთ ენერგიის განრიგი",
      perDayUnit: "/დღე",
      peakImportChip: (mwh) => `პიკი −${mwh} მგვტ·სთ`,
      peakPauseChip: (hours) => `${hours}სთ პაუზა`,
      vartsikheHpp: "ვარციხის ჰესი",
      baselineFleet: "საბაზისო (მგვტ)",
      furnaceMindDispatch: "ოპტიმალური (მგვტ)",
      tariffSeries: "ტარიფი ($/კვტ·სთ)",
      dailyCostLabel: "დღიური ხარჯი:",
    },
    whatIf: {
      title: "What-If სიმულატორი",
      presetHydro: "ჰესი −35 მგვტ",
      presetMoisture: "ტენი +4.5%",
      presetImbalance: "F-04 16%",
      oreMoistureShock: "მადნის ტენი",
      hppDelta: "ვარციხის ჰესი",
      targetImbalance: "დისბალანსი",
      runBtn: "გაშვება",
      runningBtn: "...",
      dailyEnergySaved: "ენერგია",
      dailyCostSaved: "დაზოგვა",
      co2AvoidedLabel: "CO₂ კლება",
      mwhPerDay: "მგვტ·სთ/დ",
      mwhUnit: "მგვტ·სთ",
      perDayShort: "/დ",
      perYearShort: "/წ",
      tonsPerDay: "ტ/დ",
      tonsCo2PerYear: "ტ/წ",
      barCost: "ხარჯი ($)",
      barMwh: "მგვტ·სთ",
      barCo2: "CO₂ (ტ)",
      legendBaseline: "საბაზისო",
      legendFurnaceMind: "ოპტიმალური",
    },
  },
};

const STATUS_MAP_EN: Record<FurnaceSummary["status"], string> = {
  OPTIMAL: "Optimal",
  WATCH: "Watch",
  ALERT: "Alert",
  STANDBY: "Reserve",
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
  "Mid-Life": "საშუალო",
  "Alert Unit": "განგაში",
  "Watch Unit": "დაკვირვება",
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
  if (locale === "ka" && Object.hasOwn(STATUS_MAP_KA, status)) {
    return STATUS_MAP_KA[status];
  }
  if (Object.hasOwn(STATUS_MAP_EN, status)) {
    return STATUS_MAP_EN[status];
  }
  return status;
}

export function localizeAlertBadge(badge: string, locale: Locale): string {
  if (locale === "ka" && Object.hasOwn(ALERT_BADGE_MAP_KA, badge)) {
    return ALERT_BADGE_MAP_KA[badge];
  }
  return badge;
}

export function localizeFurnaceName(name: string, locale: Locale): string {
  if (locale !== "ka") return name;
  const match = /^Furnace #(\d+)\s*\((.+)\)$/.exec(name.trim());
  if (!match) return name;
  const [, num, suffix] = match;
  if (!Object.hasOwn(FURNACE_SUFFIX_KA, suffix)) return name;
  return `ღუმელი #${num} (${FURNACE_SUFFIX_KA[suffix]})`;
}

export function formatDecisionLog(entry: DecisionEntry, locale: Locale): string {
  if (locale === "ka") {
    if (entry.action === "accepted") {
      return `მიღებულია · ${entry.time}`;
    }
    return `უარყოფილია · ${entry.time}`;
  }
  if (entry.action === "accepted") {
    return `ACCEPTED · ${entry.time}`;
  }
  return `REJECTED · ${entry.time}`;
}

export function formatSignedDelta(value: number, unit: string): string {
  const sign = value > 0 ? "+" : value < 0 ? "−" : "";
  return `${sign}${Math.abs(value).toFixed(1)} ${unit}`;
}
