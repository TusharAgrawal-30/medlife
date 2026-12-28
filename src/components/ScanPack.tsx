"use client";
import { useEffect, useRef, useState } from "react";
import { labelKey } from "@/services/scan";
import { readPack } from "./readPack";
type Product = [string, string, string];
type Match = { row: Product; other: Product[] };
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
  choose?: (value: string) => void;
  startLive?: boolean;
}) {
  const active = useRef(true);
  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
    };
  }, []);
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
  const [match, setMatch] = useState<Match>();
  async function lookup(name: string) {
    setBusy(true);
    setLines([]);
    if (!active.current) return;
    setNote("Checking the Indian medicine directory…");
    try {
      const { items }: { items: Match[] } = await api(
        "india/compare?q=" + encodeURIComponent(name),
      );
      const id = labelKey(name).replace(/(\d)mg$/, "$1");
      const exact = items.filter(
        ({ row }) =>
          labelKey(row[0]).replace(/(\d)mg$/, "$1") === id &&
          / Tablet$/i.test(row[0]) &&
          /\d/.test(id) &&
          row[1]
            .toLowerCase()
            .replace(/ /g, "")
            .endsWith("(" + id.match(/\d+(?:\.\d+)?$/)?.[0] + "mg)") &&
          !row[1].includes("+"),
      );
      const unique = new Map(exact.map((m) => [JSON.stringify(m.row), m]));
      if (unique.size !== 1) {
        setNote(
          "Could not confirm one tablet strength. Check the pack and type the full name and strength.",
        );
        return;
      }
      setMatch(exact[0]);
      if (active.current) choose?.(name);
      setNote(
        "Possible match. Check the name, strength and form against your pack.",
      );
    } catch {
      setNote("Directory unavailable. Try again shortly.");
    } finally {
      setBusy(false);
    }
  }
  async function scan(file: File | HTMLCanvasElement) {
    setLines([]);
    setMatch(undefined);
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
        const { matches: options, automatic } = await readPack(
          worker,
          file,
          await names(),
        );
        if (automatic) return await lookup(options[0]);
        setLines(options);
        setNote(
          options.length
            ? "Confirm only if the brand and strength below match your tablet pack in milligrams (mg)."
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
                setMatch(undefined);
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
        Frame the English brand and strength together. Tilt shiny strips away
        from glare. Photos stay on this device. MedLife looks up the matched
        name and strength.
      </small>
      <div role="status">{note}</div>
      {match && (
        <article className="tile">
          <h3>{match.row[0]}</h3>
          <p>
            {match.row[1]} · {match.row[2]}
          </p>
          <details open>
            <summary>Generic alternatives</summary>
            <p>
              Ask a pharmacist before switching. These listings compare
              ingredient, strength and tablet form.
            </p>
            {match.other.length ? (
              <ul>
                {match.other.map(([brand, composition, maker], i) => (
                  <li key={brand + i}>
                    <strong>{brand}</strong> · {composition} · {maker}
                  </li>
                ))}
              </ul>
            ) : (
              <p>No matching alternatives in the directory.</p>
            )}
          </details>
        </article>
      )}
      {lines.length > 0 && (
        <div className="row">
          {lines.map((line) => (
            <button key={line} type="button" onClick={() => void lookup(line)}>
              {line} mg
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
