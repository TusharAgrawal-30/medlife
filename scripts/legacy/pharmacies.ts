export interface PharmacyChannel {
  id: string;
  name: string;
  tagline: string;
  type: "Online Pharmacy" | "Generic & Govt" | "Price & Substitute";
  badge: string;
  buildUrl: (query: string) => string;
  domain: string;
}

export const PHARMACY_CHANNELS: PharmacyChannel[] = [
  {
    id: "1mg",
    name: "Tata 1mg",
    tagline: "Check live stock, MRP, salt substitutes & delivery ETA",
    type: "Online Pharmacy",
    badge: "Pan-India Delivery",
    domain: "1mg.com",
    buildUrl: (q) => `https://www.1mg.com/search/all?name=${encodeURIComponent(q)}`,
  },
  {
    id: "pharmeasy",
    name: "PharmEasy",
    tagline: "Compare strip prices, discounts & express availability",
    type: "Online Pharmacy",
    badge: "Same/Next-Day",
    domain: "pharmeasy.in",
    buildUrl: (q) => `https://pharmeasy.in/search/all?name=${encodeURIComponent(q)}`,
  },
  {
    id: "apollo",
    name: "Apollo 24|7 Pharmacy",
    tagline: "2-hour hyperlocal delivery & store pickup availability",
    type: "Online Pharmacy",
    badge: "2-Hr Express",
    domain: "apollopharmacy.in",
    buildUrl: (q) =>
      `https://www.apollopharmacy.in/search-medicines/${encodeURIComponent(q)}`,
  },
  {
    id: "netmeds",
    name: "Netmeds",
    tagline: "Reliance-backed pharmacy stock & prescription refills",
    type: "Online Pharmacy",
    badge: "Pan-India",
    domain: "netmeds.com",
    buildUrl: (q) =>
      `https://www.netmeds.com/catalogsearch/result/${encodeURIComponent(q)}/all`,
  },
  {
    id: "truemeds",
    name: "Truemeds",
    tagline: "Doctor-verified generic substitutes up to 51%–72% off",
    type: "Price & Substitute",
    badge: "Generic Focus",
    domain: "truemeds.in",
    buildUrl: (q) => `https://www.truemeds.in/search/${encodeURIComponent(q)}`,
  },
  {
    id: "amazon",
    name: "Amazon Pharmacy India",
    tagline: "Prime-eligible medicine & healthcare essentials",
    type: "Online Pharmacy",
    badge: "Prime Eligible",
    domain: "amazon.in",
    buildUrl: (q) =>
      `https://www.amazon.in/s?k=${encodeURIComponent(q)}&i=hpc`,
  },
  {
    id: "janaushadhi",
    name: "Jan Aushadhi Kendra Locator",
    tagline: "Official Govt portal to find nearby affordable generic stores",
    type: "Generic & Govt",
    badge: "Govt Subsidized",
    domain: "janaushadhi.gov.in",
    buildUrl: () => `https://janaushadhi.gov.in/KendraDetails.aspx`,
  },
  {
    id: "maps-nearby",
    name: "Nearby 24/7 Pharmacies (Maps)",
    tagline: "Locate open medical stores & Jan Aushadhi Kendras near you",
    type: "Generic & Govt",
    badge: "Hyperlocal",
    domain: "google.com/maps",
    buildUrl: (q) =>
      `https://www.google.com/maps/search/${encodeURIComponent(
        `pharmacy Jan Aushadhi ${q ? "near me" : "open now"}`
      )}`,
  },
];
