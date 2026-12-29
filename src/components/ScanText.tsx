"use client";

import { useState } from "react";
import { useLanguage } from "@/context/LanguageContext";
import type { Reading } from "./readPack";

const text = {
  en: {
    title: "Text from the photo",
    hint: "Edit the search or tap words from the photo. Check the spelling and numbers against the label. Only the words you submit are looked up.",
    clear: "Clear scan",
    paddle: "PaddleOCR",
    tight: "PaddleOCR · 2",
    pass: "Text view",
    selected: "Selected words",
    search: "Search medicines",
    combined: "Combined readings",
    regions: "Individual lines",
    straightened: "Cropped and straightened",
    original: "Original",
    wide: "Wide print",
    colour: "Colour print",
    light: "Light print",
    sideways: "Sideways",
    dark: "Dark print",
    detail: "Fine print",
    vertical: "Vertical",
  },
  hi: {
    title: "फ़ोटो में लिखा पाठ",
    hint: "खोज में बदलाव करें या फ़ोटो से शब्द चुनें। पैक से वर्तनी और अंक मिलाएँ। केवल आपके भेजे शब्द खोजे जाते हैं।",
    clear: "स्कैन हटाएँ",
    paddle: "PaddleOCR",
    tight: "PaddleOCR · 2",
    pass: "पाठ का दृश्य",
    selected: "चुने हुए शब्द",
    search: "दवाएँ खोजें",
    combined: "संयुक्त पाठ",
    regions: "अलग-अलग पंक्तियाँ",
    straightened: "काटकर सीधा किया गया",
    original: "मूल",
    wide: "चौड़े अक्षर",
    colour: "रंगीन अक्षर",
    light: "हल्के अक्षर",
    sideways: "घुमाकर",
    dark: "गहरे अक्षर",
    detail: "बारीक अक्षर",
    vertical: "लंबवत",
  },
  kn: {
    title: "ಫೋಟೋದಲ್ಲಿರುವ ಪಠ್ಯ",
    hint: "ಹುಡುಕಾಟವನ್ನು ತಿದ್ದಿ ಅಥವಾ ಫೋಟೋದಿಂದ ಪದಗಳನ್ನು ಆಯ್ಕೆಮಾಡಿ. ಪ್ಯಾಕ್‌ನಲ್ಲಿರುವ ಅಕ್ಷರಗಳು ಮತ್ತು ಸಂಖ್ಯೆಗಳನ್ನು ಪರಿಶೀಲಿಸಿ. ನೀವು ಸಲ್ಲಿಸಿದ ಪದಗಳನ್ನು ಮಾತ್ರ ಹುಡುಕಲಾಗುತ್ತದೆ.",
    clear: "ಸ್ಕ್ಯಾನ್ ಅಳಿಸಿ",
    paddle: "PaddleOCR",
    tight: "PaddleOCR · 2",
    pass: "ಪಠ್ಯ ನೋಟ",
    selected: "ಆಯ್ಕೆ ಮಾಡಿದ ಪದಗಳು",
    search: "ಔಷಧಿ ಹುಡುಕಿ",
    combined: "ಸಂಯೋಜಿತ ಪಠ್ಯ",
    regions: "ಪ್ರತ್ಯೇಕ ಸಾಲುಗಳು",
    straightened: "ಕತ್ತರಿಸಿ ನೇರಗೊಳಿಸಿದ ಚಿತ್ರ",
    original: "ಮೂಲ",
    wide: "ಅಗಲ ಅಕ್ಷರಗಳು",
    colour: "ಬಣ್ಣದ ಮುದ್ರಣ",
    light: "ತಿಳಿ ಮುದ್ರಣ",
    sideways: "ತಿರುಗಿಸಿದ",
    dark: "ಗಾಢ ಮುದ್ರಣ",
    detail: "ಸಣ್ಣ ಅಕ್ಷರಗಳು",
    vertical: "ಲಂಬವಾಗಿ",
  },
};

export function ScanText({
  readings,
  suggestion,
  clear,
  search,
  busy,
}: {
  readings: Reading[];
  suggestion?: string;
  clear: () => void;
  search: (value: string) => void;
  busy: boolean;
}) {
  const { lang } = useLanguage();
  const t = text[lang];
  const [index, setIndex] = useState(0);
  const [chosen, setChosen] = useState<string[]>([]);
  const reading = readings[index];
  const [edit, setEdit] = useState<string | undefined>();
  const selected = reading.lines
    .flatMap((line, i) => line.filter((_, j) => chosen.includes(i + "-" + j)))
    .join(" ");
  const value = edit ?? (selected || suggestion || "");
  return (
    <section className="scanText">
      <div className="row">
        <h3>{t.search}</h3>
        {readings.length > 1 && (
          <select
            aria-label={t.pass}
            value={index}
            onChange={(e) => {
              setEdit(undefined);
              setChosen([]);
              setIndex(Number(e.target.value));
            }}
          >
            {readings.map(({ pass }, i) => (
              <option value={i} key={pass}>
                {t[pass]}
              </option>
            ))}
          </select>
        )}
        <button type="button" disabled={busy} onClick={clear}>
          {t.clear}
        </button>
      </div>
      <small>{t.hint}</small>
      <details open={!suggestion}>
        <summary>{t.title}</summary>
        <div className="scanWords" dir="auto">
          {reading.lines.map((line, i) => (
            <div key={i}>
              {line.map((word, j) => {
                const id = i + "-" + j;
                return (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={chosen.includes(id)}
                    onClick={() => {
                      setEdit(undefined);
                      setChosen((prev) =>
                        prev.includes(id)
                          ? prev.filter((x) => x !== id)
                          : [...prev, id],
                      );
                    }}
                  >
                    {word}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </details>

      <div className="row">
        <input
          aria-label={t.selected}
          value={value}
          maxLength={120}
          onChange={(event) => setEdit(event.target.value)}
        />
        <button
          type="button"
          disabled={busy || value.length > 120 || value.trim().length < 2}
          onClick={() => search(value.trim())}
        >
          {t.search}
        </button>
        {value.length > 120 && <small>{value.length} / 120</small>}
      </div>
    </section>
  );
}
