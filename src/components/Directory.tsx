"use client";
import { useState } from "react";
import Link from "next/link";
import { useLanguage } from "@/context/LanguageContext";
import { api, run, useData, Item } from "./api";
import type { places, rx, listings } from "@/services/external";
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
          {v.application && <a href={v.application}>Official application ↗</a>}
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
        <a href={item.source.url}>Source ↗</a>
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
  featured,
  saved,
}: {
  path: string;
  featured?: boolean;
  saved?: boolean;
}) {
  const [page, set] = useState(1);
  const { data, status } = useData<Item[]>(
    path + (path.includes("?") ? "&" : "?") + "page=" + page,
  );
  return (
    <>
      {status}
      <div className="gridset">
        {data?.slice(0, featured ? 3 : 12).map((item) => (
          <Card item={item} key={item.id} saved={saved} />
        ))}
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
          {meds && (
            <>
              <p>
                Consult a qualified doctor or pharmacist before changing any
                prescribed medicine.
              </p>
              <h2>Compare reviewed alternatives</h2>
              {alternatives.status}
            </>
          )}
          <div className="gridset">
            {[data, ...(alternatives.data ?? [])].map((item) => (
              <Card key={item.id} item={item} reference={data} full />
            ))}
          </div>
          {meds && (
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
        </>
      )}
    </>
  );
}
function Nearby({ q }: { q: string }) {
  type Places = Awaited<ReturnType<typeof places>>;
  const [local, set] = useState<Places>(),
    [product, search] = useState(""),
    [message, note] = useState("");
  const manual = useData<Places>(
    q ? "pharmacies/nearby?q=" + encodeURIComponent(q) : "",
  );
  const products = useData<Awaited<ReturnType<typeof listings>>>(
    product ? "availability?q=" + encodeURIComponent(product) : "",
  );
  return (
    <>
      <h2>Google Maps</h2>
      <p>
        City or PIN searches go to Google Places. Use my location sends your
        coordinates for this search only.
      </p>
      <button
        onClick={() => {
          if (!navigator.geolocation) return note("Use city or PIN instead.");
          note("Locating…");
          navigator.geolocation.getCurrentPosition(
            ({ coords: { latitude, longitude } }) =>
              api("pharmacies/nearby", "POST", { latitude, longitude })
                .then((results) => {
                  set(results);
                  note(results.length ? "" : "No results");
                })
                .catch(() => note("Nearby search unavailable")),
            () => note("Location unavailable. Use city or PIN instead."),
            { timeout: 10000 },
          );
        }}
      >
        Use my location
      </button>
      {message}
      {!local && manual.status}
      <div className="gridset">
        {(local ?? manual.data)?.map((p, i) => (
          <article key={i}>
            <h3>{p.displayName.text}</h3>
            {p.formattedAddress}
            <p>{p.nationalPhoneNumber}</p>
            {p.regularOpeningHours?.weekdayDescriptions?.map((s) => (
              <p key={s}>{s}</p>
            ))}
            {p.distanceKm && <p>{p.distanceKm} km · straight line</p>}
            {p.googleMapsUri && <a href={p.googleMapsUri}>Open map ↗</a>}
            <p>Availability unknown</p>
          </article>
        ))}
      </div>
      <h2>Product listings · Serper</h2>
      <p>Search terms go to Serper. Avoid including personal information.</p>
      <form
        className="row"
        onSubmit={(e) => {
          e.preventDefault();
          search(String(new FormData(e.currentTarget).get("product")));
        }}
      >
        <input required name="product" placeholder="Medicine name" />
        <button>Find listings</button>
      </form>
      {products.status}
      {products.data?.map((p) => (
        <article key={p.link}>
          <a href={p.link}>{p.title}</a> · Listing found — stock unconfirmed
        </article>
      ))}
    </>
  );
}
export function Directory({
  type,
  initial,
}: {
  type: string;
  initial: string;
}) {
  const {
      t: { nav: n },
    } = useLanguage(),
    [filters, set] = useState<Record<string, string>>({ q: initial });
  const { q } = filters,
    med = type === "medicines",
    scheme = type === "schemes";
  const categories = useData<{ category: string }[]>(type + "/categories");
  const concepts = useData<Awaited<ReturnType<typeof rx>>>(
    med && q.length > 2 ? "medicines/rx?q=" + encodeURIComponent(q) : "",
  );
  const path = type + "?" + new URLSearchParams(filters);
  const suggestions = useData<Item[]>(med && q ? path : "");
  function field(k: string) {
    return {
      value: filters[k] ?? "",
      onChange: (e: { target: { value: string } }) =>
        set({ ...filters, [k]: e.target.value }),
    };
  }
  return (
    <>
      <h1>{med ? n.medicines : scheme ? n.schemes : n.pharmacy}</h1>
      {med && (
        <p>
          Open a medicine to compare verified alternatives. Searches of three or
          more characters also query NIH RxNorm. Consult a doctor or pharmacist
          before switching.
        </p>
      )}
      <section className="row">
        <input
          {...field("q")}
          list="matches"
          aria-label="Search directory"
          placeholder={
            med
              ? "Brand or generic name"
              : scheme
                ? "Search schemes"
                : "City or PIN code"
          }
        />
        <datalist id="matches">
          {suggestions.data?.map((m) => (
            <option value={m.name} key={m.id} />
          ))}
        </datalist>
        <select aria-label="Category" {...field("category")}>
          <option value="">All categories</option>
          {categories.data?.map((c) => (
            <option key={c.category}>{c.category}</option>
          ))}
        </select>
        {med && <input placeholder="Manufacturer" {...field("manufacturer")} />}
        {scheme && (
          <>
            <input placeholder="State" {...field("region")} />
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
      </section>
      <Results key={path} path={path} />
      {med && q.length > 2 && (
        <article>
          <h2>NIH RxNorm · US concepts</h2>
          <p>Related search results only. Indian brands may be missing.</p>
          {concepts.status}
          {concepts.data?.map((c) => (
            <p key={c.rxcui}>
              {c.name} · {c.type} · RxCUI {c.rxcui}
            </p>
          ))}
        </article>
      )}
      {!med && !scheme && <Nearby key={q} q={q} />}
    </>
  );
}
