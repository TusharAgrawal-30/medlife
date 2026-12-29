"use client";
import { localize } from "@/i18n/messages";
import { useCopy } from "@/context/LanguageContext";

import { useState, useEffect } from "react";
import Link from "next/link";
import { toast } from "sonner";
import type { z } from "zod";
import type { record } from "@/services/catalog";
export type Item = Omit<z.output<typeof record>, "source"> & {
  source: { url: string };
  possibleSpelling?: string;
  verifiedAt: string;
  status: string;
};
export async function api(
  path: string,
  method = "GET",
  body?: unknown,
  signal?: AbortSignal,
) {
  const response = await fetch("/api/" + path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal,
  });
  const result = await response.json();
  if (!response.ok) throw Error(result.error ?? "Request failed");
  return result.data;
}
export function useData<T>(path: string) {
  const trText = useCopy();
  const [state, set] = useState<{ path: string; data?: T; error?: string }>({
    path: "",
  });
  useEffect(() => {
    if (!path) return;
    const controller = new AbortController();
    const timer = setTimeout(
      () =>
        api(path, "GET", undefined, controller.signal)
          .then((data) => set({ path, data }))
          .catch((e) => {
            if (!controller.signal.aborted) set({ path, error: e.message });
          }),
      280,
    );
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [path]);
  const current = state.path === path ? state : null;
  return {
    data: current?.data,
    status: !path ? null : current?.error ? (
      <p role="status">
        {current.error}{" "}
        <button onClick={() => location.reload()}>{trText("Retry")}</button>
      </p>
    ) : current?.data === undefined ? (
      <p className="animate-pulse p-4 rounded-lg">{trText("Loading…")}</p>
    ) : current.data === null ||
      (Array.isArray(current.data) && !current.data.length) ? (
      <p>{trText("No results available.")}</p>
    ) : null,
  };
}
export async function run(fn: () => Promise<unknown>, message = "Saved") {
  const copy = (value: string) =>
    localize(
      document.documentElement.lang === "hi"
        ? "hi"
        : document.documentElement.lang === "kn"
          ? "kn"
          : "en",
      value,
    );
  try {
    await fn();
    toast.success(copy(message));
  } catch (e) {
    toast.error(
      e instanceof Error && e.message === "Sign in required" ? (
        <Link href="/login">{copy("Sign in to save →")}</Link>
      ) : e instanceof Error ? (
        e.message
      ) : (
        "Request failed"
      ),
    );
  }
}
