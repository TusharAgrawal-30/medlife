"use client";
import { useState } from "react";
import { api } from "./api";
import { stores } from "@/services/shop";
export function PharmacyLinks({ name }: { name: string }) {
  const [pack, setPack] = useState("");
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState("");
  const [selection, setSelection] = useState<{
    query: string;
    label: string;
    items: { title: string; link: string }[];
  } | null>(null);
  async function search(shop: string, label: string) {
    setPack("");
    setPending(label);
    setSelection(null);
    try {
      const items = await api("shop?" + new URLSearchParams({ shop, q: name }));
      if (items.length === 1 && /\d/.test(name)) {
        window.location.assign(items[0].link);
        return;
      }
      setSelection({ query: name, label, items });
    } catch {
      setSelection({ query: name, label, items: [] });
    } finally {
      setPending("");
    }
  }
  return (
    <div className="shopLinks">
      <p>
        Choose a pharmacy. Confirm the name, strength, form and stock on its
        website.
      </p>
      <div className="row">
        <strong>{name}</strong>
        <button
          type="button"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(name);
              setMessage("Copied");
            } catch {
              setMessage("Select the medicine name to copy it manually.");
            }
          }}
        >
          Copy name
        </button>
        <small role="status">{message}</small>
      </div>
      <div className="shopGrid">
        {Object.entries(stores).map(([shop, label]) => (
          <button
            key={shop}
            type="button"
            disabled={!!pending}
            onClick={() => void search(shop, label)}
          >
            Search {label} ↗
          </button>
        ))}
      </div>
      <div role="status">{pending && "Checking " + pending + "…"}</div>
      {selection?.query === name && (
        <div className="shopChoice">
          <button type="button" onClick={() => setSelection(null)}>
            Close
          </button>
          <strong>{selection.label}</strong>
          {selection.items.length ? (
            <>
              <p>Choose the pack that matches your medicine.</p>
              <select
                aria-label="Medicine pack"
                value={pack}
                onChange={(e) => {
                  setPack(e.target.value);
                }}
              >
                <option value="" disabled>
                  Select strength and pack
                </option>
                {selection.items.map((item) => (
                  <option key={item.link} value={item.link}>
                    {item.title}
                  </option>
                ))}
              </select>
              {pack && (
                <a href={pack} target="_blank" rel="noopener noreferrer">
                  Open on {selection.label} ↗
                </a>
              )}
            </>
          ) : (
            <p>
              No matching product link available. Check the full name and
              strength or try another pharmacy.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
