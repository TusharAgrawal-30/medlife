import * as ort from "./ocr/ort.wasm.min.mjs";
import { PaddleOcrService } from "./ocr/paddle.mjs";

ort.env.logLevel = "error";
ort.env.wasm.numThreads = 1;
ort.env.wasm.wasmPaths = new URL("./ocr/", self.location.href).href;
async function asset(name) {
  const response = await fetch("/models/" + name);
  if (!response.ok) throw Error("Missing model asset");
  return name.endsWith(".json") ? response.json() : response.arrayBuffer();
}

self.onmessage = async ({ data }) => {
  try {
    const [det, rec, charactersDictionary] = await Promise.all([
      asset("PP-OCRv5_mobile_det.onnx"),
      asset("en_PP-OCRv5_mobile_rec.onnx"),
      asset("characters.json"),
    ]);
    const engine = await PaddleOcrService.createInstance({
      ort,
      modelPreset: "PP-OCRv5_mobile",
      detection: { modelBuffer: det, boxScoreThreshold: 0.48 },
      recognition: { modelBuffer: rec, charactersDictionary },
    });
    // Tight boxes reduce interference from neighbouring lines on dense labels.
    const result = [
      await engine.recognize(data),
      await engine.recognize(data, {
        detection: { unclipRatio: 1.12, maxSideLength: 736 },
      }),
    ];
    // Side panels on bottles often print the name vertically.
    const { width, height } = data;
    if (height > width * 1.3) {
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
