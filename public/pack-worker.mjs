import * as ort from "./ocr/ort.wasm.min.mjs";
import { PaddleOcrService } from "./ocr/paddle.mjs";

ort.env.logLevel = "error";
ort.env.wasm.numThreads = 1;
ort.env.wasm.wasmPaths = new URL("./ocr/", self.location.href).href;
async function asset(name, directory = "/models/") {
  const response = await fetch(directory + name);
  if (!response.ok) throw Error("Missing model asset");
  return name.endsWith(".json") ? response.json() : response.arrayBuffer();
}

let model;
async function loadModel() {
  // Otherwise ONNX Runtime starts its download only after both models arrive.
  const [det, rec, charactersDictionary, runtime] = await Promise.all([
    asset("PP-OCRv5_mobile_det.onnx"),
    asset("en_PP-OCRv5_mobile_rec.onnx"),
    asset("characters.json"),
    asset("ort-wasm-simd-threaded.wasm", "/ocr/"),
  ]);
  ort.env.wasm.wasmBinary = runtime;
  try {
    return await PaddleOcrService.createInstance({
      ort,
      modelPreset: "PP-OCRv5_mobile",
      detection: { modelBuffer: det, boxScoreThreshold: 0.48 },
      recognition: { modelBuffer: rec, charactersDictionary },
    });
  } finally {
    delete ort.env.wasm.wasmBinary;
  }
}

// Only retain model sessions. All pixel buffers and OCR output are per message.
self.onmessage = async ({ data }) => {
  if (data.type === "prepare") {
    // A scan can join this promise. Only image messages get a reply.
    try {
      await (model ??= loadModel());
    } catch {
      model = undefined;
    }
    return;
  }
  try {
    const engine = await (model ??= loadModel());
    const tight = await engine.recognize(data, {
      detection: { unclipRatio: 1.12, maxSideLength: 736 },
    });
    // Clean, short labels usually need just one pass. Keep the full-size
    // pass for dense labels, small type and uncertain characters.
    const clear =
      tight.length >= 1 &&
      tight.length <= 8 &&
      tight.every(
        (r) => r.confidence > 0.97 && r.box.height >= 36 && r.text.trim(),
      );
    const result = [clear ? [] : await engine.recognize(data), tight];
    // Side panels on bottles often print the name vertically.
    const { width, height } = data;
    // Skip a third inference when both views agree on a horizontal
    // dosage form and there is no detected vertical text panel.
    const horizontal = result.every((view) =>
      view.some(
        ({ text, confidence }) =>
          confidence > 0.9 &&
          /\b(syrup|suspension|drops?|solution|tablets?|capsules?|cream|ointment|injection|inhaler|spray|lotion)\b/i.test(
            text,
          ),
      ),
    );
    const vertical = result.some((view) =>
      view.some(({ box }) => box.height > box.width * 1.8),
    );
    if (height > width * 1.3 && !clear && (!horizontal || vertical)) {
      const src = new Uint32Array(data.data.buffer);
      const rotated = new Uint32Array(width * height);
      for (let y = 0; y < height; y++)
        for (let x = 0; x < width; x++)
          rotated[x * height + height - 1 - y] = src[y * width + x];
      result.push(
        await engine.recognize(
          {
            width: height,
            height: width,
            data: new Uint8Array(rotated.buffer),
          },
          { detection: { unclipRatio: 1.18 } },
        ),
      );
    }
    self.postMessage({ result });
  } catch (error) {
    self.postMessage({ error: String(error) });
  }
};
