export interface MedicalScheme {
  id: string;
  name: string;
  shortName: string;
  authority: "Central Govt" | "State Govt";
  state?: string;
  category:
    | "Hospitalization"
    | "Medicines & Generics"
    | "Senior Citizens"
    | "Maternal & Child"
    | "Workers & Employees"
    | "Critical & Rare Care";
  coverageAmount: string;
  plainSummary: string;
  whoQualifies: string[];
  whatsCovered: string[];
  whatsNotCovered: string[];
  requiredDocuments: string[];
  howToApply: string;
  officialUrl: string;
  eligibilityCheckUrl?: string;
  helpline: string;
  tags: string[];
}

export const MEDICAL_SCHEMES: MedicalScheme[] = [
  {
    id: "pm-jay",
    name: "Ayushman Bharat – Pradhan Mantri Jan Arogya Yojana",
    shortName: "AB-PMJAY",
    authority: "Central Govt",
    category: "Hospitalization",
    coverageAmount: "₹5,00,000 / family / year",
    plainSummary:
      "Cashless secondary and tertiary hospitalization cover for vulnerable families at empanelled public and private hospitals across India.",
    whoQualifies: [
      "Families listed in SECC 2011 rural/urban deprivation categories",
      "Ration card holders covered under state-integrated food security lists",
      "ASHA, Anganwadi workers & helpers (expanded coverage)",
      "No cap on family size or age",
    ],
    whatsCovered: [
      "Over 1,949 medical & surgical procedures across 27 specialties",
      "Pre-hospitalization (up to 3 days) & post-hospitalization (up to 15 days)",
      "Diagnostics, medicines, ICU, room charges & implants",
      "Pre-existing diseases covered from Day 1",
    ],
    whatsNotCovered: [
      "Routine OPD consultations without hospitalization",
      "Cosmetic surgeries & non-essential fertility treatments",
      "Out-of-pocket expenses at non-empanelled private hospitals",
    ],
    requiredDocuments: [
      "Aadhaar Card",
      "Ration Card / PMJAY Family ID",
      "Mobile number linked with Aadhaar",
    ],
    howToApply:
      "Verify eligibility online at beneficiary.nha.gov.in or visit an Ayushman Mitra desk at any empanelled hospital / Common Service Centre (CSC) to generate your Ayushman Card.",
    officialUrl: "https://pmjay.gov.in/",
    eligibilityCheckUrl: "https://beneficiary.nha.gov.in/",
    helpline: "14555",
    tags: ["cashless", "hospital", "surgery", "5 lakh", "bpl", "family"],
  },
  {
    id: "vaya-vandana",
    name: "Ayushman Vaya Vandana Yojana (70+ Senior Cover)",
    shortName: "Vaya Vandana 70+",
    authority: "Central Govt",
    category: "Senior Citizens",
    coverageAmount: "₹5,00,000 / year (top-up for 70+)",
    plainSummary:
      "Universal health insurance for every Indian citizen aged 70 years and above, regardless of income or financial status.",
    whoQualifies: [
      "All Indian citizens aged 70 years or older (based on Aadhaar age)",
      "No income limit or BPL requirement",
      "Existing PMJAY families get an exclusive ₹5L top-up just for 70+ members",
    ],
    whatsCovered: [
      "Cashless hospitalization across empanelled PMJAY hospitals",
      "Cardiac, oncology, orthopedic, cataract & geriatric procedures",
      "Pre-existing conditions covered from Day 1",
    ],
    whatsNotCovered: [
      "Standalone OPD visits & routine pharmacy refills without admission",
      "Beneficiaries already choosing CGHS/ECHS can opt for one, not both simultaneously",
    ],
    requiredDocuments: [
      "Aadhaar Card (proving age 70+)",
      "e-KYC via Ayushman App or CSC",
    ],
    howToApply:
      "Register directly via the Ayushman App or beneficiary.nha.gov.in using Aadhaar OTP e-KYC to download the Vaya Vandana Card.",
    officialUrl: "https://beneficiary.nha.gov.in/",
    eligibilityCheckUrl: "https://pmjay.gov.in/",
    helpline: "14555",
    tags: ["senior", "70+", "elderly", "universal", "no income limit"],
  },
  {
    id: "pmbjp",
    name: "Pradhan Mantri Bhartiya Janaushadhi Pariyojana",
    shortName: "Jan Aushadhi (PMBJP)",
    authority: "Central Govt",
    category: "Medicines & Generics",
    coverageAmount: "50% – 90% savings on medicines",
    plainSummary:
      "Nationwide network of Jan Aushadhi Kendras providing WHO-GMP quality generic medicines and surgical items at 50% to 90% lower prices than branded equivalents.",
    whoQualifies: [
      "Open to every citizen — no income certificate, card, or registration needed",
      "Valid doctor prescription recommended for Schedule H/H1 drugs",
    ],
    whatsCovered: [
      "2,000+ generic medicines (diabetes, BP, cardiac, antibiotics, oncology, vitamins)",
      "300+ surgical items, glucometers, BP monitors & sanitary pads (₹1/pad)",
    ],
    whatsNotCovered: [
      "Hospitalization or doctor consultation fees",
      "Ultra-rare patented biologics not yet off-patent",
    ],
    requiredDocuments: [
      "No ID required for purchase",
      "Doctor's prescription for prescription-only medicines",
    ],
    howToApply:
      "No enrollment required. Walk into any nearby Jan Aushadhi Kendra or use the Jan Aushadhi Sugam App / website to locate stores and compare salt prices.",
    officialUrl: "https://janaushadhi.gov.in/",
    eligibilityCheckUrl: "https://janaushadhi.gov.in/KendraDetails.aspx",
    helpline: "1800-180-8080",
    tags: ["generic", "cheap medicine", "pharmacy", "diabetes", "bp", "everyone"],
  },
  {
    id: "cghs",
    name: "Central Government Health Scheme",
    shortName: "CGHS",
    authority: "Central Govt",
    category: "Workers & Employees",
    coverageAmount: "Comprehensive OPD + Cashless IPD",
    plainSummary:
      "Complete healthcare coverage including OPD consultations, free medicines, diagnostics, and empanelled hospital treatment for Central Govt employees and pensioners.",
    whoQualifies: [
      "Serving Central Government employees & their dependent family members",
      "Central Government pensioners & family pensioners",
      "Members of Parliament, Judges, and accredited journalists (as notified)",
    ],
    whatsCovered: [
      "OPD consultations at CGHS Wellness Centres (Allopathy, Ayurveda, Homeopathy, Unani)",
      "Free prescribed medicines & diagnostic tests",
      "Cashless IPD at empanelled hospitals for pensioners",
    ],
    whatsNotCovered: [
      "Private citizens not employed by Central Government",
      "Cosmetic procedures & non-approved experimental therapies",
    ],
    requiredDocuments: [
      "CGHS Plastic Card / Index Card",
      "Employment / Pension PPO certificate",
      "Dependent proof & Aadhaar",
    ],
    howToApply:
      "Apply through your department's administrative office (for serving staff) or online via cghs.gov.in / Additional Director CGHS office (for pensioners).",
    officialUrl: "https://cghs.gov.in/",
    helpline: "1800-208-8900",
    tags: ["central govt", "pensioner", "opd", "employee", "wellness"],
  },
  {
    id: "esic",
    name: "Employees' State Insurance Scheme",
    shortName: "ESIC",
    authority: "Central Govt",
    category: "Workers & Employees",
    coverageAmount: "Full medical care (no ceiling)",
    plainSummary:
      "Social security and unlimited medical care (OPD, specialist, hospitalization, maternity, and sickness cash benefit) for formal-sector workers.",
    whoQualifies: [
      "Employees in factories/establishments (10+ workers) earning up to ₹21,000/month (₹25,000 for PwD)",
      "Covers insured person and dependent family members",
    ],
    whatsCovered: [
      "Full OPD, medicines, diagnostics & super-specialty hospitalization with zero upper monetary cap",
      "Maternity benefit (26 weeks paid leave) & sickness cash compensation",
      "Disability & dependent pensions",
    ],
    whatsNotCovered: [
      "Employees earning above ₹21,000/month at entry",
      "Unregistered informal workers without employer contribution",
    ],
    requiredDocuments: [
      "ESIC Pehchan Card / Insurance Number",
      "Aadhaar Card & Employer Registration",
    ],
    howToApply:
      "Your employer registers you on the ESIC portal (esic.gov.in) upon joining and issues your e-Pehchan card.",
    officialUrl: "https://www.esic.gov.in/",
    helpline: "1800-11-2526",
    tags: ["worker", "salary", "factory", "maternity", "unlimited"],
  },
  {
    id: "jsy",
    name: "Janani Suraksha Yojana",
    shortName: "JSY",
    authority: "Central Govt",
    category: "Maternal & Child",
    coverageAmount: "₹1,400 (Rural) / ₹1,000 (Urban) + Free Delivery",
    plainSummary:
      "Safe motherhood intervention promoting institutional delivery by providing cash assistance and free delivery care to pregnant women.",
    whoQualifies: [
      "Pregnant women in Low Performing States (all women in govt/accredited facilities)",
      "BPL, SC, and ST pregnant women in High Performing States",
    ],
    whatsCovered: [
      "Direct cash incentive after institutional delivery",
      "Free antenatal checkups, delivery (normal/C-section), & postnatal care at govt hospitals",
      "Paired with JSSK for free transport, blood & newborn care",
    ],
    whatsNotCovered: [
      "Private luxury maternity packages outside accredited JSY centres",
    ],
    requiredDocuments: [
      "Aadhaar Card & Bank Account (DBT linked)",
      "MCP (Mother & Child Protection) Card",
      "BPL/Caste certificate (where applicable)",
    ],
    howToApply:
      "Register with your local ASHA worker or ANM at the nearest Primary Health Centre (PHC) or Government Hospital during pregnancy.",
    officialUrl: "https://nhm.gov.in/index1.php?lang=1&level=3&sublinkid=841&lid=309",
    helpline: "104",
    tags: ["pregnancy", "maternal", "delivery", "women", "newborn"],
  },
  {
    id: "ran",
    name: "Rashtriya Arogya Nidhi (RAN) & Health Minister's Discretionary Grant",
    shortName: "RAN",
    authority: "Central Govt",
    category: "Critical & Rare Care",
    coverageAmount: "Up to ₹15,00,000 (one-time grant)",
    plainSummary:
      "One-time financial assistance for BPL patients suffering from life-threatening diseases (cancer, heart, kidney, rare diseases) treated at Government super-specialty hospitals.",
    whoQualifies: [
      "Patients belonging to Below Poverty Line (BPL) families",
      "Suffering from major life-threatening illnesses not covered or exceeding other schemes",
      "Undergoing treatment at Govt Hospitals / AIIMS / Institutes of National Importance",
    ],
    whatsCovered: [
      "Major surgeries, cancer chemotherapy/radiation, organ transplants, & rare disease drugs",
      "Direct disbursement to the treating Government Hospital",
    ],
    whatsNotCovered: [
      "Treatment at private hospitals",
      "Central/State govt employees",
    ],
    requiredDocuments: [
      "BPL / Income Certificate",
      "Ration Card & Aadhaar Card",
      "Cost estimate certified by Medical Superintendent of the Govt Hospital",
    ],
    howToApply:
      "Submit the prescribed application form countersigned by the treating doctor and Medical Superintendent at the Government Hospital's Medical Social Welfare department.",
    officialUrl: "https://mohfw.gov.in/",
    helpline: "1800-11-4477",
    tags: ["cancer", "transplant", "rare disease", "bpl", "15 lakh", "aiims"],
  },
  {
    id: "mjpjay",
    name: "Mahatma Jyotirao Phule Jan Arogya Yojana",
    shortName: "MJPJAY (Maharashtra)",
    authority: "State Govt",
    state: "Maharashtra",
    category: "Hospitalization",
    coverageAmount: "₹5,00,000 / family / year",
    plainSummary:
      "Expanded cashless health assurance for all ration card holders and domiciled families in Maharashtra, covering 1,356+ procedures.",
    whoQualifies: [
      "All Yellow, Orange, Antyodaya, and White Ration Card holders in Maharashtra (universalized)",
      "Farmers from distressed districts & Maharashtra domicile residents",
    ],
    whatsCovered: [
      "1,356+ medical & surgical procedures across 34 specialties",
      "Free medicines, diagnostics, follow-up & food during hospitalization",
      "Renal transplant covered up to ₹4.5L+",
    ],
    whatsNotCovered: [
      "Standalone OPD consultations",
      "Non-empanelled hospitals outside emergency protocols",
    ],
    requiredDocuments: [
      "Ration Card (Yellow/Orange/White)",
      "Aadhaar Card / Maharashtra Domicile proof",
    ],
    howToApply:
      "Visit any empanelled network hospital with your Ration Card & Aadhaar and meet the Arogyamitra coordinator for cashless pre-authorization.",
    officialUrl: "https://www.jeevandayee.gov.in/",
    helpline: "155388 / 1800-233-2200",
    tags: ["maharashtra", "state", "cashless", "ration card", "5 lakh"],
  },
  {
    id: "cmchis",
    name: "Chief Minister's Comprehensive Health Insurance Scheme",
    shortName: "CMCHIS (Tamil Nadu)",
    authority: "State Govt",
    state: "Tamil Nadu",
    category: "Hospitalization",
    coverageAmount: "₹5,00,000 / family / year",
    plainSummary:
      "Cashless quality medical and surgical care for low-income families in Tamil Nadu across empanelled government and private hospitals.",
    whoQualifies: [
      "Families residing in Tamil Nadu with annual income below ₹1,20,000",
      "Sri Lankan Tamil refugees & registered unorganized workers",
    ],
    whatsCovered: [
      "1,500+ procedures, high-end transplants & cochlear implants",
      "Diagnostic tests & follow-up care",
    ],
    whatsNotCovered: [
      "Families above the income threshold",
      "Routine dental/cosmetic procedures",
    ],
    requiredDocuments: [
      "Family Ration Card",
      "Income Certificate from VAO / Revenue Dept",
      "Aadhaar Card",
    ],
    howToApply:
      "Apply at the District Collectorate CMCHIS kiosk with your income certificate and family card to receive your smart health card.",
    officialUrl: "https://www.cmchistn.com/",
    helpline: "1800-425-3993",
    tags: ["tamil nadu", "state", "cashless", "5 lakh", "transplant"],
  },
  {
    id: "swasthya-sathi",
    name: "Swasthya Sathi Scheme",
    shortName: "Swasthya Sathi (WB)",
    authority: "State Govt",
    state: "West Bengal",
    category: "Hospitalization",
    coverageAmount: "₹5,00,000 / family / year",
    plainSummary:
      "Universal paperless, cashless smart-card health coverage for every family in West Bengal, issued in the name of the eldest female member.",
    whoQualifies: [
      "All resident families of West Bengal not covered under other govt-sponsored health insurance",
      "Smart card issued in the name of the female head of family",
    ],
    whatsCovered: [
      "Secondary & tertiary care up to ₹5L per family per annum",
      "Pre-existing conditions covered from Day 1",
      "Transport allowance of ₹200 upon discharge",
    ],
    whatsNotCovered: [
      "Outpatient pharmacy purchases without admission",
    ],
    requiredDocuments: [
      "Aadhaar Card",
      "Ration Card (Khadya Sathi)",
      "Application Form B",
    ],
    howToApply:
      "Apply via Duare Sarkar camps or online at swasthyasathi.gov.in to get your biometric Swasthya Sathi Smart Card.",
    officialUrl: "https://swasthyasathi.gov.in/",
    helpline: "1800-345-5384",
    tags: ["west bengal", "state", "smart card", "women", "5 lakh"],
  },
];
