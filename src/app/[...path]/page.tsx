import { notFound, redirect } from "next/navigation";
import dynamic from "next/dynamic";
import { current, Failure } from "@/services/auth";
import { Directory, Results, Detail } from "@/components/Directory";
import { SavedHeading, Account, Dashboard } from "@/components/Account";
const Admin = dynamic(() => import("@/components/Admin"));
export default async function Page({
  params,
  searchParams,
}: PageProps<"/[...path]">) {
  const { path } = await params,
    [p, id] = path,
    paramsMap = await searchParams,
    { q, code, expired } = paramsMap;
  const schemeParams = new URLSearchParams();
  if (p === "schemes") {
    for (const key of [
      "q",
      "category",
      "region",
      "authority",
      "sort",
      "page",
    ]) {
      const value = paramsMap[key];
      if (
        typeof value === "string" &&
        value &&
        value.length <= 120 &&
        (key !== "page" ||
          (/^[1-9]\d{0,4}$/.test(value) && Number(value) <= 30000)) &&
        (key !== "sort" || ["asc", "desc"].includes(value))
      )
        schemeParams.set(key, value);
    }
  }
  if (p === "reset" && !id && typeof code === "string" && code)
    redirect("/auth/exchange?recovery=1&code=" + encodeURIComponent(code));
  if (path.length > 2) notFound();
  if (
    [
      "medicines",
      "schemes",
      "pharmacies",
      "availability",
      "alternatives",
    ].includes(p)
  ) {
    const type =
      p === "availability"
        ? "pharmacies"
        : p === "alternatives"
          ? "medicines"
          : p;
    return id ? (
      <Detail
        schemeParams={schemeParams.toString()}
        path={type + "/" + encodeURIComponent(id)}
      />
    ) : (
      <Directory
        key={p + q + schemeParams.toString()}
        schemeParams={schemeParams.toString()}
        type={type}
        alternatives={p === "alternatives"}
        initial={typeof q === "string" ? q : ""}
      />
    );
  }
  if (id) notFound();
  if (["register", "login", "forgot", "confirm"].includes(p))
    return (
      <>
        {expired === "1" && (
          <p role="alert">
            This email link could not be verified. Open it in the browser where
            you requested it, or request another link.
          </p>
        )}
        <Account mode={p} email="" name="" />
      </>
    );
  if (
    !["saved", "profile", "settings", "dashboard", "reset", "admin"].includes(p)
  )
    notFound();
  const user = await current(p === "admin", true).catch((e) => {
    if (e instanceof Failure && e.status === 401) redirect("/login");
    return null;
  });
  if (!user)
    return (
      <article>
        <h2>Access unavailable</h2>Check account permissions and service
        configuration.
      </article>
    );
  if (p === "admin") return <Admin actor={user.id} />;
  if (p === "dashboard")
    return (
      <>
        <Dashboard name={user.name} />

        <Results path="schemes" featured />
      </>
    );
  if (p === "saved")
    return (
      <>
        <SavedHeading />
        {["medicines", "schemes"].map((k) => (
          <section key={k}>
            <SavedHeading section={k} />
            <Results path={"saved/" + k} saved />
          </section>
        ))}
      </>
    );
  return <Account mode={p} name={user.name} email={user.email ?? ""} />;
}
