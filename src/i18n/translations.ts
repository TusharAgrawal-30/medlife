export type Language = "en" | "hi" | "kn";

export const LANGUAGE_LABELS: Record<
  Language,
  { native: string; short: string }
> = {
  en: { native: "English", short: "EN" },
  hi: { native: "हिन्दी", short: "हि" },
  kn: { native: "ಕನ್ನಡ", short: "ಕ" },
};

export const TRANSLATIONS = {
  en: {
    nav: {
      alternatives:"Generic alternatives",
      medicines: "Find medicines",
      schemes: "Healthcare schemes",
      pharmacy: "Nearby pharmacies",
      saved: "Saved items",
    },
    home: {
      searchNow: "Search Now",
      featuredTitle: "Major Government Medical Schemes",
      placeholderMedicines: "Search by brand or generic name",
    },
    footer: {
      disclaimerText:
        "MedLife provides educational drug & scheme information sourced from NIH RxNorm, OpenFDA, and official government portals. Always consult a licensed physician or pharmacist before switching medications or starting treatment.",
    },
  },
  hi: {
    nav: {
      alternatives:"जेनेरिक विकल्प",
      medicines: "दवा विकल्प",
      schemes: "सरकारी योजनाएं",
      pharmacy: "फार्मेसी जांच",
      saved: "केयर किट",
    },
    home: {
      searchNow: "अभी खोजें",
      featuredTitle: "प्रमुख सरकारी चिकित्सा योजनाएं",
      placeholderMedicines: "ब्रांड या जेनेरिक नाम खोजें",
    },
    footer: {
      disclaimerText:
        "MedLife केवल शैक्षिक जानकारी प्रदान करता है जो NIH RxNorm, OpenFDA और आधिकारिक सरकारी पोर्टल से ली गई है। किसी भी दवा को बदलने या उपचार शुरू करने से पहले हमेशा लाइसेंस प्राप्त डॉक्टर या फार्मासिस्ट से सलाह लें।",
    },
  },
  kn: {
    nav: {
      alternatives:"ಜೆನೆರಿಕ್ ಪರ್ಯಾಯಗಳು",
      medicines: "ಔಷಧಿ ಪರ್ಯಾಯಗಳು",
      schemes: "ಸರ್ಕಾರಿ ಯೋಜನೆಗಳು",
      pharmacy: "ಫಾರ್ಮಸಿ ಪರಿಶೀಲನೆ",
      saved: "ಕೇರ್ ಕಿಟ್",
    },
    home: {
      searchNow: "ಈಗ ಹುಡುಕಿ",
      featuredTitle: "ಪ್ರಮುಖ ಸರ್ಕಾರಿ ವೈದ್ಯಕೀಯ ಯೋಜನೆಗಳು",
      placeholderMedicines: "ಬ್ರ್ಯಾಂಡ್ ಅಥವಾ ಜೆನೆರಿಕ್ ಹೆಸರು ಹುಡುಕಿ",
    },
    footer: {
      disclaimerText:
        "MedLife ಕೇವಲ ಶೈಕ್ಷಣಿಕ ಮಾಹಿತಿಯನ್ನು NIH RxNorm, OpenFDA ಮತ್ತು ಅಧಿಕೃತ ಸರ್ಕಾರಿ ಪೋರ್ಟಲ್‌ಗಳಿಂದ ಒದಗಿಸುತ್ತದೆ. ಯಾವುದೇ ಔಷಧಿಯನ್ನು ಬದಲಾಯಿಸುವ ಮೊದಲು ದಯವಿಟ್ಟು ವೈದ್ಯರು ಅಥವಾ ಫಾರ್ಮಸಿಸ್ಟ್ ಸಲಹೆ ಪಡೆಯಿರಿ.",
    },
  },
};
export type UITranslations = typeof TRANSLATIONS.en;
