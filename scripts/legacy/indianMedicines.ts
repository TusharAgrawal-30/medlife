export interface MedicineAlternative {
  name: string;
  manufacturerOrSource: string;
  salt: string;
  type: "Jan Aushadhi Generic" | "Branded Generic" | "Therapeutic Alternative";
  distinction: string;
  estimatedSavings: string;
  link: string;
}

export interface CuratedMedicineInfo {
  queryKeys: string[];
  displayName: string;
  genericSalt: string;
  fdaSearchTerm: string;
  therapeuticClass: string;
  primaryUse: string;
  alternatives: MedicineAlternative[];
  keyPrecautions: string[];
  avoidIf: string[];
}

export const CURATED_MEDICINES: CuratedMedicineInfo[] = [
  {
    queryKeys: ["dolo", "dolo 650", "crocin", "calpol", "paracetamol", "acetaminophen"],
    displayName: "Dolo 650 / Crocin (Paracetamol)",
    genericSalt: "Paracetamol (Acetaminophen) 500mg / 650mg",
    fdaSearchTerm: "acetaminophen",
    therapeuticClass: "Analgesic & Antipyretic",
    primaryUse: "Fever reduction and mild-to-moderate pain relief (headache, body ache, toothache).",
    alternatives: [
      {
        name: "Paracetamol IP 500mg / 650mg (Jan Aushadhi)",
        manufacturerOrSource: "BPPI / Jan Aushadhi Kendra",
        salt: "Paracetamol 650mg",
        type: "Jan Aushadhi Generic",
        distinction: "Identical active molecule & pharmacopoeial standard at ~60–75% lower cost.",
        estimatedSavings: "Up to 70% cheaper",
        link: "https://www.1mg.com/search/all?name=Paracetamol%20650",
      },
      {
        name: "Pacimol 650 / P-650",
        manufacturerOrSource: "Ipca / Apex Laboratories",
        salt: "Paracetamol 650mg",
        type: "Branded Generic",
        distinction: "Same salt and release profile; widely stocked when Dolo is out of stock.",
        estimatedSavings: "10–25% cheaper",
        link: "https://pharmeasy.in/search/all?name=Pacimol%20650",
      },
      {
        name: "Ibuprofen 400mg (Brufen)",
        manufacturerOrSource: "NSAID Class Alternative",
        salt: "Ibuprofen 400mg",
        type: "Therapeutic Alternative",
        distinction: "Adds anti-inflammatory action (better for joint/dental swelling) but harsher on stomach & kidneys.",
        estimatedSavings: "Similar cost",
        link: "https://www.1mg.com/search/all?name=Ibuprofen%20400",
      },
    ],
    keyPrecautions: [
      "Do not exceed 4,000 mg (4g) in 24 hours; check other cold/flu combos for hidden paracetamol.",
      "Avoid alcohol while taking regularly — increases liver toxicity risk.",
      "Maintain at least 4–6 hours between doses.",
    ],
    avoidIf: [
      "Severe active liver disease or acute hepatitis",
      "Known hypersensitivity to acetaminophen",
    ],
  },
  {
    queryKeys: ["augmentin", "augmentin 625", "moxikind", "clavam", "amoxicillin", "clavulanate"],
    displayName: "Augmentin 625 Duo (Amoxicillin + Clavulanic Acid)",
    genericSalt: "Amoxicillin 500mg + Clavulanic Acid 125mg",
    fdaSearchTerm: "amoxicillin clavulanate",
    therapeuticClass: "Broad-Spectrum Penicillin Antibiotic",
    primaryUse: "Bacterial infections (respiratory tract, sinus, ear, dental, skin, and urinary tract).",
    alternatives: [
      {
        name: "Amoxycillin 500mg + Clavulanic Acid 125mg (Jan Aushadhi)",
        manufacturerOrSource: "BPPI / Jan Aushadhi Kendra",
        salt: "Amoxicillin 500mg + Clavulanate 125mg",
        type: "Jan Aushadhi Generic",
        distinction: "Exact same beta-lactamase inhibitor combination at a fraction of branded MRP.",
        estimatedSavings: "Up to 75% cheaper",
        link: "https://www.1mg.com/search/all?name=Amoxicillin%20500%20Clavulanic%20Acid%20125",
      },
      {
        name: "Clavam 625 / Moxikind-CV 625",
        manufacturerOrSource: "Alkem / Mankind Pharma",
        salt: "Amoxicillin 500mg + Clavulanate 125mg",
        type: "Branded Generic",
        distinction: "Identical salt ratio; often more affordable and widely available across India.",
        estimatedSavings: "15–30% cheaper",
        link: "https://pharmeasy.in/search/all?name=Clavam%20625",
      },
      {
        name: "Cefixime 200mg (Taxim-O / Zifi)",
        manufacturerOrSource: "Cephalosporin Class (Rx Only)",
        salt: "Cefixime 200mg",
        type: "Therapeutic Alternative",
        distinction: "Different antibiotic class — used by doctors when penicillin allergy is suspected (requires Rx).",
        estimatedSavings: "Doctor-guided switch",
        link: "https://www.1mg.com/search/all?name=Cefixime%20200",
      },
    ],
    keyPrecautions: [
      "Prescription-only (Schedule H): complete the full prescribed course to prevent antibiotic resistance.",
      "Take at the start of a meal to minimize stomach upset or diarrhea.",
      "Watch for skin rash, hives, or breathing difficulty (penicillin allergy signs).",
    ],
    avoidIf: [
      "History of penicillin or cephalosporin allergy",
      "Previous Augmentin-associated jaundice or liver dysfunction",
    ],
  },
  {
    queryKeys: ["pan d", "pan-d", "pantocid", "pantoprazole", "domperidone", "pan 40"],
    displayName: "Pan-D / Pantocid DSR (Pantoprazole + Domperidone)",
    genericSalt: "Pantoprazole 40mg + Domperidone 30mg (SR)",
    fdaSearchTerm: "pantoprazole",
    therapeuticClass: "PPI + Prokinetic (Gastroprotective)",
    primaryUse: "GERD, acid reflux, heartburn, gastritis, and nausea-associated acidity.",
    alternatives: [
      {
        name: "Pantoprazole 40mg + Domperidone 30mg SR (Jan Aushadhi)",
        manufacturerOrSource: "BPPI / Jan Aushadhi Kendra",
        salt: "Pantoprazole 40mg + Domperidone 30mg",
        type: "Jan Aushadhi Generic",
        distinction: "Identical sustained-release capsule formulation at ~80% lower price.",
        estimatedSavings: "Up to 80% cheaper",
        link: "https://www.1mg.com/search/all?name=Pantoprazole%20Domperidone",
      },
      {
        name: "Pantosec-D SR / Pantop-D",
        manufacturerOrSource: "Cipla / Aristo",
        salt: "Pantoprazole 40mg + Domperidone 30mg",
        type: "Branded Generic",
        distinction: "Same dual-action acid suppression + gut motility support.",
        estimatedSavings: "15–35% cheaper",
        link: "https://pharmeasy.in/search/all?name=Pantop%20D",
      },
      {
        name: "Rabeprazole 20mg + Domperidone 30mg (Rablet-D)",
        manufacturerOrSource: "Alternative PPI Combo",
        salt: "Rabeprazole 20mg + Domperidone 30mg",
        type: "Therapeutic Alternative",
        distinction: "Faster onset of acid suppression in some patients with fewer CYP2C19 drug interactions.",
        estimatedSavings: "Comparable",
        link: "https://www.1mg.com/search/all?name=Rabeprazole%20Domperidone",
      },
    ],
    keyPrecautions: [
      "Take 30–45 minutes before breakfast on an empty stomach for peak effect.",
      "Long-term (>8 weeks) PPI use without medical review may lower Magnesium & Vitamin B12.",
      "Domperidone should be used cautiously in patients with heart rhythm (QT prolongation) issues.",
    ],
    avoidIf: [
      "Known cardiac arrhythmia / prolonged QT interval (due to Domperidone)",
      "Severe hepatic impairment",
    ],
  },
  {
    queryKeys: ["glycomet", "metformin", "glucophage", "glycomet gp"],
    displayName: "Glycomet (Metformin)",
    genericSalt: "Metformin Hydrochloride 500mg / 850mg / 1000mg",
    fdaSearchTerm: "metformin",
    therapeuticClass: "Biguanide Antidiabetic",
    primaryUse: "First-line blood sugar control in Type 2 Diabetes Mellitus and PCOS insulin resistance.",
    alternatives: [
      {
        name: "Metformin IP 500mg / SR (Jan Aushadhi)",
        manufacturerOrSource: "BPPI / Jan Aushadhi Kendra",
        salt: "Metformin 500mg",
        type: "Jan Aushadhi Generic",
        distinction: "Same first-line molecule; massive monthly savings for lifelong diabetes therapy.",
        estimatedSavings: "Up to 75% cheaper",
        link: "https://www.1mg.com/search/all?name=Metformin%20500",
      },
      {
        name: "Cetapin XR / Obimet",
        manufacturerOrSource: "Sanofi / Abbott",
        salt: "Metformin Extended Release",
        type: "Branded Generic",
        distinction: "Extended-release (XR/SR) matrix reduces stomach cramps and diarrhea vs. plain tablets.",
        estimatedSavings: "10–20% cheaper",
        link: "https://pharmeasy.in/search/all?name=Cetapin%20XR",
      },
    ],
    keyPrecautions: [
      "Take with or immediately after meals to minimize GI upset.",
      "Monitor kidney function (eGFR/creatinine) & Vitamin B12 annually.",
      "Inform your doctor before any CT scan with iodinated contrast dye.",
    ],
    avoidIf: [
      "Severe kidney impairment (eGFR < 30 mL/min)",
      "Acute metabolic acidosis or severe dehydration",
    ],
  },
  {
    queryKeys: ["telma", "telma 40", "telmisartan", "telmikind", "telsar"],
    displayName: "Telma 40 (Telmisartan)",
    genericSalt: "Telmisartan 40mg",
    fdaSearchTerm: "telmisartan",
    therapeuticClass: "ARB (Angiotensin II Receptor Blocker)",
    primaryUse: "High blood pressure (hypertension) management and cardiovascular/kidney protection.",
    alternatives: [
      {
        name: "Telmisartan IP 40mg (Jan Aushadhi)",
        manufacturerOrSource: "BPPI / Jan Aushadhi Kendra",
        salt: "Telmisartan 40mg",
        type: "Jan Aushadhi Generic",
        distinction: "Identical 24-hour BP control at ~85% lower monthly cost.",
        estimatedSavings: "Up to 85% cheaper",
        link: "https://www.1mg.com/search/all?name=Telmisartan%2040",
      },
      {
        name: "Telmikind 40 / Tazloc 40",
        manufacturerOrSource: "Mankind / USV",
        salt: "Telmisartan 40mg",
        type: "Branded Generic",
        distinction: "Widely available branded generic with identical bioequivalence.",
        estimatedSavings: "20–40% cheaper",
        link: "https://pharmeasy.in/search/all?name=Telmikind%2040",
      },
      {
        name: "Losartan 50mg (Losar)",
        manufacturerOrSource: "Alternative ARB Class",
        salt: "Losartan Potassium 50mg",
        type: "Therapeutic Alternative",
        distinction: "Shorter half-life than Telmisartan; also lowers uric acid slightly (doctor-guided).",
        estimatedSavings: "Lower cost",
        link: "https://www.1mg.com/search/all?name=Losartan%2050",
      },
    ],
    keyPrecautions: [
      "Do NOT stop suddenly without consulting your doctor — rebound BP spikes can occur.",
      "Monitor serum potassium and kidney function periodically.",
      "Rise slowly from sitting/lying positions if you feel dizzy.",
    ],
    avoidIf: [
      "Pregnancy (strictly contraindicated — causes fetal toxicity)",
      "Severe biliary obstruction or concurrent Aliskiren in diabetics",
    ],
  },
  {
    queryKeys: ["allegra", "fexofenadine", "cetirizine", "montair lc", "levocetirizine"],
    displayName: "Allegra 120 / Montair LC (Antihistamines)",
    genericSalt: "Fexofenadine 120mg (or Levocetirizine + Montelukast)",
    fdaSearchTerm: "fexofenadine",
    therapeuticClass: "2nd-Generation Non-Sedating Antihistamine",
    primaryUse: "Allergic rhinitis, sneezing, seasonal allergies, hives (urticaria).",
    alternatives: [
      {
        name: "Fexofenadine 120mg / Cetirizine 10mg (Jan Aushadhi)",
        manufacturerOrSource: "BPPI / Jan Aushadhi Kendra",
        salt: "Fexofenadine 120mg / Cetirizine 10mg",
        type: "Jan Aushadhi Generic",
        distinction: "Same antihistamine efficacy at ~75% lower price.",
        estimatedSavings: "Up to 75% cheaper",
        link: "https://www.1mg.com/search/all?name=Fexofenadine%20120",
      },
      {
        name: "Levocetirizine 5mg (Levocet / 1-AL)",
        manufacturerOrSource: "2nd-Gen Antihistamine",
        salt: "Levocetirizine 5mg",
        type: "Therapeutic Alternative",
        distinction: "Potent allergy relief, though slightly more likely to cause mild drowsiness than Fexofenadine.",
        estimatedSavings: "40–60% cheaper",
        link: "https://pharmeasy.in/search/all?name=Levocetirizine%205",
      },
    ],
    keyPrecautions: [
      "Take Fexofenadine with plain water — avoid fruit juices (apple, orange, grapefruit) as they block absorption.",
      "Avoid taking within 2 hours of aluminum/magnesium antacids.",
    ],
    avoidIf: [
      "Known allergy to fexofenadine or terfenadine",
    ],
  },
  {
    queryKeys: ["atorva", "atorvastatin", "lipitor", "rosuvastatin", "rosuvas"],
    displayName: "Atorva (Atorvastatin)",
    genericSalt: "Atorvastatin 10mg / 20mg / 40mg",
    fdaSearchTerm: "atorvastatin",
    therapeuticClass: "HMG-CoA Reductase Inhibitor (Statin)",
    primaryUse: "Lowering LDL cholesterol & triglycerides; preventing heart attack and stroke.",
    alternatives: [
      {
        name: "Atorvastatin IP 10mg / 20mg (Jan Aushadhi)",
        manufacturerOrSource: "BPPI / Jan Aushadhi Kendra",
        salt: "Atorvastatin",
        type: "Jan Aushadhi Generic",
        distinction: "Identical lipid-lowering molecule for lifelong heart protection at ~80% lower cost.",
        estimatedSavings: "Up to 80% cheaper",
        link: "https://www.1mg.com/search/all?name=Atorvastatin%2010",
      },
      {
        name: "Rosuvastatin 10mg (Rosuvas / Crestor)",
        manufacturerOrSource: "Alternative Statin",
        salt: "Rosuvastatin 10mg",
        type: "Therapeutic Alternative",
        distinction: "More potent mg-for-mg LDL reduction & hydrophilic (fewer CYP3A4 drug interactions); doctor-guided.",
        estimatedSavings: "Comparable",
        link: "https://pharmeasy.in/search/all?name=Rosuvastatin%2010",
      },
    ],
    keyPrecautions: [
      "Report unexplained muscle pain, tenderness, or dark urine promptly.",
      "Avoid excessive grapefruit juice with Atorvastatin.",
      "Periodic liver enzyme (LFT) & lipid profile monitoring recommended.",
    ],
    avoidIf: [
      "Pregnancy or breastfeeding",
      "Active unexplained liver enzyme elevation",
    ],
  },
];

export function findCuratedMedicine(query: string): CuratedMedicineInfo | null {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return null;
  return (
    CURATED_MEDICINES.find((med) =>
      med.queryKeys.some(
        (key) => normalized.includes(key) || key.includes(normalized)
      )
    ) ?? null
  );
}
