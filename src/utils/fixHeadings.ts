// A veces el texto de una historia queda guardado dentro de un título (por ejemplo, al pegar
// con el cursor sobre un H2) y todos los párrafos salen en negrita y con letra de título.

/** Ningún título ni frase destacada es tan larga. */
const MAX_HEADING_LENGTH = 200;
const BLOCKS = "p, div, ul, ol, blockquote, figure, h2, h3, h4";

/** Devuelve a texto normal los títulos y tamaños que en realidad envuelven párrafos. */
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

  // Los tamaños anidados se multiplican y dejan los párrafos más pequeños (o grandes)
  // que el resto. Un texto largo usa siempre el tamaño normal; las frases cortas lo conservan.
  for (const span of Array.from(root.querySelectorAll("span[data-size]"))) {
    if (span.closest(".wff-revista-alep")) continue;
    if ((span.textContent?.trim().length ?? 0) <= MAX_HEADING_LENGTH) continue;
    span.replaceWith(...Array.from(span.childNodes));
  }
}
