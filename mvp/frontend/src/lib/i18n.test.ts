import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  MESSAGES,
  STORAGE_KEY,
  formatDecisionLog,
  formatSignedDelta,
  getBrowserStorage,
  localizeAlertBadge,
  localizeFurnaceName,
  localizeStatus,
  persistLocale,
  readStoredLocale,
} from "./i18n.ts";

function collectLeafKeys(obj: Record<string, unknown>, prefix = ""): string[] {
  const keys: string[] = [];
  for (const [k, v] of Object.entries(obj)) {
    const path = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === "object" && !Array.isArray(v)) {
      keys.push(...collectLeafKeys(v as Record<string, unknown>, path));
    } else {
      keys.push(path);
    }
  }
  return keys.sort();
}

function getLeafValues(obj: Record<string, unknown>): string[] {
  const vals: string[] = [];
  for (const v of Object.values(obj)) {
    if (v && typeof v === "object" && !Array.isArray(v)) {
      vals.push(...getLeafValues(v as Record<string, unknown>));
    } else if (typeof v === "string") {
      vals.push(v);
    }
  }
  return vals;
}

describe("i18n storage helpers", () => {
  it("falls back to 'en' when storage is missing, empty, invalid, or throws", () => {
    assert.equal(readStoredLocale(null), "en");
    assert.equal(readStoredLocale({ getItem: () => null }), "en");
    assert.equal(readStoredLocale({ getItem: () => "" }), "en");
    assert.equal(readStoredLocale({ getItem: () => "fr" }), "en");
    assert.equal(
      readStoredLocale({
        getItem: () => {
          throw new Error("SecurityError");
        },
      }),
      "en"
    );
  });

  it("reads 'ka' when stored under furnacemind_lang", () => {
    const store = {
      getItem: (key: string) => (key === STORAGE_KEY ? "ka" : null),
    };
    assert.equal(readStoredLocale(store), "ka");
  });

  it("persists locale and swallows storage errors cleanly", () => {
    const saved: Record<string, string> = {};
    persistLocale("ka", {
      setItem: (k, v) => {
        saved[k] = v;
      },
    });
    assert.equal(saved[STORAGE_KEY], "ka");

    assert.doesNotThrow(() => {
      persistLocale("en", {
        setItem: () => {
          throw new Error("QuotaExceededError");
        },
      });
    });
  });

  it("guards against a throwing localStorage getter on the window/host object", () => {
    const restrictedHost = {} as { readonly localStorage?: Storage };
    Object.defineProperty(restrictedHost, "localStorage", {
      get() {
        throw new Error("SecurityError: localStorage disabled");
      },
    });
    assert.equal(getBrowserStorage(restrictedHost), null);
    assert.equal(readStoredLocale(getBrowserStorage(restrictedHost)), "en");
    assert.doesNotThrow(() => persistLocale("ka", getBrowserStorage(restrictedHost)));
  });
});

describe("MESSAGES dictionary parity", () => {
  it("has identical keys in EN and KA with non-empty values", () => {
    const enKeys = collectLeafKeys(MESSAGES.en as unknown as Record<string, unknown>);
    const kaKeys = collectLeafKeys(MESSAGES.ka as unknown as Record<string, unknown>);
    assert.deepEqual(kaKeys, enKeys);

    const kaValues = getLeafValues(MESSAGES.ka as unknown as Record<string, unknown>);
    assert.ok(kaValues.length > 40);
    for (const val of kaValues) {
      assert.ok(val.trim().length > 0, "Expected non-empty Georgian translation");
    }
    const georgianCount = kaValues.filter((v) => /[\u10A0-\u10FF]/.test(v)).length;
    assert.ok(georgianCount >= Math.floor(kaValues.length * 0.7));
  });
});

describe("domain localization helpers", () => {
  it("maps furnace statuses in both EN and KA", () => {
    for (const status of ["OPTIMAL", "WATCH", "ALERT", "STANDBY"] as const) {
      const en = localizeStatus(status, "en");
      const ka = localizeStatus(status, "ka");
      assert.ok(en.length > 0);
      assert.match(ka, /[\u10A0-\u10FF]/);
    }
  });

  it("translates known alert badges in KA and falls back cleanly for unknown ones", () => {
    assert.match(localizeAlertBadge("Phase Imbalance Risk", "ka"), /[\u10A0-\u10FF]/);
    assert.match(localizeAlertBadge("Elevated SEC / Drift", "ka"), /[\u10A0-\u10FF]/);
    assert.equal(localizeAlertBadge("Phase Imbalance Risk", "en"), "Phase Imbalance Risk");
    assert.equal(localizeAlertBadge("Custom Plant Alarm", "ka"), "Custom Plant Alarm");
  });

  it("translates known furnace names in KA and falls back cleanly for unknown ones", () => {
    const samples = [
      "Furnace #1 (Legacy)",
      "Furnace #3 (Mid-Life)",
      "Furnace #4 (Alert Unit)",
      "Furnace #7 (Watch Unit)",
      "Furnace #26 (Upgraded)",
      "Furnace #28 (Modern)",
      "Furnace #12 (Standby)",
    ];
    for (const name of samples) {
      const ka = localizeFurnaceName(name, "ka");
      assert.match(ka, /[\u10A0-\u10FF]/, `Expected Georgian translation for ${name}`);
      assert.equal(localizeFurnaceName(name, "en"), name);
    }
    assert.equal(localizeFurnaceName("Experimental Kiln X", "ka"), "Experimental Kiln X");
  });

  it("renders operator decision log entries in the active locale", () => {
    const accepted = { action: "accepted" as const, time: "14:22:05" };
    const rejected = { action: "rejected" as const, time: "14:25:10" };

    assert.match(formatDecisionLog(accepted, "en"), /ACCEPTED/);
    assert.match(formatDecisionLog(accepted, "en"), /14:22:05/);
    assert.match(formatDecisionLog(accepted, "ka"), /[\u10A0-\u10FF]/);
    assert.match(formatDecisionLog(accepted, "ka"), /14:22:05/);

    assert.match(formatDecisionLog(rejected, "en"), /REJECTED/);
    assert.match(formatDecisionLog(rejected, "ka"), /[\u10A0-\u10FF]/);
  });

  it("formats signed deltas with typographic minus sign", () => {
    assert.equal(formatSignedDelta(12.34, "kg"), "+12.3 kg");
    assert.equal(formatSignedDelta(-5.5, "კგ"), "−5.5 კგ");
    assert.equal(formatSignedDelta(0, "kg"), "0.0 kg");
  });
});
