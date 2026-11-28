import { useLayoutEffect, useRef, useState } from "react";
import { sanitizeHtml } from "../../utils/sanitizeHtml";
import { StoryBody } from "../volunteers/StoryBody";
import editorialStyles from "../../pages/EditorialPages.module.css";
import styles from "./AdminForms.module.css";

type PreviewVariant = "article" | "volunteer" | "milestone";

function previewHtml(value: string, variant: PreviewVariant) {
  const trimmed = value.trim();
  if (!trimmed) return "";

  // Voluntarios e Hitos deben previsualizar EXACTAMENTE el mismo HTML que
  // renderiza la página pública. No agregamos <p> ni <br /> artificiales.
  if (variant === "volunteer" || variant === "milestone") {
    return sanitizeHtml(trimmed);
  }

  // Voces conserva la normalización anterior para texto plano.
  const hasHtml = /<\/?[a-z][\s\S]*>/i.test(trimmed);
  const normalized = hasHtml
    ? trimmed
    : trimmed
        .split(/\n{2,}/)
        .map((paragraph) => `<p>${paragraph.replace(/\n/g, "<br />")}</p>`)
        .join("");

  return sanitizeHtml(normalized);
}

/** Ancho de la columna de la historia en la página pública, en pantalla de escritorio. */
const STORY_WIDTH = 846;

/** La historia se dibuja al ancho de la página y se reduce hasta caber en el panel. */
function VolunteerPreview({ html, quote }: { html: string; quote?: string }) {
  const frame = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(1);

  useLayoutEffect(() => {
    const element = frame.current;
    if (!element) return;
    const fit = () => {
      const style = getComputedStyle(element);
      const available = element.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
      setZoom(Math.min(1, available / STORY_WIDTH));
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={frame} className={styles.volunteerPublicPreview}>
      <div className={editorialStyles.volunteerArticlePage} style={{ width: STORY_WIDTH, margin: "0 auto", zoom }}>
        <StoryBody html={html} quote={quote} />
      </div>
    </div>
  );
}

export function HtmlPreview({
  value,
  compact = false,
  variant = "article",
  quote,
}: {
  value: string;
  compact?: boolean;
  variant?: PreviewVariant;
  /** Cita destacada (solo voluntarios). */
  quote?: string;
}) {
  const html = previewHtml(value, variant);

  const content = () => {
    if (variant === "volunteer") return <VolunteerPreview html={value} quote={quote} />;

    if (variant === "milestone") {
      return (
        <div className={styles.milestonePublicPreview}>
          <div className={editorialStyles.hitoStory}>
            <div
              className={editorialStyles.richText}
              dangerouslySetInnerHTML={{ __html: html }}
            />
          </div>
        </div>
      );
    }

    return (
      <div className={styles.articlePublicPreview}>
        <div className="article-page">
          <article className="ArticuloCompleto">
            <div className="bgDesktopWhite">
              <div
                className="ArticuloParrafos"
                dangerouslySetInnerHTML={{ __html: html }}
              />
            </div>
          </article>
        </div>
      </div>
    );
  };

  return (
    <div className={`${styles.htmlPreview} ${compact ? styles.htmlPreviewCompact : ""}`}>
      <div className={styles.htmlPreviewLabel}>
        <span>Vista previa</span>
        <small>Así se verá el contenido HTML publicado</small>
      </div>

      {html ? content() : (
        <div className={styles.htmlPreviewEmpty}>
          Escribe contenido para ver la vista previa.
        </div>
      )}
    </div>
  );
}
