"use client";
import { useEffect, useRef, useState } from "react";
import { scanOptions } from "@/services/scan";
import { Camera } from "lucide-react";
import { api } from "./api";
let vocabulary: Set<string> | undefined;
async function names(): Promise<Set<string>> {
  return (vocabulary ??= new Set<string>(await api("india/labels")));
}

export function ScanPack({
  choose,
  startLive = false,
}: {
  choose: (value: string) => void;
  startLive?: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [lines, setLines] = useState<string[]>([]);
  const video = useRef<HTMLVideoElement>(null);
  const photo = useRef<HTMLCanvasElement>(null);
  const [mode, setMode] = useState<"idle" | "live" | "review">(
    startLive ? "live" : "idle",
  );
  useEffect(() => {
    if (mode !== "live") return;
    const player = video.current!;
    let disposed = false;
    let stream: MediaStream | undefined;
    const close = () => stream?.getTracks().forEach((t) => t.stop());
    function cancel() {
      setMode("idle");
      setNote("");
    }
    async function start() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: "environment" },
            width: { ideal: 1920 },
          },
          audio: false,
        });
        if (disposed) {
          close();
          return;
        }
        player.srcObject = stream;
        await player.play();
        if (!disposed)
          setNote("Centre the printed name and strength, then capture.");
      } catch {
        if (!disposed) {
          setMode("idle");
          setNote("Camera unavailable. Allow camera access or choose a photo.");
        }
      }
    }
    void start();
    document.addEventListener("visibilitychange", cancel);
    return () => {
      disposed = true;
      close();
      player.srcObject = null;
      document.removeEventListener("visibilitychange", cancel);
    };
  }, [mode]);
  function capture() {
    const v = video.current!,
      c = photo.current!;
    if (!v.videoWidth) return setNote("Wait for the camera preview.");
    c.width = v.videoWidth;
    c.height = v.videoHeight;
    c.getContext("2d")!.drawImage(v, 0, 0);
    setMode("review");
    setNote("Check that the text is in focus.");
  }
  async function scan(file: File | HTMLCanvasElement) {
    setLines([]);
    if (file instanceof File && file.size > 15 * 1024 * 1024)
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
        const [{ data }, labels] = await Promise.all([
          worker.recognize(file, {}, { blocks: true }),
          names(),
        ]);
        const options = scanOptions(
          (data.blocks ?? []).flatMap((block) =>
            block.paragraphs.flatMap((p) => p.lines),
          ),
          labels,
        );
        setLines(options);
        setNote(
          options.length
            ? "Choose the medicine name. Check the spelling, strength and form against the pack before searching."
            : "No clear medicine match. Crop the photo to the name and strength, avoid glare, or type the name.",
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
        aria-label="Medicine pack photo"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) void scan(file);
        }}
      />
      {mode === "live" && (
        <video
          ref={video}
          muted
          playsInline
          aria-label="Camera preview"
          style={{ width: "100%", maxHeight: "45vh" }}
        />
      )}
      <canvas
        ref={photo}
        hidden={mode !== "review"}
        aria-label="Captured medicine pack"
        style={{ maxWidth: "100%", maxHeight: "45vh" }}
      />
      <div className="row">
        {mode === "idle" && (
          <>
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                setLines([]);
                setNote("Starting camera…");
                setMode("live");
              }}
            >
              <Camera size={18} aria-hidden /> Scan medicine pack
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => input.current?.click()}
            >
              Choose photo
            </button>
          </>
        )}
        {mode === "live" && (
          <button type="button" onClick={capture}>
            Capture photo
          </button>
        )}
        {mode === "review" && (
          <>
            <button
              type="button"
              onClick={() => {
                setMode("idle");
                void scan(photo.current!).finally(() => {
                  if (photo.current) photo.current.width = 0;
                });
              }}
            >
              Read label
            </button>
            <button
              type="button"
              onClick={() => {
                photo.current!.width = 0;
                setNote("Starting camera…");
                setMode("live");
              }}
            >
              Retake
            </button>
          </>
        )}
        {mode !== "idle" && (
          <button
            type="button"
            onClick={() => {
              photo.current!.width = 0;
              setMode("idle");
              setNote("");
            }}
          >
            Cancel
          </button>
        )}
      </div>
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
                setNote("Check the name and strength against your pack.");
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
