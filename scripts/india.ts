import { additionalMedicines, programmes } from "./coverage";
import { existsSync } from "node:fs";
import { syncProducts } from "../src/services/products";
import { db } from "../src/lib/db";
import { write } from "../src/services/catalog";
const tablets = [
  ["New Okacet", "Cetirizine", "10", "Allergy", "Okacet-Tablet-781966"],
  [
    "Cetzine",
    "Cetirizine",
    "10",
    "Allergy",
    "https://india-pharma.gsk.com/media/kdbnpjsp/cetzine-tablet-and-cetzine-suspension.pdf",
  ],
  ["Dolo 650", "Paracetamol", "650", "Pain relief", "dolo-650-tablet-74467"],
  ["Telma 40", "Telmisartan", "40", "Blood pressure", "156977"],
  ["PAN 40", "Pantoprazole", "40", "Digestive health", "pan-40-tablet-347428"],
  [
    "Allegra 120",
    "Fexofenadine",
    "120",
    "Allergy",
    "allegra-120-mg-tablet-68763",
  ],
  ["Glycomet", "Metformin", "500", "Diabetes", "500-mg-18033"],
  [
    "Tpt-Atorva 10",
    "Atorvastatin",
    "10",
    "Cholesterol",
    "tpt-atorva-10-tablet-984097",
  ],
  [
    "Augmentin 625 Duo",
    "Amoxicillin + Clavulanic acid",
    "500 mg + 125",
    "Antibiotic",
    "augmentin-625-duo-tablet-138629",
  ],
].map(([name, generic, mg, category, url]) => ({
  id: "in-" + name.toLowerCase().replaceAll(" ", "-"),
  kind: "medicines",
  name,
  category,
  generic,
  source: url.startsWith("https:") ? url : "https://www.1mg.com/drugs/" + url,
  details: {
    form: "Tablet",
    ingredients: generic.split(" + "),
    strength: mg + " mg",
    alternatives: name === "Cetzine" ? ["in-new-okacet"] : [],
  },
}));
const schemes = [
  [
    "jsy",
    "Janani Suraksha Yojana (JSY)",
    "Maternal health",
    "https://www.nhm.gov.in/nhm/index1.php?lang=1&level=3&lid=309&sublinkid=841",
    "Pregnant women meeting state eligibility rules",
    "Financial support for eligible institutional deliveries",
    "जननी सुरक्षा योजना",
    "पात्र महिलाओं के लिए संस्थागत प्रसव पर आर्थिक सहायता।",
    "ಜನನಿ ಸುರಕ್ಷಾ ಯೋಜನೆ",
    "ಅರ್ಹ ಮಹಿಳೆಯರಿಗೆ ಆಸ್ಪತ್ರೆಯಲ್ಲಿ ಹೆರಿಗೆಗೆ ಆರ್ಥಿಕ ನೆರವು.",
  ],
  [
    "rbsk",
    "Rashtriya Bal Swasthya Karyakram (RBSK)",
    "Child health",
    "https://nhm.gov.in/images/pdf/programmes/RBSK/RBSK%202.0_Operational_Guidelines_2026_English.pdf",
    "Children covered by the programme",
    "Child health screening and early intervention",
    "राष्ट्रीय बाल स्वास्थ्य कार्यक्रम",
    "बच्चों की स्वास्थ्य जाँच और शुरुआती देखभाल।",
    "ರಾಷ್ಟ್ರೀಯ ಬಾಲ ಸ್ವಾಸ್ಥ್ಯ ಕಾರ್ಯಕ್ರಮ",
    "ಮಕ್ಕಳ ಆರೋಗ್ಯ ತಪಾಸಣೆ ಮತ್ತು ಆರಂಭಿಕ ಆರೈಕೆ.",
  ],
  [
    "pmndp",
    "Pradhan Mantri National Dialysis Programme (PMNDP)",
    "Kidney care",
    "https://nhm.gov.in/New-Update-2025-26/Whats-new/Training-Modules-NCDs.pdf#page=51",
    "Patients below the poverty line who need dialysis",
    "Dialysis support through participating facilities",
    "प्रधानमंत्री राष्ट्रीय डायलिसिस कार्यक्रम",
    "चयनित केंद्रों पर डायलिसिस सहायता।",
    "ಪ್ರಧಾನಮಂತ್ರಿ ರಾಷ್ಟ್ರೀಯ ಡಯಾಲಿಸಿಸ್ ಕಾರ್ಯಕ್ರಮ",
    "ಆಯ್ದ ಕೇಂದ್ರಗಳಲ್ಲಿ ಡಯಾಲಿಸಿಸ್ ನೆರವು.",
  ],
  [
    "pmsma",
    "Pradhan Mantri Surakshit Matritva Abhiyan (PMSMA)",
    "Maternal health",
    "https://www.nhm.gov.in/images/pdf/programmes/maternal-health/guidelines/Pradhan_Mantri_Surakshit_Matritva_Abhiyan.pdf#page=17",
    "Pregnant women in the second or third trimester",
    "Antenatal check-ups at designated facilities",
    "प्रधानमंत्री सुरक्षित मातृत्व अभियान",
    "चयनित केंद्रों पर प्रसव पूर्व जाँच।",
    "ಪ್ರಧಾನಮಂತ್ರಿ ಸುರಕ್ಷಿತ ಮಾತೃತ್ವ ಅಭಿಯಾನ",
    "ಆಯ್ದ ಕೇಂದ್ರಗಳಲ್ಲಿ ಪ್ರಸವಪೂರ್ವ ತಪಾಸಣೆ.",
  ],
  [
    "pmjay70",
    "Ayushman Bharat PM-JAY · 70+",
    "Senior care",
    "https://nha.gov.in/img/resources/English_FAQs_related_to_the_benefits_for_senior_citizens.pdf",
    "People aged 70 and above regardless of income",
    "Hospital treatment coverage up to ₹5 lakh under scheme rules",
    "आयुष्मान भारत 70+",
    "70 वर्ष या अधिक उम्र के लोगों के लिए अस्पताल में इलाज का कवर।",
    "ಆಯುಷ್ಮಾನ್ ಭಾರತ್ 70+",
    "70 ವರ್ಷ ಮತ್ತು ಮೇಲ್ಪಟ್ಟವರಿಗೆ ಆಸ್ಪತ್ರೆ ಚಿಕಿತ್ಸೆಯ ನೆರವು.",
  ],
  [
    "jssk",
    "Janani Shishu Suraksha Karyakram (JSSK)",
    "Maternal health",
    "https://www.nhm.gov.in/index4.php?lang=1&level=0&lid=171&linkid=150",
    "Pregnant women delivering at public health facilities",
    "Cashless childbirth services at government health facilities",
    "जननी शिशु सुरक्षा कार्यक्रम",
    "सरकारी स्वास्थ्य केंद्रों में निःशुल्क प्रसव सेवाएँ।",
    "ಜನನಿ ಶಿಶು ಸುರಕ್ಷಾ ಕಾರ್ಯಕ್ರಮ",
    "ಸರ್ಕಾರಿ ಆರೋಗ್ಯ ಕೇಂದ್ರಗಳಲ್ಲಿ ಉಚಿತ ಹೆರಿಗೆ ಸೇವೆ.",
  ],
  [
    "pmbjp",
    "Pradhan Mantri Bhartiya Janaushadhi Pariyojana (PMBJP)",
    "Medicines",
    "https://www.janaushadhi.gov.in/faq",
    "People seeking lower-cost medicines at Jan Aushadhi Kendras",
    "Access to affordable generic medicines through dedicated outlets",
    "जन औषधि योजना",
    "जन औषधि केंद्रों पर किफायती जेनेरिक दवाएँ।",
    "ಜನ ಔಷಧಿ ಯೋಜನೆ",
    "ಜನ ಔಷಧಿ ಕೇಂದ್ರಗಳಲ್ಲಿ ಕೈಗೆಟುಕುವ ಬೆಲೆಯ ಔಷಧಿಗಳು.",
  ],
].map(([id, name, category, source, who, summary, hi, hindi, kn, kannada]) => ({
  id: "in-" + id,
  name,
  category,
  source,
  authority: "Central Govt",
  kind: "schemes",
  details: {
    summary,
    eligibility: [who],
    benefits: [summary],
    translations: {
      hi: { name: hi, summary: hindi },
      kn: { name: kn, summary: kannada },
    },
  },
}));
async function main() {
  const rows = [...tablets, ...additionalMedicines, ...schemes, ...programmes];
  console.log(await write(rows, "cli", "preview"));
  if (!process.argv.includes("--apply")) return;
  const existing = new Set(
    (
      await db.listing.findMany({
        where: { id: { in: rows.map((r) => r.id) } },
        select: { id: true },
      })
    ).map((r) => r.id),
  );
  const fresh = rows.filter((r) => !existing.has(r.id));
  if (fresh.length) console.log(await write(fresh, "cli", "seed"));
  if (
    !process.argv.includes("--records-only") &&
    existsSync(".india-products.gz")
  )
    await syncProducts();
  console.log(
    await db.listing.groupBy({ by: ["kind", "status"], _count: true }),
  );
}
main()
  .catch((e) => {
    console.error(e.name, e.code);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
