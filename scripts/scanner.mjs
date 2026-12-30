import { copyFile, mkdir, readFile, writeFile } from "node:fs/promises";
import { gunzipSync, gzipSync } from "node:zlib";
import { shuffle, restore } from "../public/model-bytes.mjs";
await mkdir("public/ocr", { recursive: true });
for (const path of [
  "tesseract.js/dist/worker.min.js",
  "tesseract.js-core/tesseract-core-lstm.wasm.js",
  "tesseract.js-core/tesseract-core-simd-lstm.wasm.js",
  ...["eng", "hin", "kan"].map(
    (lang) =>
      `@tesseract.js-data/${lang}/4.0.0_best_int/${lang}.traineddata.gz`,
  ),
])
  await copyFile("node_modules/" + path, "public/ocr/" + path.split("/").pop());
for (const filename of [
  "ort.wasm.min.mjs",
  "ort-wasm-simd-threaded.mjs",
  "ort-wasm-simd-threaded.wasm",
]) {
  await copyFile(
    "node_modules/onnxruntime-web/dist/" + filename,
    "public/ocr/" + filename,
  );
}
await copyFile(
  "node_modules/paddleocr/dist/index.mjs",
  "public/ocr/paddle.mjs",
);

// Fail the build if a packed model cannot be restored byte for byte.
for (const name of [
  "PP-OCRv5_mobile_det.onnx",
  "en_PP-OCRv5_mobile_rec.onnx",
]) {
  const original = await readFile("public/models/" + name);
  const compressed = gzipSync(shuffle(original), { level: 9 });
  if (!original.equals(restore(gunzipSync(compressed))))
    throw new Error("OCR model round trip failed for " + name);
  await writeFile("public/ocr/" + name + ".packed", compressed);
}
