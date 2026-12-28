"use client";
import { useState, useRef, useEffect } from "react";
import { PharmacyLinks } from "./PharmacyLinks";
import Link from "next/link";
import type { places, listings } from "@/services/external";
import { api, useData } from "./api";
import { DemoStock } from "./DemoStock";
import { ScanPack } from "./ScanPack";
type Shops = Awaited<ReturnType<typeof places>>;
type Links = Awaited<ReturnType<typeof listings>>;
export function Nearby({ q }: { q: string }) {
  const [gps, setGps] = useState<{
    area: string;
    shops: Shops;
    info: string;
  } | null>(null);
  const [term, setTerm] = useState("");
  const [medicine, setMedicine] = useState("");
  const [links, setLinks] = useState<Links>([]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const directory = useData<{
    count: number;
    items: [string, string, string][];
  }>(medicine ? "india/products?q=" + encodeURIComponent(medicine) : "");
  const seq = useRef(0);

  const [manual, setManual] = useState<{
    area: string;
    shops: Shops;
    info: string;
  } | null>(null);
  async function find(area: string) {
    const id = ++seq.current;
    setGps(null);
    setManual({ area, shops: [], info: "Searching the pharmacy directory…" });
    try {
      const shops: Shops = await api(
        "pharmacies/nearby?q=" + encodeURIComponent(area),
      );
      if (id === seq.current)
        setManual({
          area,
          shops,
          info: shops.length ? "" : "No pharmacies found. Try a nearby PIN.",
        });
    } catch {
      if (id === seq.current)
        setManual({
          area,
          shops: [],
          info: "Pharmacy search is unavailable. Please try again.",
        });
    }
  }
  useEffect(() => {
    const timer = setTimeout(() => {
      if (q) void find(q);
      else {
        seq.current++;
        setGps(null);
        setManual(null);
      }
    }, 0);
    return () => clearTimeout(timer);
  }, [q]);
  function locate() {
    const id = ++seq.current;
    const update = (info: string, shops: Shops = []) => {
      if (id === seq.current) setGps({ area: q, shops, info });
    };
    const denied = () =>
      update("Location unavailable. Search by city or PIN above.");
    if (!navigator.geolocation) return denied();
    update("Locating…");
    navigator.geolocation.getCurrentPosition(
      async ({ coords: { latitude, longitude } }) => {
        if (id !== seq.current) return;
        update("Searching within 5 km…");
        try {
          const shops: Shops = await api("pharmacies/nearby", "POST", {
            latitude,
            longitude,
          });
          update(shops.length ? "" : "No pharmacies found within 5 km.", shops);
        } catch {
          update("Nearby search is unavailable. Search by city or PIN.");
        }
      },
      denied,
      { timeout: 12000 },
    );
  }
  const result = gps ?? manual;

  async function lookup() {
    const name = term.trim();
    if (!name) return;
    setBusy(true);
    setMedicine(name);
    setLinks([]);
    setMessage("Checking online listings…");
    try {
      const items: Links = await api(
        "availability?q=" + encodeURIComponent(name),
      );
      setLinks(items);
      setMessage(
        items.length
          ? "Online listings · stock unconfirmed"
          : "No online listings found. Check the Indian directory below.",
      );
    } catch {
      setMessage(
        "Online listings unavailable. Use the Indian directory or call a pharmacy.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="nearby">
      <h2>Local pharmacies</h2>
      <p>
        Find up to 20 pharmacies within 5 km of your location or an approximate
        city or PIN centre. MedLife searches its own directory without sharing
        your location with a map provider.
      </p>
      <p>
        <small>
          <a
            href="https://www.openstreetmap.org/copyright"
            target="_blank"
            rel="noreferrer"
          >
            © OpenStreetMap contributors
          </a>{" "}
          · Jan Aushadhi directory ·{" "}
          <a href="https://www.geonames.org/" target="_blank" rel="noreferrer">
            GeoNames
          </a>
        </small>
      </p>
      <div className="row">
        <button onClick={locate}>Use my location</button>
      </div>
      <p role="status">{result?.info}</p>
      {!!result?.shops.length && (
        <>
          <h3>
            {result.shops.length}{" "}
            {result.shops.length === 1 ? "pharmacy" : "pharmacies"}{" "}
            {gps ? "near you" : "near " + result.area}
          </h3>
          <p>Call ahead to confirm stock and opening hours.</p>
          <div className="gridset directoryCards">
            {result.shops.map((s, i) => (
              <article key={i}>
                <h3>{s.displayName.text}</h3>
                <small>
                  {s.source}
                  {s.updated && " · " + s.updated}
                </small>
                {s.formattedAddress && <p>{s.formattedAddress}</p>}
                {s.distanceKm && (
                  <small>
                    {s.distanceKm} km ·{" "}
                    {gps ? "straight line" : "from estimated centre"}
                  </small>
                )}
                <div className="row">
                  {s.nationalPhoneNumber && (
                    <a
                      href={
                        "tel:" + s.nationalPhoneNumber.replace(/[^+0-9]/g, "")
                      }
                    >
                      Call {s.nationalPhoneNumber}
                    </a>
                  )}
                  {s.mapUri && (
                    <a
                      href={s.mapUri}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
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
          </div>
        </>
      )}
      <section className="stock">
        <h3>Check a medicine</h3>
        {!busy && (
          <ScanPack
            choose={(v) => {
              setTerm(v);
              setMedicine("");
              setLinks([]);
              setMessage("");
            }}
          />
        )}
        <form
          className="row"
          onSubmit={(e) => {
            e.preventDefault();
            void lookup();
          }}
        >
          <input
            required
            disabled={busy}
            value={term}
            maxLength={120}
            aria-label="Medicine name"
            placeholder="e.g. Dolo 650"
            onChange={(e) => {
              setTerm(e.target.value);
              setMedicine("");
              setLinks([]);
              setMessage("");
            }}
          />
          <button disabled={busy || !term.trim()}>Find listings</button>
        </form>
        <small>
          Only submit the medicine name. Serper searches Indian pharmacy
          websites. Call the shop to confirm local stock.
        </small>
        {medicine && (
          <p>
            Ask the pharmacy whether it has <strong>{medicine}</strong> in the
            exact strength and form on your pack.
          </p>
        )}
      </section>
      <DemoStock key={medicine} query={medicine} />
      {medicine && (
        <section>
          <h3>Indian medicine matches</h3>
          {directory.status}
          {directory.data?.items.slice(0, 3).map(([name, , maker], i) => (
            <p key={i}>
              <strong>{name}</strong> · {maker}
            </p>
          ))}
          {directory.data?.count === 0 && (
            <p>No directory match. Try the brand name alone.</p>
          )}
          <small>Unreviewed directory. Check the pack with a pharmacist.</small>
          <div role="status">{message}</div>
          {medicine && (
            <p>
              <Link href={"/medicines?q=" + encodeURIComponent(medicine)}>
                Find {medicine} in the Indian medicine directory →
              </Link>
            </p>
          )}
          {!busy && <PharmacyLinks name={medicine} />}
          {links.map((x) => (
            <p key={x.link}>
              <a target="_blank" rel="noreferrer" href={x.link}>
                {x.title} ↗
              </a>
            </p>
          ))}
        </section>
      )}
    </section>
  );
}
