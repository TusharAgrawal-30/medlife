import { copyFile, mkdir } from "node:fs/promises";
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
