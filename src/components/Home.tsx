"use client";
import {
  MapPin,
  Pill,
  ShieldCheck,
  ArrowUpRight,
  HeartPulse,
} from "lucide-react";
import Link from "next/link";
import { useLanguage } from "@/context/LanguageContext";
import { SearchBox } from "@/components/Frame";
import { Results } from "@/components/Directory";
export function Actions() {
  const {
    t: { nav: n },
  } = useLanguage();
  return (
    <div className="gridset">
      {(
        [
          ["medicines", n.medicines, Pill],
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
  const { lang, t } = useLanguage();
  return (
    <>
      <section className="hero">
        <HeartPulse className="art" strokeWidth={1} />
        <small>MEDLIFE　 /　 INDIA</small>
        <h1>
          {
            {
              en: (
                <>
                  Find care with
                  <br />
                  <em>confidence.</em>
                </>
              ),
              hi: "अपनी स्वास्थ्य सेवाएँ खोजें",
              kn: "ಆರೋಗ್ಯ ಸೇವೆಗಳನ್ನು ಹುಡುಕಿ",
            }[lang]
          }
        </h1>
        <SearchBox />
      </section>
      <Actions />
      <h2>{t.nav.medicines}</h2>
      <Results path="medicines" featured />
      <h2>{t.home.featuredTitle}</h2>
      <Results path="schemes" featured />
      <article>
        <h2>How MedLife works</h2>
        <p>
          Search by brand or ingredient, compare reviewed formulations and open
          the source to check dates. For public benefits, review documents and
          apply directly on the official portal.
        </p>
        <p>
          US references are separate from Indian catalogue records. A product
          listing does not confirm stock. Check directly with the pharmacy.
        </p>
      </article>
    </>
  );
}
