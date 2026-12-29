import type { Language } from "./translations";

// Exact source text is the key, so new directory content never inherits
// a stale translation based only on its record ID.
const messages: Record<string, [string, string]> = {
  "No matching medicine found": [
    "कोई मेल खाती दवा नहीं मिली",
    "ಹೊಂದುವ ಔಷಧ ಸಿಗಲಿಲ್ಲ",
  ],
  "Reviewed medicines": ["समीक्षित दवाएँ", "ಪರಿಶೀಲಿಸಿದ ಔಷಧಗಳು"],
  Alternatives: ["विकल्प", "ಪರ್ಯಾಯಗಳು"],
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
  Account: ["खाता", "ಖಾತೆ"],
  Overview: ["अवलोकन", "ಅವಲೋಕನ"],
  Profile: ["प्रोफ़ाइल", "ಪ್ರೊಫೈಲ್"],
  Settings: ["सेटिंग्स", "ಸೆಟ್ಟಿಂಗ್‌ಗಳು"],
  Administration: ["प्रशासन", "ಆಡಳಿತ"],
  "Skip to content": ["सामग्री पर जाएँ", "ವಿಷಯಕ್ಕೆ ಹೋಗಿ"],
  Menu: ["मेनू", "ಮೆನು"],
  Language: ["भाषा", "ಭಾಷೆ"],
  "Switch theme": ["थीम बदलें", "ಥೀಮ್ ಬದಲಿಸಿ"],
  "Sign in": ["साइन इन करें", "ಲಾಗಿನ್ ಮಾಡಿ"],
  "Sign out": ["साइन आउट करें", "ಲಾಗ್ ಔಟ್ ಮಾಡಿ"],
  "RxNorm · openFDA · Government portals · OpenStreetMap": [
    "RxNorm · openFDA · सरकारी पोर्टल · OpenStreetMap",
    "RxNorm · openFDA · ಸರ್ಕಾರಿ ತಾಣಗಳು · OpenStreetMap",
  ],
  "Explore benefits, eligibility and official application links.": [
    "लाभ, पात्रता और आवेदन के आधिकारिक लिंक देखें।",
    "ಪ್ರಯೋಜನಗಳು, ಅರ್ಹತೆ ಮತ್ತು ಅಧಿಕೃತ ಅರ್ಜಿ ಲಿಂಕ್‌ಗಳನ್ನು ನೋಡಿ.",
  ],
  "Filters and sorting": ["फ़िल्टर और क्रम", "ಫಿಲ್ಟರ್ ಮತ್ತು ವಿಂಗಡಣೆ"],
  Category: ["श्रेणी", "ವರ್ಗ"],
  "All categories": ["सभी श्रेणियाँ", "ಎಲ್ಲಾ ವರ್ಗಗಳು"],
  State: ["राज्य", "ರಾಜ್ಯ"],
  Authority: ["प्राधिकरण", "ಪ್ರಾಧಿಕಾರ"],
  "All authorities": ["सभी प्राधिकरण", "ಎಲ್ಲಾ ಪ್ರಾಧಿಕಾರಗಳು"],
  "Central Govt": ["केंद्र सरकार", "ಕೇಂದ್ರ ಸರ್ಕಾರ"],
  "State Govt": ["राज्य सरकार", "ರಾಜ್ಯ ಸರ್ಕಾರ"],
  Sort: ["क्रम", "ವಿಂಗಡಿಸಿ"],
  "Reset filters": ["फ़िल्टर हटाएँ", "ಫಿಲ್ಟರ್ ತೆರವುಗೊಳಿಸಿ"],
  "Results for “": ["परिणाम “", "ಫಲಿತಾಂಶಗಳು “"],
  Previous: ["पिछला", "ಹಿಂದಿನದು"],
  Next: ["अगला", "ಮುಂದಿನದು"],
  Verified: ["सत्यापित", "ಪರಿಶೀಲಿಸಲಾಗಿದೆ"],
  Save: ["सहेजें", "ಉಳಿಸಿ"],
  Saved: ["सहेजा गया", "ಉಳಿಸಲಾಗಿದೆ"],
  Removed: ["हटाया गया", "ತೆಗೆದುಹಾಕಲಾಗಿದೆ"],
  Remove: ["हटाएँ", "ತೆಗೆದುಹಾಕಿ"],
  Ingredients: ["घटक", "ಘಟಕಗಳು"],
  Warnings: ["चेतावनियाँ", "ಎಚ್ಚರಿಕೆಗಳು"],
  Eligibility: ["पात्रता", "ಅರ್ಹತೆ"],
  Benefits: ["लाभ", "ಪ್ರಯೋಜನಗಳು"],
  Documents: ["दस्तावेज़", "ದಾಖಲೆಗಳು"],
  "Official application ↗": ["आधिकारिक आवेदन ↗", "ಅಧಿಕೃತ ಅರ್ಜಿ ↗"],
  "Use the checklist privately. Your selections are not saved. Only the issuing authority can confirm eligibility and approval.":
    [
      "यह सूची निजी है। आपके चयन सहेजे नहीं जाते। केवल संबंधित प्राधिकरण पात्रता और स्वीकृति की पुष्टि कर सकता है।",
      "ಈ ಪಟ್ಟಿ ಖಾಸಗಿಯಾಗಿದೆ. ನಿಮ್ಮ ಆಯ್ಕೆಗಳನ್ನು ಉಳಿಸಲಾಗುವುದಿಲ್ಲ. ಸಂಬಂಧಿತ ಪ್ರಾಧಿಕಾರ ಮಾತ್ರ ಅರ್ಹತೆ ಮತ್ತು ಅನುಮೋದನೆಯನ್ನು ದೃಢೀಕರಿಸಬಹುದು.",
    ],
  "External reference": ["बाहरी स्रोत", "ಬಾಹ್ಯ ಉಲ್ಲೇಖ"],
  "Open full page on": ["पूरा पृष्ठ देखें", "ಪೂರ್ಣ ಪುಟ ನೋಡಿ"],
  "Government portals": ["सरकारी पोर्टल", "ಸರ್ಕಾರಿ ತಾಣಗಳು"],
  "myScheme Health & Wellness directory ↗": [
    "myScheme स्वास्थ्य और कल्याण निर्देशिका ↗",
    "myScheme ಆರೋಗ್ಯ ಮತ್ತು ಕ್ಷೇಮ ಸೂಚಿ ↗",
  ],
  "Ayushman Bharat beneficiary portal ↗": [
    "आयुष्मान भारत लाभार्थी पोर्टल ↗",
    "ಆಯುಷ್ಮಾನ್ ಭಾರತ್ ಫಲಾನುಭವಿ ತಾಣ ↗",
  ],
  "Find more government health programmes": [
    "अन्य सरकारी स्वास्थ्य कार्यक्रम खोजें",
    "ಇನ್ನಷ್ಟು ಸರ್ಕಾರಿ ಆರೋಗ್ಯ ಕಾರ್ಯಕ್ರಮಗಳನ್ನು ಹುಡುಕಿ",
  ],
  "Search official myScheme pages by state or benefit. Serper receives your search words. Leave out personal information.":
    [
      "राज्य या लाभ से myScheme पर खोजें। खोज शब्द Serper को भेजे जाते हैं। निजी जानकारी न दें।",
      "ರಾಜ್ಯ ಅಥವಾ ಪ್ರಯೋಜನದ ಮೂಲಕ myScheme ನಲ್ಲಿ ಹುಡುಕಿ. ಹುಡುಕಾಟದ ಪದಗಳನ್ನು Serper ಗೆ ಕಳುಹಿಸಲಾಗುತ್ತದೆ. ವೈಯಕ್ತಿಕ ಮಾಹಿತಿ ನೀಡಬೇಡಿ.",
    ],
  "Government programme topic": [
    "सरकारी कार्यक्रम का विषय",
    "ಸರ್ಕಾರಿ ಕಾರ್ಯಕ್ರಮದ ವಿಷಯ",
  ],
  "e.g. Karnataka hospital cover": [
    "जैसे कर्नाटक अस्पताल बीमा",
    "ಉದಾ. ಕರ್ನಾಟಕ ಆಸ್ಪತ್ರೆ ವಿಮೆ",
  ],
  "Search myScheme": ["myScheme पर खोजें", "myScheme ನಲ್ಲಿ ಹುಡುಕಿ"],
  "No matching myScheme programmes found for “": [
    "myScheme पर कोई योजना नहीं मिली “",
    "myScheme ನಲ್ಲಿ ಹೊಂದುವ ಯೋಜನೆಗಳಿಲ್ಲ “",
  ],
  "”. Try another state or benefit.": [
    "”। कोई और राज्य या लाभ आज़माएँ।",
    "”. ಬೇರೆ ರಾಜ್ಯ ಅಥವಾ ಪ್ರಯೋಜನ ಪ್ರಯತ್ನಿಸಿ.",
  ],
  "Scheme name": ["योजना का नाम", "ಯೋಜನೆಯ ಹೆಸರು"],
  "Nothing saved here yet.": ["अभी कुछ सहेजा नहीं गया।", "ಇನ್ನೂ ಏನನ್ನೂ ಉಳಿಸಿಲ್ಲ."],
  "No matches found. Check the spelling or try a broader search.": [
    "कोई परिणाम नहीं मिला। वर्तनी जाँचें या कम शब्दों में खोजें।",
    "ಫಲಿತಾಂಶಗಳಿಲ್ಲ. ಕಾಗುಣಿತ ಪರಿಶೀಲಿಸಿ ಅಥವಾ ಕಡಿಮೆ ಪದ ಬಳಸಿ.",
  ],
  "No reviewed records are published here yet.": [
    "अभी कोई समीक्षित रिकॉर्ड नहीं है।",
    "ಇನ್ನೂ ಪರಿಶೀಲಿಸಿದ ದಾಖಲೆಗಳಿಲ್ಲ.",
  ],
  "Loading…": ["लोड हो रहा है…", "ಲೋಡ್ ಆಗುತ್ತಿದೆ…"],
  Retry: ["फिर प्रयास करें", "ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ"],
  "No results available.": ["कोई परिणाम नहीं है।", "ಫಲಿತಾಂಶಗಳಿಲ್ಲ."],
  "Translate on this device": ["इस डिवाइस पर अनुवाद करें", "ಈ ಸಾಧನದಲ್ಲಿ ಅನುವಾದಿಸಿ"],
  "Medicine names and strengths stay as printed. A language pack may be required.":
    [
      "दवा के नाम और मात्रा मूल रूप में रहेंगे। भाषा पैक की ज़रूरत हो सकती है।",
      "ಔಷಧದ ಹೆಸರು ಮತ್ತು ಪ್ರಮಾಣ ಮುದ್ರಿಸಿದಂತೆಯೇ ಇರುತ್ತವೆ. ಭಾಷಾ ಪ್ಯಾಕ್ ಬೇಕಾಗಬಹುದು.",
    ],
  Translate: ["अनुवाद करें", "ಅನುವಾದಿಸಿ"],
  "Translate into": ["अनुवाद की भाषा", "ಅನುವಾದದ ಭಾಷೆ"],
  "Adolescent health": ["किशोर स्वास्थ्य", "ಹದಿಹರೆಯದವರ ಆರೋಗ್ಯ"],
  "Senior care": ["वृद्ध देखभाल", "ಹಿರಿಯರ ಆರೈಕೆ"],
  "Hospital cover": ["अस्पताल बीमा", "ಆಸ್ಪತ್ರೆ ವಿಮೆ"],
  "Employee health": ["कर्मचारी स्वास्थ्य", "ಉದ್ಯೋಗಿಗಳ ಆರೋಗ್ಯ"],
  "Mental health": ["मानसिक स्वास्थ्य", "ಮಾನಸಿಕ ಆರೋಗ್ಯ"],
  Diagnostics: ["जाँच", "ರೋಗನಿರ್ಣಯ"],
  "Patient transport": ["रोगी परिवहन", "ರೋಗಿ ಸಾರಿಗೆ"],
  Immunisation: ["टीकाकरण", "ಲಸಿಕೆ"],
  Tuberculosis: ["क्षय रोग", "ಕ್ಷಯರೋಗ"],
  "Maternal health": ["मातृ स्वास्थ्य", "ತಾಯಿಯ ಆರೋಗ್ಯ"],
  "Child health": ["बाल स्वास्थ्य", "ಮಕ್ಕಳ ಆರೋಗ್ಯ"],
  "Kidney care": ["गुर्दे की देखभाल", "ಮೂತ್ರಪಿಂಡ ಆರೈಕೆ"],
  Medicines: ["दवाएँ", "ಔಷಧಗಳು"],
  "Tamil Nadu": ["तमिलनाडु", "ತಮಿಳುನಾಡು"],
  Kerala: ["केरल", "ಕೇರಳ"],
  Maharashtra: ["महाराष्ट्र", "ಮಹಾರಾಷ್ಟ್ರ"],
  "Tele MANAS": ["टेली मानस", "ಟೆಲಿ ಮಾನಸ್"],
  "People seeking mental health support": [
    "मानसिक स्वास्थ्य सहायता चाहने वाले लोग",
    "ಮಾನಸಿಕ ಆರೋಗ್ಯ ನೆರವು ಬಯಸುವವರು",
  ],
  "Talk to a counsellor by phone and get help finding specialist services if needed.":
    [
      "फ़ोन पर परामर्श और ज़रूरत पड़ने पर विशेषज्ञ सेवाएँ खोजने में मदद।",
      "ಫೋನ್ ಮೂಲಕ ಸಮಾಲೋಚನೆ ಮತ್ತು ಅಗತ್ಯವಿದ್ದರೆ ತಜ್ಞರ ಸೇವೆ ಹುಡುಕಲು ನೆರವು.",
    ],
  "Call 14416 and choose a language.": [
    "14416 पर कॉल कर भाषा चुनें।",
    "14416 ಗೆ ಕರೆ ಮಾಡಿ ಭಾಷೆ ಆಯ್ಕೆಮಾಡಿ.",
  ],
  "Employees’ State Insurance (ESI)": [
    "कर्मचारी राज्य बीमा (ESI)",
    "ನೌಕರರ ರಾಜ್ಯ ವಿಮೆ (ESI)",
  ],
  "Insured workers and eligible family members": [
    "बीमित कर्मचारी और पात्र परिजन",
    "ವಿಮಾದಾರ ನೌಕರರು ಮತ್ತು ಅರ್ಹ ಕುಟುಂಬ ಸದಸ್ಯರು",
  ],
  "Access consultations, medicines and hospital care through ESI facilities.": [
    "ईएसआई केंद्रों में परामर्श, दवाएँ और अस्पताल सेवाएँ।",
    "ಇಎಸ್‌ಐ ಕೇಂದ್ರಗಳಲ್ಲಿ ಸಮಾಲೋಚನೆ, ಔಷಧ ಮತ್ತು ಆಸ್ಪತ್ರೆ ಆರೈಕೆ.",
  ],
  "Check your registration and assigned dispensary with ESIC or your employer.":
    [
      "ईएसआईसी या नियोक्ता से पंजीकरण और आवंटित औषधालय जाँचें।",
      "ಇಎಸ್‌ಐಸಿ ಅಥವಾ ಉದ್ಯೋಗದಾತರ ಬಳಿ ನೋಂದಣಿ ಮತ್ತು ನಿಯೋಜಿತ ಚಿಕಿತ್ಸಾಲಯ ಪರಿಶೀಲಿಸಿ.",
    ],
  "National Programme for Health Care of the Elderly": [
    "वृद्धजन स्वास्थ्य देखभाल राष्ट्रीय कार्यक्रम",
    "ಹಿರಿಯರ ಆರೋಗ್ಯ ಆರೈಕೆ ರಾಷ್ಟ್ರೀಯ ಕಾರ್ಯಕ್ರಮ",
  ],
  "Older adults": ["वृद्धजन", "ಹಿರಿಯರು"],
  "Participating facilities provide geriatric assessment, care and referral.": [
    "संबद्ध केंद्रों में बुज़ुर्गों की जाँच, देखभाल और रेफ़रल।",
    "ಭಾಗವಹಿಸುವ ಕೇಂದ್ರಗಳಲ್ಲಿ ಹಿರಿಯರ ಪರೀಕ್ಷೆ, ಆರೈಕೆ ಮತ್ತು ಹೆಚ್ಚಿನ ಚಿಕಿತ್ಸೆಗೆ ಶಿಫಾರಸು.",
  ],
  "Ask your local public health centre about the nearest geriatric clinic.": [
    "नज़दीकी वृद्धजन क्लिनिक के बारे में स्थानीय स्वास्थ्य केंद्र से पूछें।",
    "ಹತ್ತಿರದ ಹಿರಿಯರ ಚಿಕಿತ್ಸಾಲಯದ ಬಗ್ಗೆ ಸ್ಥಳೀಯ ಆರೋಗ್ಯ ಕೇಂದ್ರದಲ್ಲಿ ಕೇಳಿ.",
  ],
  "Adolescent Friendly Health Clinics": [
    "किशोर मैत्री स्वास्थ्य क्लिनिक",
    "ಹದಿಹರೆಯದವರ ಸ್ನೇಹಿ ಆರೋಗ್ಯ ಚಿಕಿತ್ಸಾಲಯಗಳು",
  ],
  "Adolescents seeking health advice": [
    "स्वास्थ्य सलाह चाहने वाले किशोर",
    "ಆರೋಗ್ಯ ಸಲಹೆ ಬಯಸುವ ಹದಿಹರೆಯದವರು",
  ],
  "Find counselling and referrals for adolescent health concerns.": [
    "किशोरों की स्वास्थ्य समस्याओं के लिए परामर्श और रेफ़रल।",
    "ಹದಿಹರೆಯದವರ ಆರೋಗ್ಯ ಸಮಸ್ಯೆಗಳಿಗೆ ಸಮಾಲೋಚನೆ ಮತ್ತು ಹೆಚ್ಚಿನ ಚಿಕಿತ್ಸೆಗೆ ಶಿಫಾರಸು.",
  ],
  "Ask the district hospital for clinic times and available counselling services.":
    [
      "जिला अस्पताल से समय और परामर्श सेवाएँ पूछें।",
      "ಸಮಯ ಮತ್ತು ಸಮಾಲೋಚನಾ ಸೇವೆಗಳ ಬಗ್ಗೆ ಜಿಲ್ಲಾ ಆಸ್ಪತ್ರೆಯಲ್ಲಿ ಕೇಳಿ.",
    ],
  "Free Diagnostics Service Initiative": [
    "निःशुल्क जाँच सेवा पहल",
    "ಉಚಿತ ರೋಗನಿರ್ಣಯ ಸೇವಾ ಉಪಕ್ರಮ",
  ],
  "Patients at participating public facilities": [
    "संबद्ध सरकारी केंद्रों के मरीज़",
    "ಭಾಗವಹಿಸುವ ಸರ್ಕಾರಿ ಕೇಂದ್ರಗಳ ರೋಗಿಗಳು",
  ],
  "Access selected diagnostic tests without paying for the covered test.": [
    "सूचीबद्ध जाँचें निःशुल्क करवाएँ।",
    "ಪಟ್ಟಿಯಲ್ಲಿರುವ ಪರೀಕ್ಷೆಗಳನ್ನು ಉಚಿತವಾಗಿ ಮಾಡಿಸಿಕೊಳ್ಳಿ.",
  ],
  "Take the test request to the facility and check its list of covered tests.":
    [
      "जाँच की पर्ची केंद्र पर ले जाकर सूची देखें।",
      "ಪರೀಕ್ಷಾ ಚೀಟಿಯನ್ನು ಕೇಂದ್ರಕ್ಕೆ ತೆಗೆದುಕೊಂಡು ಹೋಗಿ ಪಟ್ಟಿ ಪರಿಶೀಲಿಸಿ.",
    ],
  "National Ambulance Services": [
    "राष्ट्रीय एम्बुलेंस सेवाएँ",
    "ರಾಷ್ಟ್ರೀಯ ಆಂಬುಲೆನ್ಸ್ ಸೇವೆಗಳು",
  ],
  "Patients covered by local emergency and referral transport services": [
    "स्थानीय आपात और रेफ़रल परिवहन सेवाओं के पात्र मरीज़",
    "ಸ್ಥಳೀಯ ತುರ್ತು ಮತ್ತು ಉಲ್ಲೇಖ ಸಾರಿಗೆ ಸೇವೆಗೆ ಅರ್ಹ ರೋಗಿಗಳು",
  ],
  "Provides emergency response and patient transport, including maternal and child referrals.":
    [
      "आपात सहायता और रोगी परिवहन, जिसमें माँ और बच्चे का रेफ़रल शामिल है।",
      "ತುರ್ತು ಸ್ಪಂದನೆ ಮತ್ತು ರೋಗಿ ಸಾರಿಗೆ, ತಾಯಿ ಮತ್ತು ಮಕ್ಕಳ ಉಲ್ಲೇಖ ಸೇವೆ ಸೇರಿ.",
    ],
  "Check your state's 108 and 102 services for local coverage and purpose.": [
    "राज्य में 108 और 102 सेवाओं का क्षेत्र और उद्देश्य जाँचें।",
    "ರಾಜ್ಯದಲ್ಲಿ 108 ಮತ್ತು 102 ಸೇವೆಗಳ ವ್ಯಾಪ್ತಿ ಮತ್ತು ಉದ್ದೇಶ ಪರಿಶೀಲಿಸಿ.",
  ],
  "Universal Immunization Programme": [
    "सार्वभौमिक टीकाकरण कार्यक्रम",
    "ಸಾರ್ವತ್ರಿಕ ಲಸಿಕಾ ಕಾರ್ಯಕ್ರಮ",
  ],
  "Children and pregnant women covered by the national schedule": [
    "राष्ट्रीय अनुसूची में शामिल बच्चे और गर्भवती महिलाएँ",
    "ರಾಷ್ಟ್ರೀಯ ವೇಳಾಪಟ್ಟಿಯಲ್ಲಿರುವ ಮಕ್ಕಳು ಮತ್ತು ಗರ್ಭಿಣಿಯರು",
  ],
  "Provides scheduled vaccines through public immunisation sessions.": [
    "सरकारी टीकाकरण सत्रों में निर्धारित टीके।",
    "ಸರ್ಕಾರಿ ಲಸಿಕಾ ಶಿಬಿರಗಳಲ್ಲಿ ನಿಗದಿತ ಲಸಿಕೆಗಳು.",
  ],
  "Bring the vaccination record to a local health centre to check the next session.":
    [
      "अगले सत्र के लिए टीकाकरण कार्ड स्थानीय केंद्र पर दिखाएँ।",
      "ಮುಂದಿನ ಶಿಬಿರದ ಮಾಹಿತಿ ಪಡೆಯಲು ಸ್ಥಳೀಯ ಕೇಂದ್ರದಲ್ಲಿ ಲಸಿಕೆ ದಾಖಲೆ ತೋರಿಸಿ.",
    ],
  "National Tuberculosis Elimination Programme": [
    "राष्ट्रीय क्षय रोग उन्मूलन कार्यक्रम",
    "ರಾಷ್ಟ್ರೀಯ ಕ್ಷಯರೋಗ ನಿರ್ಮೂಲನಾ ಕಾರ್ಯಕ್ರಮ",
  ],
  "People seeking TB testing or treatment support": [
    "टीबी जाँच या उपचार में सहायता चाहने वाले लोग",
    "ಕ್ಷಯರೋಗ ಪರೀಕ್ಷೆ ಅಥವಾ ಚಿಕಿತ್ಸೆಗೆ ನೆರವು ಬಯಸುವವರು",
  ],
  "Connects patients with TB services and public programme support.": [
    "टीबी सेवाओं और सरकारी सहायता से जोड़ता है।",
    "ಕ್ಷಯರೋಗ ಸೇವೆಗಳು ಮತ್ತು ಸರ್ಕಾರಿ ನೆರವಿಗೆ ಸಂಪರ್ಕ ಕಲ್ಪಿಸುತ್ತದೆ.",
  ],
  "Contact Nikshay Sampark on 1800-11-6666 for service information.": [
    "जानकारी के लिए निक्षय संपर्क 1800-11-6666 पर कॉल करें।",
    "ಮಾಹಿತಿಗೆ ನಿಕ್ಷಯ್ ಸಂಪರ್ಕ 1800-11-6666 ಗೆ ಕರೆ ಮಾಡಿ.",
  ],
  "Karunya Arogya Suraksha Padhathi": [
    "कारुण्य आरोग्य सुरक्षा पद्धति",
    "ಕಾರುಣ್ಯ ಆರೋಗ್ಯ ಸುರಕ್ಷಾ ಪದ್ಧತಿ",
  ],
  "Eligible Kerala households": ["केरल के पात्र परिवार", "ಕೇರಳದ ಅರ್ಹ ಕುಟುಂಬಗಳು"],
  "Helps cover approved hospital treatment at participating facilities.": [
    "संबद्ध अस्पतालों में स्वीकृत उपचार का खर्च उठाने में मदद।",
    "ಭಾಗವಹಿಸುವ ಆಸ್ಪತ್ರೆಗಳಲ್ಲಿ ಅನುಮೋದಿತ ಚಿಕಿತ್ಸಾ ವೆಚ್ಚಕ್ಕೆ ನೆರವು.",
  ],
  "Ask the hospital scheme desk to verify coverage and authorisation before admission.":
    [
      "भर्ती से पहले अस्पताल के योजना काउंटर पर कवरेज और अनुमति जाँचें।",
      "ದಾಖಲಾಗುವ ಮೊದಲು ಆಸ್ಪತ್ರೆಯ ಯೋಜನಾ ಕೌಂಟರ್‌ನಲ್ಲಿ ವ್ಯಾಪ್ತಿ ಮತ್ತು ಅನುಮತಿ ಪರಿಶೀಲಿಸಿ.",
    ],
  "Chief Minister’s Comprehensive Health Insurance Scheme": [
    "मुख्यमंत्री व्यापक स्वास्थ्य बीमा योजना",
    "ಮುಖ್ಯಮಂತ್ರಿಗಳ ಸಮಗ್ರ ಆರೋಗ್ಯ ವಿಮಾ ಯೋಜನೆ",
  ],
  "Households meeting Tamil Nadu scheme rules": [
    "तमिलनाडु योजना नियमों के पात्र परिवार",
    "ತಮಿಳುನಾಡು ಯೋಜನೆ ನಿಯಮಗಳಿಗೆ ಅರ್ಹ ಕುಟುಂಬಗಳು",
  ],
  "Provides access to covered procedures at network hospitals.": [
    "संबद्ध अस्पतालों में योजना में शामिल उपचार।",
    "ಜಾಲದ ಆಸ್ಪತ್ರೆಗಳಲ್ಲಿ ಯೋಜನೆಯಡಿ ಬರುವ ಚಿಕಿತ್ಸೆಗಳು.",
  ],
  "Check enrolment and the procedure list at a participating hospital.": [
    "संबद्ध अस्पताल में नामांकन और उपचार सूची जाँचें।",
    "ಭಾಗವಹಿಸುವ ಆಸ್ಪತ್ರೆಯಲ್ಲಿ ನೋಂದಣಿ ಮತ್ತು ಚಿಕಿತ್ಸಾ ಪಟ್ಟಿ ಪರಿಶೀಲಿಸಿ.",
  ],
  "Mahatma Jyotirao Phule Jan Arogya Yojana": [
    "महात्मा ज्योतिराव फुले जन आरोग्य योजना",
    "ಮಹಾತ್ಮ ಜ್ಯೋತಿರಾವ್ ಫುಲೆ ಜನ ಆರೋಗ್ಯ ಯೋಜನೆ",
  ],
  "Residents covered by Maharashtra programme rules": [
    "महाराष्ट्र योजना के पात्र निवासी",
    "ಮಹಾರಾಷ್ಟ್ರ ಯೋಜನೆಗೆ ಅರ್ಹ ನಿವಾಸಿಗಳು",
  ],
  "Supports hospital care under approved treatment packages.": [
    "स्वीकृत उपचार पैकेज के तहत अस्पताल में देखभाल।",
    "ಅನುಮೋದಿತ ಚಿಕಿತ್ಸಾ ಪ್ಯಾಕೇಜ್ ಅಡಿಯಲ್ಲಿ ಆಸ್ಪತ್ರೆ ಆರೈಕೆ.",
  ],
  "Check identification requirements and package approval at the hospital help desk.":
    [
      "अस्पताल सहायता डेस्क पर पहचान दस्तावेज़ और पैकेज स्वीकृति जाँचें।",
      "ಆಸ್ಪತ್ರೆ ಸಹಾಯ ಕೇಂದ್ರದಲ್ಲಿ ಗುರುತಿನ ದಾಖಲೆ ಮತ್ತು ಪ್ಯಾಕೇಜ್ ಅನುಮೋದನೆ ಪರಿಶೀಲಿಸಿ.",
    ],
  "Pregnant women meeting state eligibility rules": [
    "राज्य के पात्रता नियमों में आने वाली गर्भवती महिलाएँ",
    "ರಾಜ್ಯದ ಅರ್ಹತಾ ನಿಯಮ ಪೂರೈಸುವ ಗರ್ಭಿಣಿಯರು",
  ],
  "Children covered by the programme": [
    "कार्यक्रम में शामिल बच्चे",
    "ಕಾರ್ಯಕ್ರಮದ ವ್ಯಾಪ್ತಿಯ ಮಕ್ಕಳು",
  ],
  "Patients below the poverty line who need dialysis": [
    "डायलिसिस की ज़रूरत वाले गरीबी रेखा से नीचे के मरीज़",
    "ಡಯಾಲಿಸಿಸ್ ಅಗತ್ಯವಿರುವ ಬಡತನ ರೇಖೆಗಿಂತ ಕೆಳಗಿನ ರೋಗಿಗಳು",
  ],
  "Pregnant women in the second or third trimester": [
    "गर्भावस्था की दूसरी या तीसरी तिमाही में महिलाएँ",
    "ಎರಡನೇ ಅಥವಾ ಮೂರನೇ ತ್ರೈಮಾಸಿಕದ ಗರ್ಭಿಣಿಯರು",
  ],
  "People aged 70 and above regardless of income": [
    "हर आय वर्ग के 70 वर्ष या उससे अधिक आयु के लोग",
    "ಆದಾಯದ ಮಿತಿಯಿಲ್ಲದೆ 70 ವರ್ಷ ಅಥವಾ ಅದಕ್ಕಿಂತ ಹೆಚ್ಚಿನ ವಯಸ್ಸಿನವರು",
  ],
  "Pregnant women delivering at public health facilities": [
    "सरकारी स्वास्थ्य केंद्रों पर प्रसव कराने वाली महिलाएँ",
    "ಸರ್ಕಾರಿ ಆರೋಗ್ಯ ಕೇಂದ್ರಗಳಲ್ಲಿ ಹೆರಿಗೆ ಮಾಡಿಸುವ ಗರ್ಭಿಣಿಯರು",
  ],
  "People seeking lower-cost medicines at Jan Aushadhi Kendras": [
    "जन औषधि केंद्रों पर सस्ती दवाएँ चाहने वाले लोग",
    "ಜನ ಔಷಧಿ ಕೇಂದ್ರಗಳಲ್ಲಿ ಕಡಿಮೆ ಬೆಲೆಯ ಔಷಧ ಬಯಸುವವರು",
  ],
  "Search by brand or ingredient. Check the strength and dosage form against your prescription.":
    [
      "ब्रांड या घटक खोजें। दवा की मात्रा और रूप पर्चे से मिलाएँ।",
      "ಬ್ರ್ಯಾಂಡ್ ಅಥವಾ ಘಟಕ ಹುಡುಕಿ. ಪ್ರಮಾಣ ಮತ್ತು ಔಷಧ ರೂಪವನ್ನು ಚೀಟಿಯೊಂದಿಗೆ ಪರಿಶೀಲಿಸಿ.",
    ],
  "Official health resources": [
    "आधिकारिक स्वास्थ्य संसाधन",
    "ಅಧಿಕೃತ ಆರೋಗ್ಯ ಸಂಪನ್ಮೂಲಗಳು",
  ],
  "Check the original source for current prices, coverage and application details.":
    [
      "वर्तमान कीमत, कवरेज और आवेदन के लिए मूल स्रोत देखें।",
      "ಪ್ರಸ್ತುತ ಬೆಲೆ, ವ್ಯಾಪ್ತಿ ಮತ್ತು ಅರ್ಜಿ ವಿವರಗಳಿಗೆ ಮೂಲ ತಾಣ ನೋಡಿ.",
    ],
  "Jan Aushadhi": ["जन औषधि", "ಜನ ಔಷಧಿ"],
  "Generic medicines and prices": [
    "जेनेरिक दवाएँ और कीमतें",
    "ಜೆನೆರಿಕ್ ಔಷಧಗಳು ಮತ್ತು ಬೆಲೆಗಳು",
  ],
  "Government benefits and eligibility": [
    "सरकारी लाभ और पात्रता",
    "ಸರ್ಕಾರಿ ಪ್ರಯೋಜನಗಳು ಮತ್ತು ಅರ್ಹತೆ",
  ],
  "National Health Authority": [
    "राष्ट्रीय स्वास्थ्य प्राधिकरण",
    "ರಾಷ್ಟ್ರೀಯ ಆರೋಗ್ಯ ಪ್ರಾಧಿಕಾರ",
  ],
  "Ayushman Bharat information": [
    "आयुष्मान भारत की जानकारी",
    "ಆಯುಷ್ಮಾನ್ ಭಾರತ್ ಮಾಹಿತಿ",
  ],
  "Search Indian medicines by brand name or active ingredient.": [
    "ब्रांड या सक्रिय घटक से भारतीय दवाएँ खोजें।",
    "ಬ್ರ್ಯಾಂಡ್ ಅಥವಾ ಸಕ್ರಿಯ ಘಟಕದಿಂದ ಭಾರತೀಯ ಔಷಧಗಳನ್ನು ಹುಡುಕಿ.",
  ],
  "Medicine name": ["दवा का नाम", "ಔಷಧದ ಹೆಸರು"],
  "Medicine brand": ["दवा का ब्रांड", "ಔಷಧದ ಬ್ರ್ಯಾಂಡ್"],
  "Sort medicines": ["दवाओं का क्रम", "ಔಷಧಗಳನ್ನು ವಿಂಗಡಿಸಿ"],
  "Choose your medicine brand": ["दवा का ब्रांड चुनें", "ಔಷಧದ ಬ್ರ್ಯಾಂಡ್ ಆಯ್ಕೆಮಾಡಿ"],
  "All medicines on this page": ["इस पृष्ठ की सभी दवाएँ", "ಈ ಪುಟದ ಎಲ್ಲಾ ಔಷಧಗಳು"],
  "No matching medicine found for “": ["कोई दवा नहीं मिली “", "ಔಷಧ ಕಂಡುಬಂದಿಲ್ಲ “"],
  "”. Check the name and strength on the pack.": [
    "”। पैक पर नाम और मात्रा जाँचें।",
    "”. ಪ್ಯಾಕ್ ಮೇಲಿನ ಹೆಸರು ಮತ್ತು ಪ್ರಮಾಣ ಪರಿಶೀಲಿಸಿ.",
  ],
  "Did you mean": ["क्या आपका मतलब था", "ನೀವು ಹುಡುಕಿದ್ದು"],
  "Check the ingredients and strength against your pack.": [
    "पैक पर घटक और मात्रा जाँचें।",
    "ಪ್ಯಾಕ್ ಮೇಲಿನ ಘಟಕಗಳು ಮತ್ತು ಪ್ರಮಾಣ ಪರಿಶೀಲಿಸಿ.",
  ],
  "Directory source ↗": ["निर्देशिका स्रोत ↗", "ಸೂಚಿಯ ಮೂಲ ↗"],
  "View details →": ["विवरण देखें →", "ವಿವರ ನೋಡಿ →"],
  "Find at Indian pharmacies": [
    "भारतीय फ़ार्मेसी में खोजें",
    "ಭಾರತೀಯ ಔಷಧ ಅಂಗಡಿಗಳಲ್ಲಿ ಹುಡುಕಿ",
  ],
  "← Previous": ["← पिछला", "← ಹಿಂದಿನದು"],
  "Next →": ["अगला →", "ಮುಂದಿನದು →"],
  "Choose a pharmacy. Confirm the name, strength, form and stock on its website.":
    [
      "फ़ार्मेसी चुनें। उसकी वेबसाइट पर नाम, मात्रा, रूप और उपलब्धता जाँचें।",
      "ಔಷಧ ಅಂಗಡಿ ಆರಿಸಿ. ಅದರ ತಾಣದಲ್ಲಿ ಹೆಸರು, ಪ್ರಮಾಣ, ರೂಪ ಮತ್ತು ಲಭ್ಯತೆ ಪರಿಶೀಲಿಸಿ.",
    ],
  "Copy name": ["नाम कॉपी करें", "ಹೆಸರು ನಕಲಿಸಿ"],
  Copied: ["कॉपी हुआ", "ನಕಲಿಸಲಾಗಿದೆ"],
  "Select the medicine name to copy it manually.": [
    "कॉपी करने के लिए नाम चुनें।",
    "ನಕಲಿಸಲು ಹೆಸರು ಆಯ್ಕೆಮಾಡಿ.",
  ],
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
    "अभी उत्पाद खोज उपलब्ध नहीं है।",
    "ಈಗ ಉತ್ಪನ್ನ ಹುಡುಕಾಟ ಲಭ್ಯವಿಲ್ಲ.",
  ],
  "No exact product page was found here.": [
    "सटीक उत्पाद पृष्ठ नहीं मिला।",
    "ನಿಖರ ಉತ್ಪನ್ನ ಪುಟ ಸಿಗಲಿಲ್ಲ.",
  ],
  "Copy the medicine name above and paste it into Apollo’s search box.": [
    "ऊपर से दवा का नाम कॉपी करके Apollo के खोज बॉक्स में पेस्ट करें।",
    "ಮೇಲಿನ ಔಷಧದ ಹೆಸರು ನಕಲಿಸಿ Apollo ಹುಡುಕಾಟ ಪೆಟ್ಟಿಗೆಯಲ್ಲಿ ಅಂಟಿಸಿ.",
  ],
  "Open Apollo Pharmacy ↗": ["Apollo Pharmacy खोलें ↗", "Apollo Pharmacy ತೆರೆಯಿರಿ ↗"],
  "Check availability on the pharmacy’s own search.": [
    "फ़ार्मेसी की वेबसाइट पर उपलब्धता जाँचें।",
    "ಅಂಗಡಿಯ ತಾಣದಲ್ಲಿ ಲಭ್ಯತೆ ಪರಿಶೀಲಿಸಿ.",
  ],
  "Search “": ["खोजें “", "ಹುಡುಕಿ “"],
  "” on": ["” यहाँ", "” ಇಲ್ಲಿ"],
  "How to compare medicines": ["दवाओं की तुलना कैसे करें", "ಔಷಧಗಳನ್ನು ಹೋಲಿಸುವುದು ಹೇಗೆ"],
  "Check the pack": ["पैक जाँचें", "ಪ್ಯಾಕ್ ಪರಿಶೀಲಿಸಿ"],
  "Find the exact name, strength and dosage form on your medicine label.": [
    "लेबल पर सही नाम, मात्रा और दवा का रूप देखें।",
    "ಲೇಬಲ್‌ನಲ್ಲಿ ನಿಖರ ಹೆಸರು, ಪ್ರಮಾಣ ಮತ್ತು ಔಷಧ ರೂಪ ನೋಡಿ.",
  ],
  "Compare formulations": ["संरचना की तुलना करें", "ಸಂಯೋಜನೆಗಳನ್ನು ಹೋಲಿಸಿ"],
  "Choose a reviewed result to see matched ingredients and available pack prices.":
    [
      "घटक और पैक के दाम देखने के लिए समीक्षित परिणाम चुनें।",
      "ಘಟಕಗಳು ಮತ್ತು ಪ್ಯಾಕ್ ಬೆಲೆ ನೋಡಲು ಪರಿಶೀಲಿಸಿದ ಫಲಿತಾಂಶ ಆರಿಸಿ.",
    ],
  "Ask a pharmacist": ["फ़ार्मासिस्ट से पूछें", "ಔಷಧ ತಜ್ಞರನ್ನು ಕೇಳಿ"],
  "Check with your doctor or pharmacist before switching medicines.": [
    "दवा बदलने से पहले डॉक्टर या फ़ार्मासिस्ट से पूछें।",
    "ಔಷಧ ಬದಲಿಸುವ ಮೊದಲು ವೈದ್ಯರು ಅಥವಾ ಔಷಧ ತಜ್ಞರನ್ನು ಕೇಳಿ.",
  ],
  "Enter at least two letters.": [
    "कम से कम दो अक्षर लिखें।",
    "ಕನಿಷ್ಠ ಎರಡು ಅಕ್ಷರ ನಮೂದಿಸಿ.",
  ],
  "Alternatives for “": ["विकल्प “", "ಪರ್ಯಾಯಗಳು “"],
  "No matching tablet comparison. Check the spelling and strength or try the active ingredient.":
    [
      "तुलना के लिए गोली नहीं मिली। नाम और मात्रा जाँचें या घटक खोजें।",
      "ಹೋಲಿಕೆಗೆ ಮಾತ್ರೆ ಸಿಗಲಿಲ್ಲ. ಹೆಸರು ಮತ್ತು ಪ್ರಮಾಣ ಪರಿಶೀಲಿಸಿ ಅಥವಾ ಘಟಕ ಹುಡುಕಿ.",
    ],
  "These tablets share a listed ingredient and strength. Confirm the formulation and suitability with a pharmacist before switching.":
    [
      "इन गोलियों का सूचीबद्ध घटक और मात्रा समान है। बदलने से पहले फ़ार्मासिस्ट से संरचना और उपयुक्तता जाँचें।",
      "ಈ ಮಾತ್ರೆಗಳ ಪಟ್ಟಿಯ ಘಟಕ ಮತ್ತು ಪ್ರಮಾಣ ಒಂದೇ. ಬದಲಿಸುವ ಮೊದಲು ಔಷಧ ತಜ್ಞರೊಂದಿಗೆ ಸಂಯೋಜನೆ ಮತ್ತು ಸೂಕ್ತತೆ ಪರಿಶೀಲಿಸಿ.",
    ],
  Tablet: ["गोली", "ಮಾತ್ರೆ"],
  Compare: ["तुलना करें", "ಹೋಲಿಸಿ"],
  other: ["अन्य", "ಇತರ"],
  brand: ["ब्रांड", "ಬ್ರ್ಯಾಂಡ್"],
  brands: ["ब्रांड", "ಬ್ರ್ಯಾಂಡ್‌ಗಳು"],
  "Medicine details": ["दवा का विवरण", "ಔಷಧ ವಿವರಗಳು"],
  "Active ingredient": ["सक्रिय घटक", "ಸಕ್ರಿಯ ಘಟಕ"],
  Strength: ["मात्रा", "ಪ್ರಮಾಣ"],
  "Dosage form": ["दवा का रूप", "ಔಷಧದ ರೂಪ"],
  "Listed company": ["सूचीबद्ध कंपनी", "ಪಟ್ಟಿಯ ಕಂಪನಿ"],
  "Other brands with the same listed ingredient and strength": [
    "समान घटक और मात्रा के अन्य ब्रांड",
    "ಒಂದೇ ಘಟಕ ಮತ್ತು ಪ್ರಮಾಣದ ಇತರ ಬ್ರ್ಯಾಂಡ್‌ಗಳು",
  ],
  "These are Indian directory matches. A pharmacist should check whether they are interchangeable.":
    [
      "ये भारतीय निर्देशिका के परिणाम हैं। बदलने से पहले फ़ार्मासिस्ट से जाँचें।",
      "ಇವು ಭಾರತೀಯ ಸೂಚಿಯ ಫಲಿತಾಂಶಗಳು. ಪರಸ್ಪರ ಬದಲಿಸಬಹುದೇ ಎಂದು ಔಷಧ ತಜ್ಞರು ಪರಿಶೀಲಿಸಬೇಕು.",
    ],
  "Company and brand listings from the Indian Pharmaceutical Products directory on Kaggle.":
    [
      "कंपनी और ब्रांड का स्रोत Kaggle की भारतीय दवा निर्देशिका है।",
      "ಕಂಪನಿ ಮತ್ತು ಬ್ರ್ಯಾಂಡ್ ವಿವರಗಳ ಮೂಲ Kaggle ಭಾರತೀಯ ಔಷಧ ಸೂಚಿ.",
    ],
  "Reviewed alternatives": ["समीक्षित विकल्प", "ಪರಿಶೀಲಿಸಿದ ಪರ್ಯಾಯಗಳು"],
  "These comparisons use linked catalogue records with matching ingredients, strength and form. Ask a pharmacist to check suitability before switching.":
    [
      "समान घटक, मात्रा और रूप के रिकॉर्ड की तुलना है। बदलने से पहले फ़ार्मासिस्ट से पूछें।",
      "ಸಮಾನ ಘಟಕ, ಪ್ರಮಾಣ ಮತ್ತು ರೂಪದ ದಾಖಲೆಗಳ ಹೋಲಿಕೆ. ಬದಲಿಸುವ ಮೊದಲು ಔಷಧ ತಜ್ಞರನ್ನು ಕೇಳಿ.",
    ],
  "No reviewed pair yet.": [
    "अभी कोई समीक्षित जोड़ी नहीं है।",
    "ಇನ್ನೂ ಪರಿಶೀಲಿಸಿದ ಜೋಡಿ ಇಲ್ಲ.",
  ],
  "Search by ingredient →": ["घटक से खोजें →", "ಘಟಕದಿಂದ ಹುಡುಕಿ →"],
  "No matched label available.": ["मिलता लेबल नहीं मिला।", "ಹೊಂದುವ ಲೇಬಲ್ ಇಲ್ಲ."],
  "Find a pharmacy by city or PIN code and check contact details.": [
    "शहर या पिन कोड से फ़ार्मेसी और संपर्क विवरण खोजें।",
    "ನಗರ ಅಥವಾ ಪಿನ್ ಕೋಡ್ ಮೂಲಕ ಔಷಧ ಅಂಗಡಿ ಮತ್ತು ಸಂಪರ್ಕ ಮಾಹಿತಿ ಹುಡುಕಿ.",
  ],
  "City or PIN code": ["शहर या पिन कोड", "ನಗರ ಅಥವಾ ಪಿನ್ ಕೋಡ್"],
  "Local pharmacies": ["स्थानीय फ़ार्मेसी", "ಸ್ಥಳೀಯ ಔಷಧ ಅಂಗಡಿಗಳು"],
  "Find pharmacies within 5 km of your location or an approximate city or PIN centre. Serper receives the search centre rounded to three decimal places. OpenStreetMap loads the visible map area. Choosing directions shares your starting point and destination with the FOSSGIS routing service.":
    [
      "अपनी जगह या शहर या पिन के अनुमानित केंद्र से 5 किमी में फ़ार्मेसी खोजें। Serper को केंद्र के निर्देशांक तीन दशमलव तक मिलते हैं। OpenStreetMap दिख रहा मानचित्र लोड करता है। दिशा चुनने पर FOSSGIS को शुरुआत और मंज़िल भेजी जाती हैं।",
      "ನಿಮ್ಮ ಸ್ಥಳ ಅಥವಾ ನಗರ ಅಥವಾ ಪಿನ್ ಅಂದಾಜು ಕೇಂದ್ರದ 5 ಕಿಮೀ ಒಳಗೆ ಅಂಗಡಿ ಹುಡುಕಿ. Serper ಗೆ ಮೂರು ದಶಮಾಂಶಗಳವರೆಗಿನ ಕೇಂದ್ರದ ನಿರ್ದೇಶಾಂಕ ಸಿಗುತ್ತದೆ. OpenStreetMap ಕಾಣುವ ನಕ್ಷೆ ಲೋಡ್ ಮಾಡುತ್ತದೆ. ದಾರಿ ಆಯ್ಕೆ ಮಾಡಿದಾಗ FOSSGIS ಗೆ ಆರಂಭಿಕ ಸ್ಥಳ ಮತ್ತು ಗಮ್ಯಸ್ಥಾನ ಕಳುಹಿಸಲಾಗುತ್ತದೆ.",
    ],
  "© OpenStreetMap contributors": [
    "© OpenStreetMap योगदानकर्ता",
    "© OpenStreetMap ಕೊಡುಗೆದಾರರು",
  ],
  "· Jan Aushadhi directory ·": ["· जन औषधि निर्देशिका ·", "· ಜನ ಔಷಧಿ ಸೂಚಿ ·"],
  "Check a medicine": ["दवा जाँचें", "ಔಷಧ ಪರಿಶೀಲಿಸಿ"],
  "Find listings": ["सूची खोजें", "ಪಟ್ಟಿ ಹುಡುಕಿ"],
  "Only submit the medicine name. Serper searches Indian pharmacy websites. Call the shop to confirm local stock.":
    [
      "केवल दवा का नाम भेजें। Serper भारतीय फ़ार्मेसी वेबसाइटें खोजता है। उपलब्धता के लिए दुकान पर कॉल करें।",
      "ಔಷಧದ ಹೆಸರನ್ನು ಮಾತ್ರ ಕಳುಹಿಸಿ. Serper ಭಾರತೀಯ ಔಷಧ ಅಂಗಡಿಗಳ ತಾಣಗಳನ್ನು ಹುಡುಕುತ್ತದೆ. ಲಭ್ಯತೆಗಾಗಿ ಅಂಗಡಿಗೆ ಕರೆ ಮಾಡಿ.",
    ],
  "Green pins show local shops and purple pins show Jan Aushadhi Kendras. Call ahead to confirm stock and hours.":
    [
      "हरे निशान स्थानीय दुकानें और बैंगनी जन औषधि केंद्र हैं। उपलब्धता और समय के लिए कॉल करें।",
      "ಹಸಿರು ಗುರುತು ಸ್ಥಳೀಯ ಅಂಗಡಿಗಳು, ನೇರಳೆ ಜನ ಔಷಧಿ ಕೇಂದ್ರಗಳು. ಲಭ್ಯತೆ ಮತ್ತು ಸಮಯಕ್ಕಾಗಿ ಕರೆ ಮಾಡಿ.",
    ],
  pharmacy: ["फ़ार्मेसी", "ಔಷಧ ಅಂಗಡಿ"],
  pharmacies: ["फ़ार्मेसी", "ಔಷಧ ಅಂಗಡಿಗಳು"],
  "near you": ["आपके पास", "ನಿಮ್ಮ ಹತ್ತಿರ"],
  near: ["के पास", "ಹತ್ತಿರ"],
  "Searching the pharmacy directory…": [
    "फ़ार्मेसी खोज रहे हैं…",
    "ಅಂಗಡಿ ಹುಡುಕಲಾಗುತ್ತಿದೆ…",
  ],
  "No pharmacies found. Try a nearby PIN.": [
    "फ़ार्मेसी नहीं मिली। पास का पिन आज़माएँ।",
    "ಅಂಗಡಿ ಸಿಗಲಿಲ್ಲ. ಹತ್ತಿರದ ಪಿನ್ ಪ್ರಯತ್ನಿಸಿ.",
  ],
  "Pharmacy search is unavailable. Please try again.": [
    "खोज उपलब्ध नहीं है। फिर प्रयास करें।",
    "ಹುಡುಕಾಟ ಲಭ್ಯವಿಲ್ಲ. ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.",
  ],
  "Searching within 5 km…": ["5 किमी में खोज रहे हैं…", "5 ಕಿಮೀ ಒಳಗೆ ಹುಡುಕಲಾಗುತ್ತಿದೆ…"],
  "No pharmacies found within 5 km.": [
    "5 किमी में कोई फ़ार्मेसी नहीं मिली।",
    "5 ಕಿಮೀ ಒಳಗೆ ಅಂಗಡಿ ಸಿಗಲಿಲ್ಲ.",
  ],
  "Nearby search is unavailable. Search by city or PIN.": [
    "आसपास खोज उपलब्ध नहीं है। शहर या पिन से खोजें।",
    "ಹತ್ತಿರದ ಹುಡುಕಾಟ ಲಭ್ಯವಿಲ್ಲ. ನಗರ ಅಥವಾ ಪಿನ್ ಬಳಸಿ.",
  ],
  All: ["सभी", "ಎಲ್ಲಾ"],
  Within: ["दायरा", "ವ್ಯಾಪ್ತಿ"],
  "Nearest first by straight-line distance. Select Directions for the walking route and time.":
    [
      "सीधी दूरी से नज़दीकी पहले। पैदल रास्ता और समय देखने के लिए दिशा चुनें।",
      "ನೇರ ದೂರದಿಂದ ಹತ್ತಿರದವು ಮೊದಲು. ನಡೆವ ದಾರಿ ಮತ್ತು ಸಮಯಕ್ಕೆ ದಿಕ್ಕು ಆಯ್ಕೆಮಾಡಿ.",
    ],
  "Your location ·": ["आपका स्थान ·", "ನಿಮ್ಮ ಸ್ಥಳ ·"],
  "Select a numbered pin or zoom into a group": [
    "नंबर वाला निशान चुनें या समूह को बड़ा करें",
    "ಸಂಖ್ಯೆಯ ಗುರುತು ಆರಿಸಿ ಅಥವಾ ಗುಂಪನ್ನು ಹಿಗ್ಗಿಸಿ",
  ],
  "Clear route": ["मार्ग हटाएँ", "ಮಾರ್ಗ ತೆರವುಗೊಳಿಸಿ"],
  "Fit all": ["सभी दिखाएँ", "ಎಲ್ಲವನ್ನೂ ತೋರಿಸಿ"],
  "straight line": ["सीधी दूरी", "ನೇರ ದೂರ"],
  "from estimated centre": ["अनुमानित केंद्र से", "ಅಂದಾಜು ಕೇಂದ್ರದಿಂದ"],
  Directions: ["दिशा", "ದಿಕ್ಕು"],
  Walking: ["पैदल", "ನಡಿಗೆ"],
  Cycling: ["साइकिल", "ಸೈಕಲ್"],
  Driving: ["गाड़ी", "ವಾಹನ"],
  Unavailable: ["उपलब्ध नहीं", "ಲಭ್ಯವಿಲ್ಲ"],
  "Finding…": ["खोज जारी…", "ಹುಡುಕಲಾಗುತ್ತಿದೆ…"],
  "Estimated times exclude live traffic. Routes by OSRM / FOSSGIS.": [
    "अनुमान में लाइव ट्रैफ़िक शामिल नहीं है। मार्ग OSRM / FOSSGIS से।",
    "ಅಂದಾಜಿನಲ್ಲಿ ನೇರ ಸಂಚಾರ ಮಾಹಿತಿ ಸೇರಿಲ್ಲ. ಮಾರ್ಗಗಳು OSRM / FOSSGIS ನಿಂದ.",
  ],
  Call: ["कॉल करें", "ಕರೆ ಮಾಡಿ"],
  "Show pin": ["निशान दिखाएँ", "ಗುರುತು ತೋರಿಸಿ"],
  "Opening hours": ["दुकान का समय", "ತೆರೆದ ಸಮಯ"],
  "Show more pharmacies (": ["और फ़ार्मेसी देखें (", "ಇನ್ನಷ್ಟು ಅಂಗಡಿ ನೋಡಿ ("],
  "remaining)": ["शेष)", "ಉಳಿದಿವೆ)"],
  Welcome: ["स्वागत है", "ಸ್ವಾಗತ"],
  "saved medicines": ["सहेजी दवाएँ", "ಉಳಿಸಿದ ಔಷಧಗಳು"],
  "saved schemes": ["सहेजी योजनाएँ", "ಉಳಿಸಿದ ಯೋಜನೆಗಳು"],
  "Recently saved": ["हाल में सहेजे गए", "ಇತ್ತೀಚೆಗೆ ಉಳಿಸಿದವು"],
  "No saves yet.": ["अभी कुछ सहेजा नहीं है।", "ಇನ್ನೂ ಏನನ್ನೂ ಉಳಿಸಿಲ್ಲ."],
  "Create account": ["खाता बनाएँ", "ಖಾತೆ ರಚಿಸಿ"],
  "Send reset link": ["रीसेट लिंक भेजें", "ಮರುಹೊಂದಿಸುವ ಲಿಂಕ್ ಕಳುಹಿಸಿ"],
  "Update password": ["पासवर्ड बदलें", "ಪಾಸ್‌ವರ್ಡ್ ನವೀಕರಿಸಿ"],
  "Edit profile": ["प्रोफ़ाइल बदलें", "ಪ್ರೊಫೈಲ್ ಸಂಪಾದಿಸಿ"],
  "Account settings": ["खाता सेटिंग्स", "ಖಾತೆ ಸೆಟ್ಟಿಂಗ್‌ಗಳು"],
  "Confirm email": ["ईमेल की पुष्टि करें", "ಇಮೇಲ್ ದೃಢೀಕರಿಸಿ"],
  "Check your email for a link": ["लिंक के लिए ईमेल देखें", "ಲಿಂಕ್‌ಗಾಗಿ ಇಮೇಲ್ ನೋಡಿ"],
  Success: ["सफल", "ಯಶಸ್ವಿ"],
  "Display name": ["नाम", "ಪ್ರದರ್ಶನ ಹೆಸರು"],
  Email: ["ईमेल", "ಇಮೇಲ್"],
  Password: ["पासवर्ड", "ಪಾಸ್‌ವರ್ಡ್"],
  "Confirm password": ["पासवर्ड की पुष्टि करें", "ಪಾಸ್‌ವರ್ಡ್ ದೃಢೀಕರಿಸಿ"],
  "Passwords do not match": ["पासवर्ड मेल नहीं खाते", "ಪಾಸ್‌ವರ್ಡ್‌ಗಳು ಹೊಂದುವುದಿಲ್ಲ"],
  "Use at least 10 characters.": ["कम से कम 10 अक्षर लिखें।", "ಕನಿಷ್ಠ 10 ಅಕ್ಷರ ಬಳಸಿ."],
  "Show password": ["पासवर्ड दिखाएँ", "ಪಾಸ್‌ವರ್ಡ್ ತೋರಿಸಿ"],
  "Check your inbox and spam folder for the link. Open it in this browser to continue.":
    [
      "इनबॉक्स और स्पैम में लिंक देखें। इसी ब्राउज़र में खोलें।",
      "ಇನ್‌ಬಾಕ್ಸ್ ಮತ್ತು ಸ್ಪ್ಯಾಮ್‌ನಲ್ಲಿ ಲಿಂಕ್ ನೋಡಿ. ಇದೇ ಬ್ರೌಸರ್‌ನಲ್ಲಿ ತೆರೆಯಿರಿ.",
    ],
  "Change password": ["पासवर्ड बदलें", "ಪಾಸ್‌ವರ್ಡ್ ಬದಲಿಸಿ"],
  Register: ["पंजीकरण करें", "ನೋಂದಣಿ ಮಾಡಿ"],
  "Forgot password?": ["पासवर्ड भूल गए?", "ಪಾಸ್‌ವರ್ಡ್ ಮರೆತಿರಾ?"],
  "Saved items": ["सहेजी गई चीज़ें", "ಉಳಿಸಿದವು"],
  "Sign in to save →": ["सहेजने के लिए साइन इन करें →", "ಉಳಿಸಲು ಲಾಗಿನ್ ಮಾಡಿ →"],
  "Set account language": ["खाते की भाषा सेट करें", "ಖಾತೆಯ ಭಾಷೆ ಹೊಂದಿಸಿ"],
  "Blood pressure": ["रक्तचाप", "ರಕ್ತದೊತ್ತಡ"],
  Allergy: ["एलर्जी", "ಅಲರ್ಜಿ"],
  "Pain relief": ["दर्द से राहत", "ನೋವು ನಿವಾರಣೆ"],
  "Respiratory health": ["श्वसन स्वास्थ्य", "ಉಸಿರಾಟದ ಆರೋಗ್ಯ"],
  "Digestive health": ["पाचन स्वास्थ्य", "ಜೀರ್ಣಾಂಗ ಆರೋಗ್ಯ"],
  Cholesterol: ["कोलेस्ट्रॉल", "ಕೊಲೆಸ್ಟ್ರಾಲ್"],
  Diabetes: ["मधुमेह", "ಮಧುಮೇಹ"],
  Antibiotic: ["एंटीबायोटिक", "ಪ್ರತಿಜೀವಕ"],
  "US label · openFDA": ["अमेरिकी लेबल · openFDA", "ಅಮೆರಿಕದ ಲೇಬಲ್ · openFDA"],
  "Speech unavailable on this device.": [
    "इस डिवाइस पर आवाज़ उपलब्ध नहीं है।",
    "ಈ ಸಾಧನದಲ್ಲಿ ಧ್ವನಿ ಲಭ್ಯವಿಲ್ಲ.",
  ],
  "Audio unavailable. Check your browser’s speech settings.": [
    "ऑडियो उपलब्ध नहीं है। ब्राउज़र की आवाज़ सेटिंग जाँचें।",
    "ಧ್ವನಿ ಲಭ್ಯವಿಲ್ಲ. ಬ್ರೌಸರ್‌ನ ಧ್ವನಿ ಸೆಟ್ಟಿಂಗ್ ಪರಿಶೀಲಿಸಿ.",
  ],
  "Checking device support…": [
    "डिवाइस की क्षमता जाँच रहे हैं…",
    "ಸಾಧನದ ಬೆಂಬಲ ಪರಿಶೀಲಿಸಲಾಗುತ್ತಿದೆ…",
  ],
  "This device cannot translate this language pair. Try another language or your browser’s Translate page option.":
    [
      "डिवाइस इन भाषाओं का अनुवाद नहीं कर सकता। दूसरी भाषा या ब्राउज़र का अनुवाद विकल्प चुनें।",
      "ಈ ಭಾಷೆಗಳ ನಡುವೆ ಅನುವಾದ ಸಾಧ್ಯವಿಲ್ಲ. ಬೇರೆ ಭಾಷೆ ಅಥವಾ ಬ್ರೌಸರ್ ಅನುವಾದ ಬಳಸಿ.",
    ],
  "Preparing translation. Your browser may download a language pack.": [
    "अनुवाद तैयार हो रहा है। ब्राउज़र भाषा पैक डाउनलोड कर सकता है।",
    "ಅನುವಾದ ಸಿದ್ಧವಾಗುತ್ತಿದೆ. ಬ್ರೌಸರ್ ಭಾಷಾ ಪ್ಯಾಕ್ ಡೌನ್‌ಲೋಡ್ ಮಾಡಬಹುದು.",
  ],
  "Machine translation · Check the original before acting.": [
    "मशीनी अनुवाद · पहले मूल पाठ जाँचें।",
    "ಯಂತ್ರ ಅನುವಾದ · ಮೊದಲು ಮೂಲ ಪಠ್ಯ ಪರಿಶೀಲಿಸಿ.",
  ],
  "Translation could not finish. Check your connection or try another language.":
    [
      "अनुवाद पूरा नहीं हुआ। कनेक्शन जाँचें या दूसरी भाषा चुनें।",
      "ಅನುವಾದ ಪೂರ್ಣವಾಗಿಲ್ಲ. ಸಂಪರ್ಕ ಪರಿಶೀಲಿಸಿ ಅಥವಾ ಬೇರೆ ಭಾಷೆ ಆರಿಸಿ.",
    ],
  "Locating…": ["स्थान खोज रहे हैं…", "ಸ್ಥಳ ಹುಡುಕಲಾಗುತ್ತಿದೆ…"],
  "No routes available. Try again or choose another pharmacy.": [
    "मार्ग नहीं मिला। फिर प्रयास करें या दूसरी फ़ार्मेसी चुनें।",
    "ಮಾರ್ಗ ಸಿಗಲಿಲ್ಲ. ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ ಅಥವಾ ಬೇರೆ ಅಂಗಡಿ ಆರಿಸಿ.",
  ],
  "Allow location access to get directions from your position.": [
    "मार्ग के लिए स्थान की अनुमति दें।",
    "ದಾರಿಗಾಗಿ ಸ್ಥಳದ ಅನುಮತಿ ನೀಡಿ.",
  ],
  "Map unavailable. Use the pharmacy list below.": [
    "मानचित्र नहीं मिला। नीचे की सूची देखें।",
    "ನಕ್ಷೆ ಲಭ್ಯವಿಲ್ಲ. ಕೆಳಗಿನ ಪಟ್ಟಿ ನೋಡಿ.",
  ],
  "Some map tiles could not load. You can still use the pharmacy list.": [
    "मानचित्र अधूरा है। फ़ार्मेसी सूची इस्तेमाल कर सकते हैं।",
    "ನಕ್ಷೆ ಅಪೂರ್ಣವಾಗಿದೆ. ಅಂಗಡಿ ಪಟ್ಟಿ ಬಳಸಬಹುದು.",
  ],
  "Request failed": ["अनुरोध विफल", "ವಿನಂತಿ ವಿಫಲವಾಗಿದೆ"],
  directions: ["दिशा", "ದಿಕ್ಕು"],
  route: ["मार्ग", "ಮಾರ್ಗ"],
  Start: ["चलें", "ಪ್ರಾರಂಭಿಸಿ"],
  Continue: ["आगे बढ़ें", "ಮುಂದುವರಿಯಿರಿ"],
  "Turn left": ["बाएँ मुड़ें", "ಎಡಕ್ಕೆ ತಿರುಗಿ"],
  "Turn right": ["दाएँ मुड़ें", "ಬಲಕ್ಕೆ ತಿರುಗಿ"],
  "Turn sharp left": ["तेज़ बाएँ मुड़ें", "ತೀವ್ರ ಎಡಕ್ಕೆ ತಿರುಗಿ"],
  "Turn sharp right": ["तेज़ दाएँ मुड़ें", "ತೀವ್ರ ಬಲಕ್ಕೆ ತಿರುಗಿ"],
  "Turn slight left": ["थोड़ा बाएँ मुड़ें", "ಸ್ವಲ್ಪ ಎಡಕ್ಕೆ ತಿರುಗಿ"],
  "Turn slight right": ["थोड़ा दाएँ मुड़ें", "ಸ್ವಲ್ಪ ಬಲಕ್ಕೆ ತಿರುಗಿ"],
  "Keep right": ["दाईं ओर रहें", "ಬಲಕ್ಕೆ ಇರಿ"],
  "Keep left": ["बाईं ओर रहें", "ಎಡಕ್ಕೆ ಇರಿ"],
  "Keep straight": ["सीधे चलें", "ನೇರವಾಗಿ ಹೋಗಿ"],
  "Make a U-turn": ["यू-टर्न लें", "ಯು ತಿರುವು ತೆಗೆದುಕೊಳ್ಳಿ"],
  "Continue straight": ["सीधे चलें", "ನೇರವಾಗಿ ಹೋಗಿ"],
  "Arrive at the destination": ["मंज़िल पर पहुँचें", "ಗಮ್ಯಸ್ಥಾನ ತಲುಪಿ"],
  Merge: ["मार्ग में मिलें", "ಮಾರ್ಗಕ್ಕೆ ಸೇರಿ"],
  "Enter the roundabout": ["गोल चक्कर में प्रवेश करें", "ವೃತ್ತ ಪ್ರವೇಶಿಸಿ"],
  "Take exit": ["निकास लें", "ನಿರ್ಗಮನ ತೆಗೆದುಕೊಳ್ಳಿ"],
  "Availability unknown": ["उपलब्धता अज्ञात", "ಲಭ್ಯತೆ ತಿಳಿದಿಲ್ಲ"],
  "Verified in stock": ["उपलब्धता सत्यापित", "ಲಭ್ಯತೆ ದೃಢಪಟ್ಟಿದೆ"],
  "Verified out of stock": ["अनुपलब्धता सत्यापित", "ಲಭ್ಯವಿಲ್ಲ ಎಂದು ದೃಢಪಟ್ಟಿದೆ"],
};
export function localize(lang: Language, source: string) {
  if (lang === "en" || !Object.hasOwn(messages, source)) return source;
  return messages[source][lang === "hi" ? 0 : 1];
}

// Keep the original filter values when a translated scheme label is entered.
export function originalLabel(text: string) {
  if (!/[\u0900-\u097f\u0c80-\u0cff]/.test(text)) return text;
  return (
    Object.entries(messages).find(([, values]) => values.includes(text))?.[0] ??
    text
  );
}
