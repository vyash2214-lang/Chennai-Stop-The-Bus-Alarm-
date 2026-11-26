import { useCallback, useEffect, useState } from "react";
import { popularStops, type BusStop } from "./geo";
import { DATA_KEYS, defaultPreferences, readLocalState, type Preferences } from "./local-state";
export function useLocalStops() {
  const [saved, setSaved] = useState<BusStop[]>([]);
  const [preferences, setPreferences] = useState<Preferences>(defaultPreferences);
  const [destination, setDestination] = useState<BusStop | null>(popularStops[0] ?? null);
  const [recovery, setRecovery] = useState(false);
  const [ready, setReady] = useState(false);
  const [storageError, setStorageError] = useState("");
  useEffect(() => {
    try {
      const state = readLocalState(localStorage);
      setSaved(state.saved);
      setPreferences(state.preferences);
      setDestination(state.destination);
      setRecovery(state.recovery);
      setStorageError(state.error);
    } catch {
      setStorageError(
        "Your browser blocked local storage. Stops and settings will last for this visit only.",
      );
    }
    setReady(true);
  }, []);
  const write = useCallback((key: string, value: unknown) => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      setStorageError(
        "Your browser cannot save stops or preferences. They will last for this visit only.",
      );
    }
  }, []);
  useEffect(() => {
    if (ready) write("chennai-stops", saved);
  }, [saved, ready, write]);
  useEffect(() => {
    if (ready) write("chennai-preferences", preferences);
  }, [preferences, ready, write]);
  useEffect(() => {
    if (ready) write("chennai-journey", { destination, interrupted: recovery });
  }, [destination, recovery, ready, write]);
  // Write synchronously as well: a refresh can happen before React's next effect.
  const markJourney = useCallback(
    (interrupted: boolean) => {
      setRecovery(interrupted);
      write("chennai-journey", { destination, interrupted });
    },
    [destination, write],
  );
  const clearData = useCallback(() => {
    try {
      DATA_KEYS.forEach((key) => localStorage.removeItem(key));
    } catch {
      setStorageError(
        "Your browser blocked clearing stored data. Clear site data in browser settings.",
      );
      return false;
    }
    setSaved([]);
    setPreferences(defaultPreferences);
    setDestination(popularStops[0] ?? null);
    setRecovery(false);
    setStorageError("");
    return true;
  }, []);
  return {
    saved,
    setSaved,
    preferences,
    setPreferences,
    destination,
    setDestination,
    recovery,
    ready,
    markJourney,
    storageError,
    clearData,
  };
}
