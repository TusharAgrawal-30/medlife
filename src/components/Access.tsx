"use client";
import { useCopy } from "@/context/LanguageContext";

import { useState } from "react";
import { useLanguage } from "@/context/LanguageContext";
import { useData } from "./api";

type Model = {
  translate: (text: string) => Promise<string>;
  destroy: () => void;
};
type Engine = {
  availability: (pair: Pair) => Promise<string>;
  create: (pair: Pair) => Promise<Model>;
};
type Pair = { sourceLanguage: string; targetLanguage: string };
const languages = [
  "hi",
  "kn",
  "ta",
  "te",
  "ml",
  "mr",
  "bn",
  "gu",
  "pa",
  "ur",
  "or",
  "as",
  "ne",
  "fr",
  "de",
  "es",
  "ar",
];
export function Translate({ text }: { text: string }) {
  const trText = useCopy();
  const { lang } = useLanguage();
  const [target, set] = useState<string>(lang === "en" ? "hi" : lang);
  const [note, message] = useState("");
  const [result, show] = useState("");
  const [busy, loading] = useState(false);
  async function translate() {
    const engine = (window as Window & { Translator?: Engine }).Translator;
    const pair = { sourceLanguage: "en", targetLanguage: target };
    show("");
    loading(true);
    message("Checking device support…");
    let model: Model | undefined;
    try {
      if (!engine || (await engine.availability(pair)) === "unavailable") {
        message(
          "This device cannot translate this language pair. Try another language or your browser’s Translate page option.",
        );
        return;
      }
      message(
        "Preparing translation. Your browser may download a language pack.",
      );
      model = await engine.create(pair);
      show(await model.translate(text));
      message("Machine translation · Check the original before acting.");
    } catch {
      message(
        "Translation could not finish. Check your connection or try another language.",
      );
    } finally {
      model?.destroy();
      loading(false);
    }
  }
  return (
    <details>
      <summary>{trText("Translate on this device")}</summary>
      <p>
        {trText(
          "Medicine names and strengths stay as printed. A language pack may be required.",
        )}
      </p>
      <div className="row">
        <select
          aria-label={trText("Translate into")}
          value={target}
          disabled={busy}
          onChange={(e) => {
            set(e.target.value);
            show("");
            message("");
          }}
        >
          {languages.map((code) => (
            <option value={code} key={code}>
              {new Intl.DisplayNames([code], { type: "language" }).of(code)}
            </option>
          ))}
        </select>
        <button disabled={busy} type="button" onClick={translate}>
          {trText("Translate")}
        </button>
      </div>
      <small role="status">{trText(note)}</small>
      {result && (
        <p lang={target} dir="auto">
          {result}
        </p>
      )}
    </details>
  );
}

export function ProgrammeSearch({ query }: { query: string }) {
  const trText = useCopy();
  const [term, change] = useState(query);
  const [submitted, search] = useState("");
  const result = useData<{ link: string; title: string }[]>(
    submitted ? "india/programmes?q=" + encodeURIComponent(submitted) : "",
  );
  return (
    <section className="resources">
      <h2>{trText("Find more government health programmes")}</h2>
      <p>
        {trText(
          "Search official myScheme pages by state or benefit. Serper receives your search words. Leave out personal information.",
        )}
      </p>
      <form
        className="row"
        onSubmit={(e) => {
          e.preventDefault();
          search(term.trim());
        }}
      >
        <input
          aria-label={trText("Government programme topic")}
          placeholder={trText("e.g. Karnataka hospital cover")}
          value={term}
          maxLength={120}
          onChange={(e) => {
            change(e.target.value);
            search("");
          }}
        />
        <button disabled={!term.trim()}>{trText("Search myScheme")}</button>
      </form>
      {result.data?.length === 0 ? (
        <p role="status">
          {trText("No matching myScheme programmes found for “")}
          {submitted}
          {trText("”. Try another state or benefit.")}
        </p>
      ) : (
        result.status
      )}
      {result.data?.map((x) => (
        <a key={x.link} target="_blank" rel="noreferrer" href={x.link}>
          {x.title} ↗
        </a>
      ))}
    </section>
  );
}
