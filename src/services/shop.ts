export const stores = {
  "1mg.com": "Tata 1mg",
  "pharmeasy.in": "PharmEasy",
  "apollopharmacy.in": "Apollo Pharmacy",
  "netmeds.com": "Netmeds",
};

// Each store's own search page, for when no product page is found.
const searchPages: Record<keyof typeof stores, string> = {
  "1mg.com": "https://www.1mg.com/search/all?name=",
  "pharmeasy.in": "https://pharmeasy.in/search/all?name=",
  "apollopharmacy.in": "https://www.apollopharmacy.in/",
  "netmeds.com": "https://www.netmeds.com/products?q=",
};
export function storeSearchUrl(domain: keyof typeof stores, name: string) {
  // Apollo rejects its search deep links with HTTP 403.
  if (domain === "apollopharmacy.in") return searchPages[domain];
  return searchPages[domain] + encodeURIComponent(name);
}

// Names that already state a form other than a plain tablet.
export const statedForm =
  /\b(capsules?|syrup|suspension|solution|drops?|injection|infusion|cream|ointment|gel|spray|inhaler|powder|lotion|patch|sachet|granules|shampoo|suppository|respules|liquid|elixir|lozenges?|soap|wash|oil|paste|emulsion|aerosol|vaccine|rotacaps?|nebuliser|mouthwash|tablets? (sr|er|cr|xr|mr|xl|dt))( (sr|er|cr|xr|mr|xl|dt))*$/i;

type Listing = { link: string; title: string };
function normalize(value: string) {
  return value
    .toLowerCase()
    .replace(/(\d)\s*(mg|mcg|ml|gm|g)\b/g, "$1 $2")
    .replace(/[^a-z0-9.%]+/g, " ")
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
      !statedForm.test(wanted) &&
      !/\d/.test(wanted) &&
      !/ tablets?$/i.test(name) &&
      !/\b(tablets?|capsules?|syrup|injection|cream|gel|suspension|drops?|ointment|inhaler|solution|powder|spray|lotion|sachet|strip|mg|ml|mcg)\b/.test(
        label,
      )
    )
      return [];
    if (!label.startsWith(wanted) || !/^($| )/.test(label.slice(wanted.length)))
      return [];
    const rest = label.slice(wanted.length);
    // Keep the requested strength, unit and release form together.
    const hasForm = statedForm.test(wanted);
    // Permit pack counts or volume after a full name, never a second strength.
    if (
      hasForm &&
      rest &&
      !/^ (?:\d+(?:\.\d+)? (?:ml|g|gm|s)\b|online\b|price\b|uses\b|of \d+ (?:ml|g|gm)\b)/.test(
        rest,
      )
    )
      return [];
    if (/\d\s*(?:%|mg|mcg|iu)|\bcombination\b/.test(rest) && hasForm) return [];
    if (/\d/.test(wanted) || / tablets?$/i.test(name)) {
      if (
        (!hasForm &&
          !/^(?: mg)? (?:tablets?|strip of \d+ tablets?)\b/.test(rest)) ||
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
