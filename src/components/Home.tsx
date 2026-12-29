"use client";
import { useCopy } from "@/context/LanguageContext";

import {
  MapPin,
  Pill,
  ShieldCheck,
  ArrowUpRight,
  Columns2,
} from "lucide-react";
import { Guide } from "./Guide";
import Link from "next/link";
import { useLanguage } from "@/context/LanguageContext";
import { SearchBox } from "@/components/Frame";
import { Results } from "@/components/Directory";
export function Actions() {
  const {
    t: { nav: n },
  } = useLanguage();
  return (
    <div className="gridset shortcuts">
      {(
        [
          ["medicines", n.medicines, Pill],
          ["alternatives", n.alternatives, Columns2],
          ["schemes", n.schemes, ShieldCheck],
          ["availability", n.pharmacy, MapPin],
        ] as const
      ).map(([path, name, Icon]) => (
        <Link className="tile" key={path} href={"/" + path}>
          <Icon />
          {name}
          <ArrowUpRight size={18} />
        </Link>
      ))}
    </div>
  );
}
export default function Home() {
  const trText = useCopy();
  const { lang } = useLanguage();
  return (
    <>
      <Guide
        title={
          {
            en: "Find a medicine",
            hi: "अपनी स्वास्थ्य सेवाएँ खोजें",
            kn: "ಆರೋಗ್ಯ ಸೇವೆಗಳನ್ನು ಹುಡುಕಿ",
          }[lang]
        }
        description={trText(
          "Search by brand or ingredient. Check the strength and dosage form against your prescription.",
        )}
      >
        <SearchBox />
      </Guide>
      <Actions />
      <Results path="schemes" featured />
      <Results path="medicines" featured />
      <section className="resources">
        <h2>{trText("Official health resources")}</h2>
        <p>
          {trText(
            "Check the original source for current prices, coverage and application details.",
          )}
        </p>
        <a href="https://janaushadhi.gov.in/">
          {trText("Jan Aushadhi")}{" "}
          <span>{trText("Generic medicines and prices")}</span>
          <ArrowUpRight />
        </a>
        <a href="https://www.myscheme.gov.in/">
          myScheme <span>{trText("Government benefits and eligibility")}</span>
          <ArrowUpRight />
        </a>
        <a href="https://nha.gov.in/">
          {trText("National Health Authority")}{" "}
          <span>{trText("Ayushman Bharat information")}</span>
          <ArrowUpRight />
        </a>
      </section>
    </>
  );
}
