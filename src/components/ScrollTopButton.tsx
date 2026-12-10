import { useEffect, useState } from "react";
import { useLanguage } from "../i18n/LanguageContext";
import styles from "./ScrollTopButton.module.css";

const LABEL = {
  es: "Volver arriba",
  en: "Back to top",
  it: "Torna su",
  pt: "Voltar ao topo",
} as const;

/** La página se desplaza dentro de #main-scroll, no en la ventana. */
const getScroller = () => document.getElementById("main-scroll");

export function ScrollTopButton() {
  const { language } = useLanguage();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const scroller = getScroller();
    const target: HTMLElement | Window = scroller ?? window;
    const readOffset = () => (scroller ? scroller.scrollTop : window.scrollY);
    const onScroll = () => setVisible(readOffset() > 300);

    onScroll();
    target.addEventListener("scroll", onScroll, { passive: true });
    return () => target.removeEventListener("scroll", onScroll);
  }, []);

  const goTop = () => {
    const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const options: ScrollToOptions = { top: 0, behavior: smooth ? "smooth" : "auto" };
    const scroller = getScroller();
    if (scroller) scroller.scrollTo(options);
    else window.scrollTo(options);
  };

  const label = LABEL[language] ?? LABEL.es;

  return (
    <button
      type="button"
      className={`${styles.button} ${visible ? styles.visible : ""}`}
      onClick={goTop}
      aria-label={label}
      title={label}
      tabIndex={visible ? 0 : -1}
      aria-hidden={!visible}
    >
      <svg className={styles.icon} viewBox="0 0 24 24" aria-hidden="true">
        <path d="M6 11l6-6 6 6" />
        <path d="M6 19l6-6 6 6" />
      </svg>
    </button>
  );
}
