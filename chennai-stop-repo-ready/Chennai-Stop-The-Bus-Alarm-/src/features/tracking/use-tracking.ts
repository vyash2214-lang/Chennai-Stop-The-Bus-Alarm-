import { useCallback, useEffect, useRef, useState } from "react";
import { distanceMetres, validCoordinates, type BusStop, type Coordinates } from "./geo";
import {
  accuracyQuality,
  INTERRUPTION_MS,
  ProximityGate,
  STALE_FIX_MS,
  validStop,
} from "./reliability";
import type { Preferences } from "./local-state";
export { useLocalStops } from "./use-local-stops";
export type { Preferences } from "./local-state";
type Status = "idle" | "connecting" | "active" | "interrupted" | "arrived";
type Options = { ready: boolean; recovery: boolean; onJourneyChange: (active: boolean) => void };
export function useTracking(
  destination: BusStop | null,
  preferences: Preferences,
  options?: Options,
) {
  const [status, setStatus] = useState<Status>("idle");
  const [mode, setMode] = useState<"gps" | "demo">("gps");
  const [position, setPosition] = useState<Coordinates | null>(null);
  const [distance, setDistance] = useState<number | null>(null);
  const [accuracy, setAccuracy] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [alertOpen, setAlertOpen] = useState(false);
  const [notificationStatus, setNotificationStatus] = useState("");
  const watch = useRef<number | null>(null);
  const demoTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const lastFix = useRef(0),
    lastTimestamp = useRef(0),
    session = useRef(0);
  const gate = useRef(new ProximityGate());
  const audio = useRef<AudioContext | null>(null);
  const audioNodes = useRef<OscillatorNode[]>([]);
  const latest = useRef({ destination, preferences, options });
  latest.current = { destination, preferences, options };
  const mounted = useRef(true);
  const restored = useRef(false);
  const cleanup = useCallback(() => {
    session.current++;
    if (watch.current !== null) {
      navigator.geolocation?.clearWatch(watch.current);
      watch.current = null;
    }
    if (demoTimer.current !== null) {
      clearInterval(demoTimer.current);
      demoTimer.current = null;
    }
    for (const node of audioNodes.current) {
      try {
        node.stop();
        node.disconnect();
      } catch {
        /* already stopped */
      }
    }
    audioNodes.current = [];
    if (typeof navigator.vibrate === "function") {
      try {
        navigator.vibrate(0);
      } catch {
        /* optional API */
      }
    }
  }, []);
  const stop = useCallback(() => {
    cleanup();
    gate.current.reset();
    setStatus("idle");
    setMode("gps");
    setError("");
    setAlertOpen(false);
    setPosition(null);
    setDistance(null);
    setAccuracy(null);
    latest.current.options?.onJourneyChange(false);
  }, [cleanup]);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      cleanup();
      void audio.current?.close().catch(() => {});
      audio.current = null;
    };
  }, [cleanup]);
  useEffect(() => {
    if (!options?.ready || restored.current) return;
    restored.current = true;
    if (options.recovery) {
      setStatus("interrupted");
      setError("Your previous journey was interrupted. Resume to request a fresh GPS location.");
    }
  }, [options?.ready, options?.recovery]);
  const interrupt = useCallback(
    (message: string) => {
      cleanup();
      setStatus("interrupted");
      setError(message);
    },
    [cleanup],
  );
  const prepareAlerts = useCallback(() => {
    setNotificationStatus("");
    if (latest.current.preferences.sound) {
      try {
        audio.current ??= new AudioContext();
        void audio.current.resume().catch(() => {
          if (mounted.current)
            setNotificationStatus("Sound unavailable; visual alerts are still active.");
        });
      } catch {
        setNotificationStatus("Sound unavailable; visual alerts are still active.");
      }
    }
    if ("Notification" in window) {
      if (Notification.permission === "default")
        void Notification.requestPermission()
          .then((permission) => {
            if (mounted.current && permission !== "granted")
              setNotificationStatus(
                "Notifications are off. Keep this page visible for your alert.",
              );
          })
          .catch(() => {
            if (mounted.current)
              setNotificationStatus("Notifications are unavailable. Keep this page visible.");
          });
      else if (Notification.permission === "denied")
        setNotificationStatus("Notifications are off. Your on-screen alert is still active.");
    }
  }, []);
  const triggerAlert = useCallback(
    (metres: number, demo: boolean, token: number) => {
      if (token !== session.current || !mounted.current) return;
      // Stop all location/timer sources before issuing the one-shot alert.
      cleanup();
      const alertToken = session.current;
      setStatus("arrived");
      setAlertOpen(true);
      latest.current.options?.onJourneyChange(false);
      const p = latest.current.preferences;
      if (p.vibration && typeof navigator.vibrate === "function") {
        try {
          navigator.vibrate([400, 150, 400, 150, 700]);
        } catch {
          /* visual fallback remains */
        }
      }
      if (p.sound && audio.current) {
        try {
          const ctx = audio.current;
          for (let i = 0; i < 3; i++) {
            const oscillator = ctx.createOscillator(),
              gain = ctx.createGain();
            oscillator.connect(gain);
            gain.connect(ctx.destination);
            oscillator.frequency.value = 740;
            gain.gain.setValueAtTime(0, ctx.currentTime + i * 0.5);
            gain.gain.linearRampToValueAtTime(0.3, ctx.currentTime + i * 0.5 + 0.03);
            gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.5 + 0.35);
            oscillator.onended = () => {
              oscillator.disconnect();
              gain.disconnect();
              audioNodes.current = audioNodes.current.filter((node) => node !== oscillator);
            };
            audioNodes.current.push(oscillator);
            oscillator.start(ctx.currentTime + i * 0.5);
            oscillator.stop(ctx.currentTime + i * 0.5 + 0.4);
          }
        } catch {
          setNotificationStatus("Sound unavailable; your on-screen alert is active.");
        }
      }
      if ("Notification" in window && Notification.permission === "granted") {
        const title = `${demo ? "DEMO: " : ""}Your bus stop is approaching!`;
        const notificationOptions = {
          body: `${latest.current.destination?.name ?? "Your destination"} is ${Math.round(metres)} metres away. Get ready to step off.`,
          tag: "chennai-stop-alert",
        };
        void (async () => {
          try {
            const registration =
              "serviceWorker" in navigator
                ? await navigator.serviceWorker.getRegistration()
                : undefined;
            if (!mounted.current || alertToken !== session.current) return;
            if (registration?.active)
              await registration.showNotification(title, notificationOptions);
            else new Notification(title, notificationOptions);
          } catch {
            if (mounted.current)
              setNotificationStatus("Notifications unavailable. Your on-screen alert is active.");
          }
        })();
      }
    },
    [cleanup],
  );
  const begin = useCallback(
    (demo: boolean) => {
      const target = latest.current.destination;
      if (!validStop(target)) {
        setError("Choose a destination with valid coordinates before starting.");
        return;
      }
      cleanup();
      gate.current.reset();
      lastFix.current = Date.now();
      lastTimestamp.current = 0;
      setDistance(null);
      setPosition(null);
      setAccuracy(null);
      setError("");
      setAlertOpen(false);
      setMode(demo ? "demo" : "gps");
      prepareAlerts();
      const token = session.current;
      if (demo) {
        latest.current.options?.onJourneyChange(false);
        setStatus("active");
        let metres = latest.current.preferences.radius + 1000;
        setDistance(metres);
        demoTimer.current = setInterval(() => {
          if (token !== session.current) return;
          metres = Math.max(0, metres - 100);
          setDistance(metres);
          if (gate.current.sample(metres, 0, latest.current.preferences.radius, Date.now()))
            triggerAlert(metres, true, token);
        }, 1000);
        return;
      }
      latest.current.options?.onJourneyChange(true);
      if (!navigator.geolocation) {
        interrupt("Location tracking is not supported by this browser. Try a GPS-capable browser.");
        return;
      }
      setStatus("connecting");
      try {
        watch.current = navigator.geolocation.watchPosition(
          (fix) => {
            if (!mounted.current || token !== session.current) return;
            const next = { lat: fix.coords.latitude, lng: fix.coords.longitude };
            const now = Date.now();
            if (!validCoordinates(next)) {
              interrupt("GPS returned invalid coordinates. Enable GPS and resume for a fresh fix.");
              return;
            }
            if (
              !Number.isFinite(fix.timestamp) ||
              now - fix.timestamp > STALE_FIX_MS ||
              fix.timestamp > now + 5000
            ) {
              gate.current.reset();
              setError("GPS returned a stale location. Waiting for a fresh fix.");
              return;
            }
            if (fix.timestamp <= lastTimestamp.current) return;
            lastTimestamp.current = fix.timestamp;
            lastFix.current = now;
            const rawAccuracy = fix.coords.accuracy;
            const measuredAccuracy =
              Number.isFinite(rawAccuracy) && rawAccuracy >= 0 ? rawAccuracy : null;
            setAccuracy(measuredAccuracy);
            setStatus("active");
            const unreliable =
              accuracyQuality(measuredAccuracy, latest.current.preferences.radius) === "unreliable";
            if (unreliable) {
              gate.current.reset();
              setError(
                "GPS signal is too weak for reliable alerts. Move near a window or into an open area; alerts wait for a better fix.",
              );
              return;
            }
            setError("");
            setPosition((previous) =>
              previous?.lat === next.lat && previous.lng === next.lng ? previous : next,
            );
            const currentTarget = latest.current.destination;
            if (!validStop(currentTarget)) {
              interrupt("Destination coordinates are invalid. Select a valid stop and resume.");
              return;
            }
            const metres = distanceMetres(next, currentTarget);
            setDistance((previous) =>
              previous !== null && Math.round(previous) === Math.round(metres) ? previous : metres,
            );
            if (
              gate.current.sample(
                metres,
                rawAccuracy,
                latest.current.preferences.radius,
                fix.timestamp,
              )
            )
              triggerAlert(metres, false, token);
          },
          (failure) => {
            if (token !== session.current || !mounted.current) return;
            interrupt(
              failure.code === 1
                ? "Location permission is disabled. Allow location in your browser settings, then resume."
                : failure.code === 2
                  ? "Your location is unavailable. Check that GPS is enabled, then resume."
                  : "GPS is taking longer than expected. Move to a clearer area or resume tracking.",
            );
          },
          { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 },
        );
      } catch {
        interrupt("GPS could not start. Check browser location permissions, then resume.");
      }
    },
    [cleanup, interrupt, prepareAlerts, triggerAlert],
  );
  useEffect(() => {
    if (mode !== "gps" || (status !== "active" && status !== "connecting")) return;
    const check = () => {
      if (Date.now() - lastFix.current > INTERRUPTION_MS)
        interrupt("Location updates paused. Keep this page open and resume tracking.");
    };
    const timer = setInterval(check, 10000);
    document.addEventListener("visibilitychange", check);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
    };
  }, [status, mode, interrupt]);
  return {
    status,
    mode,
    position,
    distance,
    accuracy,
    accuracyQuality: accuracyQuality(accuracy, preferences.radius),
    error,
    alertOpen,
    setAlertOpen,
    notificationStatus,
    start: () => begin(false),
    startDemo: () => begin(true),
    stop,
  };
}
