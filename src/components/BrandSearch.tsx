"use client";
import { useCopy } from "@/context/LanguageContext";

import { useState } from "react";
import Link from "next/link";
import { useLanguage } from "@/context/LanguageContext";
import type { brandProducts } from "@/services/products";
import { useData, type Item } from "./api";
import { PharmacyLinks } from "./PharmacyLinks";

export function BrandSearch({
  q,
  compact = false,
}: {
  q: string;
  compact?: boolean;
}) {
  const trText = useCopy();
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState("asc");
  const [choice, setChoice] = useState("");
  const { lang } = useLanguage();
  const { data, status } = useData<Awaited<ReturnType<typeof brandProducts>>>(
    "india/brands?" + new URLSearchParams({ q, page: String(page), sort }),
  );
  const reviewed = useData<Item[]>(
    !compact && q.length >= 2 ? "medicines?q=" + encodeURIComponent(q) : "",
  );
  const reviewedList = reviewed.data?.length ? (
    <section>
      <h2>{trText("Reviewed medicines")}</h2>
      {reviewed.data.map((item) => (
        <p key={item.id}>
          <Link href={"/medicines/" + item.id}>
            {(lang !== "en" && item.details.translations?.[lang]?.name) ||
              item.name}{" "}
            · {item.generic} {item.details.strength} {item.details.form}
          </Link>
        </p>
      ))}
    </section>
  ) : null;
  if (!data)
    return (
      <>
        {status}
        {reviewedList}
      </>
    );
  if (!data.count)
    return (
      <>
        {reviewedList ?? (
          <p role="status">
            {trText("No matching medicine found")} · {q}
          </p>
        )}
        {data.suggestion && (
          <p>
            {trText("Did you mean")}{" "}
            <Link href={"/medicines?q=" + encodeURIComponent(data.suggestion)}>
              {data.suggestion}
            </Link>
            ?
          </p>
        )}
        {!compact && q.length >= 3 && <PharmacyLinks key={q} name={q} />}
      </>
    );
  const names = [...new Set(data.items.map((row) => row[0]))];
  const selected = names.length === 1 ? names[0] : choice;
  const normalize = (s: string) => s.toLowerCase().replace(/[ ()-]/g, "");
  function go(next: number) {
    setChoice("");
    setPage(next);
  }
  return (
    <section aria-live="polite">
      <div className="row">
        <h2>
          {
            { en: "Indian medicines", hi: "भारतीय दवाएँ", kn: "ಭಾರತೀಯ ಔಷಧಗಳು" }[
              lang
            ]
          }{" "}
          · {data.count.toLocaleString("en-IN")}
        </h2>
        {data.count > 1 && (
          <select
            aria-label={trText("Sort medicines")}
            value={sort}
            onChange={(e) => {
              go(1);
              setSort(e.target.value);
            }}
          >
            <option value="asc">A–Z</option>
            <option value="desc">Z–A</option>
          </select>
        )}
      </div>
      {!compact && (
        <p>
          {trText("Check the ingredients and strength against your pack.")}{" "}
          <a
            href={
              "https://www.kaggle.com/datasets/rishgeeky/indian-pharmaceutical-products"
            }
            target="_blank"
            rel="noreferrer"
          >
            {trText("Directory source ↗")}
          </a>
        </p>
      )}
      {q && names.length > 1 && (
        <p>
          <select
            className="brandSelect"
            aria-label={trText("Medicine brand")}
            value={choice}
            onChange={(e) => setChoice(e.target.value)}
          >
            <option value="">
              {compact
                ? trText("Choose your medicine brand")
                : trText("All medicines on this page")}
            </option>
            {names.map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
        </p>
      )}
      {compact ? (
        selected && <PharmacyLinks key={selected} name={selected} />
      ) : (
        <div className="gridset directoryCards">
          {data.items.map(([name, composition, maker], index) => {
            if (selected && name !== selected) return null;
            const detail = reviewed.data?.find(
              (m) =>
                normalize(m.name + " " + m.details.form).replace(
                  /(\d)mgtablet$/,
                  "$1tablet",
                ) === normalize(name).replace(/(\d)mgtablet$/, "$1tablet") &&
                normalize(m.generic + " " + m.details.strength) ===
                  normalize(composition),
            );
            return (
              <article className="tile" key={name + maker + index}>
                <h3>{name}</h3>
                <p>{composition.replace(/(\d)(mg|mcg|ml|g)\b/gi, "$1 $2")}</p>
                <small>{maker}</small>
                {detail && (
                  <Link href={"/medicines/" + detail.id}>
                    {trText("View details →")}
                  </Link>
                )}
                <details>
                  <summary>{trText("Find at Indian pharmacies")}</summary>
                  <PharmacyLinks name={name} />
                </details>
              </article>
            );
          })}
        </div>
      )}
      {reviewedList}
      {data.count > 12 && (
        <div>
          <button disabled={page === 1} onClick={() => go(page - 1)}>
            {trText("← Previous")}
          </button>{" "}
          {page} / {Math.ceil(data.count / 12)}{" "}
          <button
            disabled={page * 12 >= data.count}
            onClick={() => go(page + 1)}
          >
            {trText("Next →")}
          </button>
        </div>
      )}
    </section>
  );
}
