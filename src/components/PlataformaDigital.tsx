import { Link } from "react-router-dom";
import { useLanguage } from "../i18n/LanguageContext";
import type { Language } from "../i18n/translations";

const COPY: Record<Language, { text: string; link: string }> = {
  es: { text: "Esta web y WFF Academy son una iniciativa del área de Ciencia e Innovación. Diseño y desarrollo: Josué Gutiérrez Cuéllar.", link: "Ver créditos" },
  en: { text: "This website and WFF Academy are an initiative of the Science and Innovation area. Design and development: Josué Gutiérrez Cuéllar.", link: "View credits" },
  it: { text: "Questo sito e WFF Academy sono un'iniziativa dell'area Scienza e Innovazione. Progettazione e sviluppo: Josué Gutiérrez Cuéllar.", link: "Vedi i crediti" },
  pt: { text: "Este site e a WFF Academy são uma iniciativa da área de Ciência e Inovação. Design e desenvolvimento: Josué Gutiérrez Cuéllar.", link: "Ver créditos" },
};

/** Nota de texto al final de la página del área: la web es una iniciativa suya. */
export function PlataformaDigital() {
  const { language } = useLanguage();
  const copy = COPY[language];
  return (
    <p style={{ maxWidth: 880, margin: "0 auto", padding: "0 16px", fontSize: "0.95rem", lineHeight: 1.7, color: "#555" }}>
      {copy.text}{" "}
      <Link to="/creditos" style={{ color: "inherit", textDecoration: "underline" }}>
        {copy.link}
      </Link>
    </p>
  );
}
