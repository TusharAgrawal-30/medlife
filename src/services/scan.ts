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

// Read a complete tablet heading, never a dosage instruction elsewhere on the foil.
export function ingredientMatches(
  lines: { words: Word[] }[],
  labels: Set<string>,
) {
  const hits = new Set<string>();
  for (const line of lines) {
    const words = line.words.map((w) => ({
      ...w,
      text: w.text.replace(/^[‘’"“”]+|[’"“”]+$/g, ""),
    }));
    const text = words.map((w) => w.text).join(" ");
    const clear = words
      .filter((w) => w.confidence >= 70)
      .map((w) => w.text)
      .join(" ");
    if (
      /\b(?:extended|modified|delayed|sustained|controlled)\s+release\b|\d\s*mg\s*[+/]|\b(?:sr|cr|xr|mr)\b/i.test(
        clear,
      )
    )
      return [];
    if (!/\btablets?\b/i.test(text)) continue;
    if (/\d\s*(?:mcg|[µμu]g|ml|iu|g|units?)\b/i.test(text)) return [];
    if (
      /\b(?:sr|cr|mr|xr|dr|er|xl|plus|retard|extended|delayed|modified|dispersible|chewable|release|combination|and|with)\b|[+&/]/i.test(
        text,
      )
    )
      return [];
    // A composition statement on foil is useful when the heading is clipped.
    // Require the tablet heading elsewhere, and the explicit unit on this line.
    if (/^each (?:uncoated |coated )?tablet contains?[:;]? /i.test(text)) {
      const tail = words.slice(-4);
      const [drug, standard, quantity, unit] = tail;
      if (
        tail.length === 4 &&
        /^[a-z]{5,}$/i.test(drug.text) &&
        /^(?:i|l)\.?p\.?$/i.test(standard.text) &&
        /^\d+(?:\.\d+)?$/.test(quantity.text) &&
        /^mg$/i.test(unit.text) &&
        tail.every((w) => w.confidence >= 70) &&
        lines.some((l) =>
          l.words.some(
            (w, i) =>
              w.confidence >= 80 &&
              w.text.toLowerCase() === drug.text.toLowerCase() &&
              /^tablets?$/i.test(l.words[i + 1]?.text ?? ""),
          ),
        )
      ) {
        const name = drug.text.toLowerCase() + " " + quantity.text;
        if (labels.has("ingredient:" + name + "mg"))
          hits.add(name[0].toUpperCase() + name.slice(1));
      }
    }
    for (let i = 0; i < words.length; i++) {
      const ingredient = words[i];
      if (
        !/^[a-z]{3,}$/i.test(ingredient.text) ||
        ingredient.confidence < (ingredient.text.length >= 9 ? 60 : 70)
      )
        continue;
      const form = words[i + 1];
      if (!form || !/^tablets?$/i.test(form.text) || form.confidence < 65)
        continue;
      let j = i + 2;
      if (/^(?:i\.?p|b\.?p|u\.?s\.?p)\.?$/i.test(words[j]?.text ?? "")) j++;
      const number = words[j];
      if (!number || number.confidence < 65) continue;
      const dose = /^(\d+(?:\.\d+)?)(mg)?$/i.exec(number.text);
      if (
        !dose ||
        (!dose[2] &&
          !(words[j + 1]?.confidence >= 65 && /^mg$/i.test(words[j + 1].text)))
      )
        continue;
      const name = ingredient.text.toLowerCase() + " " + dose[1];
      if (!labels.has("ingredient:" + name + "mg")) return [];
      hits.add(name[0].toUpperCase() + name.slice(1));
    }
  }
  return hits.size === 1 ? [...hits] : [];
}

// A standalone brand is a search candidate only. Never attach a nearby number
// (it might be the tube weight or bottle volume) or infer interchangeability.
export function formCandidates(
  lines: { words: Word[] }[],
  labels: Set<string>,
) {
  const forms = [
    "Ointment",
    "Gel",
    "Cream",
    "Lotion",
    "Syrup",
    "Suspension",
    "Drops",
    "Solution",
    "Injection",
    "Spray",
    "Powder",
    "Inhaler",
    "Liquid",
    "Shampoo",
    "Patch",
  ];
  const visible = new Set(
    lines.flatMap((l) =>
      l.words
        .filter((w) => w.confidence >= 70)
        .map((w) => w.text.toLowerCase()),
    ),
  );
  const options = new Map<string, string>();
  for (const { words } of lines) {
    if (
      !words.length ||
      words.length > 3 ||
      words.some((w) => w.confidence < 80)
    )
      continue;
    const text = words
      .map((w) => w.text)
      .join(" ")
      .replace(/[®™]/g, "")
      .trim();
    const name = text.replace(
      new RegExp(" (" + forms.join("|") + ")$", "i"),
      "",
    );
    if (!/^[a-z]{5,}(?:[ -][a-z]{1,12}){0,2}$/i.test(name)) continue;
    for (const form of forms) {
      const id = labelKey(name + form);
      if (!labels.has(id)) continue;
      if (
        !visible.has(form.toLowerCase()) &&
        (name.length < 6 || forms.some((f) => visible.has(f.toLowerCase())))
      )
        continue;
      options.set(id, name + " " + form);
    }
  }
  return options.size <= 3 ? [...options.values()] : [];
}
