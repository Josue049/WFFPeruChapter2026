import { useLanguage } from "../i18n/LanguageContext";
import styles from "./PlanTrabajoButton.module.css";

const COPY = {
  es: { title: "Plan de trabajo 2026", desc: "Conoce las actividades y metas del área para este año.", view: "Ver plan de trabajo 2026", download: "Descargar PDF" },
  en: { title: "Work plan 2026", desc: "Learn about this area's activities and goals for the year.", view: "View work plan 2026", download: "Download PDF" },
  it: { title: "Piano di lavoro 2026", desc: "Scopri le attività e gli obiettivi dell'area per quest'anno.", view: "Vedi il piano di lavoro 2026", download: "Scarica il PDF" },
  pt: { title: "Plano de trabalho 2026", desc: "Conheça as atividades e metas da área para este ano.", view: "Ver plano de trabalho 2026", download: "Baixar PDF" },
} as const;

type PlanTrabajoButtonProps = {
  /** Nombre del PDF dentro de /public/planes */
  file: string;
};

/** Apartado al final de cada área: abre el PDF en otra pestaña y permite descargarlo. */
export function PlanTrabajoButton({ file }: PlanTrabajoButtonProps) {
  const { language } = useLanguage();
  const copy = COPY[language];
  const href = `/planes/${file}`;
  return (
    <section className={styles.section}>
      <div className={styles.card}>
        <div className={styles.text}>
          <h2 className={styles.title}>{copy.title}</h2>
          <p className={styles.desc}>{copy.desc}</p>
        </div>
        <div className={styles.actions}>
          <a className={styles.view} href={href} target="_blank" rel="noopener noreferrer">
            {copy.view}
          </a>
          <a className={styles.download} href={href} download>
            {copy.download}
          </a>
        </div>
      </div>
    </section>
  );
}
