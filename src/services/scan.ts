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
  bbox?: { x0?: number; x1?: number; y0: number; y1: number };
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
const packForms = [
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
export function formCandidates(
  lines: { words: Word[] }[],
  labels: Set<string>,
) {
  const forms = packForms;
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

// Require the percentage basis as printed. Pack weight is never a strength.
export function topicalMatches(
  lines: { words: Word[] }[],
  labels: Set<string>,
) {
  const hits = new Set<string>();
  for (const { words } of lines) {
    const line = words
      .map((w) => (w.confidence >= 60 ? w.text : "?"))
      .join(" ");
    if (/[+&]|\band\b/i.test(line)) return [];
    const match =
      /^([a-z]{4,}) (cream|ointment|gel|lotion)(?: (?:i\.?p|b\.?p|u\.?s\.?p)\.?)? (\d+(?:\.\d+)?)\s*%\s*(w\s*\/\s*[wv])(?: \?)*$/i.exec(
        line,
      );
    if (!match) continue;
    const [, name, form, dose, basis] = match;
    const title = (s: string) => s[0].toUpperCase() + s.slice(1).toLowerCase();
    const label =
      title(name) +
      " " +
      dose +
      "% " +
      basis.toLowerCase().replace(/\s/g, "") +
      " " +
      title(form);
    if (!labels.has("topical:" + label.toLowerCase())) return [];
    hits.add(label);
  }
  return hits.size === 1 ? [...hits] : [];
}

// Offer printed search terms, not an inferred product or dose. This path also
// works for products without a tablet strength or a recognised form suffix.
export function printedSearches(
  lines: { words: Word[]; pass?: string }[],
  vocabulary: Set<string>,
  labels: Set<string>,
) {
  const scores = new Map<string, { label: string; score: number }>();
  const ignored =
    /^(?:sterile|each|contains|store|tablet[s]?|capsules?|oral|cream|ointment|drops|syrup|suspension|solution|injection|liquid|water|sugar|free|forte|plus|extra|india|health|care|pharma|medical|keep|from|only|after|before|with|apply|children|warning|daily|dose|dosage|take|pain|relief|cold|mint|orange|flavour|powder|spray|dry|cool|film|coated|soft|external|manufacturer|batch|price|expiry)$/i;
  const form =
    /^(?:tablets?|capsules?|syrup|suspension|solution|drops?|injection|infusion|cream|ointment|gel|spray|inhaler|powder|lotion|patch|sachet|granules|shampoo|suppository|respules|liquid|elixir|lozenges?|soap|wash|oil|paste|emulsion|aerosol|vaccine|rotacaps?|nebuliser|mouthwash)$/i;
  // Test consecutive printed words against catalogue names even when the
  // logo is split over lines. A form suffix is only evidence for a search,
  // never added to the text that the user sees or submits.
  const suffixes = [
    "eyedrop",
    "eyedrops",
    "ophthalmicsolution",
    "drop",
    "syrup",
    "cream",
    "gel",
    "ointment",
    "suspension",
    "solution",
    "drops",
    "injection",
    "inhaler",
    "lotion",
    "spray",
  ];
  const seen = new Map<string, number>();
  const formsSeen = new Set<string>();
  const variants = new Map<string, Set<string>>();
  for (const { words, pass } of lines) {
    // Retain printed variant letters only when independent passes agree.
    if (
      pass &&
      words.length === 2 &&
      words.every((w) => w.confidence >= 65) &&
      /^[A-Z]{2,4}$/.test(words[1].text) &&
      !/^(IP|BP|USP|MG|ML|GM|IU)$/.test(words[1].text)
    ) {
      const key = labelKey(words[0].text) + " " + words[1].text;
      if (!variants.has(key)) variants.set(key, new Set());
      variants.get(key)!.add(pass);
    }
    for (const word of words) {
      if (word.confidence < 60) continue;
      const key = labelKey(word.text);
      seen.set(key, (seen.get(key) ?? 0) + 1);
    }
    const text = labelKey(words.map((w) => w.text).join(" ")).replace(
      /drops$/,
      "drop",
    );
    for (const suffix of suffixes)
      if (text.endsWith(suffix)) formsSeen.add(suffix);
  }
  for (const [index, { words }] of lines.entries()) {
    const tokens = words.map((w) => w.text.replace(/[®™]/g, "").trim());
    for (let i = 0; i < words.length; i++) {
      const token = tokens[i];
      const fragment = tokens[i + 1];
      const a = words[i].bbox,
        b = words[i + 1]?.bbox;
      const close =
        a?.x1 === undefined ||
        b?.x0 === undefined ||
        Math.abs(b.x0 - a.x1) <= Math.max(4, a.y1 - a.y0);
      if (
        fragment &&
        close &&
        /^[a-z]{2,}$/i.test(token) &&
        /^[a-z]{2,}$/i.test(fragment) &&
        words[i].confidence >= 45 &&
        words[i + 1].confidence >= 45
      ) {
        const joined = (token + fragment).toLowerCase();
        if (
          vocabulary.has(joined) &&
          !vocabulary.has(token.toLowerCase()) &&
          !ignored.test(joined)
        ) {
          scores.set(joined, { label: joined, score: 185 });
        }
      }
      const stem = token.split(/[-\d]/)[0].toLowerCase();
      if (
        words[i].confidence < 73 ||
        ignored.test(stem) ||
        !vocabulary.has(stem) ||
        !/^[a-z][a-z0-9-]*$/i.test(token)
      )
        continue;
      const below = lines[index + 1]?.words[0];
      const box = words[0].bbox;
      const adjacent =
        words.length === 1 &&
        box &&
        lines[index].pass === lines[index + 1]?.pass &&
        below?.bbox &&
        below.bbox.y0 >= box.y1 &&
        below.bbox.y0 - box.y1 < box.y1 - box.y0;
      const next = words[i + 1] ?? (adjacent ? below : undefined);
      if (
        next &&
        next.confidence >= 65 &&
        /^[a-z]{2,}$/i.test(next.text) &&
        !/^(eye|ear|nasal|oral|ophthalmic)$/i.test(next.text) &&
        !form.test(next.text)
      ) {
        const phrase = token + " " + next.text;
        if (
          (suffixes.some((s) => labels.has(labelKey(phrase) + s)) ||
            (formsSeen.size &&
              words.length === 2 &&
              (variants.get(labelKey(token) + " " + next.text)?.size ?? 0) >=
                2)) &&
          (scores.get(stem)?.score ?? 0) < 200 + words[i].confidence
        ) {
          scores.set(stem, { label: phrase, score: 200 + words[i].confidence });
        }
      }
      if (
        words.length === 1 &&
        [...formsSeen].some((s) => labels.has(labelKey(token) + s)) &&
        (scores.get(stem)?.score ?? 0) < 180
      ) {
        scores.set(stem, { label: token, score: 180 + words[i].confidence });
      }
      const span = [token];
      let label = token;
      let exact = false;
      for (let j = i + 1; j < Math.min(words.length, i + 7); j++) {
        const part = tokens[j];
        if (words[j].confidence < 65 || !/^[a-z0-9.%/-]+$/i.test(part)) break;
        span.push(part);
        const phrase = span.join(" ");
        if (labels.has(labelKey(phrase)) && !/^\d+$/.test(part)) {
          label = phrase;
          exact = true;
        }
        if (form.test(part)) {
          if (!exact && j === i + 1) label = phrase;
          break;
        }
      }
      if (
        !exact &&
        label === token &&
        (stem.length < 5 ||
          words.length !== 1 ||
          words[i].confidence < 85 ||
          (lines.length > 8 &&
            ((seen.get(stem) ?? 0) < 2 || !labels.has(stem))))
      )
        continue;
      const score =
        (exact ? 300 : label !== token ? 180 : 0) + words[i].confidence;
      if ((scores.get(stem)?.score ?? 0) < score)
        scores.set(stem, { label, score });
    }
  }
  const ranked = [...scores.values()].sort((a, b) => b.score - a.score);
  return ranked
    .filter((v) => v.score >= 180 || ranked[0].score < 180)
    .slice(0, 3)
    .map((v) => v.label);
}

// Search hint only. Never repair numeric text or alter the OCR transcript.
// Require two independent readings and exactly one catalogue spelling for
// a one-letter i/l confusion in a brand followed by a printed variant.
export function variantHint(
  lines: { pass?: string; words: Word[] }[],
  labels: Set<string>,
  vocabulary: Set<string>,
) {
  const evidence = new Map<string, Set<string>>();
  for (const { pass, words } of lines) {
    if (!pass || !words.length || words.some((w) => w.confidence < 80))
      continue;
    const match = /^([A-Z][a-z]{5,})\s*([A-Z]{2,4})$/.exec(
      words.map((w) => w.text).join(" "),
    );
    if (!match) continue;
    const [, stem, variant] = match;
    const key = stem + " " + variant;
    const views = evidence.get(key) ?? new Set<string>();
    views.add(pass);
    evidence.set(key, views);
  }
  const hints = new Set<string>();
  for (const [key, views] of evidence) {
    if (views.size < 2) continue;
    const [stem, variant] = key.split(" ");
    const lower = stem.toLowerCase();
    if (vocabulary.has(lower)) continue;
    for (let i = 1; i < lower.length; i++) {
      if (!"il".includes(lower[i])) continue;
      const candidate =
        lower.slice(0, i) + (lower[i] === "l" ? "i" : "l") + lower.slice(i + 1);
      if (!vocabulary.has(candidate)) continue;
      const name = stem[0] + candidate.slice(1) + " " + variant;
      if (packForms.some((form) => labels.has(labelKey(name + form))))
        hints.add(name);
    }
  }
  return hints.size === 1 ? [...hints] : [];
}
