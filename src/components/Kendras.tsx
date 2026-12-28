"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useLanguage } from "@/context/LanguageContext";

const kendraCopy = {
  en: {
    invalid: "Enter a city, district or PIN.",
    searching: "Searching…",
    permission: "Waiting for location permission…",
    location: "Location unavailable. Search by city or PIN.",
    finding: "Finding nearby Kendras…",
    noMatch: "No matches. Try a district or the official locator.",
    noNear:
      "No mapped Kendras within 100 km. Try a PIN or the official locator.",
    denied: "Location unavailable. Search by city or PIN instead.",
    error: "Directory unavailable. Use the PMBI locator below.",
    area: "City, district or PIN",
    areaLabel: "Kendra city, district or PIN",
    count: "Kendras",
    nearCount: "within 100 km · straight-line distance",
  },
  hi: {
    invalid: "शहर, जिला या पिन कोड लिखें।",
    searching: "खोज हो रही है…",
    permission: "स्थान की अनुमति की प्रतीक्षा…",
    location: "स्थान उपलब्ध नहीं है। शहर या पिन कोड से खोजें।",
    finding: "नज़दीकी केंद्र खोजे जा रहे हैं…",
    noMatch: "कोई केंद्र नहीं मिला। जिला या आधिकारिक लोकेटर आज़माएँ।",
    noNear:
      "100 किमी में मानचित्र पर कोई केंद्र नहीं मिला। पिन कोड या आधिकारिक लोकेटर आज़माएँ।",
    denied: "स्थान उपलब्ध नहीं है। इसके बजाय शहर या पिन कोड से खोजें।",
    error: "निर्देशिका उपलब्ध नहीं है। नीचे आधिकारिक PMBI लोकेटर इस्तेमाल करें।",
    area: "शहर, जिला या पिन कोड",
    areaLabel: "केंद्र का शहर, जिला या पिन कोड",
    count: "केंद्र",
    nearCount: "100 किमी के भीतर · सीधी दूरी",
  },
  kn: {
    invalid: "ನಗರ, ಜಿಲ್ಲೆ ಅಥವಾ ಪಿನ್ ಕೋಡ್ ನಮೂದಿಸಿ.",
    searching: "ಹುಡುಕಲಾಗುತ್ತಿದೆ…",
    permission: "ಸ್ಥಳ ಅನುಮತಿಗಾಗಿ ಕಾಯಲಾಗುತ್ತಿದೆ…",
    location: "ಸ್ಥಳ ಲಭ್ಯವಿಲ್ಲ. ನಗರ ಅಥವಾ ಪಿನ್ ಕೋಡ್ ಮೂಲಕ ಹುಡುಕಿ.",
    finding: "ಹತ್ತಿರದ ಕೇಂದ್ರಗಳನ್ನು ಹುಡುಕಲಾಗುತ್ತಿದೆ…",
    noMatch: "ಹೊಂದಿಕೆ ಇಲ್ಲ. ಜಿಲ್ಲೆ ಅಥವಾ ಅಧಿಕೃತ ಕೇಂದ್ರ ಹುಡುಕಾಟ ಬಳಸಿ.",
    noNear:
      "100 ಕಿ.ಮೀ. ವ್ಯಾಪ್ತಿಯಲ್ಲಿ ನಕ್ಷೆಯ ಕೇಂದ್ರವಿಲ್ಲ. ಪಿನ್ ಕೋಡ್ ಅಥವಾ ಅಧಿಕೃತ ಕೇಂದ್ರ ಹುಡುಕಾಟ ಬಳಸಿ.",
    denied: "ಸ್ಥಳ ಲಭ್ಯವಿಲ್ಲ. ಬದಲಾಗಿ ನಗರ ಅಥವಾ ಪಿನ್ ಕೋಡ್ ಮೂಲಕ ಹುಡುಕಿ.",
    error: "ಡೈರೆಕ್ಟರಿ ಲಭ್ಯವಿಲ್ಲ. ಕೆಳಗಿನ ಅಧಿಕೃತ PMBI ಕೇಂದ್ರ ಹುಡುಕಾಟ ಬಳಸಿ.",
    area: "ನಗರ, ಜಿಲ್ಲೆ ಅಥವಾ ಪಿನ್ ಕೋಡ್",
    areaLabel: "ಕೇಂದ್ರದ ನಗರ, ಜಿಲ್ಲೆ ಅಥವಾ ಪಿನ್ ಕೋಡ್",
    count: "ಕೇಂದ್ರಗಳು",
    nearCount: "100 ಕಿ.ಮೀ. ಒಳಗೆ · ನೇರ ದೂರ",
  },
} as const;
type KendraKey = keyof typeof kendraCopy.en;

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
  const copy = kendraCopy[lang];
  const [rows, setRows] = useState<Store[]>([]);
  const [snapshot, setSnapshot] = useState<{
    sourceDate?: string;
    generatedAt?: string;
  }>();
  useEffect(() => {
    let active = true;
    void fetch("/kendras-meta.json")
      .then((r) => {
        if (!r.ok) throw Error();
        return r.json();
      })
      .then((value) => {
        if (active && value && typeof value === "object") setSnapshot(value);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);
  const safeDate = (value: unknown) =>
    typeof value === "string" && Number.isFinite(Date.parse(value))
      ? new Intl.DateTimeFormat(lang === "en" ? "en-IN" : lang, {
          timeZone: "UTC",
        }).format(new Date(value))
      : "";
  const sourceDate = safeDate(snapshot?.sourceDate);
  const generatedAt = safeDate(snapshot?.generatedAt);
  const dates = {
    en: { source: "Directory source as of", build: "Directory snapshot built" },
    hi: {
      source: "निर्देशिका स्रोत की तारीख",
      build: "निर्देशिका तैयार करने की तारीख",
    },
    kn: { source: "ಡೈರೆಕ್ಟರಿ ಮೂಲದ ದಿನಾಂಕ", build: "ಡೈರೆಕ್ಟರಿ ಸಿದ್ಧಪಡಿಸಿದ ದಿನಾಂಕ" },
  }[lang];
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<
    KendraKey | "" | "matches" | "nearMatches"
  >("");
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
          setMessage("invalid");
          return;
        }
        setMessage("searching");
        matches = (await directory()).filter((s) =>
          [s.pin, s.district, s.address, s.state, s.id].some((v) =>
            v?.toLowerCase().includes(q),
          ),
        );
      } else {
        setMessage("permission");
        if (!navigator.geolocation) {
          setMessage("location");
          return;
        }
        const pos = await new Promise<GeolocationPosition>((resolve, reject) =>
          navigator.geolocation.getCurrentPosition(resolve, reject, {
            timeout: 12000,
          }),
        );
        const { latitude, longitude } = pos.coords;
        setMessage("finding");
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
          ? term !== undefined
            ? "matches"
            : "nearMatches"
          : term !== undefined
            ? "noMatch"
            : "noNear",
      );
    } catch (e) {
      setMessage(
        e && typeof e === "object" && "code" in e ? "denied" : "error",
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
          aria-label={copy.areaLabel}
          placeholder={copy.area}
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
      {(sourceDate || generatedAt) && (
        <p>
          <small>
            {sourceDate ? dates.source : dates.build}:{" "}
            {sourceDate || generatedAt}
          </small>
        </p>
      )}
      <p role="status">
        {message === "matches" || message === "nearMatches"
          ? `${rows.length} ${copy.count}${message === "nearMatches" ? ` ${copy.nearCount}` : ""}`
          : message && copy[message]}
      </p>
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
