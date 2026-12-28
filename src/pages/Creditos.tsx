import { Header } from "../components/Header";
import { ScrollTopButton } from "../components/ScrollTopButton";
import { useLanguage } from "../i18n/LanguageContext";
import type { Language } from "../i18n/translations";
import styles from "./Creditos.module.css";

type Copy = { title: string; intro: string; josueRole: string; josue: string; jhonalyRole: string; jhonaly: string; isabellaRole: string; isabella: string };

// Crédito cerrado: reconoce a quienes crearon la plataforma en 2026, no a quienes la gestionen después.
const COPY: Record<Language, Copy> = {
  es: {
    title: "Créditos",
    intro: "Plataforma creada en 2026 como iniciativa del área de Ciencia e Innovación del WFF Perú Chapter.",
    josueRole: "Representante de Ciencia e Innovación (2026) · Dirección, diseño y desarrollo",
    josue: "Diseñó y desarrolló la web y WFF Academy, escribió el contenido de las áreas y dirigió Voces, Muro y Voluntarios Destacados.",
    jhonalyRole: "Directora de Divulgación, Ciencia e Innovación",
    jhonaly: "Participó en la selección y edición de los artículos de Voces, la supervisión del Muro y la creación de Voluntarios Destacados.",
    isabellaRole: "Representante de Ciencia e Innovación (2026) · Apoyo en contenidos",
    isabella: "Apoyó en la creación de contenidos, Voluntarios Destacados y WFF Academy.",
  },
  en: {
    title: "Credits",
    intro: "Platform created in 2026 as an initiative of the Science and Innovation area of the WFF Perú Chapter.",
    josueRole: "Science and Innovation Representative (2026) · Direction, design and development",
    josue: "Designed and developed the website and WFF Academy, wrote the content of the areas and directed Voices, Wall and Featured Volunteers.",
    jhonalyRole: "Director of Outreach, Science and Innovation",
    jhonaly: "Took part in selecting and editing the articles in Voices, supervising the Wall and creating Featured Volunteers.",
    isabellaRole: "Science and Innovation Representative (2026) · Content support",
    isabella: "Supported content creation, Featured Volunteers and WFF Academy.",
  },
  it: {
    title: "Crediti",
    intro: "Piattaforma creata nel 2026 come iniziativa dell'area Scienza e Innovazione del WFF Perú Chapter.",
    josueRole: "Rappresentante di Scienza e Innovazione (2026) · Direzione, progettazione e sviluppo",
    josue: "Ha progettato e sviluppato il sito e WFF Academy, ha scritto i contenuti delle aree e ha diretto Voci, Bacheca e Volontari in evidenza.",
    jhonalyRole: "Direttrice della Divulgazione, Scienza e Innovazione",
    jhonaly: "Ha partecipato alla selezione e revisione degli articoli di Voci, alla supervisione della Bacheca e alla creazione di Volontari in evidenza.",
    isabellaRole: "Rappresentante di Scienza e Innovazione (2026) · Supporto ai contenuti",
    isabella: "Ha dato supporto alla creazione di contenuti, a Volontari in evidenza e a WFF Academy.",
  },
  pt: {
    title: "Créditos",
    intro: "Plataforma criada em 2026 como iniciativa da área de Ciência e Inovação do WFF Perú Chapter.",
    josueRole: "Representante de Ciência e Inovação (2026) · Direção, design e desenvolvimento",
    josue: "Projetou e desenvolveu o site e a WFF Academy, escreveu o conteúdo das áreas e dirigiu Vozes, Mural e Voluntários em Destaque.",
    jhonalyRole: "Diretora de Divulgação, Ciência e Inovação",
    jhonaly: "Participou da seleção e edição dos artigos de Vozes, da supervisão do Mural e da criação de Voluntários em Destaque.",
    isabellaRole: "Representante de Ciência e Inovação (2026) · Apoio em conteúdos",
    isabella: "Apoiou a criação de conteúdos, Voluntários em Destaque e a WFF Academy.",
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
            <dd>
              <span className={styles.role}>{copy.josueRole}</span>
              {copy.josue}
            </dd>
          </div>
          <div className={styles.row}>
            <dt>Jhonaly Marchand</dt>
            <dd>
              <span className={styles.role}>{copy.jhonalyRole}</span>
              {copy.jhonaly}
            </dd>
          </div>
          <div className={styles.row}>
            <dt>Isabella Chancahuana</dt>
            <dd>
              <span className={styles.role}>{copy.isabellaRole}</span>
              {copy.isabella}
            </dd>
          </div>
        </dl>
      </div>
      <ScrollTopButton />
    </>
  );
}
