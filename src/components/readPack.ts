import type { Worker as TesseractWorker, Line } from "tesseract.js";
import {
  labelKey,
  printedSearches,
  topicalMatches,
  packMatches,
  ingredientMatches,
  formCandidates,
  variantHint,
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
    | "regions"
    | "straightened"
    | "paddle"
    | "tight"
    | "original"
    | "colour"
    | "light"
    | "sideways"
    | "dark"
    | "detail"
    | "vertical"
    | "wide";
  lines: string[][];
  score: number;
};

async function readPack(
  worker: TesseractWorker,
  file: File | HTMLCanvasElement,
) {
  const image = await decodePack(file);
  const canvas = document.createElement("canvas");
  // Trim empty studio backgrounds before spending the pixel budget on the label.
  const preview = document.createElement("canvas");
  const ratio = Math.min(1, 320 / Math.max(image.width, image.height));
  preview.width = Math.max(1, Math.round(image.width * ratio));
  preview.height = Math.max(1, Math.round(image.height * ratio));
  const probe = preview.getContext("2d")!;
  probe.drawImage(image, 0, 0, preview.width, preview.height);
  const previewPixels = probe.getImageData(
    0,
    0,
    preview.width,
    preview.height,
  ).data;
  let left = preview.width,
    right = -1,
    top = preview.height,
    bottom = -1;
  for (let y = 0; y < preview.height; y++) {
    for (let x = 0; x < preview.width; x++) {
      const i = (y * preview.width + x) * 4;
      if (
        previewPixels[i + 3] < 128 ||
        Math.min(previewPixels[i], previewPixels[i + 1], previewPixels[i + 2]) >
          235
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
    lines.push(...current.map((line) => ({ ...line, pass })));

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
  // Enhance local contrast for fine print on curved or shaded packaging.
  ctx.putImageData(original, 0, 0);
  const detail = document.createElement("canvas");
  detail.width = Math.min(canvas.width * 2, 1800);
  detail.height = Math.min(
    Math.round((canvas.height * detail.width) / canvas.width),
    1900,
  );
  const dc = detail.getContext("2d", { willReadFrequently: true })!;
  dc.drawImage(canvas, 0, 0, detail.width, detail.height);
  const pixels = dc.getImageData(0, 0, detail.width, detail.height);
  dc.filter = "blur(8px)";
  dc.drawImage(detail, 0, 0);
  const background = dc.getImageData(0, 0, detail.width, detail.height);
  for (let i = 0; i < pixels.data.length; i += 4) {
    for (let channel = i; channel < i + 3; channel++) {
      pixels.data[channel] =
        210 + 2.5 * (pixels.data[channel] - background.data[channel]);
    }
  }
  dc.putImageData(pixels, 0, 0);
  // Bottle labels can run in either direction.
  for (const pass of ["detail", "vertical", "wide"] as const) {
    if (pass === "wide") {
      if (canvas.height < 1.3 * canvas.width) continue;
      // Condensed lettering on narrow bottles and cartons. Isolate print
      // using the red channel to separate blue-green ink from pale paper.
      detail.width = Math.min(1500, Math.round(canvas.width * 2.25));
      detail.height = Math.min(1800, Math.round(canvas.height * 1.5));
      dc.drawImage(canvas, 0, 0, detail.width, detail.height);
      const channel = dc.getImageData(0, 0, detail.width, detail.height);
      for (let i = 0; i < channel.data.length; i += 4)
        channel.data[i + 1] = channel.data[i + 2] = channel.data[i];
      dc.putImageData(channel, 0, 0);
    }
    if (pass === "vertical") {
      detail.width = canvas.height;
      detail.height = canvas.width;
      dc.translate(0, detail.height);
      dc.rotate(-Math.PI / 2);
      dc.drawImage(canvas, 0, 0);
    }
    const result = await worker.recognize(detail, {}, { blocks: true });
    record(
      pass,
      (result.data.blocks ?? []).flatMap((b) =>
        b.paragraphs.flatMap((p) => p.lines),
      ),
    );
  }
  // Rank complete views by agreement across passes. Never stitch together
  // strengths or rewrite the underlying tokens, even for very noisy labels.
  const tokens = readings.map(
    ({ lines }) =>
      new Set(
        lines
          .flat()
          .map(labelKey)
          .filter((w) => /^[a-z]{4,}$/.test(w)),
      ),
  );
  for (const [index, reading] of readings.entries()) {
    for (const word of tokens[index]) {
      const support = tokens.filter((view) => view.has(word)).length;
      reading.score += Math.min(9, word.length) * (support - 1);
    }
    if (
      reading.lines.some((row) =>
        /\b(?:eye|ear|nasal) drops?\b/i.test(row.join(" ")),
      )
    )
      reading.score += 18;
    reading.score +=
      reading.lines.filter((row) =>
        /\b(?:eye drops?|tablets?|capsules?|cream|ointment|syrup|solution|suspension|injection)\b/i.test(
          row.join(" "),
        ),
      ).length * 5;
  }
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
  lines: ScanLine[],
  labels: Set<string>,
  vocabulary: () => Promise<Set<string>>,
  adjacent: Line[] = [],
): Promise<{ matches: string[]; kind: ScanKind; spellingHint?: boolean }> {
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
  const words = await vocabulary();
  const searches = printedSearches(lines, words, labels);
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
  return {
    matches: searches.length ? searches : variantHint(lines, labels, words),
    spellingHint: !searches.length,
    kind: "search",
  };
}

type ScanLine = Parameters<typeof packMatches>[0][number] & {
  pass?: string;
};
type Region = {
  text: string;
  confidence: number;
  box: { x: number; width: number; y: number; height: number };
};

// One session per scanner, with bounded lifetime and no shared scan results.
export class ScanSession {
  private worker?: Worker;
  private idle?: number;
  private cancel?: () => void;

  private getWorker() {
    return (this.worker ??= new Worker("/pack-worker.mjs", {
      type: "module",
    }));
  }

  prepare() {
    if (this.worker) return;
    try {
      const worker = this.getWorker();
      worker.onerror = () => this.dispose();
      worker.postMessage({ type: "prepare" });
      // The picker can close without returning a file.
      this.idle = window.setTimeout(() => this.dispose(), 60000);
    } catch {
      // Keep the camera and file picker usable without module workers.
      this.dispose();
    }
  }

  dispose() {
    clearTimeout(this.idle);
    this.worker?.terminate();
    this.worker = undefined;
    this.cancel?.();
    this.cancel = undefined;
  }

  async recognize(width: number, height: number, data: Uint8Array) {
    if (this.cancel) this.dispose();
    clearTimeout(this.idle);
    const worker = this.getWorker();
    let timer: number | undefined;
    try {
      const result = await new Promise<Region[][]>((resolve, reject) => {
        this.cancel = () =>
          reject(new DOMException("Scan cancelled", "AbortError"));
        const timeout = () => reject(Error("OCR timeout"));
        timer = window.setTimeout(timeout, 45000);
        let extended = false;
        worker.onerror = reject;
        worker.onmessageerror = reject;
        worker.onmessage = ({ data }) => {
          // A dense first pass can finish near the deadline. Allow one
          // more window for the remaining views instead of restarting OCR.
          if (data.progress) {
            if (!extended) {
              extended = true;
              clearTimeout(timer);
              timer = window.setTimeout(timeout, 45000);
            }
            return;
          }
          if (data.error) reject(Error(data.error));
          else resolve(data.result);
        };
        worker.postMessage({ width, height, data, reportProgress: true }, [
          data.buffer,
        ]);
      });
      this.idle = window.setTimeout(() => this.dispose(), 60000);
      return result;
    } catch (error) {
      if (this.worker === worker) this.dispose();
      throw error;
    } finally {
      clearTimeout(timer);
      worker.onerror = worker.onmessageerror = worker.onmessage = null;
      if (this.worker === worker) this.cancel = undefined;
    }
  }
}
async function paddle(image: ImageBitmap, session: ScanSession) {
  const canvas = document.createElement("canvas");
  const scale = Math.min(2, 1450 / Math.max(image.width, image.height));
  canvas.width = Math.max(1, Math.round(image.width * scale));
  canvas.height = Math.max(1, Math.round(image.height * scale));
  const { width, height } = canvas;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(image, 0, 0, width, height);
  const data = new Uint8Array(
    ctx.getImageData(0, 0, width, height).data.buffer,
  );
  const views = await session.recognize(width, height, data);
  const readings: Reading[] = [];
  const lines: ScanLine[] = [];
  views.forEach((regions, index) => {
    const pass = (["paddle", "tight", "sideways"] as const)[index];
    let prev: Region["box"] | undefined;
    const rows: string[][] = [];
    let score = 0;
    for (const { text, confidence, box } of regions) {
      const tokens = text
        .trim()
        .replace(/([A-Z]{3,})(?=[A-Z][a-z])/g, "$1 ")
        .split(/\s+/)
        .filter(Boolean);
      if (!tokens.length) continue;
      score += confidence ** 4 * Math.min(20, text.length);
      // OCR may box the numeric value and unit separately. Prefer a
      // complete printed unit over a run of noisy fragments.
      if (/\b\d+(?:\.\d+)?\s*(?:mg|mcg|%)/i.test(text))
        score += 20 * confidence;
      // A leading zero followed immediately by digits may signal a
      // lost decimal point. Deprioritize this view without editing it.
      if (/\b0\d+\s*(?:mg|mcg|%)/i.test(text)) score -= 80;
      const words = tokens.map((text) => ({
        text,
        confidence: 100 * confidence,
        bbox: { y0: box.y, y1: box.y + box.height },
      }));
      // Join neighbouring boxes only on the same baseline within a single view.
      const h = prev ? Math.min(prev.height, box.height) : 0;
      if (
        prev &&
        box.x > prev.x &&
        Math.abs(box.x - prev.x - prev.width) < 0.55 * h &&
        Math.abs(box.y + box.height / 2 - prev.y - prev.height / 2) < 0.32 * h
      ) {
        rows[rows.length - 1].push(...tokens);
        lines[lines.length - 1].words.push(...words);
      } else {
        rows.push(tokens);
        lines.push({ pass, words });
      }
      prev = box;
    }
    if (
      rows.length &&
      !readings.some((r) => JSON.stringify(r.lines) === JSON.stringify(rows))
    )
      readings.push({ pass, lines: rows, score });
  });
  return { lines, readings };
}

export async function scanImage(
  file: File | HTMLCanvasElement,
  session: ScanSession,
  script = "eng",
) {
  if (script === "eng") {
    const image = await decodePack(file);
    try {
      const result = await paddle(image, session);
      if (result.readings.length) return { ...result, adjacent: [] };
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError")
        throw error;
      // Older browsers may lack module workers or WASM SIMD.
    } finally {
      image.close();
    }
  }
  const { createWorker } = await import("tesseract.js");
  const root = location.origin + "/ocr";
  const worker = await createWorker(
    script === "eng" ? "eng" : ["eng", script],
    1,
    {
      workerPath: root + "/worker.min.js",
      corePath: root,
      langPath: root,
      workerBlobURL: false,
    },
  );
  try {
    return await readPack(worker, file);
  } finally {
    await worker.terminate();
  }
}
