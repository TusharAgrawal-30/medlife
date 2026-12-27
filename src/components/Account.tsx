"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { api, run, useData } from "./api";
import { useLanguage } from "@/context/LanguageContext";
import { LANGUAGE_LABELS, Language } from "@/i18n/translations";
import { Actions } from "./Home";
import Link from "next/link";
export function Dashboard({ name }: { name: string }) {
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
      <h1>Welcome{name ? ", " + name : ""}</h1>
      <Actions />
      {status}
      {data && (
        <>
          <div className="gridset">
            <Link className="tile" href="/saved">
              {data.medicines} saved medicines
            </Link>
            <Link className="tile" href="/saved">
              {data.schemes} saved schemes
            </Link>
          </div>
          <h2>Recently saved</h2>
          {!data.recent.length && <p>No saves yet.</p>}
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
    login: "Sign in",
    register: "Create account",
    forgot: "Send reset link",
    reset: "Update password",
    profile: "Edit profile",
    settings: "Account settings",
    confirm: "Confirm email",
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
              ? "Check your email for a link"
              : "Success",
          ),
        )}
      >
        {mode === "profile" && (
          <label>
            Display name
            <input required defaultValue={name} {...register("name")} />
          </label>
        )}
        {["login", "register", "forgot"].includes(mode) && (
          <label>
            Email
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
            Password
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
            Confirm password
            <input
              required
              type={visible ? "text" : "password"}
              autoComplete="new-password"
              {...register("repeat", {
                validate: (v) =>
                  v === getValues("password") || "Passwords do not match",
              })}
            />
            <small>Use at least 10 characters.</small>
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
            Show password
          </label>
        )}
        {sent && (
          <p role="status">
            Check your inbox and spam folder for the link. Open it in this
            browser to continue.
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
              <legend>Language / भाषा / ಭಾಷೆ</legend>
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
            <Link href="/profile">Edit profile</Link>
            <Link href="/reset">Change password</Link>
            <button
              type="button"
              onClick={() =>
                run(() => api("user/preferences", "PATCH", { language: lang }))
              }
            >
              Set {lang.toUpperCase()} as account language
            </button>
          </>
        ) : (
          mode !== "profile" && (
            <>
              {mode !== "login" && <Link href="/login">Sign in</Link>}
              <Link href="/register">Register</Link>
              <Link href="/forgot">Forgot password?</Link>
            </>
          )
        )}
      </div>
    </article>
  );
}
