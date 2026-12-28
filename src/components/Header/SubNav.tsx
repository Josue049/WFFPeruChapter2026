import type { MouseEvent } from "react";
import { NavLink } from "react-router-dom";
import { useLanguage } from "../../i18n/LanguageContext";
import { useSiteSections } from "../../hooks/useSiteSections";
import { ACADEMY_URL } from "../../config/api";
import { OPEN_WRAPPED_EVENT, WRAPPED_URL } from "../../config/wrapped";

// Clic normal: aviso del Wrapped dentro de la web. Con Ctrl, Mayús o Cmd se respeta abrir en otra pestaña.
const openWrapped = (event: MouseEvent) => {
  if (event.ctrlKey || event.metaKey || event.shiftKey) return;
  event.preventDefault();
  window.dispatchEvent(new Event(OPEN_WRAPPED_EVENT));
};

export function SubNav() {
  const { t } = useLanguage();
  const { sections } = useSiteSections();

  return (
    <div className="nav-2">
      <ul>
        {sections.voces && <li><NavLink to="/voces">{t("subnav.voices")}</NavLink></li>}
        {sections.muro && <li><NavLink to="/muro">{t("subnav.muro")}</NavLink></li>}
        {sections.hitos && <li><NavLink to="/hitos">{t("subnav.milestones")}</NavLink></li>}
        {sections.voluntarios && <li><NavLink to="/voluntarios-destacados">{t("subnav.volunteers")}</NavLink></li>}
        <li>
          <a href={ACADEMY_URL} target="_blank" rel="noopener noreferrer" aria-label="Academy (abre en una nueva pestaña)">
            Academy <span aria-hidden="true">↗</span>
          </a>
        </li>
        <li><a href={WRAPPED_URL} onClick={openWrapped}>Wrapped</a></li>
      </ul>
    </div>
  );
}
