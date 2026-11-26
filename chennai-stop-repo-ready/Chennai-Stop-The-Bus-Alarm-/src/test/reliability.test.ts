import { describe, expect, it } from "vitest";
import {
  accuracyQuality,
  ProximityGate,
  validStop,
  duplicateStop,
} from "@/features/tracking/reliability";
import { readLocalState } from "@/features/tracking/local-state";
const stop = { id: "a", name: "Home", lat: 13.08, lng: 80.21 };
const storage = (values: Record<string, string>) => ({
  getItem: (key: string) => values[key] ?? null,
});
describe("GPS quality and smart alerts", () => {
  it("reports actual accuracy as accurate, approximate or unreliable", () => {
    expect(accuracyQuality(15, 500)).toBe("accurate");
    expect(accuracyQuality(100, 500)).toBe("approximate");
    expect(accuracyQuality(250, 500)).toBe("unreliable");
    expect(accuracyQuality(NaN, 500)).toBe("unreliable");
  });
  it("never alerts from clearly unreliable readings", () => {
    const gate = new ProximityGate();
    expect(gate.sample(0, 300, 500, 1000)).toBe(false);
    expect(gate.sample(0, 300, 500, 5000)).toBe(false);
  });
  it("debounces fluctuations at the boundary for two seconds", () => {
    const gate = new ProximityGate();
    expect(gate.sample(480, 10, 500, 1000)).toBe(false);
    expect(gate.sample(510, 10, 500, 2000)).toBe(false);
    expect(gate.sample(480, 10, 500, 3000)).toBe(false);
    expect(gate.sample(480, 10, 500, 4000)).toBe(false);
    expect(gate.sample(480, 10, 500, 5000)).toBe(true);
  });
  it("fires once even after exit and re-entry, resetting for a new journey", () => {
    const gate = new ProximityGate();
    expect(gate.sample(100, 10, 500, 1000)).toBe(true);
    expect(gate.sample(700, 10, 500, 2000)).toBe(false);
    expect(gate.sample(100, 10, 500, 3000)).toBe(false);
    gate.reset();
    expect(gate.sample(100, 10, 500, 4000)).toBe(true);
  });
  it("accounts for uncertainty instead of assuming the measured point is exact", () => {
    const gate = new ProximityGate();
    expect(gate.sample(480, 40, 500, 1000)).toBe(false);
    expect(gate.sample(480, 40, 500, 5000)).toBe(false);
  });
});
describe("Local journey and saved-stop data", () => {
  it("restores selected destination, radius, toggles and interrupted journey", () => {
    const data = readLocalState(
      storage({
        "chennai-journey": JSON.stringify({ destination: stop, interrupted: true }),
        "chennai-preferences": JSON.stringify({ radius: 650, sound: false, vibration: false }),
      }),
    );
    expect(data.destination).toEqual(stop);
    expect(data.recovery).toBe(true);
    expect(data.preferences).toEqual({ radius: 650, sound: false, vibration: false });
  });
  it("retains valid preferences when another key contains corrupted JSON", () => {
    const data = readLocalState(
      storage({ "chennai-stops": "{broken", "chennai-preferences": '{"radius":800}' }),
    );
    expect(data.saved).toEqual([]);
    expect(data.preferences.radius).toBe(800);
    expect(data.error).not.toBe("");
  });
  it("filters invalid stops and prevents duplicates by ID or nearby coordinates", () => {
    const data = readLocalState(
      storage({
        "chennai-stops": JSON.stringify([
          stop,
          stop,
          { ...stop, id: "b" },
          { ...stop, id: "c", lat: 91 },
        ]),
      }),
    );
    expect(data.saved).toEqual([stop]);
    expect(validStop({ ...stop, lng: 181 })).toBe(false);
    expect(validStop({ ...stop, name: " " })).toBe(false);
    expect(duplicateStop(stop, { ...stop, id: "new" })).toBe(true);
  });
  it("defaults to 500 metres and bounds saved radius to 200–1000 metres", () => {
    expect(readLocalState(storage({})).preferences.radius).toBe(500);
    expect(
      readLocalState(storage({ "chennai-preferences": '{"radius":0}' })).preferences.radius,
    ).toBe(200);
    expect(
      readLocalState(storage({ "chennai-preferences": '{"radius":2000}' })).preferences.radius,
    ).toBe(1000);
  });
  it("handles storage access failure without crashing", () => {
    const data = readLocalState({
      getItem: () => {
        throw new Error("blocked");
      },
    });
    expect(data.saved).toEqual([]);
    expect(data.error).not.toBe("");
  });
});
