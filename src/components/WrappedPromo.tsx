import { useCallback, useEffect, useRef, useState } from "react";
import { useLanguage } from "../i18n/LanguageContext";
import { OPEN_WRAPPED_EVENT, WRAPPED_URL } from "../config/wrapped";
import styles from "./WrappedPromo.module.css";

const SEEN_KEY = "wff-wrapped-2026-seen";

const COPY = {
  es: { kicker: "WFF Perú Chapter", title: "Tu Wrapped 2026 ya está aquí", text: "Revive el año de acción colectiva del capítulo en unas pocas historias.", cta: "Ver mi Wrapped", close: "Cerrar aviso", frame: "WFF Peru Chapter Wrapped 2026", closeViewer: "Cerrar Wrapped" },
  en: { kicker: "WFF Peru Chapter", title: "Your Wrapped 2026 is here", text: "Relive the chapter's year of collective action in a few short stories.", cta: "See my Wrapped", close: "Close notice", frame: "WFF Peru Chapter Wrapped 2026", closeViewer: "Close Wrapped" },
  it: { kicker: "WFF Perù Chapter", title: "Il tuo Wrapped 2026 è qui", text: "Rivivi l'anno di azione collettiva del capitolo in poche storie.", cta: "Guarda il mio Wrapped", close: "Chiudi avviso", frame: "WFF Peru Chapter Wrapped 2026", closeViewer: "Chiudi Wrapped" },
  pt: { kicker: "WFF Peru Chapter", title: "O seu Wrapped 2026 já está aqui", text: "Reviva o ano de ação coletiva do capítulo em algumas histórias.", cta: "Ver meu Wrapped", close: "Fechar aviso", frame: "WFF Peru Chapter Wrapped 2026", closeViewer: "Fechar Wrapped" },
} as const;

function alreadySeen() {
  try {
    return window.sessionStorage.getItem(SEEN_KEY) === "1";
  } catch {
    return false;
  }
}

/** Aviso de bienvenida del Wrapped y visor a pantalla completa (iframe con la historia y su música). */
export function WrappedPromo() {
  const { language } = useLanguage();
  const copy = COPY[language] ?? COPY.es;
  const [showPromo, setShowPromo] = useState(() => !alreadySeen());
  const [showViewer, setShowViewer] = useState(false);
  const ctaRef = useRef<HTMLButtonElement>(null);
  const frameRef = useRef<HTMLIFrameElement>(null);

  const markSeen = useCallback(() => {
    try {
      window.sessionStorage.setItem(SEEN_KEY, "1");
    } catch {
      /* sin almacenamiento: el aviso puede volver a aparecer */
    }
  }, []);

  const closePromo = useCallback(() => {
    markSeen();
    setShowPromo(false);
  }, [markSeen]);

  const openViewer = () => {
    markSeen();
    setShowPromo(false);
    setShowViewer(true);
  };

  const closeViewer = useCallback(() => setShowViewer(false), []);

  // El enlace «Wrapped» de la barra de secciones vuelve a mostrar el aviso.
  useEffect(() => {
    const openPromo = () => setShowPromo(true);
    window.addEventListener(OPEN_WRAPPED_EVENT, openPromo);
    return () => window.removeEventListener(OPEN_WRAPPED_EVENT, openPromo);
  }, []);

  // Aviso: Escape lo cierra y el foco va al botón principal.
  useEffect(() => {
    if (!showPromo) return;
    ctaRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closePromo();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [showPromo, closePromo]);

  // Visor: bloquea el scroll, escucha el cierre enviado desde el iframe y devuelve el foco.
  useEffect(() => {
    if (!showViewer) return;
    const previous = document.activeElement as HTMLElement | null;
    const scroller = document.getElementById("main-scroll");
    const prevOverflow = scroller?.style.overflow ?? "";
    if (scroller) scroller.style.overflow = "hidden";
    document.body.style.overflow = "hidden";
    const onMessage = (e: MessageEvent) => {
      if (e.origin === window.location.origin && e.data?.type === "wff-wrapped-close") closeViewer();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeViewer();
    };
    window.addEventListener("message", onMessage);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("message", onMessage);
      window.removeEventListener("keydown", onKey);
      if (scroller) scroller.style.overflow = prevOverflow;
      document.body.style.overflow = "";
      previous?.focus?.();
    };
  }, [showViewer, closeViewer]);

  return (
    <>
      {showPromo && (
        <div className={styles.backdrop} onClick={(e) => e.target === e.currentTarget && closePromo()}>
          <div className={styles.card} role="dialog" aria-modal="true" aria-labelledby="wrapped-promo-title">
            <button type="button" className={styles.x} onClick={closePromo} aria-label={copy.close}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19" /></svg>
            </button>
            <div className={styles.glow} aria-hidden="true" />
            <p className={styles.kicker}>{copy.kicker}</p>
            <p className={styles.year} aria-hidden="true">2026</p>
            <h2 id="wrapped-promo-title" className={styles.title}>{copy.title}</h2>
            <p className={styles.text}>{copy.text}</p>
            <button ref={ctaRef} type="button" className={styles.cta} onClick={openViewer}>
              {copy.cta}
            </button>
          </div>
        </div>
      )}
      {showViewer && (
        <div className={styles.viewer} role="dialog" aria-modal="true" aria-label={copy.frame}>
          <iframe
            ref={frameRef}
            className={styles.frame}
            src={WRAPPED_URL}
            title={copy.frame}
            allow="autoplay; fullscreen"
            allowFullScreen
            onLoad={() => frameRef.current?.contentWindow?.focus()}
          />
        </div>
      )}
    </>
  );
}
