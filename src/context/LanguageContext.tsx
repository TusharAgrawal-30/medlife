"use client";

import React, {
  createContext,
  useContext,
  useEffect,
  useSyncExternalStore,
} from "react";
import { Language, TRANSLATIONS, UITranslations } from "@/i18n/translations";

interface LanguageContextValue {
  lang: Language;
  setLang: (lang: Language) => void;
  t: UITranslations;
}

const LanguageContext = createContext<LanguageContextValue>({
  lang: "en",
  setLang: () => {},
  t: TRANSLATIONS.en,
});

const STORAGE_KEY = "lifelinecare_lang";

function subscribe(listener: () => void) {
  window.addEventListener("storage", listener);
  window.addEventListener("languagechange", listener);
  return () => {
    window.removeEventListener("storage", listener);
    window.removeEventListener("languagechange", listener);
  };
}
let fallback: Language = "en";
function snapshot(): Language {
  try {
    const v = localStorage.getItem(STORAGE_KEY);
    if (v === "en" || v === "hi" || v === "kn") return v;
  } catch {}
  return fallback;
}
function setLang(next: Language) {
  fallback = next;
  try {
    localStorage.setItem(STORAGE_KEY, next);
  } catch {}
  window.dispatchEvent(new Event("languagechange"));
}
export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const lang = useSyncExternalStore(subscribe, snapshot, () => "en" as const);
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  return (
    <LanguageContext.Provider value={{ lang, setLang, t: TRANSLATIONS[lang] }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}

import { localize } from "@/i18n/messages";
export function useCopy() {
  const { lang } = useLanguage();
  return (text: string) => localize(lang, text);
}
