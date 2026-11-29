// A veces el texto de una historia queda guardado dentro de un título (por ejemplo, al pegar
// con el cursor sobre un H2) y todos los párrafos salen en negrita y con letra de título.

/** Ningún título real es tan largo. */
const MAX_HEADING_LENGTH = 200;
const BLOCKS = "p, div, ul, ol, blockquote, figure, h2, h3, h4";

/** Devuelve a texto normal los títulos que en realidad contienen párrafos. */
export function fixHeadings(root: Element) {
  for (const heading of Array.from(root.querySelectorAll("h2, h3, h4"))) {
    if (heading.closest(".wff-revista-alep")) continue;

    const length = heading.textContent?.trim().length ?? 0;
    if (length <= MAX_HEADING_LENGTH) continue;

    // La negrita que envuelve párrafos enteros venía con el título.
    for (const bold of Array.from(heading.querySelectorAll("b, strong"))) {
      if (bold.querySelector(BLOCKS) || (bold.textContent?.trim().length ?? 0) > MAX_HEADING_LENGTH) {
        bold.replaceWith(...Array.from(bold.childNodes));
      }
    }

    const replacement = heading.ownerDocument.createElement(heading.querySelector(BLOCKS) ? "div" : "p");
    replacement.append(...Array.from(heading.childNodes));
    heading.replaceWith(replacement);
  }
}
