import { restore } from "./model-bytes.mjs";

async function asset(name, directory = "/models/") {
  const response = await fetch(directory + name);
  if (!response.ok) throw Error("Missing model asset");
  return name.endsWith(".json") ? response.json() : response.arrayBuffer();
}

async function weights(name) {
  if (typeof DecompressionStream !== "undefined") {
    try {
      const response = await fetch("/ocr/" + name + ".packed");
      if (!response.ok || !response.body) throw Error("Missing packed model");
      const stream = response.body.pipeThrough(new DecompressionStream("gzip"));
      const packed = await new Response(stream).arrayBuffer();
      return restore(new Uint8Array(packed)).buffer;
    } catch {
      // Older deployments and browsers can still load the original ONNX.
    }
  }
  return asset(name);
}

// On higher-memory devices the two independent views can run concurrently.
// Share the downloaded assets by structured clone, never a second download.
let helper;
let helperReady;
function stopHelper() {
  helper?.terminate();
  helper = undefined;
  helperReady = undefined;
}

function fullView(image) {
  const worker = helper;
  if (!worker) return;
  return new Promise((resolve) => {
    const fail = () => {
      stopHelper();
      resolve(null);
    };
    worker.onerror = worker.onmessageerror = fail;
    worker.onmessage = ({ data }) => {
      worker.onmessage = worker.onmessageerror = null;
      worker.onerror = stopHelper;
      if (data.error) fail();
      else resolve(data.result);
    };
    try {
      worker.postMessage({ type: "full", image });
    } catch {
      fail();
    }
  });
}

let model;
async function loadModel(shared) {
  if (
    !shared &&
    navigator.hardwareConcurrency >= 4 &&
    navigator.deviceMemory >= 8
  ) {
    try {
      helper = new Worker(self.location.href, { type: "module" });
      helper.onerror = stopHelper;
    } catch {
      stopHelper();
    }
  }
  const [[det, rec, charactersDictionary, runtime], ort, { PaddleOcrService }] =
    await Promise.all([
      shared ??
        Promise.all([
          weights("PP-OCRv5_mobile_det.onnx"),
          weights("en_PP-OCRv5_mobile_rec.onnx"),
          asset("characters.json"),
          asset("ort-wasm-simd-threaded.wasm", "/ocr/"),
        ]),
      import("./ocr/ort.wasm.min.mjs"),
      import("./ocr/paddle.mjs"),
    ]);
  if (helper) {
    // Let the nested worker finish initialization before a synchronous WASM
    // pass can block its startup. Fall back to one engine on failure.
    const worker = helper;
    helperReady = new Promise((resolve) => {
      const finish = (ready) => {
        clearTimeout(timer);
        worker.onmessage = worker.onmessageerror = null;
        worker.onerror = stopHelper;
        if (!ready) stopHelper();
        resolve();
      };
      const timer = setTimeout(() => finish(false), 2000);
      worker.onerror = worker.onmessageerror = () => finish(false);
      worker.onmessage = ({ data }) => finish(data.ready);
      try {
        worker.postMessage({
          type: "prepare",
          shared: [det, rec, charactersDictionary, runtime],
        });
      } catch {
        finish(false);
      }
    });
  }
  ort.env.logLevel = "error";
  ort.env.wasm.numThreads = 1;
  ort.env.wasm.wasmPaths = new URL("./ocr/", self.location.href).href;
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
    // Only the nested worker acknowledges preparation.
    try {
      await (model ??= loadModel(data.shared));
      if (data.shared) self.postMessage({ ready: true });
    } catch {
      stopHelper();
      if (data.shared) self.postMessage({ error: true });
      model = undefined;
    }
    return;
  }
  try {
    if (data.type === "full") {
      const engine = await model;
      self.postMessage({ result: await engine.recognize(data.image) });
      return;
    }
    const engine = await (model ??= loadModel());
    await helperReady;
    const parallel = fullView(data);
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
    if (data.reportProgress && tight.length > 8)
      self.postMessage({ progress: true });
    if (clear && parallel) stopHelper();
    const full = clear
      ? []
      : ((await parallel) ?? (await engine.recognize(data)));
    const result = [full, tight];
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
