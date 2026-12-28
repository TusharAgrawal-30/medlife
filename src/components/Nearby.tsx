"use client";
import { useState, useRef, useEffect } from "react";
import { useLanguage } from "@/context/LanguageContext";
import { PharmacyLinks } from "./PharmacyLinks";

import type { places } from "@/services/nearby";

import { api, useData } from "./api";

import { PharmacyResults } from "./PharmacyResults";
import { ScanPack } from "./ScanPack";
type Shops = Awaited<ReturnType<typeof places>>;

export function Nearby({ q }: { q: string }) {
  const { lang } = useLanguage();
  const locateLabel = {
    en: "Use my location",
    hi: "मेरी लोकेशन इस्तेमाल करें",
    kn: "ನನ್ನ ಸ್ಥಳ ಬಳಸಿ",
  }[lang];
  const locationError = {
    en: "Location unavailable. Search by city or PIN above.",
    hi: "स्थान उपलब्ध नहीं है। इसके बजाय शहर या पिन कोड खोजें।",
    kn: "ಸ್ಥಳ ಲಭ್ಯವಿಲ್ಲ. ಬದಲಾಗಿ ನಗರ ಅಥವಾ ಪಿನ್ ಕೋಡ್ ಹುಡುಕಿ.",
  }[lang];
  const [gps, setGps] = useState<{
    origin?: [number, number];
    area: string;
    shops: Shops;
    info: string;
  } | null>(null);
  const [term, setTerm] = useState("");
  const [medicine, setMedicine] = useState("");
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
    const update = (
      info: string,
      shops: Shops = [],
      origin?: [number, number],
    ) => {
      if (id === seq.current) setGps({ area: q, shops, info, origin });
    };
    const denied = () => update(locationError);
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
          update(
            shops.length ? "" : "No pharmacies found within 5 km.",
            shops,
            [latitude, longitude],
          );
        } catch {
          update("Nearby search is unavailable. Search by city or PIN.");
        }
      },
      denied,
      { timeout: 12000, enableHighAccuracy: true },
    );
  }
  const result = gps ?? manual;

  return (
    <section className="nearby">
      <h2>Local pharmacies</h2>
      <p>
        Find pharmacies within 5 km of your location or an approximate city or
        PIN centre. Serper receives the search centre rounded to three decimal
        places. OpenStreetMap loads the visible map area. Choosing directions
        shares your starting point and destination with the FOSSGIS routing
        service.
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
        <button onClick={locate}>{locateLabel}</button>
      </div>
      <p role="status">{result?.info}</p>
      {!!result?.shops.length && (
        <>
          <h3>
            {result.shops.length}{" "}
            {result.shops.length === 1 ? "pharmacy" : "pharmacies"}{" "}
            {gps ? "near you" : "near " + result.area}
          </h3>
          <p>
            Green pins show local shops and purple pins show Jan Aushadhi
            Kendras. Call ahead to confirm stock and hours.
          </p>
          <PharmacyResults shops={result.shops} origin={gps?.origin} />
        </>
      )}
      <section className="stock">
        <h3>Check a medicine</h3>
        <ScanPack
          choose={(v) => {
            setTerm(v);
            setMedicine("");
          }}
        />
        <form
          className="row"
          onSubmit={(e) => {
            e.preventDefault();
            setMedicine(term.trim());
          }}
        >
          <input
            required

            value={term}
            maxLength={120}
            aria-label="Medicine name"
            placeholder="e.g. Dolo 650"
            onChange={(e) => {
              setTerm(e.target.value);
              setMedicine("");
            }}
          />
          <button disabled={!term.trim()}>Find listings</button>
        </form>
        <small>
          Only submit the medicine name. Serper searches Indian pharmacy
          websites. Call the shop to confirm local stock.
        </small>
      </section>
      {medicine &&
        (directory.status ??
          (directory.data?.count ? (
            <PharmacyLinks key={medicine} name={medicine} />
          ) : (
            <p role="status">
              No matching medicine found for “{medicine}”. Check the name and
              strength.
            </p>
          )))}
    </section>
  );
}
