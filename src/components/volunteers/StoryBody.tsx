// Historia y cita de un voluntario: lo usan la página pública y la vista previa del panel.
import styles from "../../pages/EditorialPages.module.css";
import "../../styles/revistaAlep.css";
import { sanitizeHtml } from "../../utils/sanitizeHtml";

export function StoryBody({ html, quote }: { html: string; quote?: string | null }) {
  return (
    <article className={styles.volunteerStoryBody}>
      <div className={styles.richText} dangerouslySetInnerHTML={{ __html: sanitizeHtml(html) }} />

      {quote && (
        <blockquote className={styles.articleQuote}>
          <span>“</span>
          <p>{quote}</p>
          <span className={styles.quoteClose} aria-hidden="true">”</span>
        </blockquote>
      )}
    </article>
  );
}
