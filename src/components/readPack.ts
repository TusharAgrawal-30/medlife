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
  pass:
    | "combined"
    | "original"
    | "straightened"
    | "regions"
    | "colour"
    | "light"
    | "sideways"
    | "dark";
  lines: string[][];
  score: number;
};

export async function readPack(worker: Worker, file: File | HTMLCanvasElement) {
  const image = await decodePack(file);
  const canvas = document.createElement("canvas");
  // Trim empty studio backgrounds before spending the pixel budget on the label.
  const preview = document.createElement("canvas");
  const ratio = Math.min(1, 320 / Math.max(image.width, image.height));
  preview.width = Math.max(1, Math.round(image.width * ratio));
  preview.height = Math.max(1, Math.round(image.height * ratio));
  const probe = preview.getContext("2d")!;
  probe.drawImage(image, 0, 0, preview.width, preview.height);
  const pixels = probe.getImageData(0, 0, preview.width, preview.height).data;
  let left = preview.width,
    right = -1,
    top = preview.height,
    bottom = -1;
  for (let y = 0; y < preview.height; y++) {
    for (let x = 0; x < preview.width; x++) {
      const i = (y * preview.width + x) * 4;
      if (
        pixels[i + 3] < 128 ||
        Math.min(pixels[i], pixels[i + 1], pixels[i + 2]) > 235
      )
        continue;
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
    }
  }
  const sx = right < left ? 0 : Math.max(0, (left - 4) / ratio);
  const sy = bottom < top ? 0 : Math.max(0, (top - 4) / ratio);
  const width =
    right < left
      ? image.width
      : Math.min(image.width, (right + 5) / ratio) - sx;
  const height =
    bottom < top
      ? image.height
      : Math.min(image.height, (bottom + 5) / ratio) - sy;
  const scale = Math.min(1600 / width, 1800 / height, 3);
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(
    image,
    sx,
    sy,
    width,
    height,
    0,
    0,
    canvas.width,
    canvas.height,
  );
  const full = document.createElement("canvas");
  const fullScale = Math.min(1050 / image.width, 1450 / image.height, 2);
  full.width = Math.max(1, Math.round(image.width * fullScale));
  full.height = Math.max(1, Math.round(image.height * fullScale));
  const fullCtx = full.getContext("2d")!;
  fullCtx.fillStyle = "white";
  fullCtx.fillRect(0, 0, full.width, full.height);
  fullCtx.drawImage(image, 0, 0, full.width, full.height);
  image.close();
  const original = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const lines: Line[] = [];
  const adjacent: Line[] = [];
  const readings: Reading[] = [];
  function record(pass: Reading["pass"], current: Line[]) {
    lines.push(...current);
    // Wrapped headings on the same panel can put concentration on the next line.
    for (let i = 1; i < current.length; i++) {
      const first = current[i - 1],
        next = current[i];
      const height = Math.max(1, first.bbox.y1 - first.bbox.y0);
      const gap = next.bbox.y0 - first.bbox.y1;
      if (
        gap >= -height / 4 &&
        gap < height &&
        Math.abs(first.bbox.x0 - next.bbox.x0) < height * 2
      ) {
        adjacent.push({ ...first, words: [...first.words, ...next.words] });
      }
    }
    // Preserve every recognised token and its line, including repeats and
    // low-confidence text. Only the separate suggestion step uses a lexicon.
    const words = current
      .map((line) => line.words.map((w) => w.text.trim()).filter(Boolean))
      .filter((row) => row.length);
    // Repeated units count too. Prefer the original when thresholding
    // doesn't significantly improve legibility, as it can distort letters.
    const legible = current
      .flatMap((line) => line.words)
      .filter((w) => w.confidence >= 75 && /[\p{L}\p{N}]/u.test(w.text))
      .reduce((sum, w) => sum + Math.min(w.text.length, 12), 0);
    const units = current
      .flatMap((line) => line.words)
      .filter(
        (w) => w.confidence >= 65 && /^(?:mg|mcg|ml|g|%)$/i.test(w.text),
      ).length;
    const score = legible * (pass === "original" ? 1.05 : 1) + units * 8;
    if (words.length) readings.push({ pass, lines: words, score });
  }
  const { PSM } = await import("tesseract.js");
  await worker.setParameters({ tessedit_pageseg_mode: PSM.SPARSE_TEXT });
  for (const pass of [
    "original",
    "straightened",
    "colour",
    "light",
    "sideways",
  ] as const) {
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
      pass === "sideways" ? rotated : pass === "original" ? full : canvas,
      { rotateAuto: pass === "straightened" },
      { blocks: true },
    );
    const current = (data.blocks ?? []).flatMap((b) =>
      b.paragraphs.flatMap((p) => p.lines),
    );
    record(pass, current);
    if (pass === "original" && current.length > 0 && current.length <= 12) {
      const refined: Line[] = [];
      await worker.setParameters({ tessedit_pageseg_mode: PSM.SINGLE_LINE });
      for (const line of current) {
        const { x0, x1, y0, y1 } = line.bbox;
        if (y1 <= y0 || x1 <= x0) continue;
        const region = document.createElement("canvas");
        const zoom = Math.min(2, 2400 / (x1 - x0));
        region.width = Math.ceil((x1 - x0) * zoom) + 24;
        region.height = Math.ceil((y1 - y0) * zoom) + 24;
        const context = region.getContext("2d")!;
        context.fillStyle = "white";
        context.fillRect(0, 0, region.width, region.height);
        context.drawImage(
          full,
          x0,
          y0,
          x1 - x0,
          y1 - y0,
          12,
          12,
          region.width - 24,
          region.height - 24,
        );
        const result = await worker.recognize(region, {}, { blocks: true });
        const found =
          result.data.blocks?.flatMap((b) =>
            b.paragraphs.flatMap((p) => p.lines),
          ) ?? [];
        refined.push(
          ...found.map((item) => ({
            ...item,
            bbox: line.bbox,
            words: item.words.map((word) => ({
              ...word,
              bbox: {
                x0: x0 + (word.bbox.x0 - 12) / zoom,
                x1: x0 + (word.bbox.x1 - 12) / zoom,
                y0: y0 + (word.bbox.y0 - 12) / zoom,
                y1: y0 + (word.bbox.y1 - 12) / zoom,
              },
            })),
          })),
        );
      }
      record("regions", refined);
      await worker.setParameters({ tessedit_pageseg_mode: PSM.SPARSE_TEXT });
    }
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
  readings.sort((a, b) => b.score - a.score);
  // Preserve each raw pass. Reconcile a confused l/I only with the same
  // printed quantity on the same line in another pass, never from a guess.
  const best = readings[0];
  if (best) {
    const combined = best.lines.map((line, i) =>
      line.map((word, j) => {
        if (!/^m[iI]$/.test(word) || !/^\d+(?:\.\d+)?$/.test(line[j - 1]))
          return word;
        const alternate = readings.find((reading) => {
          const other = reading.lines[i];
          return (
            other?.length === line.length &&
            /^ml$/i.test(other[j]) &&
            line.every((token, k) => k === j || token === other[k])
          );
        });
        return alternate?.lines[i][j] ?? word;
      }),
    );
    if (
      combined.some((line, i) =>
        line.some((word, j) => word !== best.lines[i][j]),
      )
    )
      readings.unshift({
        pass: "combined",
        lines: combined,
        score: best.score,
      });
  }
  return { lines, adjacent, readings };
}

export async function suggestPack(
  lines: Line[],
  labels: Set<string>,
  vocabulary: () => Promise<Set<string>>,
  adjacent: Line[] = [],
): Promise<{ matches: string[]; kind: ScanKind }> {
  const topical = topicalMatches([...lines, ...adjacent], labels);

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
