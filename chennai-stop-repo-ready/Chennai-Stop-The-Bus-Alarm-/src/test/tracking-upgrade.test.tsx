import { act, renderHook, cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useTracking } from "@/features/tracking/use-tracking";
const target = { id: "stop", name: "My stop", lat: 13.08, lng: 80.21 };
const preferences = { radius: 500, sound: false, vibration: false };
function harness() {
  const callbacks: Array<{ success: PositionCallback; error: PositionErrorCallback | null }> = [];
  const clearWatch = vi.fn();
  const watchPosition = vi.fn(
    (success: PositionCallback, error: PositionErrorCallback | null = null) => {
      callbacks.push({ success, error });
      return callbacks.length;
    },
  );
  Object.defineProperty(navigator, "geolocation", {
    configurable: true,
    value: { watchPosition, clearWatch },
  });
  return { callbacks, watchPosition, clearWatch };
}
function fix(lat = 13.08, accuracy = 10, timestamp = Date.now()): GeolocationPosition {
  return {
    coords: {
      latitude: lat,
      longitude: 80.21,
      accuracy,
      altitude: null,
      altitudeAccuracy: null,
      heading: null,
      speed: null,
      toJSON: () => ({}),
    },
    timestamp,
    toJSON: () => ({}),
  };
}
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});
describe("Tracking failure and performance recovery", () => {
  it("ignores stale coordinates and interrupts after 60 seconds without a good fresh fix", () => {
    vi.useFakeTimers();
    const h = harness();
    const { result } = renderHook(() => useTracking(target, preferences));
    act(() => result.current.start());
    act(() => h.callbacks[0]?.success(fix(13.08, 10, Date.now() - 31000)));
    expect(result.current.distance).toBeNull();
    act(() => vi.advanceTimersByTime(70000));
    expect(result.current.status).toBe("interrupted");
    expect(h.clearWatch).toHaveBeenCalledWith(1);
  });
  it("shows poor reported accuracy, suppresses arrival, and recovers on a reliable fix", () => {
    const h = harness();
    const { result } = renderHook(() => useTracking(target, preferences));
    act(() => result.current.start());
    act(() => h.callbacks[0]?.success(fix(13.08, 500)));
    expect(result.current.accuracy).toBe(500);
    expect(result.current.alertOpen).toBe(false);
    expect(result.current.accuracyQuality).toBe("unreliable");
    act(() => h.callbacks[0]?.success(fix(13.08, 10, Date.now() + 1)));
    expect(result.current.status).toBe("arrived");
  });
  it("ignores old callbacks after stop and restart and clears watchers on unmount", () => {
    const h = harness();
    const { result, unmount } = renderHook(() => useTracking(target, preferences));
    act(() => result.current.start());
    act(() => result.current.stop());
    act(() => result.current.start());
    act(() => h.callbacks[0]?.success(fix()));
    expect(result.current.status).toBe("connecting");
    unmount();
    expect(h.clearWatch).toHaveBeenCalledWith(1);
    expect(h.clearWatch).toHaveBeenCalledWith(2);
  });
  it("handles unavailable GPS and absent optional browser APIs", () => {
    const h = harness();
    Object.defineProperty(navigator, "vibrate", { configurable: true, value: undefined });
    const { result } = renderHook(() => useTracking(target, preferences));
    act(() => result.current.start());
    act(() =>
      h.callbacks[0]?.error?.({
        code: 2,
        message: "unavailable",
        PERMISSION_DENIED: 1,
        POSITION_UNAVAILABLE: 2,
        TIMEOUT: 3,
      }),
    );
    expect(result.current.status).toBe("interrupted");
    act(() => result.current.start());
    act(() => h.callbacks[1]?.success(fix()));
    expect(result.current.alertOpen).toBe(true);
  });
  it("restores a paused journey but does not request GPS until explicit resume", () => {
    const h = harness();
    const mark = vi.fn();
    const { result } = renderHook(() =>
      useTracking(target, preferences, { ready: true, recovery: true, onJourneyChange: mark }),
    );
    expect(result.current.status).toBe("interrupted");
    expect(h.watchPosition).not.toHaveBeenCalled();
    act(() => result.current.start());
    expect(h.watchPosition).toHaveBeenCalledTimes(1);
    expect(mark).toHaveBeenCalledWith(true);
  });
  it("keeps demo completely separate from real GPS and uses the actual proximity handler", () => {
    vi.useFakeTimers();
    const h = harness();
    const { result } = renderHook(() => useTracking(target, preferences));
    act(() => result.current.startDemo());
    expect(h.watchPosition).not.toHaveBeenCalled();
    expect(result.current.mode).toBe("demo");
    expect(result.current.position).toBeNull();
    expect(result.current.accuracy).toBeNull();
    act(() => vi.advanceTimersByTime(12000));
    expect(result.current.status).toBe("arrived");
    expect(result.current.alertOpen).toBe(true);
    act(() => result.current.start());
    expect(result.current.mode).toBe("gps");
    expect(result.current.distance).toBeNull();
    act(() => vi.advanceTimersByTime(5000));
    expect(result.current.distance).toBeNull();
  });
  it("stops a real watch when switching to demo and ignores later real fixes", () => {
    const h = harness();
    const { result } = renderHook(() => useTracking(target, preferences));
    act(() => result.current.start());
    act(() => result.current.startDemo());
    expect(h.clearWatch).toHaveBeenCalledWith(1);
    act(() => h.callbacks[0]?.success(fix()));
    expect(result.current.mode).toBe("demo");
    expect(result.current.position).toBeNull();
    expect(result.current.distance).toBe(1500);
  });
  it("rejects invalid destination coordinates before any GPS request", () => {
    const h = harness();
    const { result } = renderHook(() => useTracking({ ...target, lat: 91 }, preferences));
    act(() => result.current.start());
    expect(h.watchPosition).not.toHaveBeenCalled();
    expect(result.current.status).toBe("idle");
    expect(result.current.error).toContain("valid coordinates");
  });
});
