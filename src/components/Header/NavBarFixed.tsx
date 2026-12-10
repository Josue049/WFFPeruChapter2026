import { useEffect, useRef, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { SubNav } from "./SubNav";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { useLanguage } from "../../i18n/LanguageContext";

export function NavBarFixed() {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const [areasOpen, setAreasOpen] = useState(false);
  const location = useLocation();
  const areasMenuRef = useRef<HTMLDivElement | null>(null);
  const navRef = useRef<HTMLElement | null>(null);

  const areasRoutes = [
    "/educacionycultura",
    "/cienciaeinnovacion",
    "/politicasygobernanza",
    "/comunicaciones",
    "/relacionamiento",
    "/empoderamiento-femenino",
  ];

  const isAreasActive = areasRoutes.includes(location.pathname);

  const closeMenu = () => {
    setOpen(false);
    setAreasOpen(false);
  };

  // En escritorio con mouse el menú se abre al pasar el cursor; en táctiles y en el menú
  // móvil sigue funcionando con clic.
  const canHover = () =>
    typeof window !== "undefined" &&
    window.matchMedia("(hover: hover) and (min-width: 992px)").matches;

  const hoverTimer = useRef<number | null>(null);

  const clearHoverTimer = () => {
    if (hoverTimer.current !== null) {
      window.clearTimeout(hoverTimer.current);
      hoverTimer.current = null;
    }
  };

  const openAreasOnHover = () => {
    if (!canHover()) return;
    clearHoverTimer();
    setAreasOpen(true);
  };

  const closeAreasOnLeave = () => {
    if (!canHover()) return;
    clearHoverTimer();
    // Pequeña espera para que el menú no parpadee al mover el cursor hacia él.
    hoverTimer.current = window.setTimeout(() => setAreasOpen(false), 140);
  };

  const toggleAreas = () => {
    if (canHover()) {
      setAreasOpen(true);
      return;
    }
    setAreasOpen(!areasOpen);
  };

  useEffect(() => clearHoverTimer, []);

  useEffect(() => {
    // Un toque o clic fuera del menú lo cierra (en móvil, el menú entero; en escritorio, el desplegable).
    const handleOutside = (event: PointerEvent) => {
      const target = event.target as Node;
      if (navRef.current && !navRef.current.contains(target)) {
        setOpen(false);
        setAreasOpen(false);
        return;
      }
      if (areasMenuRef.current && !areasMenuRef.current.contains(target)) {
        setAreasOpen(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        setAreasOpen(false);
      }
    };

    document.addEventListener("pointerdown", handleOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("pointerdown", handleOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  return (
    <div className="container-fluid position-relative nav-bar p-0">
      <div
        className="container-lg-fixed position-relative p-0 "
        style={{ zIndex: 9 }}
      >
        <nav ref={navRef} className="navbar navbar-expand-lg bg-light navbar-light shadow-lg py-3 py-lg-0 pl-3 pl-lg-5">
          <NavLink to="/" className="desktop" onClick={closeMenu}>
            <img
              className="logoWFF"
              src="/img/WFFPeru.webp"
              alt="Logo WFF Perú"
            />
          </NavLink>

          <NavLink to="/" className="movil" onClick={closeMenu}>
            <img
              className="logoWFF"
              src="/img/logoWFFPeru.webp"
              alt="Logo WFF Perú"
            />
          </NavLink>

          <button
            className="navbar-toggler"
            type="button"
            onClick={() => setOpen(!open)}
            aria-expanded={open}
            aria-label="Toggle navigation"
          >
            <span className="navbar-toggler-icon"></span>
          </button>

          <div
            className={`collapse navbar-collapse justify-content-between px-3 ${
              open ? "show" : ""
            }`}
          >
            <div className="navbar-nav ml-auto py-0">
              <NavLink
                to="/"
                end
                onClick={closeMenu}
                className={({ isActive }) =>
                  `nav-item nav-link ${isActive ? "active" : ""}`
                }
              >
                {t("nav.home")}
              </NavLink>

              <NavLink
                to="/nosotros"
                onClick={closeMenu}
                className={({ isActive }) =>
                  `nav-item nav-link ${isActive ? "active" : ""}`
                }
              >
                {t("nav.about")}
              </NavLink>

              <div
                className="nav-item dropdown"
                ref={areasMenuRef}
                onMouseEnter={openAreasOnHover}
                onMouseLeave={closeAreasOnLeave}
              >
                <button
                  className={`nav-link dropdown-toggle btn btn-link ${
                    isAreasActive ? "active" : ""
                  }`}
                  style={{ textDecoration: "none" }}
                  type="button"
                  aria-expanded={areasOpen}
                  aria-haspopup="true"
                  onClick={toggleAreas}
                >
                  {t("nav.areas")}
                </button>

                <div
                  className={`dropdown-menu areas-dropdown-menu border-0 rounded-0 m-0 ${
                    areasOpen ? "show" : ""
                  }`}
                >
                  <NavLink
                    to="/educacionycultura"
                    className="dropdown-item"
                    onClick={closeMenu}
                  >
                    {t("nav.education")}
                  </NavLink>

                  <NavLink
                    to="/cienciaeinnovacion"
                    className="dropdown-item"
                    onClick={closeMenu}
                  >
                    {t("nav.science")}
                  </NavLink>

                  <NavLink
                    to="/politicasygobernanza"
                    className="dropdown-item"
                    onClick={closeMenu}
                  >
                    {t("nav.policies")}
                  </NavLink>

                  <NavLink
                    to="/comunicaciones"
                    className="dropdown-item"
                    onClick={closeMenu}
                  >
                    {t("nav.communications")}
                  </NavLink>

                  <NavLink
                    to="/relacionamiento"
                    className="dropdown-item"
                    onClick={closeMenu}
                  >
                    {t("nav.relations")}
                  </NavLink>

                  {/* Área especial: va separada por una línea, con el mismo estilo que las demás. */}
                  <div className="dropdown-divider areas-special-divider" role="separator" />
                  <NavLink
                    to="/empoderamiento-femenino"
                    className="dropdown-item areas-special-item"
                    onClick={closeMenu}
                  >
                    {t("subnav.women")}
                  </NavLink>
                </div>
              </div>

              <div className="nav-language-slot">
                <LanguageSwitcher />
              </div>

              <div className="flex-start vertical-align nav-join-slot">
                <a
                  className="btn btn-unirse join"
                  href="https://forms.office.com/pages/responsepage.aspx?id=aMQ6Frir0ESB_dnbFeOvlnq8OrflyhZOrnoT41c-u6BUMFpMWjk3WlFJUVVIN0k2OVpHNEpBN0FUMC4u&route=shorturl"
                  aria-label={t("nav.joinAria")}
                >
                  {t("nav.join")}
                </a>
              </div>

              {/* <NavLink
                to="/womensEmpowerment"
                onClick={closeMenu}
                className={({ isActive }) =>
                  `nav-item nav-link ${isActive ? "active" : ""}`
                }
              >
                Women&apos;s Empowerment
              </NavLink> */}
            </div>
          </div>
        </nav>

        <SubNav />
      </div>
    </div>
  );
}
