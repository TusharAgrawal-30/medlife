"use client";
import { useState, useRef, useEffect } from "react";
import type { places } from "@/services/nearby";
import type { Map as LeafletMap } from "leaflet";
import "leaflet/dist/leaflet.css";
import "leaflet.markercluster/dist/MarkerCluster.css";
import "./pharmacy-map.css";
type Shops = Awaited<ReturnType<typeof places>>;
import { drivingRoute, type Route, type Point } from "./drivingRoute";

export function PharmacyResults({
  shops,
  origin,
}: {
  shops: Shops;
  origin?: Point;
}) {
  const [ready, setReady] = useState(false);
  const [limit, setLimit] = useState(20);
  const [selected, select] = useState(0);
  const [warning, warn] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const [route, setRoute] = useState<Route | null>(null);
  const [status, setStatus] = useState("");
  const request = useRef<AbortController | null>(null);
  const controls = useRef<{
    clear: () => void;
    draw: (start: Point, index: number, trip: Route) => void;
    focus: (index: number) => void;
    reset: () => void;
  } | null>(null);
  function clearRoute() {
    request.current?.abort();
    setStatus("");
    setRoute(null);
    controls.current?.clear();
  }
  function directions(i: number) {
    if (!controls.current) return;
    clearRoute();
    select(i);
    root.current?.scrollIntoView({ block: "center" });
    const { signal } = (request.current = new AbortController());
    async function show(start: Point) {
      if (signal.aborted) return;
      setStatus("Finding a driving route…");
      try {
        const trip = await drivingRoute(start, shops[i], signal);
        if (signal.aborted) return;
        controls.current?.draw(start, i, trip);
        setRoute(trip);
        setStatus("");
      } catch {
        if (!signal.aborted)
          setStatus(
            "No driving route available. Try again or select another pharmacy.",
          );
      }
    }
    if (origin) return void show(origin);
    const denied = () => {
      if (!signal.aborted)
        setStatus(
          "Allow location access to get directions from your position.",
        );
    };
    if (!navigator.geolocation) return denied();
    setStatus("Locating…");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => void show([coords.latitude, coords.longitude]),
      denied,
      { timeout: 12000 },
    );
  }
  useEffect(() => {
    let disposed = false;
    let map: LeafletMap | undefined;
    let observer: ResizeObserver | undefined;
    async function mount() {
      const L = (await import("leaflet")).default;
      await import("leaflet.markercluster");
      if (disposed || !root.current) return;
      const view = (map = L.map(root.current, {
        maxZoom: 19,
        scrollWheelZoom: false,
      }));
      const group = L.markerClusterGroup({
        maxClusterRadius: 38,
        showCoverageOnHover: false,
        iconCreateFunction: (cluster) =>
          L.divIcon({
            className: "shopCluster",
            html: String(cluster.getChildCount()),
            iconSize: [38, 38],
          }),
      });
      const markers = shops.map((s, i) => {
        const marker = L.marker([s.lat, s.lon], {
          title: s.displayName.text,
          alt: s.displayName.text,
          icon: L.divIcon({
            className: "shopPin",
            html: "<span>" + (i + 1) + "</span>",
            iconSize: [34, 34],
            iconAnchor: [17, 34],
          }),
        });
        const label = document.createElement("strong");
        label.textContent = s.displayName.text;
        marker.bindPopup(label, {
          offset: [0, -30],
          maxWidth: 210,
          closeButton: false,
        });
        marker.on("click", () => {
          clearRoute();
          select(i);
        });
        return marker;
      });
      group.addLayers(markers).addTo(view);
      const bounds = L.latLngBounds(markers.map((m) => m.getLatLng()));
      if (origin) {
        bounds.extend(origin);
        L.marker(origin, {
          title: "Your location",
          icon: L.divIcon({ className: "locationDot", iconSize: [20, 20] }),
        })
          .bindTooltip("Your location")
          .addTo(view);
      }
      const reset = () =>
        view.fitBounds(bounds, {
          padding: [26, 26],
          maxZoom: 16,
          animate: false,
        });
      reset();
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        referrerPolicy: "origin",
        attribution:
          '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      })
        .on("tileerror", () => {
          if (!disposed)
            warn(
              "Some map tiles could not load. You can still use the pharmacy list.",
            );
        })
        .addTo(view);
      const layers = L.layerGroup().addTo(view);
      controls.current = {
        clear() {
          layers.clearLayers();
          if (!view.hasLayer(group)) group.addTo(view);
        },
        draw(start, i, trip) {
          view.closePopup();
          group.remove();
          const end = markers[i].getLatLng();
          if (!origin)
            L.marker(start, {
              title: "Your location",
              icon: L.divIcon({ className: "locationDot", iconSize: [20, 20] }),
            }).addTo(layers);
          L.marker(end, {
            title: shops[i].displayName.text,
            icon: markers[i].getIcon(),
          }).addTo(layers);
          L.polyline(trip.path, {
            color: "#fff",
            weight: 10,
            interactive: false,
          }).addTo(layers);
          const road = L.polyline(trip.path, {
            className: "drivingLine",
            color: "#1555cf",
            weight: 6,
            interactive: false,
          }).addTo(layers);
          view.fitBounds(road.getBounds().extend(start).extend(end), {
            padding: [42, 48],
            maxZoom: 18,
            animate: false,
          });
        },
        reset,
        focus(i) {
          group.zoomToShowLayer(markers[i], () => {
            if (!disposed) {
              view.panTo(markers[i].getLatLng());
              markers[i].openPopup();
            }
          });
        },
      };
      setReady(true);
      observer = new ResizeObserver(() => view.invalidateSize());
      observer.observe(root.current);
    }
    mount().catch(() => {
      if (!disposed) warn("Map unavailable. Use the pharmacy list below.");
    });
    return () => {
      request.current?.abort();
      disposed = true;
      controls.current = null;
      observer?.disconnect();
      map?.remove();
    };
  }, [shops, origin]);
  function focusPin(i: number) {
    clearRoute();
    select(i);
    controls.current?.focus(i);
    root.current?.scrollIntoView({ block: "center" });
  }
  const current = shops[selected];
  function reset() {
    clearRoute();
    controls.current?.reset();
  }

  return (
    <>
      <div className="pharmacyMap">
        <div className="mapToolbar">
          <small>
            {(origin || route) && (
              <>
                <i /> Your location ·{" "}
              </>
            )}
            {route
              ? "Driving route"
              : "Select a numbered pin or zoom into a group"}
          </small>
          <button onClick={reset}>{route ? "Clear route" : "Fit all"}</button>
        </div>
        <div
          ref={root}
          className="mapSurface"
          role="region"
          aria-label="Nearby pharmacy map"
        />
        {warning && <p role="status">{warning}</p>}
        <div className="mapChoice" aria-live="polite" key={selected}>
          <div>
            <strong>
              {selected + 1}. {current.displayName.text}
            </strong>
            <br />
            <small>
              {!route &&
                current.distanceKm +
                  " km " +
                  (origin ? "straight line" : "from estimated centre") +
                  " · "}
              {current.formattedAddress || current.source}
            </small>
          </div>
          {!route && (
            <button disabled={!ready} onClick={() => directions(selected)}>
              Directions
            </button>
          )}
          {status && <small role="status">{status}</small>}
          {route && (
            <section className="routeSummary">
              <strong>
                {route.distance} by road · {route.time} estimated
              </strong>
              <small>
                Driving time excludes live traffic. Route by OSRM / FOSSGIS.
              </small>
              <details>
                <summary>Driving directions</summary>
                <ol>
                  {route.steps.map((step, i) => (
                    <li key={i}>
                      {step.label} <b>{step.length}</b>
                    </li>
                  ))}
                </ol>
              </details>
            </section>
          )}
        </div>
      </div>
      <div className="gridset directoryCards">
        {shops.slice(0, limit).map((s, i) => (
          <article key={i}>
            <h3>
              {i + 1}. {s.displayName.text}
            </h3>
            <small>
              {s.source}
              {s.updated && " · " + s.updated}
            </small>
            {s.formattedAddress && <p>{s.formattedAddress}</p>}
            {s.distanceKm && (
              <small>
                {s.distanceKm} km ·{" "}
                {origin ? "straight line" : "from estimated centre"}
              </small>
            )}
            <div className="row">
              {s.nationalPhoneNumber && (
                <a
                  href={"tel:" + s.nationalPhoneNumber.replace(/[^+0-9]/g, "")}
                >
                  Call {s.nationalPhoneNumber}
                </a>
              )}
              {Number.isFinite(s.lat) && (
                <>
                  <button onClick={() => focusPin(i)}>Show pin</button>
                  <button disabled={!ready} onClick={() => directions(i)}>
                    Directions
                  </button>
                </>
              )}
            </div>
            {s.regularOpeningHours?.weekdayDescriptions?.length ? (
              <details>
                <summary>Opening hours</summary>
                {s.regularOpeningHours.weekdayDescriptions.map((d) => (
                  <p key={d}>{d}</p>
                ))}
              </details>
            ) : null}
          </article>
        ))}
      </div>{" "}
      {limit < shops.length && (
        <button onClick={() => setLimit(limit + 20)}>
          Show more pharmacies ({shops.length - limit} remaining)
        </button>
      )}
    </>
  );
}
