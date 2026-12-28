// OCR is untrusted. Match complete lines only, never supply missing strength digits.
export function labelKey(text: string) {
  return text
    .toLowerCase()
    .replace(/[®™]/g, "")
    .trim()
    .replace(/\s+(tablets?|capsules?)$/, "")
    .replace(/[\s-]+/g, "");
}
export function scanOptions(
  lines: { text: string; confidence: number }[],
  labels: Set<string>,
) {
  const seen = new Set<string>();
  const options: string[] = [];
  for (const { text, confidence } of [...lines].sort(
    (a, b) => b.confidence - a.confidence,
  )) {
    const clean = text.replace(/[®™]/g, "").trim().replace(/\s+/g, " ");
    const key = labelKey(clean);
    if (
      !(confidence >= 72) ||
      !/^([a-z]{3,})[a-z0-9 .-]{0,45}$/i.test(clean) ||
      !labels.has(key) ||
      seen.has(key)
    )
      continue;
    seen.add(key);
    options.push(clean);
    if (options.length === 3) break;
  }
  return options;
}

type Word = {
  text: string;
  confidence: number;
  bbox?: { y0: number; y1: number };
};
export function packMatches(
  lines: { words: Word[] }[],
  labels: Set<string>,
  confirm = false,
) {
  const found = new Map<string, string>();
  const brands = new Set<string>();
  const doses = new Set<string>();
  const text = lines
    .flatMap((l) =>
      l.words.filter((w) => w.confidence >= 50).map((w) => w.text),
    )
    .join(" ");
  // A number beside an explicitly non-milligram unit is not a tablet
  // strength. Check before either compact or spaced token matching, including
  // OCR punctuation between the digits and unit.
  if (
    /\d(?:\s*mg)?[\s.,:;()\[\]-]*(?:(?:[µμ]g|mcg|mc|ug|g|grams?|kg|ml|l|iu|units?)\b|%)/i.test(
      text,
    )
  )
    return [];
  if (
    /\b(?:sr|cr|xr|er|mr|xl|dr|mcg|ml|plus|forte|retard|injection|syrup|suspension|capsules?)\b|\d(?:mg)?\s*[+/]\s*\d|\d\s*(?:mcg|ml|µg|%)|\d\s*mg\s*\//i.test(
      text,
    )
  )
    return [];
  const packCount = (word = "") =>
    /^(?:tabs?|tablets?|capsules?|caps?|pcs?|pieces?|count|packs?|strips?|nos?)\b/i.test(
      word.replace(/^[\s.,:;()\[\]-]+/, ""),
    );
  function add(name: string) {
    const id = labelKey(name).replace(/(\d)mg$/, "$1");
    if (labels.has(id) || labels.has(id + "mg"))
      found.set(id, name.replace(/\s*mg$/i, ""));
  }
  for (const line of lines) {
    const words = line.words.map((w) => ({
      ...w,
      text: w.text.replace(/[®™"':”“]/g, "").trim(),
    }));
    for (let i = 0; i < words.length; i++) {
      const { text, confidence } = words[i];
      if (!(confidence >= 70)) continue;
      const next = words[i + 1];
      if (
        /^[a-z]{3,}-?\d+(?:\.\d+)?(?:mg)?$/i.test(text) &&
        (/mg$/i.test(text) || !packCount(next?.text))
      )
        add(text);
      if (/^[a-z]{3,}$/i.test(text)) {
        const box = words[i].bbox;
        if (!box || box.y1 - box.y0 >= 38) brands.add(text);
        if (
          next?.confidence >= 70 &&
          /^\d+(?:\.\d+)?(?:mg)?$/i.test(next.text) &&
          (/mg$/i.test(next.text) || !packCount(words[i + 2]?.text))
        )
          add(text + " " + next.text);
      }
      if (
        /^\d+(?:\.\d+)?mg$/i.test(text) ||
        (/^\d+(?:\.\d+)?$/.test(text) &&
          next?.confidence >= 50 &&
          /^mg$/i.test(next.text))
      )
        doses.add(text.replace(/mg$/i, ""));
    }
  }
  // A separate strength panel must carry its own unit. Never use pack counts.
  if (confirm && !found.size && doses.size === 1)
    for (const brand of brands) add(brand + " " + [...doses][0]);
  return [...found.values()].filter(
    (name) =>
      !doses.size ||
      (doses.size === 1 && doses.has(name.match(/\d+(?:\.\d+)?$/)?.[0] ?? "")),
  );
}
