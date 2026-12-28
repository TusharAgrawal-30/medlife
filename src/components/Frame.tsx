"use client";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ScanPack } from "./ScanPack";
import { Products } from "./Directory";
import { Camera } from "lucide-react";
import { useRef, useState } from "react";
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
  const dialog = useRef<HTMLDialogElement>(null);
  const [show, toggle] = useState(false);
  const [name, setName] = useState("");
  return (
    <>
      <form action="/medicines" className="search">
        <Search size={20} />
        <input
          aria-label="Medicine search"
          name="q"
          placeholder={t.home.placeholderMedicines}
          required
          maxLength={120}
        />
        <button
          type="button"
          className="cameraSearch"
          aria-label="Scan medicine pack"
          aria-haspopup="dialog"
          onClick={() => {
            toggle(true);
            dialog.current?.showModal();
          }}
        >
          <Camera size={22} />
        </button>
        <button>{t.home.searchNow}</button>
      </form>
      <dialog
        className="packDialog"
        ref={dialog}
        aria-labelledby="scanTitle"
        onClose={() => {
          toggle(false);
          setName("");
        }}
      >
        <button type="button" onClick={() => dialog.current?.close()}>
          Close
        </button>
        <h2 id="scanTitle">{name || "Scan medicine pack"}</h2>
        {show &&
          (!name ? (
            <>
              <p>
                Select the medicine name to look it up in MedLife. Only the
                selected text is sent.
              </p>
              <ScanPack startLive choose={setName} />
            </>
          ) : (
            <>
              <div className="row">
                <button type="button" onClick={() => setName("")}>
                  Scan again
                </button>
                <Link href={"/alternatives?q=" + encodeURIComponent(name)}>
                  Edit search →
                </Link>
              </div>
              <Products path={"india/compare?q=" + encodeURIComponent(name)} />
            </>
          ))}
      </dialog>
    </>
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
    ["alternatives", n.alternatives, Columns2],
    ["schemes", n.schemes, ShieldCheck],
    ["availability", n.pharmacy, MapPin],
    ["saved", n.saved, Bookmark],
    ["profile", "Profile", UserRound],
    ["settings", "Settings", Settings],
    ...(user?.role === "ADMIN"
      ? [["admin", "Administration", ShieldCheck] as const]
      : []),
  ] as const;
  return (
    <div
      className="shell"
      onKeyDown={(e) => {
        if (open && e.key === "Escape") {
          toggle(false);
          document.getElementById("menu")?.focus();
        }
      }}
    >
      <a className="skip" href="#content">
        Skip to content
      </a>
      <header>
        <button
          id="menu"
          aria-expanded={open}
          aria-controls="routes"
          aria-label="Menu"
          onClick={() => toggle(!open)}
        >
          <Menu />
        </button>
        <Link href="/" className="logo" onClick={() => toggle(false)}>
          <HeartPulse />
          MedLife
        </Link>
        <nav id="routes" className={open ? "expanded" : ""}>
          {links.slice(1, 6).map(([route, title]) => (
            <Link
              key={route}
              href={"/" + route}
              aria-current={path.split("/")[1] === route ? "page" : undefined}
              onClick={() => toggle(false)}
            >
              {title}
            </Link>
          ))}
        </nav>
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
          aria-label="Switch theme"
          onClick={() => document.body.classList.toggle("dark")}
        >
          <Moon size={18} />
        </button>
        {user ? (
          <details>
            <summary>Account</summary>
            <article className="accountlinks">
              {links
                .filter(([k]) =>
                  ["profile", "settings", "dashboard", "admin"].includes(k),
                )
                .map(([k, v]) => (
                  <Link
                    key={k}
                    href={"/" + k}
                    onClick={(e) =>
                      e.currentTarget
                        .closest("details")
                        ?.removeAttribute("open")
                    }
                  >
                    {v}
                  </Link>
                ))}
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
          <Link className="signin" href="/login">
            Sign in
          </Link>
        )}
      </header>
      <main id="content" tabIndex={-1}>
        {children}
        <footer>
          <strong>MedLife</strong>
          <p>{footer.disclaimerText}</p>
          <small>RxNorm · openFDA · Government portals · OpenStreetMap</small>
        </footer>
      </main>
    </div>
  );
}
