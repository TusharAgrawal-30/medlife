import type { Worker, Line } from "tesseract.js";
import {
  packMatches,
  ingredientMatches,
  formCandidates,
} from "@/services/scan";

export async function readPack(
  worker: Worker,
  file: File | HTMLCanvasElement,
  labels: Set<string>,
) {
  const image = await createImageBitmap(file);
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
  const { PSM } = await import("tesseract.js");
  await worker.setParameters({ tessedit_pageseg_mode: PSM.SPARSE_TEXT });
  for (const pass of ["original", "colour", "light", "sideways"]) {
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
    lines.push(...current);
  }
  // Do not let the first OCR pass trigger a lookup. All preprocessing passes
  // contribute evidence, and the user must confirm even one proposed match.
  const matches = packMatches(lines, labels);
  const suggestions = matches.length
    ? matches
    : packMatches(lines, labels, true);
  if (suggestions.length) return { matches: suggestions, ingredient: false };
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
  lines.push(...dark);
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
  if (generic.length) return { matches: generic, ingredient: true };
  return {
    matches: formCandidates(lines, labels),
    ingredient: false,
    formOnly: true,
  };
}
