"use client";
import { useCopy } from "@/context/LanguageContext";

import { useState } from "react";
import { api } from "./api";
import { stores, storeSearchUrl } from "@/services/shop";
export function PharmacyLinks({ name }: { name: string }) {
  const trText = useCopy();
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
        {trText(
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
              setMessage("Copied");
            } catch {
              setMessage("Select the medicine name to copy it manually.");
            }
          }}
        >
          {trText("Copy name")}
        </button>
        <small role="status">{trText(message)}</small>
      </div>
      <div className="shopGrid">
        {Object.entries(stores).map(([shop, label]) => (
          <button
            key={shop}
            type="button"
            disabled={!!pending}
            onClick={() => void search(shop as keyof typeof stores, label)}
          >
            {trText("Search")} {label} ↗
          </button>
        ))}
      </div>
      <div role="status">
        {pending && trText("Checking") + " " + pending + "…"}
      </div>
      {selection?.query === name && (
        <div className="shopChoice">
          <button type="button" onClick={() => setSelection(null)}>
            {trText("Close")}
          </button>
          <strong>{selection.label}</strong>
          {selection.items.length ? (
            <>
              <p>{trText("Choose the pack that matches your medicine.")}</p>
              <select
                aria-label={trText("Medicine pack")}
                value={pack}
                onChange={(e) => {
                  setPack(e.target.value);
                }}
              >
                <option value="" disabled>
                  {trText("Select strength and pack")}
                </option>
                {selection.items.map((item) => (
                  <option key={item.link} value={item.link}>
                    {item.title}
                  </option>
                ))}
              </select>
              {pack && (
                <a href={pack} target="_blank" rel="noopener noreferrer">
                  {trText("Open on")} {selection.label} ↗
                </a>
              )}
            </>
          ) : (
            <>
              <p>
                {selection.failed
                  ? trText("The product lookup is unavailable right now.")
                  : trText("No exact product page was found here.")}{" "}
                {selection.shop === "apollopharmacy.in"
                  ? trText(
                      "Copy the medicine name above and paste it into Apollo’s search box.",
                    )
                  : trText("Check availability on the pharmacy’s own search.")}
              </p>
              <a
                href={storeSearchUrl(selection.shop, name)}
                target="_blank"
                rel="noopener noreferrer"
              >
                {selection.shop === "apollopharmacy.in" ? (
                  trText("Open Apollo Pharmacy ↗")
                ) : (
                  <>
                    {trText("Search “")}
                    {name}
                    {trText("” on")} {selection.label} ↗
                  </>
                )}
              </a>
            </>
          )}
        </div>
      )}
    </div>
  );
}
