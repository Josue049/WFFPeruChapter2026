import { Header } from "../components/Header";
import { ScrollTopButton } from "../components/ScrollTopButton";
import { useLanguage } from "../i18n/LanguageContext";
import type { Language } from "../i18n/translations";
import styles from "./Creditos.module.css";

type Copy = { title: string; intro: string; josue: string; jhonaly: string };

// Crédito cerrado: reconoce a quienes crearon la plataforma en 2026, no a quienes la gestionen después.
const COPY: Record<Language, Copy> = {
  es: {
    title: "Créditos",
    intro: "Plataforma creada en 2026 como iniciativa del área de Ciencia e Innovación del WFF Perú Chapter. Equipo creador:",
    josue: "Dirección, diseño, desarrollo y contenidos",
    jhonaly: "Directora de Divulgación y edición",
  },
  en: {
    title: "Credits",
    intro: "Platform created in 2026 as an initiative of the Science and Innovation area of the WFF Perú Chapter. Founding team:",
    josue: "Direction, design, development and content",
    jhonaly: "Director of Outreach and editing",
  },
  it: {
    title: "Crediti",
    intro: "Piattaforma creata nel 2026 come iniziativa dell'area Scienza e Innovazione del WFF Perú Chapter. Team fondatore:",
    josue: "Direzione, progettazione, sviluppo e contenuti",
    jhonaly: "Direttrice della Divulgazione e redazione",
  },
  pt: {
    title: "Créditos",
    intro: "Plataforma criada em 2026 como iniciativa da área de Ciência e Inovação do WFF Perú Chapter. Equipe criadora:",
    josue: "Direção, design, desenvolvimento e conteúdos",
    jhonaly: "Diretora de Divulgação e edição",
  },
};

export default function Creditos() {
  const { language } = useLanguage();
  const copy = COPY[language];

  return (
    <>
      <Header variant="static" title={copy.title} backgroundImage="/img/FondoFAO4.webp" backgroundAlign="top" />
      <div className={styles.page}>
        <p className={styles.intro}>{copy.intro}</p>
        <dl className={styles.list}>
          <div className={styles.row}>
            <dt>
              <a href="https://www.linkedin.com/in/josuegutierrezcuellar/" target="_blank" rel="noopener noreferrer">
                Josué Gutiérrez Cuéllar
              </a>
            </dt>
            <dd>{copy.josue}</dd>
          </div>
          <div className={styles.row}>
            <dt>Jhonaly Marchand</dt>
            <dd>{copy.jhonaly}</dd>
          </div>
        </dl>
      </div>
      <ScrollTopButton />
    </>
  );
}
