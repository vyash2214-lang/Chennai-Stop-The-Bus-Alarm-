import { DEFAULT_RADIUS, MAX_RADIUS, MIN_RADIUS, popularStops, type BusStop } from "./geo";
import { deduplicateStops, validStop } from "./reliability";
export type Preferences = { radius: number; sound: boolean; vibration: boolean };
export const defaultPreferences: Preferences = {
  radius: DEFAULT_RADIUS,
  sound: true,
  vibration: true,
};
export const DATA_KEYS = ["chennai-stops", "chennai-preferences", "chennai-journey"];
export function readLocalState(storage: Pick<Storage, "getItem">) {
  const errors: string[] = [];
  const read = (key: string): unknown => {
    try {
      const raw = storage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch {
      errors.push(key);
      return null;
    }
  };
  const rawStops = read("chennai-stops");
  const saved = deduplicateStops(Array.isArray(rawStops) ? rawStops.filter(validStop) : []);
  if (rawStops !== null && (!Array.isArray(rawStops) || saved.length !== rawStops.length))
    errors.push("chennai-stops");
  const rawPreferences = read("chennai-preferences");
  const p =
    rawPreferences && typeof rawPreferences === "object"
      ? (rawPreferences as Partial<Preferences>)
      : {};
  const preferences = {
    radius:
      typeof p.radius === "number" && Number.isFinite(p.radius)
        ? Math.min(MAX_RADIUS, Math.max(MIN_RADIUS, p.radius))
        : DEFAULT_RADIUS,
    sound: typeof p.sound === "boolean" ? p.sound : true,
    vibration: typeof p.vibration === "boolean" ? p.vibration : true,
  };
  const rawJourney = read("chennai-journey");
  const journey =
    rawJourney && typeof rawJourney === "object"
      ? (rawJourney as { destination?: unknown; interrupted?: unknown })
      : {};
  const destination = validStop(journey.destination)
    ? journey.destination
    : (popularStops[0] ?? null);
  const recovery = validStop(journey.destination) && journey.interrupted === true;
  return {
    saved,
    preferences,
    destination,
    recovery,
    error: errors.length
      ? "Some saved data was damaged and has been safely reset. Valid stops and settings were retained."
      : "",
  };
}
