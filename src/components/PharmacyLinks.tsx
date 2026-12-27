"use client";
import { useState } from "react";
import { stores } from "@/services/shop";
export function PharmacyLinks({ name }: { name: string }) {
  const [message, setMessage] = useState("");
  const shops = Object.entries(stores).map(([shop, label]) => [
    label,
    "/api/shop?" + new URLSearchParams({ shop, q: name }),
    "Search",
  ]);
  return (
    <div className="shopLinks">
      <p>
        Check the strength, form, price and stock on each website. Serper looks
        for the pack on your chosen site. If no close match is found, Google
        searches that pharmacy for the same name.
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
        {shops.map(([label, url, verb]) => (
          <a key={label} href={url} target="_blank" rel="noopener noreferrer">
            {verb} {label} ↗
          </a>
        ))}
      </div>
    </div>
  );
}
