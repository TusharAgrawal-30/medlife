"use client";
import { useCopy } from "@/context/LanguageContext";

import { useState, useRef, useEffect, useMemo } from "react";
import type { places } from "@/services/nearby";
import type { Map as LeafletMap } from "leaflet";
import "leaflet/dist/leaflet.css";
import "leaflet.markercluster/dist/MarkerCluster.css";
import "./pharmacy-map.css";
type Shops = Awaited<ReturnType<typeof places>>;
import {
  modes,
  getRoute,
  type Mode,
  type Route,
  type Point,
} from "./drivingRoute";

function distanceLabel(shop: Shops[number]) {
  return shop.distanceMeters < 1000
    ? shop.distanceMeters + " m"
    : shop.distanceKm + " km";
}

export function PharmacyResults({
  shops,
  origin,
}: {
  shops: Shops;
  origin?: Point;
}) {
  const trText = useCopy();
  const [filter, setFilter] = useState("All");
  const local = useMemo(() => shops.filter((s) => !s.isKendra), [shops]);
  const kendras = useMemo(() => shops.filter((s) => s.isKendra), [shops]);
  const groups = {
    All: shops,
    "Local pharmacies": local,
    "Jan Aushadhi": kendras,
  };
  const [radius, setRadius] = useState(5000);
  const group =
    filter === "All" ? shops : filter === "Local pharmacies" ? local : kendras;
  const nearby = useMemo(
    () => group.filter((s) => s.distanceMeters <= radius),
    [group, radius],
  );
  return (
    <>
      <div className="shopFilters" role="group" aria-label="Pharmacy type">
        {Object.entries(groups).map(([name, rows]) => (
          <button
            key={name}
            disabled={!rows.length}
            aria-pressed={filter === name}
            onClick={() => {
              setFilter(name);
              setRadius(5000);
            }}
          >
            {trText(name)} ({rows.length})
          </button>
        ))}
      </div>
      <div
        className="shopFilters"
        role="group"
        aria-label="Straight-line distance"
      >
        {[500, 1000, 2000, 5000].map((m) => {
          const count = group.filter((s) => s.distanceMeters <= m).length;
          return (
            <button
              key={m}
              disabled={!count}
              aria-pressed={radius === m}
              onClick={() => setRadius(m)}
            >
              {trText("Within")} {m === 500 ? "500 m" : m / 1000 + " km"} (
              {count})
            </button>
          );
        })}
      </div>
      <small>
        {trText(
          "Nearest first by straight-line distance. Select Directions for the walking route and time.",
        )}
      </small>
      {nearby.length > 0 && (
        <ResultsMap key={filter + radius} shops={nearby} origin={origin} />
      )}
    </>
  );
}
function ResultsMap({ shops, origin }: { shops: Shops; origin?: Point }) {
  const trText = useCopy();
  const [ready, setReady] = useState(false);
  const [limit, setLimit] = useState(20);
  const [selected, select] = useState(0);
  const [warning, warn] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const [routes, setRoutes] = useState<Partial<Record<Mode, Route | null>>>({});
  const [mode, setMode] = useState<Mode>("Driving");
  const route = routes[mode];
  const startPoint = useRef<Point | null>(null);
  const [comparing, setComparing] = useState(false);
  function choose(name: Mode) {
    const trip = routes[name];
    if (!trip || !startPoint.current) return;
    setMode(name);
    controls.current?.draw(startPoint.current, selected, trip);
  }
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
    setRoutes({});
    setComparing(false);
    startPoint.current = null;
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
      startPoint.current = start;
      setStatus("");
      setComparing(true);
      let found = false;
      await Promise.all(
        modes.map(async (name) => {
          try {
            const trip = await getRoute(name, start, shops[i], signal);
            if (signal.aborted) return;
            setRoutes((prev) => ({ ...prev, [name]: trip }));
            if (!found) {
              found = true;
              setMode(name);
              controls.current?.draw(start, i, trip);
            }
          } catch {
            if (!signal.aborted)
              setRoutes((prev) => ({ ...prev, [name]: null }));
          }
        }),
      );
      if (!signal.aborted && !found) {
        setComparing(false);
        setStatus("No routes available. Try again or choose another pharmacy.");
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
            className: s.isKendra ? "shopPin kendraPin" : "shopPin",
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
          layers.clearLayers();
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
                <i /> {trText("Your location ·")}{" "}
              </>
            )}
            {route
              ? trText(mode) + " " + trText("route")
              : trText("Select a numbered pin or zoom into a group")}
          </small>
          <button onClick={reset}>
            {comparing ? trText("Clear route") : trText("Fit all")}
          </button>
        </div>
        <div
          ref={root}
          className="mapSurface"
          role="region"
          aria-label="Nearby pharmacy map"
        />
        {warning && <p role="status">{trText(warning)}</p>}
        <div className="mapChoice" aria-live="polite" key={selected}>
          <div>
            <strong>
              {selected + 1}. {current.displayName.text}
            </strong>
            <br />
            <small>
              {!route &&
                distanceLabel(current) +
                  " " +
                  (origin
                    ? trText("straight line")
                    : trText("from estimated centre")) +
                  " · "}
              {current.formattedAddress || current.source}
            </small>
          </div>
          {!comparing && (
            <button disabled={!ready} onClick={() => directions(selected)}>
              {trText("Directions")}
            </button>
          )}
          {status && <small role="status">{trText(status)}</small>}
          {comparing && (
            <section className="routeSummary">
              <div className="routeModes" role="group" aria-label="Travel mode">
                {modes.map((name) => {
                  const trip = routes[name];
                  return (
                    <button
                      key={name}
                      disabled={!trip}
                      aria-pressed={!!trip && mode === name}
                      onClick={() => choose(name)}
                    >
                      {trText(name)}
                      <strong>
                        {trip
                          ? trip.time
                          : trip === null
                            ? trText("Unavailable")
                            : trText("Finding…")}
                      </strong>
                      {trip?.distance}
                    </button>
                  );
                })}
              </div>
              <small>
                {trText(
                  "Estimated times exclude live traffic. Routes by OSRM / FOSSGIS.",
                )}
              </small>
              {route && (
                <details key={mode}>
                  <summary>
                    {trText(mode)} {trText("directions")}
                  </summary>
                  <ol>
                    {route.steps.map((step, i) => (
                      <li key={i}>
                        {step.label
                          .split(" · ")
                          .map((part, index) =>
                            index
                              ? part
                              : /^Take exit \d+$/.test(part)
                                ? trText("Take exit") + part.slice(9)
                                : trText(part),
                          )
                          .join(" · ")}{" "}
                        <b>{step.length}</b>
                      </li>
                    ))}
                  </ol>
                </details>
              )}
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
                {distanceLabel(s)} ·{" "}
                {origin
                  ? trText("straight line")
                  : trText("from estimated centre")}
              </small>
            )}
            <div className="row">
              {s.nationalPhoneNumber && (
                <a
                  href={"tel:" + s.nationalPhoneNumber.replace(/[^+0-9]/g, "")}
                >
                  {trText("Call")} {s.nationalPhoneNumber}
                </a>
              )}
              {Number.isFinite(s.lat) && (
                <>
                  <button onClick={() => focusPin(i)}>
                    {trText("Show pin")}
                  </button>
                  <button disabled={!ready} onClick={() => directions(i)}>
                    {trText("Directions")}
                  </button>
                </>
              )}
            </div>
            {s.regularOpeningHours?.weekdayDescriptions?.length ? (
              <details>
                <summary>{trText("Opening hours")}</summary>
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
          {trText("Show more pharmacies (")}
          {shops.length - limit} {trText("remaining)")}
        </button>
      )}
    </>
  );
}
