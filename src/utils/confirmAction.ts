import "./confirmAction.css";

/**
 * Sustituye a window.confirm: diálogo propio cuyo botón nombra la acción.
 * Devuelve true solo si la persona pulsa ese botón.
 */
export function confirmAction(message: string, actionLabel: string): Promise<boolean> {
  return new Promise((resolve) => {
    const dialog = document.createElement("dialog");
    dialog.className = "confirm-dialog";
    dialog.setAttribute("aria-label", actionLabel);

    const text = document.createElement("p");
    text.textContent = message;

    const form = document.createElement("form");
    form.method = "dialog";

    const cancel = document.createElement("button");
    cancel.value = "cancel";
    cancel.textContent = "Cancelar";
    cancel.autofocus = true; // la opción segura recibe el foco

    const accept = document.createElement("button");
    accept.value = "accept";
    accept.textContent = actionLabel;
    accept.className = "confirm-dialog__accept";

    form.append(cancel, accept);
    dialog.append(text, form);
    // Escape cierra solo este diálogo, no los paneles que haya debajo.
    dialog.addEventListener("keydown", (event) => event.stopPropagation());
    dialog.addEventListener("close", () => {
      dialog.remove();
      resolve(dialog.returnValue === "accept");
    });

    document.body.append(dialog);
    dialog.showModal();
  });
}
