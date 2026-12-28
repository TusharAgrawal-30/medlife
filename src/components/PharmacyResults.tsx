"use client";
import { useState, useRef, useEffect } from "react";
import type { places } from "@/services/nearby";
import type { Map as LeafletMap } from "leaflet";
import "leaflet/dist/leaflet.css";
import "leaflet.markercluster/dist/MarkerCluster.css";
import "./pharmacy-map.css";
type Shops = Awaited<ReturnType<typeof places>>;
type Point = [number, number];
type Props = { shop: Shops[number]; origin?: Point };

function route([lat, lon]: Point, shop: Props["shop"]) {
  const url = new URL("https://www.openstreetmap.org/directions");
  url.searchParams.set("engine", "fossgis_osrm_car");
  url.searchParams.set(
    "route",
    lat.toFixed(5) + "," + lon.toFixed(5) + ";" + shop.lat + "," + shop.lon,
  );
  return url.href;
}
function Directions({ shop, origin }: Props) {
  const [status, setStatus] = useState("");
  const active = useRef(true);
  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
    };
  }, []);
  if (origin)
    return (
      <a
        className="routeLink"
        href={route(origin, shop)}
        target="_blank"
        rel="noreferrer"
      >
        Directions ↗
      </a>
    );
  function locate() {
    const denied = () =>
      setStatus(
        "Allow location access or open the map to enter a start point.",
      );
    if (!navigator.geolocation) return denied();
    setStatus("Locating…");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (active.current)
          window.location.assign(
            route([coords.latitude, coords.longitude], shop),
          );
      },
      denied,
      { timeout: 12000 },
    );
  }
  return (
    <>
      <button disabled={status === "Locating…"} onClick={locate}>
        Directions ↗
      </button>
      {status && <small role="status">{status}</small>}
    </>
  );
}
export function PharmacyResults({
  shops,
  origin,
}: {
  shops: Shops;
  origin?: Point;
}) {
  const [limit, setLimit] = useState(20);
  const [selected, select] = useState(0);
  const [warning, warn] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const controls = useRef<{
    focus: (index: number) => void;
    reset: () => void;
  } | null>(null);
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
        marker.on("click", () => select(i));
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
      controls.current = {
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
      observer = new ResizeObserver(() => view.invalidateSize());
      observer.observe(root.current);
    }
    mount().catch(() => {
      if (!disposed) warn("Map unavailable. Use the pharmacy list below.");
    });
    return () => {
      disposed = true;
      controls.current = null;
      observer?.disconnect();
      map?.remove();
    };
  }, [shops, origin]);
  function focusPin(i: number) {
    select(i);
    controls.current?.focus(i);
    root.current?.scrollIntoView({ block: "center" });
  }
  const current = shops[selected];
  return (
    <>
      <div className="pharmacyMap">
        <div className="mapToolbar">
          <small>
            {origin && (
              <>
                <i /> Your location ·{" "}
              </>
            )}
            Select a numbered pin or zoom into a group
          </small>
          <button onClick={() => controls.current?.reset()}>Fit all</button>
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
              {current.distanceKm} km ·{" "}
              {current.formattedAddress || current.source}
            </small>
          </div>
          <Directions shop={current} origin={origin} />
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
                  <Directions shop={s} origin={origin} />
                </>
              )}
              {s.mapUri && (
                <a href={s.mapUri} target="_blank" rel="noopener noreferrer">
                  View on map ↗
                </a>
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
