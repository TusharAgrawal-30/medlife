import type { Worker, Line } from "tesseract.js";
import {
  labelKey,
  printedSearches,
  topicalMatches,
  packMatches,
  ingredientMatches,
  formCandidates,
} from "@/services/scan";

async function decodePack(file: File | HTMLCanvasElement) {
  try {
    return await createImageBitmap(file);
  } catch (error) {
    if (!(file instanceof File)) throw error;
    // Some share sheets give HEIC files a JPEG extension and MIME type.
    const header = await file.slice(4, 12).text();
    if (!/^ftyp(heic|heix|hevc|hevx|mif1|msf1)$/.test(header)) throw error;
    const { heicTo } = await import("heic-to/csp");
    return heicTo({ blob: file, type: "bitmap" });
  }
}

export type ScanKind = "search" | "topical" | "brand" | "ingredient" | "form";

export type Reading = {
  pass: "original" | "colour" | "light" | "sideways" | "dark";
  lines: string[][];
  score: number;
};

export async function readPack(worker: Worker, file: File | HTMLCanvasElement) {
  const image = await decodePack(file);
  const canvas = document.createElement("canvas");
  const scale = Math.min(1050 / image.width, 1450 / image.height, 2);
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  const original = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const lines: Line[] = [];
  const readings: Reading[] = [];
  function record(pass: Reading["pass"], current: Line[]) {
    lines.push(...current);
    // Preserve every recognised token and its line, including repeats and
    // low-confidence text. Only the separate suggestion step uses a lexicon.
    const words = current
      .map((line) => line.words.map((w) => w.text.trim()).filter(Boolean))
      .filter((row) => row.length);
    // Repeated units count too. Prefer the original when thresholding
    // doesn't significantly improve legibility, as it can distort letters.
    const legible = current
      .flatMap((line) => line.words)
      .filter((w) => w.confidence >= 75 && /[a-z0-9]{2}/i.test(w.text))
      .reduce((sum, w) => sum + Math.min(w.text.length, 12), 0);
    const score = pass === "original" ? legible * 1.2 : legible;
    if (words.length) readings.push({ pass, lines: words, score });
  }
  const { PSM } = await import("tesseract.js");
  await worker.setParameters({ tessedit_pageseg_mode: PSM.SPARSE_TEXT });
  for (const pass of ["original", "colour", "light", "sideways"] as const) {
    if (pass === "colour" || pass === "light") {
      const mask = ctx.createImageData(canvas.width, canvas.height);
      for (let i = 0; i < original.data.length; i += 4) {
        const r = original.data[i],
          g = original.data[i + 1],
          b = original.data[i + 2];
        const min = Math.min(r, g, b);
        // Isolate coloured print on foil or pale lettering on a dark box.
        const ink = pass === "colour" ? Math.max(r, g, b) - min > 55 : b > 215;
        mask.data[i] = mask.data[i + 1] = mask.data[i + 2] = ink ? 0 : 255;
        mask.data[i + 3] = 255;
      }
      ctx.putImageData(mask, 0, 0);
    }
    const rotated = document.createElement("canvas");
    if (pass === "sideways") {
      ctx.putImageData(original, 0, 0);
      rotated.width = canvas.height;
      rotated.height = canvas.width;
      const c = rotated.getContext("2d")!;
      c.translate(rotated.width, 0);
      c.rotate(Math.PI / 2);
      c.drawImage(canvas, 0, 0);
    }
    const { data } = await worker.recognize(
      pass === "sideways" ? rotated : canvas,
      {},
      { blocks: true },
    );
    const current = (data.blocks ?? []).flatMap((b) =>
      b.paragraphs.flatMap((p) => p.lines),
    );
    record(pass, current);
  }
  // Dark ink on textured silver strips can disappear in the colour pass.
  const mask = ctx.createImageData(canvas.width, canvas.height);
  for (let i = 0; i < original.data.length; i += 4) {
    const ink =
      original.data[i] * 0.299 +
        original.data[i + 1] * 0.587 +
        original.data[i + 2] * 0.114 <
      135;
    mask.data[i] = mask.data[i + 1] = mask.data[i + 2] = ink ? 0 : 255;
    mask.data[i + 3] = 255;
  }
  ctx.putImageData(mask, 0, 0);
  const { data } = await worker.recognize(canvas, {}, { blocks: true });
  const dark = (data.blocks ?? []).flatMap((b) =>
    b.paragraphs.flatMap((p) => p.lines),
  );
  record("dark", dark);
  return { lines, readings: readings.sort((a, b) => b.score - a.score) };
}

export async function suggestPack(
  lines: Line[],
  labels: Set<string>,
  vocabulary: () => Promise<Set<string>>,
): Promise<{ matches: string[]; kind: ScanKind }> {
  const topical = topicalMatches(lines, labels);

  const matches = packMatches(lines, labels);
  const suggestions = matches.length
    ? matches
    : packMatches(lines, labels, true);
  const tablets = suggestions.filter((s) =>
    labels.has("tablet:" + labelKey(s)),
  );
  if (tablets.length && !topical.length)
    return { matches: tablets, kind: "brand" };

  // Sparse OCR splits logos into short fragments. Only discard an isolated
  // title-case fragment when a complete high-confidence word corroborates it.
  // Preserve uppercase release markers and anything next to a name or dose.
  const complete = lines.flatMap((l) =>
    l.words.filter(
      (w) => w.confidence >= 90 && /^[A-Z][a-z]{4,}$/.test(w.text),
    ),
  );
  const headings = lines.filter(
    ({ words }) =>
      !(
        words.length === 1 &&
        /^[A-Z][a-z]$/.test(words[0].text) &&
        complete.some((w) => w.text.startsWith(words[0].text))
      ),
  );
  const generic = ingredientMatches(headings, labels);
  const forms = formCandidates(lines, labels);
  const searches = printedSearches(lines, await vocabulary(), labels);
  // A partial heading such as "Ingredient Tablets" must never outrank
  // the same ingredient with its printed strength and unit.
  const full = searches.filter(
    (s) =>
      s.includes(" ") &&
      labels.has(labelKey(s)) &&
      ![...generic, ...topical].some(
        (heading) =>
          heading.split(" ")[0].toLowerCase() === s.split(" ")[0].toLowerCase(),
      ),
  );
  if (full.length) return { matches: full, kind: "search" };
  if (topical.length) return { matches: topical, kind: "topical" };
  if (generic.length) return { matches: generic, kind: "ingredient" };
  if (forms.length) return { matches: forms, kind: "form" };
  return { matches: searches, kind: "search" };
}
