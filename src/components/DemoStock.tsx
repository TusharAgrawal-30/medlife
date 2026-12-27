"use client";
import { useState } from "react";
import { demoStock, outlets } from "@/data/demo-inventory";
export function DemoStock({ query }: { query: string }) {
  const clean = (s: string) =>
    s
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "")
      .replace(/(mg)?tablet$/, "");
  const selected = demoStock.find((m) => clean(m.name) === clean(query));
  const [name, choose] = useState(selected?.name ?? demoStock[0].name);
  const [stock, set] = useState(() => demoStock.map((m) => [...m.quantities]));
  const index = demoStock.findIndex((m) => m.name === name);
  return (
    <details className="stockDemo">
      <summary>Explore pharmacy stock · Demo</summary>
      <p>
        Simulated inventory at fictional outlets. Changes stay on this screen.
        Contact a pharmacy to check actual stock.
      </p>
      {!selected && query && <p>No exact demo match. Choose a sample below.</p>}
      <label>
        Sample tablet{" "}
        <select value={name} onChange={(e) => choose(e.target.value)}>
          {demoStock.map((m) => (
            <option key={m.name} value={m.name}>
              {m.name} · {m.strength}
            </option>
          ))}
        </select>
      </label>
      <div className="gridset">
        {outlets.map((shop, i) => {
          const qty = stock[index][i];
          function change(delta: number) {
            set((prev) =>
              prev.map((row, k) =>
                k !== index
                  ? row
                  : row.map((n, j) => (j === i ? Math.max(0, n + delta) : n)),
              ),
            );
          }
          return (
            <article key={shop}>
              <small>DEMO OUTLET</small>
              <h3>{shop}</h3>
              <p aria-live="polite">
                {qty
                  ? (qty <= 3 ? "Low stock" : "In stock") +
                    " · " +
                    qty +
                    " packs"
                  : "Out of stock"}
              </p>
              <div className="row">
                <button
                  type="button"
                  disabled={!qty}
                  onClick={() => change(-1)}
                >
                  Sell 1
                </button>
                <button type="button" onClick={() => change(5)}>
                  Restock 5
                </button>
              </div>
            </article>
          );
        })}
      </div>
      <button
        type="button"
        onClick={() => set(demoStock.map((m) => [...m.quantities]))}
      >
        Reset demo
      </button>
    </details>
  );
}
