"use client";
import { useCopy } from "@/context/LanguageContext";

import { PharmacyLinks } from "./PharmacyLinks";
import { Translate, ProgrammeSearch } from "./Access";

import { useState } from "react";
import { Guide, Steps, SearchIcon } from "./Guide";
import Link from "next/link";
import { useLanguage } from "@/context/LanguageContext";
import { api, run, useData, Item } from "./api";
import { Nearby } from "./Nearby";
import { ScanPack } from "./ScanPack";
import { BrandSearch } from "./BrandSearch";
function Listen({ text, lang }: { text: string; lang: string }) {
  const trText = useCopy();
  const [msg, set] = useState("");
  return (
    <>
      <button
        className="listen"
        onClick={() => {
          if (!("speechSynthesis" in window))
            return set("Speech unavailable on this device.");
          const speech = window.speechSynthesis;
          speech.cancel();
          const voices = speech
            .getVoices()
            .filter((v) => v.lang.toLowerCase().split(/[-_]/)[0] === lang);
          const voice = voices.find((v) => v.localService) ?? voices[0];
          const utterance = new SpeechSynthesisUtterance(text);
          if (voice) utterance.voice = voice;
          utterance.lang = voice?.lang ?? lang + "-IN";
          utterance.onerror = (e) => {
            if (!["canceled", "interrupted"].includes(e.error))
              set("Audio unavailable. Check your browser’s speech settings.");
          };
          set("");
          speech.speak(utterance);
        }}
      >
        {lang === "hi" ? "सुनें" : lang === "kn" ? "ಆಲಿಸಿ" : "Listen"}
      </button>
      <span role="status">{trText(msg)}</span>
    </>
  );
}
const date = (v: string) => new Date(v).toLocaleDateString("en-IN");
function Card({
  item,
  full,
  saved,
  reference,
  search = "",
}: {
  search?: string;
  item: Item;
  reference?: Item;
  full?: boolean;
  saved?: boolean;
}) {
  const trText = useCopy();
  const { lang } = useLanguage(),
    { id, name, kind, details: d } = item;
  const tr = lang === "en" ? undefined : d.translations?.[lang],
    v = { ...d, ...tr };
  const displayName = tr?.name ?? (kind === "schemes" ? trText(name) : name);
  const summary = trText(v.summary);
  const [removed, set] = useState(false);
  if (removed) return null;
  return (
    <article>
      <small>
        {trText(item.category)} ·{" "}
        {trText(item.region || item.authority || kind)}
      </small>
      {reference?.id !== id && (
        <h3>
          <Link href={"/" + kind + "/" + id + search}>{displayName}</Link>
        </h3>
      )}
      <p>
        {[item.generic, d.strength, trText(d.form), item.manufacturer]
          .filter(Boolean)
          .join(" · ")}
      </p>
      {(!full || !v.benefits?.includes(d.summary)) && <p>{summary}</p>}
      {full && kind === "schemes" && (
        <Translate
          text={[d.summary, ...d.eligibility, ...d.benefits, d.instructions]
            .filter(Boolean)
            .join(" ")}
        />
      )}
      {full && kind === "medicines" && (
        <Translate text="Please check the medicine name, strength and form above. Is it available? Are there lower-cost options I can discuss with my pharmacist?" />
      )}
      {kind === "schemes" && v.summary && (
        <Listen
          text={displayName + ". " + summary}
          lang={tr || summary !== d.summary ? lang : "en"}
        />
      )}
      {d.price && (
        <b>
          ₹{d.price.paise / 100} / {d.price.pack} · {date(d.price.verifiedAt)}
        </b>
      )}
      {reference &&
        reference.id !== id &&
        d.price &&
        reference.details.price &&
        d.price.pack === reference.details.price.pack &&
        d.price.verifiedAt.slice(0, 10) ===
          reference.details.price.verifiedAt.slice(0, 10) && (
          <p>
            Absolute price difference · ₹
            {(
              Math.abs(d.price.paise - reference.details.price.paise) / 100
            ).toFixed(2)}
          </p>
        )}
      {full && (
        <>
          {Object.entries({
            Ingredients: d.ingredients,
            Warnings: d.warnings,
            Eligibility: v.eligibility,
            Benefits: v.benefits,
            Documents: v.documents,
          }).map(([label, values]) =>
            values?.length ? (
              <section key={label}>
                <h4>{trText(label)}</h4>
                <ul>
                  {values.map((s, i) => (
                    <li key={i}>
                      {label === "Eligibility" ? (
                        <label className="criterion">
                          <input type="checkbox" /> {trText(s)}
                        </label>
                      ) : label === "Benefits" && s === d.summary ? (
                        summary
                      ) : (
                        trText(s)
                      )}
                    </li>
                  ))}
                </ul>
              </section>
            ) : null,
          )}
          <p>{v.instructions && trText(v.instructions)}</p>
          {v.application && (
            <a href={v.application} target="_blank" rel="noopener noreferrer">
              {trText("Official application ↗")}
            </a>
          )}
          {kind === "schemes" && (
            <p>
              {trText(
                "Use the checklist privately. Your selections are not saved. Only the issuing authority can confirm eligibility and approval.",
              )}
            </p>
          )}
          {kind === "pharmacies" && (
            <>
              <p>
                {d.address} {d.phone} {d.hours}
              </p>
              {!d.inventory.length && <p>{trText("Availability unknown")}</p>}
              {d.inventory.map((i) => (
                <Inventory key={i.productId} row={i} />
              ))}
            </>
          )}
        </>
      )}
      <div className="row">
        <small>
          {trText("Verified")} {date(item.verifiedAt)}
        </small>
      </div>
      {kind !== "pharmacies" && (
        <button
          onClick={() =>
            run(
              async () => {
                await api(
                  "saved/" + kind + (saved ? "/" + id : ""),
                  saved ? "DELETE" : "POST",
                  { id },
                );
                set(Boolean(saved));
              },
              saved ? trText("Removed") : trText("Saved"),
            )
          }
        >
          {saved ? trText("Remove") : trText("Save")}
        </button>
      )}
    </article>
  );
}
function Inventory({ row }: { row: Item["details"]["inventory"][number] }) {
  const { data } = useData<Item>("medicines/" + row.productId);
  const trText = useCopy();
  const [now] = useState(() => Date.now());
  return data ? (
    <p>
      {data.name} ·{" "}
      {trText(
        now - Date.parse(row.verifiedAt) > 3600000
          ? "Availability unknown"
          : row.available
            ? "Verified in stock"
            : "Verified out of stock",
      )}{" "}
      · {new Date(row.verifiedAt).toLocaleString()}{" "}
      {row.price && "₹" + row.price.paise / 100 + " / " + row.price.pack}
    </p>
  ) : null;
}
export function Results({
  path,
  compare,
  featured,
  initialPage = 1,
  saved,
}: {
  path: string;
  compare?: boolean;
  featured?: boolean;
  initialPage?: number;
  saved?: boolean;
}) {
  const trText = useCopy();
  const [page, set] = useState(initialPage);
  const search = path.startsWith("schemes?")
    ? path.slice("schemes".length) + "&page=" + page
    : "";
  const { data, status } = useData<Item[]>(
    path + (path.includes("?") ? "&" : "?") + "page=" + page,
  );
  const { t } = useLanguage();
  if (featured && data?.length === 0) return null;
  return (
    <>
      {featured && !!data?.length && (
        <h2>{path === "schemes" ? t.nav.schemes : t.nav.medicines}</h2>
      )}
      {data?.[0]?.possibleSpelling && (
        <p role="status">
          Possible spelling: <strong>{data[0].possibleSpelling}</strong>. Check
          your label before choosing a result.
        </p>
      )}
      {data?.length === 0 ? (
        <p role="status">
          {saved
            ? trText("Nothing saved here yet.")
            : path.includes("q=") && !path.includes("q=&")
              ? trText(
                  "No matches found. Check the spelling or try a broader search.",
                )
              : trText("No reviewed records are published here yet.")}
        </p>
      ) : (
        status
      )}
      <div className="gridset directoryCards">
        {data?.slice(0, featured ? 3 : 12).map((item) =>
          compare ? (
            <Link href={"/medicines/" + item.id} key={item.id} className="tile">
              <span>
                {item.name}
                <br />
                <small>
                  {[
                    item.generic,
                    item.details.strength,
                    trText(item.details.form),
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </small>
                <br />
                {t.nav.alternatives} →
              </span>
            </Link>
          ) : (
            <Card search={search} item={item} key={item.id} saved={saved} />
          ),
        )}
      </div>
      {!featured && (
        <div className="row">
          {page > 1 && (
            <button onClick={() => set(page - 1)}>{trText("Previous")}</button>
          )}
          {data?.length === 12 && (
            <button onClick={() => set(page + 1)}>{trText("Next")}</button>
          )}
        </div>
      )}
    </>
  );
}
type Comparison = {
  row: [string, string, string];
  other: [string, string, string][];
};
function MedicineInfo({ item }: { item: Item }) {
  const trText = useCopy();
  const result = useData<{ items: Comparison[] }>(
    "india/compare?q=" + encodeURIComponent(item.name),
  );
  const clean = (s: string) => s.toLowerCase().replace(/[()\s]/g, "");
  const expected = clean(item.generic + item.details.strength);
  const matches = result.data?.items.filter(
    ({ row }) =>
      clean(row[1]) === expected &&
      [
        item.name,
        item.name + "mg",
        item.name + " " + item.details.strength,
      ].some((name) => clean(name + item.details.form) === clean(row[0])),
  );
  const match = matches?.length === 1 ? matches[0] : undefined;
  return (
    <section className="medicineProfile">
      <h2>{trText("Medicine details")}</h2>
      <dl>
        {Object.entries({
          "Active ingredient": item.generic,
          Strength: item.details.strength,
          "Dosage form": item.details.form,
          Category: item.category,
          "Listed company": item.manufacturer || match?.row[2],
        }).map(([k, v]) =>
          v ? (
            <div key={k}>
              <dt>{trText(k)}</dt>
              <dd>{trText(v)}</dd>
            </div>
          ) : null,
        )}
      </dl>
      {match && match.other.length > 0 && (
        <>
          <h3>
            {trText(
              "Other brands with the same listed ingredient and strength",
            )}
          </h3>
          <p>
            {trText(
              "These are Indian directory matches. A pharmacist should check whether they are interchangeable.",
            )}
          </p>
          <ul>
            {match.other.map(([name, composition, maker]) => (
              <li key={name}>
                <Link href={"/medicines?q=" + encodeURIComponent(name)}>
                  {name}
                </Link>{" "}
                · {composition} · {maker}
              </li>
            ))}
          </ul>
          <small>
            {trText(
              "Company and brand listings from the Indian Pharmaceutical Products directory on Kaggle.",
            )}
          </small>
        </>
      )}
    </section>
  );
}
function Reference({ url }: { url: string }) {
  const trText = useCopy();
  const host = new URL(url).hostname.replace(/^www\./, "");
  return (
    <section className="resources">
      <h2>{trText("External reference")}</h2>
      <a href={url} target="_blank" rel="noopener noreferrer">
        {trText("Open full page on")} {host === "1mg.com" ? "Tata 1mg" : host} ↗
      </a>
    </section>
  );
}
export function Detail({
  path,
  schemeParams,
}: {
  path: string;
  schemeParams: string;
}) {
  const trText = useCopy();
  const { data, status } = useData<Item>(path);
  const { lang } = useLanguage();
  const meds = data?.kind === "medicines";
  const alternatives = useData<Item[]>(meds ? path + "/alternatives" : "");
  const label = useData<Record<string, string[]>>(
    meds && data?.details.matchedClinicalRxcui ? path + "/label" : "",
  );
  return (
    <>
      {path.startsWith("schemes/") && (
        <Link
          className="backResults"
          href={schemeParams ? "/schemes?" + schemeParams : "/schemes"}
        >
          ←{" "}
          {
            {
              en: "Back to schemes",
              hi: "योजनाओं पर वापस जाएँ",
              kn: "ಯೋಜನೆಗಳಿಗೆ ಹಿಂತಿರುಗಿ",
            }[lang]
          }
        </Link>
      )}
      {status}
      {data && (
        <>
          <h1>
            {lang === "en"
              ? data.name
              : (data.details.translations?.[lang]?.name ??
                (meds ? data.name : trText(data.name)))}
          </h1>
          {meds && <MedicineInfo item={data} />}
          <Card item={data} reference={data} full />
          {meds && (
            <section>
              <h2>{trText("Reviewed alternatives")}</h2>
              <p>
                {trText(
                  "These comparisons use linked catalogue records with matching ingredients, strength and form. Ask a pharmacist to check suitability before switching.",
                )}
              </p>
              {alternatives.data?.length === 0 ? (
                <p>
                  {trText("No reviewed pair yet.")}{" "}
                  <Link
                    href={"/alternatives?q=" + encodeURIComponent(data.generic)}
                  >
                    {trText("Search by ingredient →")}
                  </Link>
                </p>
              ) : (
                alternatives.status
              )}
              <div className="gridset">
                {alternatives.data?.map((item) => (
                  <Card key={item.id} item={item} reference={data} full />
                ))}
              </div>
            </section>
          )}
          {meds && data.details.matchedClinicalRxcui && (
            <article>
              <h2>{trText("US label · openFDA")}</h2>
              {label.status ??
                (!label.data
                  ? trText("No matched label available.")
                  : Object.entries(label.data)
                      .filter(([k]) => k !== "openfda")
                      .map(([k, v]) => (
                        <details key={k}>
                          <summary>{k.replaceAll("_", " ")}</summary>
                          {v.join(" ")}
                        </details>
                      )))}
            </article>
          )}
          {meds && (
            <section>
              <h2>{trText("Find at Indian pharmacies")}</h2>
              <PharmacyLinks
                name={[data.name, data.details.form].filter(Boolean).join(" ")}
              />
            </section>
          )}
          {data.details.application !== data.source.url && (
            <Reference url={data.source.url} />
          )}
        </>
      )}
    </>
  );
}
export function Directory({
  alternatives,
  type,
  initial,
  schemeParams,
}: {
  schemeParams: string;
  type: string;
  initial: string;
  alternatives: boolean;
}) {
  const trText = useCopy();
  const {
      t: {
        nav: n,
        home: { searchNow: useSearchLabel },
      },
    } = useLanguage(),
    params = new URLSearchParams(schemeParams),
    [filters, update] = useState<Record<string, string>>(() => {
      const values = Object.fromEntries(params);
      delete values.page;
      return { q: initial, ...values };
    });
  const [initialPage, resetPage] = useState(Number(params.get("page") || 1));
  function set(next: Record<string, string>) {
    resetPage(1);
    update(next);
  }
  const { lang } = useLanguage();
  const [term, change] = useState(initial);
  const { q } = filters,
    med = type === "medicines",
    scheme = type === "schemes";
  const categories = useData<{ category: string }[]>(
    scheme ? type + "/categories" : "",
  );
  const path = type + "?" + new URLSearchParams(filters);
  const suggestions = useData<Item[]>(
    alternatives && term.trim().length > 1
      ? type + "?q=" + encodeURIComponent(term.trim())
      : "",
  );
  function field(k: string) {
    return {
      value: filters[k] ?? "",
      onChange: (e: { target: { value: string } }) =>
        set({ ...filters, [k]: e.target.value }),
    };
  }
  return (
    <>
      <Guide
        compact={!alternatives}
        title={
          alternatives
            ? n.alternatives
            : med
              ? n.medicines
              : scheme
                ? n.schemes
                : n.pharmacy
        }
        description={
          alternatives
            ? {
                en: "Search by Indian brand or ingredient. Check the spelling, strength and form on your pack.",
                hi: "दवा का ब्रांड या घटक खोजें। पैक पर नाम, मात्रा और रूप जाँचें।",
                kn: "ಬ್ರ್ಯಾಂಡ್ ಅಥವಾ ಘಟಕವನ್ನು ಹುಡುಕಿ. ಪ್ಯಾಕ್ ಮೇಲಿನ ಹೆಸರು ಮತ್ತು ಪ್ರಮಾಣ ಪರಿಶೀಲಿಸಿ.",
              }[lang]
            : med
              ? trText(
                  "Search Indian medicines by brand name or active ingredient.",
                )
              : scheme
                ? trText(
                    "Explore benefits, eligibility and official application links.",
                  )
                : trText(
                    "Find a pharmacy by city or PIN code and check contact details.",
                  )
        }
      >
        <form
          role="search"
          className="search"
          onSubmit={(e) => {
            e.preventDefault();
            set({ ...filters, q: term.trim() });
          }}
        >
          <SearchIcon />
          <input
            aria-label={
              med
                ? trText("Medicine name")
                : scheme
                  ? trText("Scheme name")
                  : trText("City or PIN code")
            }
            type="search"
            list="matches"
            maxLength={120}
            required
            value={term}
            onChange={(e) => {
              change(e.target.value);
              if (!e.target.value) set({ ...filters, q: "" });
            }}
            placeholder={
              med
                ? {
                    en: "Brand or generic name",
                    hi: "ब्रांड या जेनेरिक नाम",
                    kn: "ಬ್ರ್ಯಾಂಡ್ ಅಥವಾ ಜೆನೆರಿಕ್ ಹೆಸರು",
                  }[lang]
                : scheme
                  ? {
                      en: "Scheme name or state",
                      hi: "योजना या राज्य",
                      kn: "ಯೋಜನೆ ಅಥವಾ ರಾಜ್ಯ",
                    }[lang]
                  : trText("City or PIN code")
            }
          />
          <button>{useSearchLabel}</button>
          <datalist id="matches">
            {suggestions.data?.map((m) => (
              <option value={m.name} key={m.id} />
            ))}
          </datalist>
        </form>
      </Guide>
      {med && (
        <ScanPack
          searchOnly
          choose={(value) => {
            change(value);
            set({ q: value });
          }}
        />
      )}
      {!med && !scheme && <Nearby q={q} />}
      {!!categories.data?.length && (
        <details className="filters">
          <summary>{trText("Filters and sorting")}</summary>
          <div className="row">
            <select aria-label={trText("Category")} {...field("category")}>
              <option value="">{trText("All categories")}</option>
              {categories.data?.map((c) => (
                <option key={c.category} value={c.category}>
                  {trText(c.category)}
                </option>
              ))}
            </select>
            {scheme && (
              <>
                <input
                  aria-label={trText("State")}
                  placeholder={trText("State")}
                  {...field("region")}
                />
                <select
                  aria-label={trText("Authority")}
                  {...field("authority")}
                >
                  <option value="">{trText("All authorities")}</option>
                  <option value="Central Govt">{trText("Central Govt")}</option>
                  <option value="State Govt">{trText("State Govt")}</option>
                </select>
              </>
            )}
            <select aria-label={trText("Sort")} {...field("sort")}>
              <option value="asc">A–Z</option>
              <option value="desc">Z–A</option>
            </select>
            <button onClick={() => set({ q })}>
              {trText("Reset filters")}
            </button>
          </div>
        </details>
      )}
      {scheme && (
        <section aria-live="polite">
          <h2>{q ? trText("Results for “") + q + "”" : n.schemes}</h2>
          <Results
            key={path + ":" + initialPage}
            path={path}
            initialPage={initialPage}
          />
        </section>
      )}
      {alternatives && q && <ComparisonResults key={q} q={q} />}
      {med && !alternatives && <BrandSearch key={q} q={q} />}
      {alternatives && !q && <Steps />}
      {scheme && <ProgrammeSearch key={"programmes:" + q} query={q} />}
      {scheme && (
        <section className="resources">
          <h2>{trText("Government portals")}</h2>
          <a href="https://www.myscheme.gov.in/search/category/Health%20%26%20Wellness">
            {trText("myScheme Health & Wellness directory ↗")}
          </a>
          <a href="https://beneficiary.nha.gov.in/">
            {trText("Ayushman Bharat beneficiary portal ↗")}
          </a>
        </section>
      )}
    </>
  );
}

function ComparisonResults({ q }: { q: string }) {
  const trText = useCopy();
  const [page, setPage] = useState(1);
  const { lang } = useLanguage();
  const { data, status } = useData<{
    items: (Comparison & { form: string })[];
    known: boolean;
    forms: string[];
    count: number;
    suggestion?: string;
  }>(
    q.length < 2
      ? ""
      : "india/compare?pairs=1&page=" + page + "&q=" + encodeURIComponent(q),
  );
  const forms: Record<string, [string, string]> = {
    tablet: ["गोली", "ಮಾತ್ರೆ"],
    capsule: ["कैप्सूल", "ಕ್ಯಾಪ್ಸೂಲ್"],
    cream: ["क्रीम", "ಕ್ರೀಮ್"],
    ointment: ["मरहम", "ಮುಲಾಮು"],
    gel: ["जेल", "ಜೆಲ್"],
    lotion: ["लोशन", "ಲೋಷನ್"],
    shampoo: ["शैम्पू", "ಶಾಂಪೂ"],
    syrup: ["सिरप", "ಸಿರಪ್"],
    "eye drop": ["आँख की बूँदें", "ಕಣ್ಣಿನ ಹನಿಗಳು"],
    "ear drop": ["कान की बूँदें", "ಕಿವಿಯ ಹನಿಗಳು"],
    "oral solution": ["मौखिक घोल", "ಬಾಯಿಯಿಂದ ತೆಗೆದುಕೊಳ್ಳುವ ದ್ರಾವಣ"],
    "oral suspension": ["मौखिक सस्पेंशन", "ಬಾಯಿಯಿಂದ ತೆಗೆದುಕೊಳ್ಳುವ ಸಸ್ಪೆನ್ಷನ್"],
  };
  function formLabel(form: string) {
    return lang === "en"
      ? form
      : (forms[form.toLowerCase().replace(/s$/, "")]?.[lang === "hi" ? 0 : 1] ??
          form);
  }
  if (q.length < 2) return <p>{trText("Enter at least two letters.")}</p>;
  return (
    <section aria-live="polite">
      <h2>
        {trText("Alternatives")} · {q}
      </h2>
      {status}
      {data && data.forms.length > 1 && (
        <div className="row">
          {data.forms.map((form) => (
            <Link
              key={form}
              href={"/alternatives?q=" + encodeURIComponent(q + " " + form)}
            >
              {formLabel(form)}
            </Link>
          ))}
        </div>
      )}
      {data?.suggestion && (
        <p>
          {trText("Did you mean")}{" "}
          <Link href={"/alternatives?q=" + encodeURIComponent(data.suggestion)}>
            {data.suggestion}
          </Link>
          ?
        </p>
      )}
      {data?.count === 0 && (
        <p>
          <Link href={"/medicines?q=" + encodeURIComponent(q)}>
            {data.known
              ? trText("No matching comparison. Search the medicine directory.")
              : trText("No matching medicine found")}
          </Link>
        </p>
      )}
      {!!data?.count && (
        <p>
          {trText(
            "These products share a listed ingredient, strength and form. Confirm suitability with a pharmacist.",
          )}
        </p>
      )}
      {data?.items.map(({ row, other, form }) => (
        <article className="tile" key={row[1] + form}>
          <h3>
            {row[1]} · {formLabel(form)}
          </h3>
          <p>
            <strong>{row[0]}</strong> · {row[2]}
          </p>
          <details open={data.items.length === 1}>
            <summary>
              {trText("Compare {n} other brands").replace(
                "{n}",
                String(other.length),
              )}
            </summary>
            <ul>
              {other.map(([brand, , maker]) => (
                <li key={brand}>
                  <strong>{brand}</strong> · {maker}
                </li>
              ))}
            </ul>
          </details>
        </article>
      ))}
      {data && data.count > 12 && (
        <div className="row">
          <button disabled={page === 1} onClick={() => setPage(page - 1)}>
            {trText("Previous")}
          </button>
          {page} / {Math.ceil(data.count / 12)}
          <button
            disabled={page * 12 >= data.count}
            onClick={() => setPage(page + 1)}
          >
            {trText("Next")}
          </button>
        </div>
      )}
    </section>
  );
}
