"use client";
import { PharmacyLinks } from "./PharmacyLinks";
import { Translate, ProgrammeSearch } from "./Access";
import { Kendras } from "./Kendras";
import { useState } from "react";
import { Guide, Steps, SearchIcon } from "./Guide";
import Link from "next/link";
import { useLanguage } from "@/context/LanguageContext";
import { api, run, useData, Item } from "./api";
import { Nearby } from "./Nearby";
import { ScanPack } from "./ScanPack";
import type { rx } from "@/services/external";
function Listen({ text, lang }: { text: string; lang: string }) {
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
      <span role="status">{msg}</span>
    </>
  );
}
const date = (v: string) => new Date(v).toLocaleDateString("en-IN");
function Card({
  item,
  full,
  saved,
  reference,
}: {
  item: Item;
  reference?: Item;
  full?: boolean;
  saved?: boolean;
}) {
  const { lang } = useLanguage(),
    { id, name, kind, details: d } = item;
  const tr = lang === "en" ? undefined : d.translations?.[lang],
    v = { ...d, ...tr };
  const [removed, set] = useState(false);
  if (removed) return null;
  return (
    <article>
      <small>
        {item.category} · {item.region || item.authority || kind}
      </small>
      <h3>
        <Link href={"/" + kind + "/" + id}>{tr?.name ?? name}</Link>
      </h3>
      <p>
        {[item.generic, d.strength, d.form, item.manufacturer]
          .filter(Boolean)
          .join(" · ")}
      </p>
      <p>{v.summary}</p>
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
          text={(tr?.name ?? name) + ". " + v.summary}
          lang={tr ? lang : "en"}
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
                <h4>{label}</h4>
                <ul>
                  {values.map((s, i) => (
                    <li key={i}>
                      {label === "Eligibility" ? (
                        <label className="criterion">
                          <input type="checkbox" /> {s}
                        </label>
                      ) : (
                        s
                      )}
                    </li>
                  ))}
                </ul>
              </section>
            ) : null,
          )}
          <p>{v.instructions}</p>
          {v.application && (
            <a href={v.application} target="_blank" rel="noopener noreferrer">
              Official application ↗
            </a>
          )}
          {kind === "schemes" && (
            <p>
              Use the checklist privately. Your selections are not saved. Only
              the issuing authority can confirm eligibility and approval.
            </p>
          )}
          {kind === "pharmacies" && (
            <>
              <p>
                {d.address} {d.phone} {d.hours}
              </p>
              {!d.inventory.length && <p>Availability unknown</p>}
              {d.inventory.map((i) => (
                <Inventory key={i.productId} row={i} />
              ))}
            </>
          )}
        </>
      )}
      <div className="row">
        {(!full || reference?.id !== id) && (
          <Link href={"/" + kind + "/" + id}>View details →</Link>
        )}
        <small>Verified {date(item.verifiedAt)}</small>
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
              saved ? "Removed" : "Saved",
            )
          }
        >
          {saved ? "Remove" : "Save"}
        </button>
      )}
    </article>
  );
}
function Inventory({ row }: { row: Item["details"]["inventory"][number] }) {
  const { data } = useData<Item>("medicines/" + row.productId);
  const [now] = useState(() => Date.now());
  return data ? (
    <p>
      {data.name} ·{" "}
      {now - Date.parse(row.verifiedAt) > 3600000
        ? "Availability unknown"
        : row.available
          ? "Verified in stock"
          : "Verified out of stock"}{" "}
      · {new Date(row.verifiedAt).toLocaleString()}{" "}
      {row.price && "₹" + row.price.paise / 100 + " / " + row.price.pack}
    </p>
  ) : null;
}
export function Results({
  path,
  compare,
  featured,
  saved,
}: {
  path: string;
  compare?: boolean;
  featured?: boolean;
  saved?: boolean;
}) {
  const [page, set] = useState(1);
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
            ? "Nothing saved here yet."
            : path.includes("q=") && !path.includes("q=&")
              ? "No reviewed matches. Check spelling or try a broader search."
              : "No reviewed records are published here yet."}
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
                  {[item.generic, item.details.strength, item.details.form]
                    .filter(Boolean)
                    .join(" · ")}
                </small>
                <br />
                {t.nav.alternatives} →
              </span>
            </Link>
          ) : (
            <Card item={item} key={item.id} saved={saved} />
          ),
        )}
      </div>
      {!featured && (
        <div className="row">
          {page > 1 && <button onClick={() => set(page - 1)}>Previous</button>}
          {data?.length === 12 && (
            <button onClick={() => set(page + 1)}>Next</button>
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
      <h2>Medicine details</h2>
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
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ) : null,
        )}
      </dl>
      {match && match.other.length > 0 && (
        <>
          <h3>Other brands with the same listed ingredient and strength</h3>
          <p>
            These are Indian directory matches. A pharmacist should check
            whether they are interchangeable.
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
            Company and brand listings from the Indian Pharmaceutical Products
            directory on Kaggle.
          </small>
        </>
      )}
    </section>
  );
}
function Reference({ url }: { url: string }) {
  const host = new URL(url).hostname.replace(/^www\./, "");
  return (
    <section className="resources">
      <h2>External reference</h2>
      <a href={url} target="_blank" rel="noopener noreferrer">
        Open full page on {host === "1mg.com" ? "Tata 1mg" : host} ↗
      </a>
    </section>
  );
}
export function Detail({ path }: { path: string }) {
  const { data, status } = useData<Item>(path);
  const meds = data?.kind === "medicines";
  const alternatives = useData<Item[]>(meds ? path + "/alternatives" : "");
  const label = useData<Record<string, string[]>>(
    meds && data?.details.matchedClinicalRxcui ? path + "/label" : "",
  );
  return (
    <>
      {status}
      {data && (
        <>
          <h1>{data.name}</h1>
          {data.id === "in-pmbjp" && <Kendras />}
          {meds && <MedicineInfo item={data} />}
          <Card item={data} reference={data} full />
          {meds && (
            <section>
              <h2>Reviewed alternatives</h2>
              <p>
                These comparisons use linked catalogue records with matching
                ingredients, strength and form. Ask a pharmacist to check
                suitability before switching.
              </p>
              {alternatives.data?.length === 0 ? (
                <p>
                  No reviewed pair yet.{" "}
                  <Link
                    href={"/alternatives?q=" + encodeURIComponent(data.generic)}
                  >
                    Search by ingredient →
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
              <h2>US label · openFDA</h2>
              {label.status ??
                (!label.data
                  ? "No matched label available."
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
              <h2>Find at Indian pharmacies</h2>
              <PharmacyLinks
                name={[data.name, data.details.form].filter(Boolean).join(" ")}
              />
            </section>
          )}
          <Reference url={data.source.url} />
        </>
      )}
    </>
  );
}
export function Directory({
  alternatives,
  type,
  initial,
}: {
  type: string;
  initial: string;
  alternatives: boolean;
}) {
  const {
      t: {
        nav: n,
        home: { searchNow: useSearchLabel },
      },
    } = useLanguage(),
    [filters, set] = useState<Record<string, string>>({ q: initial });
  const { lang } = useLanguage();
  const [term, change] = useState(initial);
  const { q } = filters,
    med = type === "medicines",
    scheme = type === "schemes";
  const categories = useData<{ category: string }[]>(
    (med && !alternatives) || scheme ? type + "/categories" : "",
  );
  const concepts = useData<Awaited<ReturnType<typeof rx>>>(
    med && !alternatives && q.length > 2
      ? "medicines/rx?q=" + encodeURIComponent(q)
      : "",
  );
  const path = type + "?" + new URLSearchParams(filters);
  const suggestions = useData<Item[]>(
    med && term.trim().length > 1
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
              ? "Look up a brand or active ingredient to check its formulation and source."
              : scheme
                ? "Explore benefits, eligibility and official application links."
                : "Find a pharmacy by city or PIN code and check contact details."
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
                ? "Medicine name"
                : scheme
                  ? "Scheme name"
                  : "City or PIN code"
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
                  : "City or PIN code"
            }
          />
          <button>{useSearchLabel}</button>
          <datalist id="matches">
            {suggestions.data?.map((m) => (
              <option value={m.name} key={m.id} />
            ))}
          </datalist>
        </form>
        {med && !alternatives && (
          <p className="hint">
            Searches of 3+ characters also check NIH RxNorm (US).
          </p>
        )}
      </Guide>
      {med && (
        <ScanPack
          choose={(value) => {
            change(value);
            if(q) set({ q: "" });
          }}
        />
      )}
      {!med && !scheme && <Nearby q={q} />}
      {!med && <Kendras key={"kendras:" + q} initial={scheme ? "" : q} />}
      {med && !alternatives && (
        <p>
          <Link href="/schemes/in-pmbjp#kendras">
            Find a Jan Aushadhi Kendra →
          </Link>
        </p>
      )}
      {!!categories.data?.length && (
        <details className="filters">
          <summary>Filters and sorting</summary>
          <div className="row">
            <select aria-label="Category" {...field("category")}>
              <option value="">All categories</option>
              {categories.data?.map((c) => (
                <option key={c.category}>{c.category}</option>
              ))}
            </select>
            {med && (
              <input
                aria-label="Manufacturer"
                placeholder="Manufacturer"
                {...field("manufacturer")}
              />
            )}
            {scheme && (
              <>
                <input
                  aria-label="State"
                  placeholder="State"
                  {...field("region")}
                />
                <select aria-label="Authority" {...field("authority")}>
                  <option value="">All authorities</option>
                  <option>Central Govt</option>
                  <option>State Govt</option>
                </select>
              </>
            )}
            <select aria-label="Sort" {...field("sort")}>
              <option value="asc">A–Z</option>
              <option value="desc">Z–A</option>
            </select>
            <button onClick={() => set({ q })}>Reset filters</button>
          </div>
        </details>
      )}
      {!alternatives && (med || scheme) && (q || !!categories.data?.length) && (
        <section aria-live="polite">
          <h2>
            {q
              ? "Results for “" + q + "”"
              : scheme
                ? n.schemes
                : med
                  ? n.medicines
                  : "Reviewed listings"}
          </h2>
          <Results key={path} path={path} compare={alternatives} />
        </section>
      )}
      {alternatives && q && <ComparisonResults key={q} q={q} />}
      {med &&
        !alternatives &&
        (!q || q.trim().length >= 2) &&
        !filters.category && (
          <Products
            key={path}
            path={"india/compare?" + new URLSearchParams(filters)}
          />
        )}
      {alternatives && !q && <Steps />}
      {med && !alternatives && !q && (
        <section className="resources">
          <h2>Medicine references</h2>
          <Link href="/alternatives">Compare generic alternatives →</Link>
          <a href="https://www.nhs.uk/medicines/">NHS Medicines A to Z ↗</a>
          <a href="https://dailymed.nlm.nih.gov/">DailyMed drug labels ↗</a>
        </section>
      )}
      {scheme && <ProgrammeSearch key={"programmes:" + q} query={q} />}
      {scheme && (
        <section className="resources">
          <h2>Government portals</h2>
          <a href="https://www.myscheme.gov.in/">
            Explore benefits on myScheme ↗
          </a>
          <a href="https://beneficiary.nha.gov.in/">
            Ayushman Bharat beneficiary portal ↗
          </a>
        </section>
      )}
      {med && !alternatives && q.length > 2 && (
        <article>
          <h2>NIH RxNorm · US concepts</h2>
          <p>Related search results only. Indian brands may be missing.</p>
          {concepts.data?.length === 0 ? (
            <p>No related US concepts found.</p>
          ) : (
            concepts.status
          )}
          <a
            href={
              "https://dailymed.nlm.nih.gov/dailymed/search.cfm?query=" +
              encodeURIComponent(q)
            }
          >
            Search DailyMed for US labels ↗
          </a>
          {concepts.data
            ?.filter((c) => c.name.toLowerCase().includes(q.toLowerCase()))
            .map((c) => (
              <p key={c.rxcui}>
                {c.name} · {c.type} · RxCUI {c.rxcui}
              </p>
            ))}
        </article>
      )}
    </>
  );
}

export function Products({ path }: { path: string }) {
  const [checked, setChecked] = useState(
    !new URLSearchParams(path.split("?")[1]).get("q"),
  );

  const [page, setPage] = useState(1);
  const { data, status } = useData<{
    count: number;
    items: {
      row: [string, string, string];
      rx?: string;
      other: [string, string, string][];
    }[];
  }>(path + "&checked=" + Number(checked) + "&page=" + page);
  const { lang } = useLanguage();
  const [title, note] =
    lang === "hi"
      ? [
          "भारतीय दवाएँ",
          "सामग्री की सूची अधूरी हो सकती है। दवा बदलने से पहले फार्मासिस्ट से पूछें।",
        ]
      : lang === "kn"
        ? [
            "ಭಾರತೀಯ ಔಷಧಿಗಳು",
            "ಘಟಕಗಳ ಪಟ್ಟಿ ಅಪೂರ್ಣವಾಗಿರಬಹುದು. ಔಷಧಿ ಬದಲಿಸುವ ಮೊದಲು ಔಷಧ ತಜ್ಞರನ್ನು ಕೇಳಿ.",
          ]
        : [
            "Indian medicines",
            "Unreviewed directory. Ingredient lists may be incomplete. Confirm ingredients with a pharmacist before switching medicines.",
          ];
  return (
    <section aria-live="polite">
      <h2>
        {title}
        {data && " · " + data.count.toLocaleString("en-IN")}
      </h2>
      <p>
        <button
          type="button"
          aria-pressed={checked}
          onClick={() => {
            setPage(1);
            setChecked(!checked);
          }}
        >
          {checked ? "Browse all products" : "Show API-checked tablets"}
        </button>
      </p>
      <p>
        {checked
          ? "Automated review matches the listed ingredient, strength and oral tablet form against NIH RxTerms. A pharmacist should confirm the pack and any alternative."
          : note}{" "}
        <a
          target="_blank"
          rel="noopener noreferrer"
          href="https://www.kaggle.com/datasets/rishgeeky/indian-pharmaceutical-products"
        >
          Kaggle · rishgeeky ↗
        </a>
      </p>
      {data?.count === 0 && (
        <p>No matches. Try just the brand and strength from the pack.</p>
      )}
      {!data ? (
        status
      ) : (
        <>
          <div className="gridset directoryCards">
            {data.items.map(
              ({ row: [name, ingredients, maker], other, rx }, i) => (
                <article className="tile" key={name + i}>
                  <h3>{name}</h3>
                  <p>{ingredients}</p>
                  <small>{maker}</small>
                  {rx && (
                    <p>
                      <a
                        href={
                          "https://mor.nlm.nih.gov/RxNav/search?searchBy=RXCUI&searchTerm=" +
                          rx
                        }
                        target="_blank"
                        rel="noreferrer"
                      >
                        RxNorm formulation · {rx} ↗
                      </a>
                    </p>
                  )}
                  <details>
                    <summary>Find at Indian pharmacies</summary>
                    <PharmacyLinks name={name} />
                  </details>
                  <details open={data.items.length === 1}>
                    <summary>Compare generic alternatives</summary>
                    {other.length ? (
                      <>
                        <p>
                          Other tablets with the same listed ingredient and
                          strength. Equivalence has not been verified. Ask a
                          pharmacist before switching.
                        </p>
                        <ul>
                          {other.map(([brand, composition, company]) => (
                            <li key={brand}>
                              <strong>{brand}</strong> · {composition} ·{" "}
                              {company}
                            </li>
                          ))}
                        </ul>
                      </>
                    ) : (
                      <p>
                        No reliable comparison in this directory for this form
                        and strength.
                      </p>
                    )}
                  </details>
                </article>
              ),
            )}
          </div>
          {data.count > 12 && (
            <div>
              <button disabled={page === 1} onClick={() => setPage(page - 1)}>
                ← Previous
              </button>{" "}
              {page} / {Math.ceil(data.count / 12)}{" "}
              <button
                disabled={page * 12 >= data.count}
                onClick={() => setPage(page + 1)}
              >
                Next →
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}

function ComparisonResults({ q }: { q: string }) {
  const [page, setPage] = useState(1);
  const { data, status } = useData<{ items: Comparison[]; count: number }>(
    q.length < 2
      ? ""
      : "india/compare?pairs=1&page=" + page + "&q=" + encodeURIComponent(q),
  );
  if (q.length < 2) return <p>Enter at least two letters.</p>;
  return (
    <section aria-live="polite">
      <h2>Alternatives for “{q}”</h2>
      {status}
      {data?.count === 0 && (
        <p>
          No matching tablet comparison. Check the spelling and strength or try
          the active ingredient.
        </p>
      )}
      {!!data?.count && (
        <p>
          These tablets share a listed ingredient and strength. Confirm the
          formulation and suitability with a pharmacist before switching.
        </p>
      )}
      {data?.items.map(({ row, other }) => (
        <article className="tile" key={row[0]}>
          <h3>{row[1]} · Tablet</h3>
          <p>
            <strong>{row[0]}</strong> · {row[2]}
          </p>
          <details open={data.items.length === 1}>
            <summary>
              Compare {other.length} other{" "}
              {other.length === 1 ? "brand" : "brands"}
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
            Previous
          </button>
          {page} / {Math.ceil(data.count / 12)}
          <button
            disabled={page * 12 >= data.count}
            onClick={() => setPage(page + 1)}
          >
            Next
          </button>
        </div>
      )}
    </section>
  );
}
