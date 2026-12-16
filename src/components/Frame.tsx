"use client";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  HeartPulse,
  LayoutDashboard,
  Pill,
  Columns2,
  ShieldCheck,
  MapPin,
  Bookmark,
  UserRound,
  Settings,
  Menu,
  Moon,
  Search,
} from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { LANGUAGE_LABELS, Language } from "@/i18n/translations";
import { api, run, useData } from "./api";
export function SearchBox() {
  const { t } = useLanguage();
  return (
    <form action="/medicines" className="search">
      <Search size={20} />
      <input
        aria-label="Medicine search"
        name="q"
        placeholder={t.home.placeholderMedicines}
        required
        maxLength={120}
      />
      <button>{t.home.searchNow}</button>
    </form>
  );
}
export function Frame({ children }: { children: React.ReactNode }) {
  const router = useRouter(),
    navigate = (url: string) => {
      router.replace(url);
      router.refresh();
    };
  const path = usePathname(),
    [open, toggle] = useState(false),
    {
      lang,
      setLang,
      t: { nav: n, footer },
    } = useLanguage();
  const user = useData<{ role: string }>(
    "user/profile?view=" + encodeURIComponent(path),
  ).data;
  const links = [
    ["dashboard", "Overview", LayoutDashboard],
    ["medicines", n.medicines, Pill],
    ["alternatives", "Generic alternatives", Columns2],
    ["schemes", n.schemes, ShieldCheck],
    ["availability", n.pharmacy, MapPin],
    ["saved", n.saved, Bookmark],
    ["profile", "Profile", UserRound],
    ["settings", "Settings", Settings],
    ...(user?.role === "ADMIN"
      ? [["admin", "Administration", ShieldCheck] as const]
      : []),
  ] as const;
  const logo = (
    <Link href="/" className="logo">
      <HeartPulse />
      MedLife
    </Link>
  );
  return (
    <div className={(path === "/" ? "home " : "") + (open ? "toggle" : "")}>
      <header>
        <button aria-label="Toggle navigation" onClick={() => toggle(!open)}>
          <Menu />
        </button>
        {logo}
        <span className="crumb">
          /　
          {links.find(([p]) => path.split("/")[1] === p)?.[1] ??
            "Healthcare directory"}
        </span>
        <div className="grow" />
        {path !== "/" && <SearchBox />}
        <select
          aria-label="Language"
          value={lang}
          onChange={(e) => setLang(e.target.value as Language)}
        >
          {Object.entries(LANGUAGE_LABELS).map(([key, v]) => (
            <option key={key} value={key}>
              {v.native}
            </option>
          ))}
        </select>
        <button
          aria-label="Toggle contrast theme"
          onClick={() => document.body.classList.toggle("dark")}
        >
          <Moon size={18} />
        </button>
        {user ? (
          <details>
            <summary>Account</summary>
            <article className="absolute right-4">
              <Link href="/profile">Profile</Link>
              <button
                onClick={() =>
                  run(async () => {
                    await api("auth/logout", "POST", {});
                    navigate("/");
                  })
                }
              >
                Sign out
              </button>
            </article>
          </details>
        ) : (
          <Link href="/login">Sign in</Link>
        )}
      </header>
      <aside>
        {links.map(([p, name, Icon]) => (
          <Link
            key={p}
            href={"/" + p}
            aria-current={path === "/" + p ? "page" : undefined}
            onClick={() => {
              if (window.innerWidth <= 850 || path === "/") toggle(false);
            }}
          >
            <Icon size={19} />
            {name}
          </Link>
        ))}
      </aside>
      <main>
        {children}
        <footer>
          {logo}
          <p>{footer.disclaimerText}</p>
          <small>RxNorm · openFDA · Government portals · Google Maps</small>
        </footer>
      </main>
    </div>
  );
}
