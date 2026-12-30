"use client";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { labelKey } from "@/services/scan";
import { BrandSearch } from "./BrandSearch";
import { ScanText } from "./ScanText";
import {
  ScanSession,
  scanImage,
  suggestPack,
  type Reading,
  type ScanKind,
} from "./readPack";
type Product = [string, string, string];
type Match = { row: Product; other: Product[] };
import { Camera } from "lucide-react";
import { api } from "./api";
import { useLanguage } from "@/context/LanguageContext";
import { scannerCopy, type ScannerKey } from "./scannerCopy";
let vocabulary: Set<string> | undefined;
async function names(): Promise<Set<string>> {
  if (!vocabulary) {
    const labels = new Set<string>(await api("india/labels"));
    for (const label of labels)
      if (label.startsWith("tablet:")) labels.add(label.slice(7));
    vocabulary = labels;
  }
  return vocabulary;
}

let words: Set<string> | undefined;
async function searchWords() {
  return (words ??= new Set<string>(await api("india/scan-words")));
}

export function ScanPack({
  choose,
  startLive = false,
  searchOnly = false,
}: {
  choose?: (value: string) => void;
  startLive?: boolean;
  searchOnly?: boolean;
}) {
  const { lang } = useLanguage();
  const copy = scannerCopy[lang];
  const [script, setScript] = useState("eng");
  const active = useRef(true);
  const [session] = useState(() => new ScanSession());
  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
      session.dispose();
    };
  }, [session]);
  const controls = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // Only warm a visible search scanner on a fast connection. Keep
    // data-saving, slow and unknown networks on explicit user intent.
    const connection = (
      navigator as Navigator & {
        connection?: {
          saveData?: boolean;
          effectiveType?: string;
          downlink?: number;
        };
      }
    ).connection;
    if (
      !searchOnly ||
      script !== "eng" ||
      !controls.current ||
      !connection ||
      connection.saveData ||
      connection.effectiveType !== "4g" ||
      (connection.downlink ?? 0) < 5 ||
      typeof IntersectionObserver === "undefined"
    )
      return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting || document.hidden) return;
      observer.disconnect();
      session.prepare();
    });
    observer.observe(controls.current);
    return () => observer.disconnect();
  }, [searchOnly, script, session]);
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<ScannerKey | "">("");
  const [kind, setKind] = useState<ScanKind>("brand");
  const formOnly = kind === "form" || kind === "topical" || kind === "search";
  const ingredient = kind === "ingredient";
  const [readings, setReadings] = useState<Reading[]>([]);
  const [lines, setLines] = useState<string[]>([]);
  const video = useRef<HTMLVideoElement>(null);
  const photo = useRef<HTMLCanvasElement>(null);
  const [mode, setMode] = useState<"idle" | "live" | "review">(
    startLive ? "live" : "idle",
  );
  useEffect(() => {
    if (mode === "live" && script === "eng") session.prepare();
  }, [mode, script, session]);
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
        if (!disposed) setNote("centre");
      } catch {
        if (!disposed) {
          setMode("idle");
          setNote("unavailable");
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
    if (!v.videoWidth) return setNote("wait");
    c.width = v.videoWidth;
    c.height = v.videoHeight;
    c.getContext("2d")!.drawImage(v, 0, 0);
    setMode("review");
    setNote("focus");
  }
  const [searchTerm, setSearchTerm] = useState("");
  const [match, setMatch] = useState<Match>();
  async function lookup(name: string) {
    setBusy(true);
    setLines([]);
    if (!active.current) return;
    setNote("checking");
    try {
      if (searchOnly || kind === "search") {
        const query = ingredient ? name + " mg Tablet" : name;
        if (active.current) choose?.(query);
        if (searchOnly) {
          setNote("formPossible");
          return;
        }
        const { items, count }: { items: Product[]; count: number } = await api(
          "india/brands?q=" + encodeURIComponent(query),
        );
        if (count === 1 && labelKey(items[0][0]) === labelKey(query)) {
          setMatch({ row: items[0], other: [] });
        } else {
          setSearchTerm(query);
        }
        setNote("formPossible");
        return;
      }
      if (kind === "topical") {
        const { items }: { items: { composition: string; form: string }[] } =
          await api("india/formulations?q=" + encodeURIComponent(name));
        if (items.length !== 1) return setNote("notConfirmed");
        setMatch({ row: [items[0].form, items[0].composition, ""], other: [] });
        if (active.current) choose?.(name);
        setNote("formPossible");
        return;
      }
      if (kind === "form") {
        const { items }: { items: Product[] } = await api(
          "india/products?q=" + encodeURIComponent(name),
        );
        const rows = items.filter((row) => labelKey(row[0]) === labelKey(name));
        if (!rows.length || new Set(rows.map((r) => r[1])).size !== 1) {
          setNote("notConfirmed");
          return;
        }
        setMatch({ row: rows[0], other: [] });
        if (active.current) choose?.(rows[0][0]);
        setNote("formPossible");
        return;
      }
      const { items }: { items: Match[] } = await api(
        "india/compare?q=" +
          encodeURIComponent(name + (ingredient ? "mg" : "")) +
          (ingredient ? "&pairs=1" : ""),
      );
      if (ingredient) {
        const expected = name
          .toLowerCase()
          .replace(/ (\d+(?:\.\d+)?)$/, " ($1mg)");
        const products = items
          .flatMap(({ row, other }) => [row, ...other])
          .filter(
            (row) =>
              row[1].toLowerCase() === expected && / Tablet$/i.test(row[0]),
          );
        if (!products.length) {
          setNote("notConfirmed");
          return;
        }
        setMatch({
          row: [name + " mg Tablet", products[0][1], ""],
          other: products.slice(0, 6),
        });
        if (active.current) choose?.(name);
        setNote("possible");
        return;
      }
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
        setNote("notConfirmed");
        return;
      }
      setMatch(exact[0]);
      if (active.current) choose?.(name);
      setNote("possible");
    } catch {
      setNote("directoryUnavailable");
    } finally {
      setBusy(false);
    }
  }
  const scanId = useRef(0);
  function clearScan() {
    scanId.current++;
    setLines([]);
    setReadings([]);
    setMatch(undefined);
    setSearchTerm("");
    setNote("");
    if (photo.current) photo.current.width = 0;
    choose?.("");
  }
  const onHide = useEffectEvent(() => {
    session.dispose();
    clearScan();
    setMode("idle");
    setBusy(false);
  });
  useEffect(() => {
    const hide = () => onHide();
    window.addEventListener("pagehide", hide);
    return () => window.removeEventListener("pagehide", hide);
  }, []);
  async function scan(file: File | HTMLCanvasElement) {
    const id = ++scanId.current;
    setLines([]);
    setReadings([]);
    setMatch(undefined);
    setSearchTerm("");
    choose?.("");
    if (file instanceof File && file.size > 15 * 1024 * 1024)
      return setNote("size");
    setBusy(true);
    setNote("reading");
    try {
      // Start independent catalogue downloads while the device reads pixels.
      const labels = names().catch(() => null);
      const words = searchWords().catch(() => null);
      const {
        lines: raw,
        readings,
        adjacent,
      } = await scanImage(file, session, script);
      if (id !== scanId.current || !active.current) return;
      if (!readings.length) return setNote("noMatch");

      const candidates = await labels
        .then(
          (set) =>
            set &&
            suggestPack(
              raw,
              set,
              async () => (await words) ?? new Set<string>(),
              adjacent,
            ),
        )
        .catch(() => null);
      if (id !== scanId.current || !active.current) return;
      // Prefer a view that actually displays the proposed search words.
      const terms =
        candidates?.matches.flatMap((m) =>
          m
            .toLowerCase()
            .split(/\W+/)
            .filter((word) => word.length >= 4),
        ) ?? [];
      function rank(view: Reading) {
        // Trailing punctuation near a trademark should not hide a better reading.
        const printed = new Set(
          view.lines
            .flat()
            .map((word) => labelKey(word).replace(/[’'.,:]+$/, "")),
        );
        return view.score + terms.filter((t) => printed.has(t)).length * 24;
      }
      setReadings([...readings].sort((a, b) => rank(b) - rank(a)));
      if (!candidates) return setNote("directoryUnavailable");
      const { matches: options, kind } = candidates;
      setKind(kind);
      const form = kind === "form" || kind === "topical" || kind === "search";
      setLines(options);
      setNote(
        !options.length
          ? "textOnly"
          : candidates.spellingHint
            ? "spellingHint"
            : form
              ? "formConfirm"
              : "confirm",
      );
    } catch {
      if (id === scanId.current) setNote("unreadable");
    } finally {
      if (id === scanId.current) setBusy(false);
    }
  }
  return (
    <div className="scanPack">
      <label>
        {{ en: "Pack language", hi: "पैक की भाषा", kn: "ಪ್ಯಾಕ್‌ನ ಭಾಷೆ" }[lang]}{" "}
        <select
          value={script}
          disabled={busy}
          onChange={(e) => setScript(e.target.value)}
        >
          <option value="eng">English</option>
          <option value="hin">हिन्दी + English</option>
          <option value="kan">ಕನ್ನಡ + English</option>
        </select>
      </label>
      <input
        hidden
        ref={input}
        type="file"
        accept="image/*,.heic,.heif"
        aria-label={copy.photo}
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
          aria-label={copy.preview}
          style={{ width: "100%", maxHeight: "45vh" }}
        />
      )}
      <canvas
        ref={photo}
        hidden={mode !== "review"}
        aria-label={copy.captured}
        style={{ maxWidth: "100%", maxHeight: "45vh" }}
      />
      <div className="row" ref={controls}>
        {mode === "idle" && (
          <>
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                clearScan();
                setNote("starting");
                setMode("live");
              }}
            >
              <Camera size={18} aria-hidden /> {copy.scan}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                if (script === "eng") session.prepare();
                input.current?.click();
              }}
            >
              {copy.choose}
            </button>
          </>
        )}
        {mode === "live" && (
          <button type="button" onClick={capture}>
            {copy.capture}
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
              {copy.read}
            </button>
            <button
              type="button"
              onClick={() => {
                photo.current!.width = 0;
                setNote("starting");
                setMode("live");
              }}
            >
              {copy.retake}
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
            {copy.cancel}
          </button>
        )}
      </div>
      <small>{copy.guide}</small>
      <div role="status">{note && copy[note]}</div>
      {!!readings.length && (
        <ScanText
          readings={readings}
          suggestion={
            note === "spellingHint"
              ? undefined
              : lines[0] && (ingredient ? lines[0] + " mg Tablet" : lines[0])
          }
          busy={busy}
          clear={clearScan}
          search={(value) => {
            setMatch(undefined);
            setLines([]);
            setNote("");
            if (searchOnly) choose?.(value);
            else setSearchTerm(value);
          }}
        />
      )}
      {searchTerm && <BrandSearch key={searchTerm} q={searchTerm} />}
      {match && !searchOnly && (
        <article className="tile">
          <h3>{match.row[0]}</h3>
          <p>
            {match.row[1]}
            {match.row[2] && " · " + match.row[2]}
          </p>
          {!formOnly && (
            <details open>
              <summary>{copy.alternatives}</summary>
              <p>{copy.review}</p>
              {match.other.length ? (
                <ul>
                  {match.other.map(([brand, composition, maker], i) => (
                    <li key={brand + i}>
                      <strong>{brand}</strong> · {composition} · {maker}
                    </li>
                  ))}
                </ul>
              ) : (
                <p>{copy.none}</p>
              )}
            </details>
          )}
        </article>
      )}
      {lines.length > 0 && (
        <div className="row">
          {lines.map((line) => (
            <button key={line} type="button" onClick={() => void lookup(line)}>
              {line}
              {!formOnly && " mg"}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
