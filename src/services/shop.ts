export const stores = {
  "1mg.com": "Tata 1mg",
  "pharmeasy.in": "PharmEasy",
  "apollopharmacy.in": "Apollo Pharmacy",
  "netmeds.com": "Netmeds",
};

type Listing = { link: string; title: string };
function normalize(value: string) {
  return value
    .toLowerCase()
    .replace(/(\d)\s*(mg|mcg|ml|gm|g)\b/g, "$1 $2")
    .replace(/[^a-z0-9.]+/g, " ")
    .trim();
}
export function storeMatches(domain: string, name: string, results: Listing[]) {
  if (!Object.hasOwn(stores, domain)) throw Error("Unknown pharmacy");
  const wanted = normalize(name).replace(/ tablets?$/, "");
  if (!wanted) return [];
  return results.flatMap(({ link, title }) => {
    let u: URL;
    try {
      u = new URL(link);
    } catch {
      return [];
    }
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
      return [];
    const label = normalize(title).replace(/^(buy|order) /, "");
    if (
      !/\d/.test(wanted) &&
      !/ tablets?$/i.test(name) &&
      !/\b(tablets?|capsules?|syrup|injection|cream|gel|suspension|drops|ointment|inhaler|solution|powder|spray|lotion|sachet|strip|mg|ml|mcg)\b/.test(
        label,
      )
    )
      return [];
    if (!label.startsWith(wanted) || !/^($| )/.test(label.slice(wanted.length)))
      return [];
    const rest = label.slice(wanted.length);
    // Keep the requested strength, unit and release form together.
    if (/\d/.test(wanted) || / tablets?$/i.test(name)) {
      if (
        !/^(?: mg)? (?:tablets?|strip of \d+ tablets?)\b/.test(rest) ||
        /\b(sr|er|cr|xr|mr|xl|dt|plus|forte|extended|sustained|dispersible|modified|controlled|prolonged)\b/.test(
          rest,
        )
      )
        return [];
    }
    u.searchParams.delete("srsltid");
    return [{ link: u.href, title }];
  });
}
