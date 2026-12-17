"use client";
import { useRef, useState } from "react";
import { Camera } from "lucide-react";

export function ScanPack({ choose }: { choose: (value: string) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [lines, setLines] = useState<string[]>([]);
  async function scan(file: File) {
    setLines([]);
    if (file.size > 15 * 1024 * 1024)
      return setNote("Please use a photo smaller than 15 MB.");
    setBusy(true);
    setNote("Reading the pack on this device…");
    try {
      const { createWorker } = await import("tesseract.js");
      const root = location.origin + "/ocr";
      const worker = await createWorker("eng", 1, {
        workerPath: root + "/worker.min.js",
        corePath: root,
        langPath: root,
        workerBlobURL: false,
      });
      try {
        const { data } = await worker.recognize(file);
        const options = [
          ...new Set(
            data.text
              .split(/\n/)
              .map((s) => s.trim())
              .filter((s) => /[A-Za-z]{3}/.test(s) && s.length <= 120),
          ),
        ].slice(0, 10);
        setLines(options);
        setNote(
          options.length
            ? "Choose the medicine name. Check the spelling, strength and form against the pack before searching."
            : "No clear text. Try a close-up in good light or type the name.",
        );
      } finally {
        await worker.terminate();
      }
    } catch {
      setNote(
        "Could not read this photo. Try a clear JPEG or enter the name manually.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="scanPack">
      <input
        hidden
        ref={input}
        type="file"
        accept="image/*"
        capture="environment"
        aria-label="Medicine pack photo"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) void scan(file);
        }}
      />
      <button
        type="button"
        disabled={busy}
        onClick={() => input.current?.click()}
      >
        <Camera size={18} aria-hidden /> Scan medicine pack
      </button>
      <small>
        Photograph the printed English name only. The photo stays on your
        device.
      </small>
      <div role="status">{note}</div>
      {lines.length > 0 && (
        <div className="row">
          {lines.map((line) => (
            <button
              key={line}
              type="button"
              onClick={() => {
                choose(line);
                setLines([]);
                setNote("Review the name in the search box before submitting.");
              }}
            >
              {line}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
