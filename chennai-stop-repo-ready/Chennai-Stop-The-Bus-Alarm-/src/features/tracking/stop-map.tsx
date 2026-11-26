import { useEffect, useRef } from "react";
import L from "leaflet";
import { type BusStop, type Coordinates } from "./geo";
type Props = {
  destination: BusStop | null;
  position: Coordinates | null;
  radius: number;
  onPick: (position: Coordinates) => void;
};
export default function StopMap({ destination, position, radius, onPick }: Props) {
  const container = useRef<HTMLDivElement | null>(null);
  const map = useRef<L.Map | null>(null);
  const destinationMarker = useRef<L.Marker | null>(null);
  const locationMarker = useRef<L.CircleMarker | null>(null);
  const circle = useRef<L.Circle | null>(null);
  const pick = useRef(onPick);
  pick.current = onPick;
  useEffect(() => {
    if (!container.current) return;
    const instance = L.map(container.current, {
      zoomControl: false,
      scrollWheelZoom: false,
    }).setView([13.084803, 80.21596], 14);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19,
    }).addTo(instance);
    L.control.zoom({ position: "bottomright" }).addTo(instance);
    instance.on("click", (event: L.LeafletMouseEvent) =>
      pick.current({ lat: event.latlng.lat, lng: event.latlng.lng }),
    );
    map.current = instance;
    const observer = new ResizeObserver(() => instance.invalidateSize());
    observer.observe(container.current);
    return () => {
      observer.disconnect();
      instance.remove();
      map.current = null;
      destinationMarker.current = null;
      locationMarker.current = null;
      circle.current = null;
    };
  }, []);
  useEffect(() => {
    const instance = map.current;
    if (!instance) return;
    if (destinationMarker.current) destinationMarker.current.remove();
    if (circle.current) circle.current.remove();
    if (destination) {
      const point: L.LatLngExpression = [destination.lat, destination.lng];
      const icon = L.divIcon({
        className: "destination-pin",
        html: "<span></span>",
        iconSize: [28, 36],
        iconAnchor: [14, 36],
      });
      const name = document.createElement("span");
      name.textContent = destination.name;
      destinationMarker.current = L.marker(point, { icon })
        .addTo(instance)
        .bindTooltip(name, {
          permanent: true,
          direction: "top",
          offset: [0, -34],
          className: "stop-tooltip",
        });
      circle.current = L.circle(point, {
        radius,
        className: "alert-map-circle",
        color: "var(--primary)",
        fillColor: "var(--primary)",
        fillOpacity: 0.06,
        weight: 1,
        dashArray: "4 5",
      }).addTo(instance);
      if (position)
        instance.fitBounds(L.latLngBounds(point, [position.lat, position.lng]), {
          padding: [60, 60],
          maxZoom: 15,
        });
      else instance.setView(point, 14);
    }
  }, [destination, radius]);
  useEffect(() => {
    const instance = map.current;
    if (!instance) return;
    if (!position) {
      locationMarker.current?.remove();
      locationMarker.current = null;
      return;
    }
    const point: L.LatLngExpression = [position.lat, position.lng];
    if (locationMarker.current) locationMarker.current.setLatLng(point);
    else {
      locationMarker.current = L.circleMarker(point, {
        radius: 8,
        className: "user-map-marker",
        color: "var(--card)",
        fillColor: "var(--location)",
        fillOpacity: 1,
        weight: 3,
      })
        .addTo(instance)
        .bindTooltip("Your location");
      if (destination)
        instance.fitBounds(L.latLngBounds([destination.lat, destination.lng], point), {
          padding: [55, 55],
          maxZoom: 15,
        });
      else instance.panTo(point);
    }
  }, [position, destination]);
  return (
    <div
      ref={container}
      className="stop-map"
      aria-label="Interactive map of your destination and current location"
    />
  );
}
