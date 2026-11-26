import { ClientOnly, createFileRoute } from "@tanstack/react-router";
import { lazy, Suspense, useMemo, useState } from "react";
import {
  ArrowRight,
  Bell,
  BellRing,
  Bookmark,
  BusFront,
  Check,
  ChevronDown,
  CircleHelp,
  Home,
  Info,
  MapPin,
  Navigation,
  Pencil,
  Plus,
  Search,
  Settings2,
  ShieldCheck,
  Square,
  Trash2,
  Vibrate,
  Volume2,
  WifiOff,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import hero from "@/assets/chennai-journey.png.asset.json";
import {
  stops,
  popularStops,
  formatDistance,
  type BusStop,
  type Coordinates,
} from "@/features/tracking/geo";
import { useLocalStops, useTracking } from "@/features/tracking/use-tracking";
import { duplicateStop, validStop } from "@/features/tracking/reliability";
import { usePwa } from "@/features/tracking/use-pwa";
const StopMap = lazy(() => import("@/features/tracking/stop-map"));
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Chennai Bus Stop Alarm — Never miss your stop" },
      {
        name: "description",
        content:
          "Choose your Chennai bus stop and get a GPS-powered distance alert. Free live maps, saved stops, and adjustable sound and vibration alerts.",
      },
      { property: "og:title", content: "Chennai Bus Stop Alarm — Your Bus Stop, Our Alert." },
      {
        property: "og:description",
        content:
          "Travel without worrying about missing your stop. Live GPS and personal bus-stop alerts for Chennai.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});
function Index() {
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [manageOpen, setManageOpen] = useState(false);
  const [editing, setEditing] = useState<BusStop | null>(null);
  const [editName, setEditName] = useState("");
  const [editLat, setEditLat] = useState("");
  const [editLng, setEditLng] = useState("");
  const [editError, setEditError] = useState("");
  const [clearOpen, setClearOpen] = useState(false);
  const [custom, setCustom] = useState<Coordinates | null>(null);
  const [customName, setCustomName] = useState("");
  const [activeNav, setActiveNav] = useState("Home");
  const {
    saved,
    setSaved,
    preferences,
    setPreferences,
    storageError,
    destination,
    setDestination,
    recovery,
    ready,
    markJourney,
    clearData,
  } = useLocalStops();
  const tracking = useTracking(destination, preferences, {
    ready,
    recovery,
    onJourneyChange: markJourney,
  });
  const pwa = usePwa();
  const running = tracking.status === "active" || tracking.status === "connecting";
  const interrupted = tracking.status === "interrupted";
  const arrived = tracking.status === "arrived";
  const distance = formatDistance(tracking.distance);
  const isSaved = !!destination && saved.some((stop) => duplicateStop(stop, destination));
  const results = useMemo(
    () =>
      stops.filter((stop) => stop.name.toLowerCase().includes(query.toLowerCase())).slice(0, 25),
    [query],
  );
  const choose = (stop: BusStop) => {
    if (tracking.status !== "idle") tracking.stop();
    setDestination(stop);
    setSearchOpen(false);
    setQuery("");
  };
  const save = (stop: BusStop) =>
    setSaved((previous) =>
      !validStop(stop) || previous.some((item) => duplicateStop(item, stop))
        ? previous
        : [...previous, stop],
    );
  const nav = (label: string, id: string) => {
    setActiveNav(label);
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "center" });
  };
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a href="#home" className="brand" aria-label="Chennai Bus Stop Alarm home">
          <span className="brand-icon">
            <BusFront size={35} strokeWidth={1.8} />
          </span>
          <span>
            Chennai<span className="brand-subtitle">Bus Stop Alarm</span>
          </span>
        </a>
        <div className="sidebar-label">YOUR JOURNEY</div>
        <nav className="desktop-nav" aria-label="Main navigation">
          <Button
            variant="nav"
            data-active={activeNav === "Home"}
            onClick={() => nav("Home", "home")}
          >
            <Home />
            Home
          </Button>
          <Button
            variant="nav"
            data-active={activeNav === "Saved stops"}
            onClick={() => nav("Saved stops", "saved-stops")}
          >
            <Bookmark />
            Saved stops{saved.length > 0 && <span className="nav-count">{saved.length}</span>}
          </Button>
          <Button
            variant="nav"
            data-active={activeNav === "Settings"}
            onClick={() => nav("Settings", "alert-settings")}
          >
            <Settings2 />
            Settings
          </Button>
          <Button variant="nav" onClick={() => setAboutOpen(true)}>
            <CircleHelp />
            About
          </Button>
        </nav>
        <div className="sidebar-bottom">
          <div className="city-lines">
            <BusFront size={54} strokeWidth={0.8} />
            <span>CHENNAI, ON THE MOVE</span>
          </div>
          <p>
            A little peace of mind.
            <br />
            Every journey.
          </p>
          <span className="small-red-line" />
          <div className="privacy-note">
            <ShieldCheck size={14} />
            Your location stays yours.
          </div>
        </div>
      </aside>
      <main id="home" className="main-content">
        <header className="topbar">
          <div className="breadcrumb">Your daily commute, made easier</div>
          <div
            className={`gps-pill ${tracking.mode === "gps" && tracking.status === "active" ? "connected" : ""}`}
          >
            <span className="status-dot" />
            {tracking.mode === "demo"
              ? "DEMO MODE"
              : tracking.status === "active"
                ? "GPS connected"
                : tracking.status === "connecting"
                  ? "Connecting GPS"
                  : "GPS not connected"}
          </div>
        </header>
        <section className="journey-hero">
          <img
            src={hero.url}
            alt="A Chennai city bus passing the historic Chennai Central railway station"
          />
          <div className="hero-shade" />
          <div className="hero-copy">
            <div className="hero-eyebrow">
              <span />A BETTER WAY TO COMMUTE
            </div>
            <h1>
              Your Bus Stop,
              <br />
              <span>Our Alert.</span>
            </h1>
            <p>Travel without worrying about missing your stop.</p>
            <span className="hero-signoff">Sit back. We’ll let you know when you’re close.</span>
          </div>
          <span className="hero-location">
            <MapPin size={12} />
            Chennai, Tamil Nadu
          </span>
        </section>
        <div className="dashboard-grid">
          <section className="surface select-section" aria-labelledby="select-title">
            <div className="section-heading">
              <div>
                <MapPin className="heading-icon" />
                <h2 id="select-title">Where are you getting off?</h2>
              </div>
              <span className="step-badge">01 / SELECT</span>
            </div>
            <div className="search-wrap">
              <Search size={18} />
              <input
                aria-label="Search for a bus stop"
                placeholder="Search for a Chennai bus stop"
                value={searchOpen ? query : (destination?.name ?? "")}
                onFocus={() => {
                  setSearchOpen(true);
                  setQuery("");
                }}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setSearchOpen(true);
                }}
                onKeyDown={(event) => {
                  if (event.key === "Escape") setSearchOpen(false);
                  if (event.key === "Enter" && results[0]) choose(results[0]);
                }}
              />
              <Button
                variant="ghost"
                size="icon"
                aria-label={searchOpen ? "Close stop search" : "Open stop search"}
                onClick={() => {
                  setSearchOpen(!searchOpen);
                  setQuery("");
                }}
              >
                {searchOpen ? <X /> : <ChevronDown />}
              </Button>
              {searchOpen && (
                <div className="search-results" role="listbox" aria-label="Chennai bus stops">
                  {results.length ? (
                    results.map((stop) => (
                      <Button
                        variant="result"
                        key={stop.id}
                        role="option"
                        aria-selected={destination?.id === stop.id}
                        onClick={() => choose(stop)}
                      >
                        <MapPin />
                        <span>{stop.name}</span>
                        {destination?.id === stop.id && <Check />}
                      </Button>
                    ))
                  ) : (
                    <div className="search-empty">
                      No stops found. You can choose a point on the map.
                    </div>
                  )}
                  <div className="search-caption">Bus-stop locations from OpenStreetMap</div>
                </div>
              )}
            </div>
            <div className="map-wrap">
              <ClientOnly
                fallback={
                  <div className="map-loading">
                    <MapPin />
                    Loading Chennai map…
                  </div>
                }
              >
                <Suspense fallback={<div className="map-loading">Loading Chennai map…</div>}>
                  <StopMap
                    destination={destination}
                    position={tracking.position}
                    radius={preferences.radius}
                    onPick={(point) => {
                      setCustom(point);
                      setCustomName("");
                    }}
                  />
                </Suspense>
              </ClientOnly>
              <div className="map-label">
                <span className="map-legend-dot" />
                {tracking.position
                  ? tracking.mode === "demo"
                    ? "Demo location (simulated)"
                    : tracking.status === "active"
                      ? "Your location is live"
                      : "Last known location"
                  : "Your destination"}
                <span className="legend-divider" />
                {preferences.radius} m alert zone
              </div>
            </div>
            <div className="destination-footer">
              <div className="destination-label">
                <span className="destination-small-icon">
                  <MapPin size={16} />
                </span>
                <div>
                  <span className="eyebrow">SELECTED DESTINATION</span>
                  <strong>{destination?.name ?? "Choose a bus stop"}</strong>
                </div>
              </div>
              <Button
                variant="ghost"
                size="icon"
                disabled={!destination}
                aria-label={isSaved ? "Remove destination from saved stops" : "Save destination"}
                title={isSaved ? "Remove saved stop" : "Save this stop"}
                onClick={() => {
                  if (!destination) return;
                  if (isSaved) setSaved(saved.filter((stop) => !duplicateStop(stop, destination)));
                  else save(destination);
                }}
              >
                <Bookmark className={isSaved ? "bookmark-filled" : ""} />
              </Button>
            </div>
          </section>
          <section
            className={`surface tracking-section ${arrived ? "is-arrived" : ""}`}
            aria-labelledby="tracking-title"
            aria-live="polite"
          >
            <div className="section-heading">
              <div>
                {arrived ? (
                  <BellRing className="heading-icon success-icon" />
                ) : (
                  <Bell className={`heading-icon ${running ? "success-icon" : ""}`} />
                )}
                <h2 id="tracking-title">
                  {arrived
                    ? "Your stop is close!"
                    : interrupted
                      ? "Tracking interrupted"
                      : tracking.status === "active"
                        ? "Tracking active"
                        : tracking.status === "connecting"
                          ? "Finding your location"
                          : "Ready when you are"}
                </h2>
              </div>
              <span className={`tracking-status ${running || arrived ? "is-live" : ""}`}>
                {tracking.mode === "demo"
                  ? "DEMO MODE"
                  : arrived
                    ? "ARRIVING"
                    : running
                      ? "LIVE"
                      : interrupted
                        ? "PAUSED"
                        : "STANDBY"}
              </span>
            </div>
            <div className={`distance-ring ${running ? "ring-active" : ""}`}>
              <div className="ring-inner">
                {arrived ? (
                  <Check size={42} strokeWidth={2} />
                ) : (
                  <BusFront size={43} strokeWidth={1.7} />
                )}
                <span>{arrived ? "GET READY" : running ? "ON YOUR WAY" : "LET’S GO"}</span>
              </div>
            </div>
            <div className="distance-number">
              {distance.value}
              <span>{distance.unit}</span>
            </div>
            <div className="distance-caption">
              {tracking.distance === null
                ? "distance appears when tracking starts"
                : "remaining to your destination"}
            </div>
            <div className="tracking-destination">
              <MapPin size={13} />
              {destination?.name ?? "No destination selected"}
            </div>
            {tracking.error ? (
              <div className="tracking-notice warning-notice">
                <WifiOff size={18} />
                <span>{tracking.error}</span>
              </div>
            ) : (
              <div className="tracking-notice">
                {arrived ? <Check size={18} /> : <Vibrate size={18} />}
                <span>
                  {arrived
                    ? "You’re within your alert zone. Get ready to step off."
                    : `We’ll alert you ${preferences.radius} m before your stop.`}
                </span>
              </div>
            )}
            <Button
              size="lg"
              className="tracking-button"
              disabled={!destination || !ready}
              onClick={running || arrived ? tracking.stop : tracking.start}
            >
              {running || arrived ? (
                <>
                  <Square size={15} fill="currentColor" />
                  Stop Tracking
                </>
              ) : interrupted ? (
                <>
                  <Navigation />
                  Resume Tracking
                </>
              ) : (
                <>
                  <Navigation />
                  Start Tracking
                  <ArrowRight />
                </>
              )}
            </Button>
            <div className="tracking-footnote">
              <ShieldCheck size={12} />
              {tracking.mode === "demo"
                ? "DEMO MODE · Simulated distance, no GPS collected"
                : tracking.accuracy !== null && tracking.status === "active"
                  ? `GPS ${tracking.accuracyQuality}: ±${Math.round(tracking.accuracy)} m`
                  : "Location is only used during your journey"}
            </div>
          </section>
          <section id="saved-stops" className="surface saved-section">
            <div className="section-heading">
              <div>
                <Bookmark className="heading-icon" />
                <h2>Saved stops</h2>
                {saved.length > 0 && <span className="small-count">{saved.length}</span>}
              </div>
              <Button variant="link" className="compact-link" onClick={() => setManageOpen(true)}>
                {saved.length ? "Manage" : "Add a stop"}
                <Plus size={14} />
              </Button>
            </div>
            {saved.length ? (
              <div className="saved-chips">
                {saved.slice(0, 4).map((stop) => (
                  <Button
                    variant="stop"
                    data-active={destination?.id === stop.id}
                    key={stop.id}
                    onClick={() => choose(stop)}
                  >
                    <MapPin />
                    <span>{stop.name}</span>
                  </Button>
                ))}
              </div>
            ) : (
              <>
                <p className="section-muted">Your everyday destinations, just a tap away.</p>
                <div className="saved-chips">
                  {popularStops.map((stop, index) => (
                    <Button
                      variant="stop"
                      key={stop.id}
                      data-active={destination?.id === stop.id}
                      onClick={() => choose(stop)}
                    >
                      {index === 0 ? <Home /> : index === 1 ? <BusFront /> : <MapPin />}
                      <span>
                        {stop.name
                          .replace(" Roundtana", "")
                          .replace("Thyagaraya Nagar", "T. Nagar")
                          .replace(" Station", "")}
                      </span>
                    </Button>
                  ))}
                </div>
              </>
            )}
          </section>
          <section id="alert-settings" className="surface settings-section">
            <div className="section-heading">
              <div>
                <Settings2 className="heading-icon" />
                <h2>Alert radius</h2>
                <span title="Your alert sounds when you enter this distance from your destination.">
                  <Info size={14} className="text-muted-foreground" />
                </span>
              </div>
              <strong className="radius-value">
                {preferences.radius === 1000 ? "1 km" : `${preferences.radius} m`}
              </strong>
            </div>
            <input
              className="radius-slider"
              aria-label="Alert radius in metres"
              type="range"
              min="200"
              max="1000"
              step="50"
              value={preferences.radius}
              onChange={(event) =>
                setPreferences({ ...preferences, radius: Number(event.target.value) })
              }
            />
            <div className="range-labels">
              <span>200 m</span>
              <span>1 km</span>
            </div>
            <div className="alert-toggles">
              <label>
                <Volume2 size={16} />
                <span>Sound</span>
                <Switch
                  aria-label="Enable sound alert"
                  checked={preferences.sound}
                  onCheckedChange={(sound) => setPreferences({ ...preferences, sound })}
                />
              </label>
              <label>
                <Vibrate size={16} />
                <span>Vibration</span>
                <Switch
                  aria-label="Enable vibration alert"
                  checked={preferences.vibration}
                  onCheckedChange={(vibration) => setPreferences({ ...preferences, vibration })}
                />
              </label>
            </div>
          </section>
        </div>
        <div className="open-reminder">
          <Info size={15} />
          <p>
            {pwa.online
              ? "Keep this page open while travelling. Your browser may pause GPS when the app is in the background."
              : "You’re offline. Saved stops and GPS still work; map tiles require internet. Keep this page open."}
          </p>
          <Button
            variant="chrome"
            size="icon"
            aria-label="Learn about background tracking"
            onClick={() => setAboutOpen(true)}
          >
            <ArrowRight />
          </Button>
        </div>
        {storageError && <p className="bottom-warning">{storageError}</p>}
        {pwa.pwaError && <p className="bottom-warning">{pwa.pwaError}</p>}
        {tracking.notificationStatus && (
          <p className="bottom-warning">{tracking.notificationStatus}</p>
        )}
        <footer className="page-footer">
          <span>Made for the journey. Made for Chennai.</span>
          <span>
            <ShieldCheck size={12} />
            Private by design · No account needed
          </span>
        </footer>
      </main>
      <nav className="mobile-nav" aria-label="Mobile navigation">
        <Button
          variant="mobile"
          data-active={activeNav === "Home"}
          onClick={() => nav("Home", "home")}
        >
          <Home />
          <span>Home</span>
        </Button>
        <Button
          variant="mobile"
          data-active={activeNav === "Saved stops"}
          onClick={() => nav("Saved stops", "saved-stops")}
        >
          <Bookmark />
          <span>Saved stops</span>
        </Button>
        <Button
          variant="mobile"
          data-active={activeNav === "Settings"}
          onClick={() => nav("Settings", "alert-settings")}
        >
          <Settings2 />
          <span>Settings</span>
        </Button>
        <Button variant="mobile" onClick={() => setAboutOpen(true)}>
          <CircleHelp />
          <span>About</span>
        </Button>
      </nav>
      <Dialog open={aboutOpen} onOpenChange={setAboutOpen}>
        <DialogContent className="light-dialog">
          <div className="modal-icon">
            <BusFront />
          </div>
          <DialogTitle>Chennai Bus Stop Alarm</DialogTitle>
          <DialogDescription>A little peace of mind for your daily commute.</DialogDescription>
          <div className="about-body">
            <h3>Keep your journey in view</h3>
            <p>
              GPS is most reliable while this page stays open and your phone stays awake. Browsers
              can pause location updates when you switch apps or lock your screen. We’ll warn you
              when updates become stale; tap Resume Tracking to reconnect.
            </p>
            <h3>Your alert, your way</h3>
            <p>
              Sound and vibration depend on your device and browser. Notifications require your
              permission. A service worker can display a notification, but cannot keep GPS running
              in the background.
            </p>
            <h3>Your location stays on your device</h3>
            <p>
              No account, no location history, and no tracking server. Saved stops and settings stay
              in this browser. Map tiles are supplied by OpenStreetMap; community stop locations may
              not be exact. Tap the map to choose a precise destination.
            </p>
            <p>
              GPS accuracy can vary. Always check your surroundings and allow a little extra alert
              distance.
            </p>
          </div>
          <div className="about-body">
            <h3>Presentation demo</h3>
            <p>
              Simulated distance only. No GPS permission or real location is used. The same alert
              and sound settings apply.
            </p>
          </div>
          <Button
            onClick={() => {
              tracking.startDemo();
              setAboutOpen(false);
            }}
          >
            {tracking.mode === "demo" ? "Reset demo journey" : "Start demo journey"}
          </Button>
          {tracking.mode === "demo" && (
            <Button
              variant="outline"
              onClick={() => {
                tracking.stop();
                setAboutOpen(false);
              }}
            >
              Stop demo
            </Button>
          )}
          <div className="about-body">
            <h3>Install and offline access</h3>
            <p>
              Open this app online once to cache its interface. Saved stops remain local. Map tiles
              and uncached images require internet. If your browser supports installation, use its
              menu to add the app to your home screen.
            </p>
          </div>
          {pwa.canInstall && <Button onClick={() => void pwa.install()}>Install app</Button>}
          <Button variant="outline" onClick={() => setClearOpen(true)}>
            <Trash2 />
            Clear local application data
          </Button>
          <Button onClick={() => setAboutOpen(false)}>Got it</Button>
        </DialogContent>
      </Dialog>
      <Dialog open={manageOpen} onOpenChange={setManageOpen}>
        <DialogContent className="light-dialog">
          <DialogTitle>Your saved stops</DialogTitle>
          <DialogDescription>Keep your regular destinations close.</DialogDescription>
          <div className="manage-list">
            {saved.length ? (
              saved.map((stop) => (
                <div className="manage-stop" key={stop.id}>
                  <MapPin size={18} />
                  <Button
                    variant="result"
                    onClick={() => {
                      choose(stop);
                      setManageOpen(false);
                    }}
                  >
                    <span>{stop.name}</span>
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Edit ${stop.name}`}
                    onClick={() => {
                      setEditing(stop);
                      setEditName(stop.name);
                      setEditLat(String(stop.lat));
                      setEditLng(String(stop.lng));
                      setEditError("");
                    }}
                  >
                    <Pencil />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Delete ${stop.name}`}
                    onClick={() => setSaved(saved.filter((item) => item.id !== stop.id))}
                  >
                    <Trash2 />
                  </Button>
                </div>
              ))
            ) : (
              <p className="section-muted">
                No saved stops yet. Save your destination or pick one below.
              </p>
            )}
          </div>
          <Button
            disabled={!destination || isSaved}
            onClick={() => {
              if (destination) save(destination);
            }}
          >
            <Bookmark />
            {isSaved ? "Destination already saved" : `Save ${destination?.name ?? "destination"}`}
          </Button>
          <div className="suggested-title">POPULAR DESTINATIONS</div>
          {popularStops
            .filter((stop) => !saved.some((item) => item.id === stop.id))
            .map((stop) => (
              <Button key={stop.id} variant="result" onClick={() => save(stop)}>
                <MapPin />
                <span>{stop.name}</span>
                <Plus />
              </Button>
            ))}
        </DialogContent>
      </Dialog>
      <Dialog
        open={editing !== null}
        onOpenChange={(open) => {
          if (!open) setEditing(null);
        }}
      >
        <DialogContent className="light-dialog">
          <DialogTitle>Edit saved stop</DialogTitle>
          <DialogDescription>
            Update the stop name or its precise destination coordinates.
          </DialogDescription>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              if (!editing || !editName.trim()) return;
              const updated = {
                ...editing,
                name: editName.trim(),
                lat: Number(editLat),
                lng: Number(editLng),
              };
              if (!editLat.trim() || !editLng.trim() || !validStop(updated)) {
                setEditError("Enter valid latitude (-90 to 90) and longitude (-180 to 180).");
                return;
              }
              if (saved.some((stop) => stop.id !== editing.id && duplicateStop(stop, updated))) {
                setEditError("A saved stop already exists at this location.");
                return;
              }
              setSaved(saved.map((stop) => (stop.id === editing.id ? updated : stop)));
              if (destination?.id === editing.id) {
                tracking.stop();
                setDestination(updated);
              }
              setEditing(null);
            }}
          >
            <label className="form-label" htmlFor="stop-name">
              Stop name
            </label>
            <input
              id="stop-name"
              className="form-input"
              maxLength={80}
              required
              value={editName}
              onChange={(event) => setEditName(event.target.value)}
            />
            <label className="form-label" htmlFor="stop-latitude">
              Latitude
            </label>
            <input
              id="stop-latitude"
              className="form-input"
              inputMode="decimal"
              required
              value={editLat}
              onChange={(event) => setEditLat(event.target.value)}
            />
            <label className="form-label" htmlFor="stop-longitude">
              Longitude
            </label>
            <input
              id="stop-longitude"
              className="form-input"
              inputMode="decimal"
              required
              value={editLng}
              onChange={(event) => setEditLng(event.target.value)}
            />
            {editError && (
              <p className="section-muted" role="alert">
                {editError}
              </p>
            )}
            <Button className="form-submit" type="submit">
              Save changes
            </Button>
          </form>
        </DialogContent>
      </Dialog>
      <Dialog
        open={custom !== null}
        onOpenChange={(open) => {
          if (!open) setCustom(null);
        }}
      >
        <DialogContent className="light-dialog">
          <DialogTitle>Choose this location?</DialogTitle>
          <DialogDescription>Set a precise destination from the map.</DialogDescription>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              if (!custom || !customName.trim()) return;
              choose({
                ...custom,
                name: customName.trim(),
                id: `custom-${custom.lat.toFixed(6)}-${custom.lng.toFixed(6)}`,
              });
              setCustom(null);
            }}
          >
            <label className="form-label" htmlFor="custom-name">
              Destination name
            </label>
            <input
              id="custom-name"
              className="form-input"
              placeholder="e.g. My office bus stop"
              maxLength={80}
              required
              value={customName}
              onChange={(event) => setCustomName(event.target.value)}
            />
            <Button className="form-submit" type="submit">
              <MapPin />
              Use this destination
            </Button>
          </form>
        </DialogContent>
      </Dialog>
      <Dialog open={clearOpen} onOpenChange={setClearOpen}>
        <DialogContent className="light-dialog">
          <DialogTitle>Clear local application data?</DialogTitle>
          <DialogDescription>
            This removes saved stops, preferences, the previous journey and cached interface.
            Tracking will stop. No other sites’ data is affected.
          </DialogDescription>
          <Button
            onClick={async () => {
              tracking.stop();
              if (clearData()) {
                try {
                  await pwa.clearCaches();
                } catch {
                  /* storage warning handled by browser */
                }
                setClearOpen(false);
                setAboutOpen(false);
              }
            }}
          >
            <Trash2 />
            Clear data
          </Button>
          <Button variant="outline" onClick={() => setClearOpen(false)}>
            Cancel
          </Button>
        </DialogContent>
      </Dialog>
      <Dialog open={tracking.alertOpen} onOpenChange={tracking.setAlertOpen}>
        <DialogContent className="light-dialog arrival-dialog">
          <div className="arrival-icon">
            <BellRing size={40} />
          </div>
          <DialogTitle>Your bus stop is close!</DialogTitle>
          <DialogDescription>
            {tracking.mode === "demo" ? "DEMO MODE: " : ""}
            {destination?.name} is {Math.round(tracking.distance ?? 0)} metres away. Get ready to
            step off.
          </DialogDescription>
          <Button size="lg" onClick={() => tracking.setAlertOpen(false)}>
            <Check />
            I’m ready
          </Button>
        </DialogContent>
      </Dialog>
    </div>
  );
}
