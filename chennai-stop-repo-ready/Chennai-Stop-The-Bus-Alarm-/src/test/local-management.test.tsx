import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { useLocalStops } from "@/features/tracking/use-local-stops";
import { usePwa } from "@/features/tracking/use-pwa";
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  localStorage.clear();
});
it("clears saved stops and private journey configuration without affecting unrelated keys", () => {
  localStorage.setItem("unrelated", "keep");
  const { result } = renderHook(() => useLocalStops());
  const stop = { id: "x", name: "Office", lat: 13, lng: 80 };
  act(() => {
    result.current.setSaved([stop]);
    result.current.setDestination(stop);
  });
  act(() => result.current.markJourney(true));
  expect(JSON.parse(localStorage.getItem("chennai-journey") || "{}").interrupted).toBe(true);
  act(() => {
    expect(result.current.clearData()).toBe(true);
  });
  expect(result.current.saved).toEqual([]);
  expect(result.current.recovery).toBe(false);
  expect(localStorage.getItem("unrelated")).toBe("keep");
  expect(localStorage.getItem("chennai-stops")).not.toContain("Office");
  expect(localStorage.getItem("chennai-journey")).not.toContain("Office");
});
it("updates offline and online state without changing tracking", () => {
  let online = true;
  vi.spyOn(navigator, "onLine", "get").mockImplementation(() => online);
  const { result } = renderHook(() => usePwa());
  expect(result.current.online).toBe(true);
  act(() => {
    online = false;
    window.dispatchEvent(new Event("offline"));
  });
  expect(result.current.online).toBe(false);
  act(() => {
    online = true;
    window.dispatchEvent(new Event("online"));
  });
  expect(result.current.online).toBe(true);
});
