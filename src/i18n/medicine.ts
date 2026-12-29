import { useLanguage } from "@/context/LanguageContext";

const messages = {
  "Search Indian medicines by brand name or active ingredient.": [
    "भारतीय दवाएँ ब्रांड या सक्रिय घटक से खोजें।",
    "ಭಾರತೀಯ ಔಷಧಗಳನ್ನು ಬ್ರ್ಯಾಂಡ್ ಅಥವಾ ಸಕ್ರಿಯ ಘಟಕದಿಂದ ಹುಡುಕಿ.",
  ],
  "Medicine name": ["दवा का नाम", "ಔಷಧದ ಹೆಸರು"],
  "No matching medicine found": [
    "कोई मेल खाती दवा नहीं मिली",
    "ಹೊಂದುವ ಔಷಧ ಸಿಗಲಿಲ್ಲ",
  ],
  "Did you mean": ["क्या आपका मतलब यह था", "ನೀವು ಇದನ್ನು ಉದ್ದೇಶಿಸಿದ್ದೀರಾ"],
  "Reviewed medicines": ["समीक्षित दवाएँ", "ಪರಿಶೀಲಿಸಿದ ಔಷಧಗಳು"],
  "Check the ingredients and strength against your pack.": [
    "घटक और मात्रा अपने पैक से मिलाएँ।",
    "ಪ್ಯಾಕ್‌ನಲ್ಲಿರುವ ಘಟಕ ಮತ್ತು ಪ್ರಮಾಣವನ್ನು ಪರಿಶೀಲಿಸಿ.",
  ],
  "Directory source ↗": ["निर्देशिका का स्रोत ↗", "ಡೈರೆಕ್ಟರಿಯ ಮೂಲ ↗"],
  "Sort medicines": ["दवाओं का क्रम", "ಔಷಧಗಳ ವಿಂಗಡಣೆ"],
  "Medicine brand": ["दवा का ब्रांड", "ಔಷಧದ ಬ್ರ್ಯಾಂಡ್"],
  "Choose your medicine brand": ["दवा का ब्रांड चुनें", "ಔಷಧದ ಬ್ರ್ಯಾಂಡ್ ಆಯ್ಕೆಮಾಡಿ"],
  "All medicines on this page": ["इस पृष्ठ की सभी दवाएँ", "ಈ ಪುಟದ ಎಲ್ಲ ಔಷಧಗಳು"],
  "View details →": ["विवरण देखें →", "ವಿವರಗಳನ್ನು ನೋಡಿ →"],
  "Find at Indian pharmacies": [
    "भारतीय फ़ार्मेसियों में खोजें",
    "ಭಾರತೀಯ ಔಷಧಾಲಯಗಳಲ್ಲಿ ಹುಡುಕಿ",
  ],
  Previous: ["पिछला", "ಹಿಂದಿನ"],
  Next: ["अगला", "ಮುಂದಿನ"],
  Alternatives: ["विकल्प", "ಪರ್ಯಾಯಗಳು"],
  "Enter at least two letters.": [
    "कम से कम दो अक्षर लिखें।",
    "ಕನಿಷ್ಠ ಎರಡು ಅಕ್ಷರಗಳನ್ನು ನಮೂದಿಸಿ.",
  ],
  "No matching comparison. Search the medicine directory.": [
    "मेल खाता विकल्प नहीं मिला। दवा निर्देशिका देखें।",
    "ಹೊಂದುವ ಪರ್ಯಾಯ ಸಿಗಲಿಲ್ಲ. ಔಷಧ ಡೈರೆಕ್ಟರಿ ನೋಡಿ.",
  ],
  "These products share a listed ingredient, strength and form. Confirm suitability with a pharmacist.":
    [
      "इन उत्पादों का सूचीबद्ध घटक, मात्रा और रूप समान हैं। उपयुक्तता फ़ार्मासिस्ट से जाँचें।",
      "ಈ ಉತ್ಪನ್ನಗಳ ಪಟ್ಟಿಯಲ್ಲಿರುವ ಘಟಕ, ಪ್ರಮಾಣ ಮತ್ತು ರೂಪ ಒಂದೇ ಆಗಿವೆ. ಸೂಕ್ತತೆಯನ್ನು ಔಷಧಕಾರರೊಂದಿಗೆ ಪರಿಶೀಲಿಸಿ.",
    ],
  "Compare {n} other brands": [
    "अन्य {n} ब्रांड की तुलना करें",
    "ಇತರ {n} ಬ್ರ್ಯಾಂಡ್‌ಗಳನ್ನು ಹೋಲಿಸಿ",
  ],
  "How to compare medicines": ["दवाओं की तुलना कैसे करें", "ಔಷಧಗಳನ್ನು ಹೋಲಿಸುವ ವಿಧಾನ"],
  "Check the pack": ["पैक जाँचें", "ಪ್ಯಾಕ್ ಪರಿಶೀಲಿಸಿ"],
  "Find the exact name, strength and dosage form on your medicine label.": [
    "लेबल पर दवा का पूरा नाम, मात्रा और रूप देखें।",
    "ಲೇಬಲ್‌ನಲ್ಲಿ ಔಷಧದ ಹೆಸರು, ಪ್ರಮಾಣ ಮತ್ತು ರೂಪ ನೋಡಿ.",
  ],
  "Compare formulations": ["संघटक और रूप की तुलना करें", "ಘಟಕ ಮತ್ತು ರೂಪವನ್ನು ಹೋಲಿಸಿ"],
  "Compare the listed ingredients, strengths and forms.": [
    "सूचीबद्ध घटक, मात्रा और रूप मिलाएँ।",
    "ಪಟ್ಟಿಯಲ್ಲಿರುವ ಘಟಕ, ಪ್ರಮಾಣ ಮತ್ತು ರೂಪವನ್ನು ಹೋಲಿಸಿ.",
  ],
  "Ask a pharmacist": ["फ़ार्मासिस्ट से पूछें", "ಔಷಧಕಾರರನ್ನು ಕೇಳಿ"],
  "Check with your doctor or pharmacist before switching medicines.": [
    "दवा बदलने से पहले डॉक्टर या फ़ार्मासिस्ट से पूछें।",
    "ಔಷಧ ಬದಲಿಸುವ ಮೊದಲು ವೈದ್ಯರು ಅಥವಾ ಔಷಧಕಾರರನ್ನು ಕೇಳಿ.",
  ],
  "Choose a pharmacy. Confirm the name, strength, form and stock on its website.":
    [
      "फ़ार्मेसी चुनें। उसकी वेबसाइट पर नाम, मात्रा, रूप और उपलब्धता जाँचें।",
      "ಔಷಧಾಲಯ ಆಯ್ಕೆಮಾಡಿ. ಅದರ ಜಾಲತಾಣದಲ್ಲಿ ಹೆಸರು, ಪ್ರಮಾಣ, ರೂಪ ಮತ್ತು ಲಭ್ಯತೆ ಪರಿಶೀಲಿಸಿ.",
    ],
  Copied: ["कॉपी हो गया", "ನಕಲಿಸಲಾಗಿದೆ"],
  "Select the medicine name to copy it manually.": [
    "कॉपी करने के लिए दवा का नाम चुनें।",
    "ನಕಲಿಸಲು ಔಷಧದ ಹೆಸರು ಆಯ್ಕೆಮಾಡಿ.",
  ],
  "Copy name": ["नाम कॉपी करें", "ಹೆಸರು ನಕಲಿಸಿ"],
  Search: ["खोजें", "ಹುಡುಕಿ"],
  Checking: ["जाँच जारी है", "ಪರಿಶೀಲಿಸಲಾಗುತ್ತಿದೆ"],
  Close: ["बंद करें", "ಮುಚ್ಚಿ"],
  "Choose the pack that matches your medicine.": [
    "अपनी दवा का पैक चुनें।",
    "ನಿಮ್ಮ ಔಷಧಕ್ಕೆ ಹೊಂದುವ ಪ್ಯಾಕ್ ಆಯ್ಕೆಮಾಡಿ.",
  ],
  "Medicine pack": ["दवा का पैक", "ಔಷಧದ ಪ್ಯಾಕ್"],
  "Select strength and pack": ["मात्रा और पैक चुनें", "ಪ್ರಮಾಣ ಮತ್ತು ಪ್ಯಾಕ್ ಆಯ್ಕೆಮಾಡಿ"],
  "Open on": ["यहाँ खोलें", "ಇಲ್ಲಿ ತೆರೆಯಿರಿ"],
  "The product lookup is unavailable right now.": [
    "उत्पाद खोज अभी उपलब्ध नहीं है।",
    "ಉತ್ಪನ್ನ ಹುಡುಕಾಟ ಈಗ ಲಭ್ಯವಿಲ್ಲ.",
  ],
  "No exact product page was found here.": [
    "मेल खाता उत्पाद पृष्ठ नहीं मिला।",
    "ಹೊಂದುವ ಉತ್ಪನ್ನದ ಪುಟ ಸಿಗಲಿಲ್ಲ.",
  ],
  "Check availability on the pharmacy’s own search.": [
    "फ़ार्मेसी की वेबसाइट पर उपलब्धता जाँचें।",
    "ಔಷಧಾಲಯದ ಜಾಲತಾಣದಲ್ಲಿ ಲಭ್ಯತೆ ಪರಿಶೀಲಿಸಿ.",
  ],
  "Loading…": ["लोड हो रहा है…", "ಲೋಡ್ ಆಗುತ್ತಿದೆ…"],
  Retry: ["फिर प्रयास करें", "ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ"],
  "Service unavailable": ["सेवा उपलब्ध नहीं है", "ಸೇವೆ ಲಭ್ಯವಿಲ್ಲ"],
  "No results available.": ["कोई परिणाम उपलब्ध नहीं है।", "ಫಲಿತಾಂಶಗಳು ಲಭ್ಯವಿಲ್ಲ."],
  "Sign in": ["साइन इन करें", "ಸೈನ್ ಇನ್ ಮಾಡಿ"],
  Account: ["खाता", "ಖಾತೆ"],
  "Sign out": ["साइन आउट करें", "ಸೈನ್ ಔಟ್ ಮಾಡಿ"],
  Overview: ["अवलोकन", "ಅವಲೋಕನ"],
  Profile: ["प्रोफ़ाइल", "ಪ್ರೊಫೈಲ್"],
  Settings: ["सेटिंग्स", "ಸೆಟ್ಟಿಂಗ್‌ಗಳು"],
  Administration: ["प्रशासन", "ಆಡಳಿತ"],
  "Skip to content": ["सामग्री पर जाएँ", "ವಿಷಯಕ್ಕೆ ಹೋಗಿ"],
  Menu: ["मेन्यू", "ಮೆನು"],
  Language: ["भाषा", "ಭಾಷೆ"],
  "Switch theme": ["थीम बदलें", "ಥೀಮ್ ಬದಲಿಸಿ"],
} as const;

export function useMedicineText() {
  const { lang } = useLanguage();
  return (key: keyof typeof messages) =>
    lang === "en" ? key : messages[key][lang === "hi" ? 0 : 1];
}
