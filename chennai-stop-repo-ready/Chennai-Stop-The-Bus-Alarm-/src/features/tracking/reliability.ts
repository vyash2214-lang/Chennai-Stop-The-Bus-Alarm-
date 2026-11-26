import { distanceMetres, validCoordinates, type BusStop } from "./geo";
export const STALE_FIX_MS = 30000;
export const INTERRUPTION_MS = 60000;
export function accuracyQuality(accuracy: number | null, radius: number) {
  if (accuracy === null || !Number.isFinite(accuracy) || accuracy < 0) return "unreliable";
  if (accuracy <= 50) return "accurate";
  return accuracy <= Math.min(150, radius / 2) ? "approximate" : "unreliable";
}
export function validStop(value: unknown): value is BusStop {
  if (!value || typeof value !== "object") return false;
  const stop = value as Partial<BusStop>;
  return (
    typeof stop.id === "string" &&
    !!stop.id.trim() &&
    typeof stop.name === "string" &&
    !!stop.name.trim() &&
    stop.name.length <= 80 &&
    typeof stop.lat === "number" &&
    typeof stop.lng === "number" &&
    validCoordinates({ lat: stop.lat, lng: stop.lng })
  );
}
export function duplicateStop(a: BusStop, b: BusStop) {
  return a.id === b.id || distanceMetres(a, b) < 15;
}
export function deduplicateStops(stops: BusStop[]) {
  return stops.reduce<BusStop[]>(
    (result, stop) =>
      result.some((item) => duplicateStop(item, stop)) ? result : [...result, stop],
    [],
  );
}
// Confidently inside: immediate. Near the boundary: two reliable fixes spanning two seconds.
export class ProximityGate {
  private firstInside: number | null = null;
  private fired = false;
  reset() {
    this.firstInside = null;
    this.fired = false;
  }
  sample(distance: number, accuracy: number, radius: number, timestamp: number) {
    if (this.fired) return false;
    if (
      !Number.isFinite(distance) ||
      distance < 0 ||
      accuracyQuality(accuracy, radius) === "unreliable" ||
      distance + accuracy > radius
    ) {
      this.firstInside = null;
      return false;
    }
    if (distance + accuracy <= radius - 50) {
      this.fired = true;
      return true;
    }
    if (this.firstInside === null) {
      this.firstInside = timestamp;
      return false;
    }
    if (timestamp - this.firstInside >= 2000) {
      this.fired = true;
      return true;
    }
    return false;
  }
}
