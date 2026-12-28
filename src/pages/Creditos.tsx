import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { Header } from "../components/Header";
import { ScrollTopButton } from "../components/ScrollTopButton";
import { useLanguage } from "../i18n/LanguageContext";
import type { Language } from "../i18n/translations";
import styles from "./Creditos.module.css";

type Copy = {
  title: string;
  intro: string;
  initiative: string;
  direction: string;
  directed: string;
  development: string;
  built: string;
  support: string;
  supported: string;
  contents: string;
  contentsText: string;
};

const COPY: Record<Language, Copy> = {
  es: {
    title: "Créditos",
    intro: "Esta plataforma nació como una iniciativa del área de Ciencia e Innovación del WFF Perú Chapter, para dar a conocer el trabajo del capítulo y acercar sus contenidos a más jóvenes.",
    initiative: "Iniciativa",
    direction: "Dirección",
    directed: "Voces, Muro, Voluntarios Destacados y WFF Academy.",
    development: "Diseño y desarrollo",
    built: "Todo el sitio web, WFF Academy y certificados.",
    support: "Divulgación",
    supported: "Directora de Divulgación del área de Ciencia e Innovación. Apoyo en la redacción de Voces y Voluntarios Destacados.",
    contents: "Contenidos",
    contentsText: "Contenido de las áreas. Los artículos de Voces pertenecen a sus autores.",
  },
  en: {
    title: "Credits",
    intro: "This platform began as an initiative of the Science and Innovation area of the WFF Perú Chapter, to share the chapter's work and bring its content to more young people.",
    initiative: "Initiative",
    direction: "Direction",
    directed: "Voices, Wall, Featured Volunteers and WFF Academy.",
    development: "Design and development",
    built: "The entire website, WFF Academy and certificates.",
    support: "Outreach",
    supported: "Director of Outreach for the Science and Innovation area. Writing support for Voices and Featured Volunteers.",
    contents: "Content",
    contentsText: "Content of the areas. Articles in Voices belong to their authors.",
  },
  it: {
    title: "Crediti",
    intro: "Questa piattaforma è nata come iniziativa dell'area Scienza e Innovazione del WFF Perú Chapter, per far conoscere il lavoro del capitolo e avvicinare più giovani ai suoi contenuti.",
    initiative: "Iniziativa",
    direction: "Direzione",
    directed: "Voci, Bacheca, Volontari in evidenza e WFF Academy.",
    development: "Progettazione e sviluppo",
    built: "L'intero sito web, WFF Academy e certificati.",
    support: "Divulgazione",
    supported: "Direttrice della Divulgazione dell'area Scienza e Innovazione. Supporto alla redazione di Voci e Volontari in evidenza.",
    contents: "Contenuti",
    contentsText: "Contenuti delle aree. Gli articoli di Voci appartengono ai rispettivi autori.",
  },
  pt: {
    title: "Créditos",
    intro: "Esta plataforma nasceu como uma iniciativa da área de Ciência e Inovação do WFF Perú Chapter, para divulgar o trabalho do capítulo e levar seus conteúdos a mais jovens.",
    initiative: "Iniciativa",
    direction: "Direção",
    directed: "Vozes, Mural, Voluntários em Destaque e WFF Academy.",
    development: "Design e desenvolvimento",
    built: "Todo o site, WFF Academy e certificados.",
    support: "Divulgação",
    supported: "Diretora de Divulgação da área de Ciência e Inovação. Apoio na redação de Vozes e Voluntários em Destaque.",
    contents: "Conteúdos",
    contentsText: "Conteúdo das áreas. Os artigos de Vozes pertencem aos seus autores.",
  },
};

export default function Creditos() {
  const { t, language } = useLanguage();
  const copy = COPY[language];

  const rows: Array<[string, ReactNode]> = [
    [copy.initiative, <Link to="/cienciaeinnovacion">{t("nav.science")}</Link>],
    [
      copy.direction,
      <>
        <span className={styles.name}>Josué Gutiérrez Cuéllar</span>
        {copy.directed}
      </>,
    ],
    [
      copy.development,
      <>
        <span className={styles.name}>Josué Gutiérrez Cuéllar</span>
        {copy.built}{" "}
        <a href="https://www.linkedin.com/in/josuegutierrezcuellar/" target="_blank" rel="noopener noreferrer">
          LinkedIn
        </a>
      </>,
    ],
    [
      copy.support,
      <>
        <span className={styles.name}>Jhonaly Marchand</span>
        {copy.supported}
      </>,
    ],
    [
      copy.contents,
      <>
        <span className={styles.name}>Josué Gutiérrez Cuéllar</span>
        {copy.contentsText}
      </>,
    ],
  ];

  return (
    <>
      <Header variant="static" title={copy.title} backgroundImage="/img/FondoFAO4.webp" backgroundAlign="top" />
      <div className={styles.page}>
        <p className={styles.intro}>{copy.intro}</p>
        <dl className={styles.list}>
          {rows.map(([label, value]) => (
            <div className={styles.row} key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      </div>
      <ScrollTopButton />
    </>
  );
}
