"use client";
import { useMedicineText } from "@/i18n/medicine";
import { useState } from "react";
import { api } from "./api";
import { stores, storeSearchUrl } from "@/services/shop";
export function PharmacyLinks({ name }: { name: string }) {
  const msg = useMedicineText();
  const [pack, setPack] = useState("");
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState("");
  const [selection, setSelection] = useState<{
    shop: keyof typeof stores;
    failed?: boolean;
    query: string;
    label: string;
    items: { title: string; link: string }[];
  } | null>(null);
  async function search(shop: keyof typeof stores, label: string) {
    setPack("");
    setPending(label);
    setSelection(null);
    try {
      const items = await api("shop?" + new URLSearchParams({ shop, q: name }));
      if (items.length === 1) setPack(items[0].link);
      setSelection({ shop, query: name, label, items });
    } catch {
      setSelection({ shop, query: name, label, items: [], failed: true });
    } finally {
      setPending("");
    }
  }
  return (
    <div className="shopLinks">
      <p>
        {msg(
          "Choose a pharmacy. Confirm the name, strength, form and stock on its website.",
        )}
      </p>
      <div className="row">
        <strong>{name}</strong>
        <button
          type="button"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(name);
              setMessage(msg("Copied"));
            } catch {
              setMessage(msg("Select the medicine name to copy it manually."));
            }
          }}
        >
          {msg("Copy name")}
        </button>
        <small role="status">{message}</small>
      </div>
      <div className="shopGrid">
        {Object.entries(stores).map(([shop, label]) => (
          <button
            key={shop}
            type="button"
            disabled={!!pending}
            onClick={() => void search(shop as keyof typeof stores, label)}
          >
            {msg("Search")} · {label} ↗
          </button>
        ))}
      </div>
      <div role="status">
        {pending && msg("Checking") + " · " + pending + "…"}
      </div>
      {selection?.query === name && (
        <div className="shopChoice">
          <button type="button" onClick={() => setSelection(null)}>
            {msg("Close")}
          </button>
          <strong>{selection.label}</strong>
          {selection.items.length ? (
            <>
              <p>{msg("Choose the pack that matches your medicine.")}</p>
              <select
                aria-label={msg("Medicine pack")}
                value={pack}
                onChange={(e) => {
                  setPack(e.target.value);
                }}
              >
                <option value="" disabled>
                  {msg("Select strength and pack")}
                </option>
                {selection.items.map((item) => (
                  <option key={item.link} value={item.link}>
                    {item.title}
                  </option>
                ))}
              </select>
              {pack && (
                <a href={pack} target="_blank" rel="noopener noreferrer">
                  {msg("Open on")} · {selection.label} ↗
                </a>
              )}
            </>
          ) : (
            <>
              <p>
                {selection.failed
                  ? msg("The product lookup is unavailable right now.")
                  : msg("No exact product page was found here.")}{" "}
                {msg("Check availability on the pharmacy’s own search.")}
              </p>
              <a
                href={storeSearchUrl(selection.shop, name)}
                target="_blank"
                rel="noopener noreferrer"
              >
                {msg("Search")} · {name} · {selection.label} ↗
              </a>
            </>
          )}
        </div>
      )}
    </div>
  );
}
