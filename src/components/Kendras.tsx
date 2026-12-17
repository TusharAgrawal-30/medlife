"use client";
import { useState } from "react";
import Link from "next/link";
import { useLanguage } from "@/context/LanguageContext";

type Store = {
  id: string;
  address: string;
  state: string;
  district: string;
  pin: string;
  lat: number | null;
  lon: number | null;
  km?: number;
};
let pending: Promise<Store[]> | undefined;
function directory() {
  return (pending ??= fetch("/kendras.json")
    .then((r) => {
      if (!r.ok) throw Error();
      return r.json() as Promise<Store[]>;
    })
    .catch((e) => {
      pending = undefined;
      throw e;
    }));
}
function distance(a: number, b: number, x: number, y: number) {
  const rad = Math.PI / 180;
  const h =
    Math.sin(((x - a) * rad) / 2) ** 2 +
    Math.cos(a * rad) * Math.cos(x * rad) * Math.sin(((y - b) * rad) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(Math.min(1, h)));
}
export function Kendras({ initial = "" }: { initial?: string }) {
  const { lang } = useLanguage();
  const [rows, setRows] = useState<Store[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [count, setCount] = useState(6);
  const [title, near, find] = {
    en: ["Jan Aushadhi Kendra", "Find Kendras near me", "Search Kendras"],
    hi: ["जन औषधि केंद्र", "आसपास के केंद्र खोजें", "केंद्र खोजें"],
    kn: ["ಜನ ಔಷಧಿ ಕೇಂದ್ರ", "ಹತ್ತಿರದ ಕೇಂದ್ರಗಳನ್ನು ಹುಡುಕಿ", "ಕೇಂದ್ರ ಹುಡುಕಿ"],
  }[lang];
  async function search(term?: string) {
    setBusy(true);
    setRows([]);
    setCount(6);
    try {
      let matches: Store[];
      if (term !== undefined) {
        const q = term.trim().toLowerCase();
        if (q.length < 2) {
          setMessage("Enter a city, district or PIN.");
          return;
        }
        setMessage("Searching…");
        matches = (await directory()).filter((s) =>
          [s.pin, s.district, s.address, s.state, s.id].some((v) =>
            v?.toLowerCase().includes(q),
          ),
        );
      } else {
        setMessage("Waiting for location permission…");
        if (!navigator.geolocation) {
          setMessage("Location unavailable. Search by city or PIN.");
          return;
        }
        const pos = await new Promise<GeolocationPosition>((resolve, reject) =>
          navigator.geolocation.getCurrentPosition(resolve, reject, {
            timeout: 12000,
          }),
        );
        const { latitude, longitude } = pos.coords;
        setMessage("Finding nearby Kendras…");
        matches = (await directory())
          .flatMap((s) =>
            s.lat && s.lon
              ? [{ ...s, km: distance(latitude, longitude, s.lat, s.lon) }]
              : [],
          )
          .filter((s) => s.km <= 100)
          .sort((a, b) => a.km - b.km);
      }
      setRows(matches);
      setMessage(
        matches.length
          ? matches.length +
              " Kendras" +
              (term ? "" : " within 100 km · straight-line distance")
          : term
            ? "No matches. Try a district or the official locator."
            : "No mapped Kendras within 100 km. Try a PIN or the official locator.",
      );
    } catch (e) {
      setMessage(
        e && typeof e === "object" && "code" in e
          ? "Location unavailable. Search by city or PIN instead."
          : "Directory unavailable. Use the PMBI locator below.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="kendra" id="kendras">
      <h2>{title}</h2>
      <p>
        Pradhan Mantri Bhartiya Janaushadhi Pariyojana (PMBJP) provides
        affordable generic medicines through dedicated outlets.{" "}
        <Link href="/schemes/in-pmbjp">Scheme details →</Link>
      </p>
      <form
        className="row"
        onSubmit={(e) => {
          e.preventDefault();
          void search(String(new FormData(e.currentTarget).get("area")));
        }}
      >
        <input
          aria-label="Kendra city, district or PIN"
          placeholder="City, district or PIN"
          name="area"
          defaultValue={initial}
          maxLength={80}
        />
        <button disabled={busy}>{find}</button>
        <button type="button" disabled={busy} onClick={() => search()}>
          {near}
        </button>
      </form>
      <small>
        Your location stays on this device. Confirm opening hours and stock
        before travelling.
      </small>
      <p role="status">{message}</p>
      <div className="gridset directoryCards">
        {rows.slice(0, count).map((s) => (
          <article key={s.id}>
            <small>
              {s.id}
              {s.km !== undefined ? " · " + s.km.toFixed(1) + " km" : ""}
            </small>
            <h3>
              {s.district}, {s.state}
            </h3>
            <p>
              {s.address} · {s.pin}
            </p>
            <a
              href={
                "https://www.google.com/maps/dir/?api=1&destination=" +
                encodeURIComponent(
                  s.lat && s.lon
                    ? s.lat + "," + s.lon
                    : "Jan Aushadhi Kendra " + s.address + " " + s.pin,
                )
              }
            >
              Directions ↗
            </a>
          </article>
        ))}
      </div>
      {rows.length > count && (
        <button onClick={() => setCount(count + 6)}>Show more Kendras</button>
      )}
      <p>
        <a href="https://www.janaushadhi.gov.in/locate-kendra">
          Official PMBI locator ↗
        </a>{" "}
        · <a href="tel:18001808080">1800 180 8080</a> ·{" "}
        <a href="https://github.com/kunal7236/kendra-data-engine">
          Community directory ↗
        </a>
      </p>
    </section>
  );
}
