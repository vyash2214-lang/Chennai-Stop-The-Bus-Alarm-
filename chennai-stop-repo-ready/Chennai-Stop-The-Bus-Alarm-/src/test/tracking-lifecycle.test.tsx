import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useTracking } from "@/features/tracking/use-tracking";
const target = { id: "test-stop", name: "Test destination", lat: 13.08, lng: 80.21 };
const preferences = { radius: 500, sound: false, vibration: true };
afterEach(() => vi.restoreAllMocks());
describe("GPS journey lifecycle", () => {
  it("requests GPS only on start and alerts once per journey", async () => {
    let onFix: PositionCallback | undefined;
    const watchPosition = vi.fn((success: PositionCallback) => {
      onFix = success;
      return 7;
    });
    const clearWatch = vi.fn(),
      vibrate = vi.fn();
    Object.defineProperty(navigator, "geolocation", {
      configurable: true,
      value: { watchPosition, clearWatch },
    });
    Object.defineProperty(navigator, "vibrate", { configurable: true, value: vibrate });
    const { result, unmount } = renderHook(() => useTracking(target, preferences));
    expect(watchPosition).not.toHaveBeenCalled();
    act(() => result.current.start());
    expect(watchPosition).toHaveBeenCalledTimes(1);
    const fix = {
      coords: {
        latitude: 13.08,
        longitude: 80.21,
        accuracy: 8,
        altitude: null,
        altitudeAccuracy: null,
        heading: null,
        speed: null,
      },
      timestamp: Date.now(),
    } as GeolocationPosition;
    act(() => onFix?.(fix));
    await waitFor(() => expect(result.current.status).toBe("arrived"));
    expect(result.current.alertOpen).toBe(true);
    expect(vibrate.mock.calls.filter((call) => Array.isArray(call[0]))).toHaveLength(1);
    expect(clearWatch).toHaveBeenCalledWith(7);
    act(() => onFix?.(fix));
    expect(vibrate.mock.calls.filter((call) => Array.isArray(call[0]))).toHaveLength(1);
    act(() => result.current.stop());
    expect(result.current.status).toBe("idle");
    unmount();
  });
  it("handles denied permission and allows explicit resume", () => {
    let onError: PositionErrorCallback | undefined;
    const watchPosition = vi.fn((_success: PositionCallback, error: PositionErrorCallback) => {
      onError = error;
      return 8;
    });
    Object.defineProperty(navigator, "geolocation", {
      configurable: true,
      value: { watchPosition, clearWatch: vi.fn() },
    });
    const { result } = renderHook(() => useTracking(target, preferences));
    act(() => result.current.start());
    act(() =>
      onError?.({
        code: 1,
        message: "Denied",
        PERMISSION_DENIED: 1,
        POSITION_UNAVAILABLE: 2,
        TIMEOUT: 3,
      }),
    );
    expect(result.current.status).toBe("interrupted");
    expect(result.current.error).toContain("permission is disabled");
    act(() => result.current.start());
    expect(watchPosition).toHaveBeenCalledTimes(2);
    expect(result.current.status).toBe("connecting");
  });
});
