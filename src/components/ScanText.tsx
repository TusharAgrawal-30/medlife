"use client";

import { useState } from "react";
import { useLanguage } from "@/context/LanguageContext";
import type { Reading } from "./readPack";

const text = {
  en: {
    title: "Text from the photo",
    hint: "Tap words to build a search. Check the spelling and numbers against the label. Only the words you submit are looked up.",
    clear: "Clear scan",
    paddle: "PaddleOCR",
    tight: "PaddleOCR · 2",
    pass: "Text view",
    selected: "Selected words",
    search: "Search medicines",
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
    hint: "खोजने के लिए शब्द चुनें। पैक से वर्तनी और अंक मिलाएँ। केवल आपके भेजे शब्द खोजे जाते हैं।",
    clear: "स्कैन हटाएँ",
    paddle: "PaddleOCR",
    tight: "PaddleOCR · 2",
    pass: "पाठ का दृश्य",
    selected: "चुने हुए शब्द",
    search: "दवाएँ खोजें",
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
    hint: "ಹುಡುಕಲು ಪದಗಳನ್ನು ಆಯ್ಕೆಮಾಡಿ. ಪ್ಯಾಕ್‌ನಲ್ಲಿರುವ ಅಕ್ಷರಗಳು ಮತ್ತು ಸಂಖ್ಯೆಗಳನ್ನು ಪರಿಶೀಲಿಸಿ. ನೀವು ಸಲ್ಲಿಸಿದ ಪದಗಳನ್ನು ಮಾತ್ರ ಹುಡುಕಲಾಗುತ್ತದೆ.",
    clear: "ಸ್ಕ್ಯಾನ್ ಅಳಿಸಿ",
    paddle: "PaddleOCR",
    tight: "PaddleOCR · 2",
    pass: "ಪಠ್ಯ ನೋಟ",
    selected: "ಆಯ್ಕೆ ಮಾಡಿದ ಪದಗಳು",
    search: "ಔಷಧಿ ಹುಡುಕಿ",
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
  clear,
  search,
  busy,
}: {
  readings: Reading[];
  clear: () => void;
  search: (value: string) => void;
  busy: boolean;
}) {
  const { lang } = useLanguage();
  const t = text[lang];
  const [index, setIndex] = useState(0);
  const [chosen, setChosen] = useState<string[]>([]);
  const reading = readings[index];
  const value = reading.lines
    .flatMap((line, i) => line.filter((_, j) => chosen.includes(i + "-" + j)))
    .join(" ");
  return (
    <section className="scanText">
      <div className="row">
        <h3>{t.title}</h3>
        {readings.length > 1 && (
          <select
            aria-label={t.pass}
            value={index}
            onChange={(e) => {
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
                  onClick={() =>
                    setChosen((prev) =>
                      prev.includes(id)
                        ? prev.filter((x) => x !== id)
                        : [...prev, id],
                    )
                  }
                >
                  {word}
                </button>
              );
            })}
          </div>
        ))}
      </div>
      {value && (
        <div className="row">
          <output aria-label={t.selected}>{value}</output>
          <button
            type="button"
            disabled={busy || value.length > 120 || value.length < 2}
            onClick={() => search(value)}
          >
            {t.search}
          </button>
          {value.length > 120 && <small>{value.length} / 120</small>}
        </div>
      )}
    </section>
  );
}
