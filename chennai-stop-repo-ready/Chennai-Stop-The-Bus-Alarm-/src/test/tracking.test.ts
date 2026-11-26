import { describe, expect, it } from "vitest";
import {
  DEFAULT_RADIUS,
  MIN_RADIUS,
  MAX_RADIUS,
  distanceMetres,
  insideRadius,
  validCoordinates,
} from "@/features/tracking/geo";
describe("Bus-stop alarm rules", () => {
  it("defaults to a 500 metre alert radius", () => expect(DEFAULT_RADIUS).toBe(500));
  it("permits alert radii from 200 to 1000 metres", () => {
    expect(MIN_RADIUS).toBe(200);
    expect(MAX_RADIUS).toBe(1000);
    expect(insideRadius(199, 100)).toBe(true);
    expect(insideRadius(1001, 2000)).toBe(false);
  });
  it("alerts on entering the chosen radius including its boundary", () => {
    expect(insideRadius(500, 500)).toBe(true);
    expect(insideRadius(501, 500)).toBe(false);
    expect(insideRadius(0, 500)).toBe(true);
  });
  it("calculates distance using Haversine in metres", () => {
    expect(distanceMetres({ lat: 0, lng: 0 }, { lat: 0, lng: 1 })).toBeCloseTo(111194.927, 2);
    expect(distanceMetres({ lat: 13, lng: 80 }, { lat: 13, lng: 80 })).toBe(0);
  });
  it("rejects invalid GPS coordinates", () => {
    expect(validCoordinates({ lat: 91, lng: 80 })).toBe(false);
    expect(validCoordinates({ lat: 13, lng: NaN })).toBe(false);
    expect(() => distanceMetres({ lat: 13, lng: 181 }, { lat: 13, lng: 80 })).toThrow(
      "Invalid location",
    );
  });
});
