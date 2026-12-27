export const stores = {
  "1mg.com": "Tata 1mg",
  "pharmeasy.in": "PharmEasy",
  "apollopharmacy.in": "Apollo Pharmacy",
  "netmeds.com": "Netmeds",
};

export function destination(
  domain: string,
  name: string,
  results: { link: string; title: string }[],
) {
  if (!Object.hasOwn(stores, domain)) throw new Error("Unknown pharmacy");
  const normalize = (value: string) =>
    value
      .toLowerCase()
      .replace(/(\d)\s*(mg|mcg)\b/g, "$1 $2")
      .replace(/[^a-z0-9.]+/g, " ")
      .trim();
  const wanted = normalize(name).replace(/ tablets?$/, "");
  for (const { link, title } of results) {
    const u = new URL(link);
    if (
      u.protocol !== "https:" ||
      u.hostname.replace(/^www\./, "") !== domain ||
      u.port ||
      u.username ||
      u.password ||
      !/^\/(drugs|otc|medicine|medicines|prescriptions|health-care\/products|online-medicine-order|product|products)\/[^/]+/i.test(
        u.pathname,
      )
    )
      continue;
    const label = normalize(title).replace(/^(buy|order) /, "");
    if (!wanted || !label.startsWith(wanted)) continue;
    const rest = label.slice(wanted.length);
    if (
      !/^(?: mg)? (?:tablets?|strip of \d+ tablets?)\b/.test(rest) ||
      /\b(sr|er|cr|xr|mr|xl|dt|plus|forte|extended|sustained|dispersible)\b/.test(
        rest,
      )
    )
      continue;
    if (!/\d/.test(wanted) && /^ (mg|mcg) /.test(rest)) continue;
    if (!/ tablets?$/.test(normalize(name))) continue;
    u.searchParams.delete("srsltid");
    return u.href;
  }
  return (
    "https://www.google.com/search?" +
    new URLSearchParams({ q: "site:" + domain + " " + name })
  );
}
