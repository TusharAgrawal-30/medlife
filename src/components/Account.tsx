"use client";
import { useCopy } from "@/context/LanguageContext";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { api, run, useData } from "./api";
import { useLanguage } from "@/context/LanguageContext";
import { LANGUAGE_LABELS, Language } from "@/i18n/translations";
import { Actions } from "./Home";
import Link from "next/link";
export function Dashboard({ name }: { name: string }) {
  const trText = useCopy();
  const { data, status } = useData<{
    medicines: number;
    schemes: number;
    recent: {
      item: { name: string; id: string; kind: string };
      createdAt: string;
    }[];
  }>("dashboard/stats");
  return (
    <>
      <h1>
        {trText("Welcome")}
        {name ? ", " + name : ""}
      </h1>
      <Actions />
      {status}
      {data && (
        <>
          <div className="gridset">
            <Link className="tile" href="/saved">
              {data.medicines} {trText("saved medicines")}
            </Link>
            <Link className="tile" href="/saved">
              {data.schemes} {trText("saved schemes")}
            </Link>
          </div>
          <h2>{trText("Recently saved")}</h2>
          {!data.recent.length && <p>{trText("No saves yet.")}</p>}
          {data.recent.map((r) => (
            <article key={r.item.id}>
              <Link href={"/" + r.item.kind + "/" + r.item.id}>
                {r.item.name}
              </Link>{" "}
              · {new Date(r.createdAt).toLocaleDateString()}
            </article>
          ))}
        </>
      )}
    </>
  );
}
export function Account({
  mode,
  name,
  email,
}: {
  mode: string;
  name: string;
  email: string;
}) {
  const trText = useCopy();
  const router = useRouter(),
    navigate = (url: string) => {
      router.replace(url);
      router.refresh();
    };
  const [visible, reveal] = useState(false);
  const [sent, setSent] = useState(false);
  const { lang, setLang } = useLanguage();
  const {
    getValues,
    register,
    handleSubmit,
    formState: { isSubmitting, errors },
  } = useForm<{
    name: string;
    email: string;
    password: string;
    repeat: string;
  }>();
  const title: Record<string, string> = {
    login: trText("Sign in"),
    register: trText("Create account"),
    forgot: trText("Send reset link"),
    reset: trText("Update password"),
    profile: trText("Edit profile"),
    settings: trText("Account settings"),
    confirm: trText("Confirm email"),
  };
  return (
    <article className="max-w-md mx-auto">
      <h2>{title[mode]}</h2>
      {email}
      <form
        className="grid gap-4"
        onSubmit={handleSubmit((values) =>
          run(
            async () => {
              if (mode === "profile")
                return api("user/profile", "PATCH", { name: values.name });
              const params = new URLSearchParams(
                location.hash.slice(1) || location.search,
              );
              await api(
                "auth/" + mode,
                "POST",
                mode === "confirm"
                  ? Object.fromEntries(params)
                  : { email: values.email?.trim(), password: values.password },
              );
              if (mode === "forgot" || mode === "register") setSent(true);
              if (mode === "login") {
                const preferences = await api("user/preferences").catch(
                  () => null,
                );
                if (preferences?.language) setLang(preferences.language);
              }
              if (mode === "confirm" && params.get("type") === "recovery")
                navigate("/reset");
              else if (!["register", "forgot"].includes(mode))
                navigate("/dashboard");
            },
            ["register", "forgot"].includes(mode)
              ? trText("Check your email for a link")
              : trText("Success"),
          ),
        )}
      >
        {mode === "profile" && (
          <label>
            {trText("Display name")}
            <input required defaultValue={name} {...register("name")} />
          </label>
        )}
        {["login", "register", "forgot"].includes(mode) && (
          <label>
            {trText("Email")}
            <input
              type="email"
              autoComplete="email"
              required
              onInput={() => setSent(false)}
              {...register("email")}
            />
          </label>
        )}
        {["login", "register", "reset"].includes(mode) && (
          <label>
            {trText("Password")}
            <input
              type={visible ? "text" : "password"}
              autoComplete={
                mode === "login" ? "current-password" : "new-password"
              }
              maxLength={128}
              minLength={mode === "login" ? 1 : 10}
              required
              {...register("password")}
            />
          </label>
        )}
        {["register", "reset"].includes(mode) && (
          <label>
            {trText("Confirm password")}
            <input
              required
              type={visible ? "text" : "password"}
              autoComplete="new-password"
              {...register("repeat", {
                validate: (v) =>
                  v === getValues("password") ||
                  trText("Passwords do not match"),
              })}
            />
            <small>{trText("Use at least 10 characters.")}</small>
            {errors.repeat && <p role="alert">{errors.repeat.message}</p>}
          </label>
        )}
        {["login", "register", "reset"].includes(mode) && (
          <label className="criterion">
            <input
              type="checkbox"
              checked={visible}
              onChange={(e) => reveal(e.target.checked)}
            />{" "}
            {trText("Show password")}
          </label>
        )}
        {sent && (
          <p role="status">
            {trText(
              "Check your inbox and spam folder for the link. Open it in this browser to continue.",
            )}
          </p>
        )}
        {mode !== "settings" && (
          <button disabled={isSubmitting}>{title[mode]}</button>
        )}
      </form>
      <div className="row">
        {mode === "settings" ? (
          <>
            <fieldset>
              <legend>{trText("Language")}</legend>
              <div className="row">
                {Object.entries(LANGUAGE_LABELS).map(([key, label]) => (
                  <button
                    type="button"
                    key={key}
                    aria-pressed={lang === key}
                    onClick={() => setLang(key as Language)}
                  >
                    {label.native}
                  </button>
                ))}
              </div>
            </fieldset>
            <Link href="/profile">{trText("Edit profile")}</Link>
            <Link href="/reset">{trText("Change password")}</Link>
            <button
              type="button"
              onClick={() =>
                run(() => api("user/preferences", "PATCH", { language: lang }))
              }
            >
              {trText("Set account language")}
            </button>
          </>
        ) : (
          mode !== "profile" && (
            <>
              {mode !== "login" && (
                <Link href="/login">{trText("Sign in")}</Link>
              )}
              <Link href="/register">{trText("Register")}</Link>
              <Link href="/forgot">{trText("Forgot password?")}</Link>
            </>
          )
        )}
      </div>
    </article>
  );
}
export function SavedHeading({ section }: { section?: string }) {
  const {
    t: { nav },
  } = useLanguage();
  return section ? (
    <h2>{section === "schemes" ? nav.schemes : nav.medicines}</h2>
  ) : (
    <h1>{nav.saved}</h1>
  );
}
