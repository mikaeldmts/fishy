import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import { resources, type LanguageCode } from "lib/i18n/dictionaries/language";

if (process.env.NODE_ENV !== "metadata") {
  // This build is Brazilian Portuguese only. Tests keep the English source
  // keys: they assert the canonical English strings (translated from
  // dictionary.json), so pinning the locale there keeps the suite meaningful
  // instead of failing on every translated message.
  const lng: LanguageCode = process.env.NODE_ENV === "test" ? "en" : "pt-BR";
  localStorage.setItem("language", lng);

  // LanguageCode values are valid BCP-47 tags ("pt-BR", "zh-CN", …). Without
  // this the document permanently claims to be English while rendering one of
  // the other languages, which is what makes the browser offer to translate
  // the page — and browser translation moves the DOM nodes React tracks.
  // Also lets screen readers pronounce the UI correctly.
  document.documentElement.setAttribute("lang", lng);

  i18n.use(initReactI18next).init(
    {
      resources,
      lng,
      fallbackLng: "pt-BR",
      keySeparator: false,
      interpolation: {
        escapeValue: false,
      },
    },
    (err, t) => {
      // eslint-disable-next-line no-console
      if (err) return console.error("Something went wrong loading", err);
      t("key"); // initialized and ready to go!
    },
  );
}

export default i18n;
