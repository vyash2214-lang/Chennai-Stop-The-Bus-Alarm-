import stopData from "@/assets/stops.json";
export type Coordinates = { lat: number; lng: number };
export type BusStop = Coordinates & { id: string; name: string };
export const stops: BusStop[] = stopData;
export const popularStops = ["Anna Nagar Roundtana", "Thyagaraya Nagar", "Egmore Station"].flatMap(
  (name) => stops.filter((stop) => stop.name === name),
);
export const DEFAULT_RADIUS = 500;
export const MIN_RADIUS = 200;
export const MAX_RADIUS = 1000;
export function validCoordinates(value: Coordinates): boolean {
  return (
    Number.isFinite(value.lat) &&
    Number.isFinite(value.lng) &&
    Math.abs(value.lat) <= 90 &&
    Math.abs(value.lng) <= 180
  );
}
export function distanceMetres(a: Coordinates, b: Coordinates): number {
  if (!validCoordinates(a) || !validCoordinates(b)) throw new Error("Invalid location coordinates");
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad,
    dLng = (b.lng - a.lng) * rad;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 6371000 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(Math.max(0, 1 - h)));
}
export function insideRadius(distance: number, radius: number): boolean {
  return (
    Number.isFinite(distance) &&
    distance >= 0 &&
    distance <= Math.max(MIN_RADIUS, Math.min(MAX_RADIUS, radius))
  );
}
export function formatDistance(distance: number | null): { value: string; unit: string } {
  if (distance === null) return { value: "—", unit: "m" };
  return distance >= 1000
    ? { value: (distance / 1000).toFixed(1), unit: "km" }
    : { value: String(Math.round(distance)), unit: "m" };
}
