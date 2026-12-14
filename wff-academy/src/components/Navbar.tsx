import { useEffect, useRef, useState } from 'react';
import { Award, BookOpen, ChevronDown, ExternalLink, LogOut, Menu, UserRound, X } from 'lucide-react';
import { SITE_URL } from '../lib/api';
import { useAuth } from '../lib/auth';
import { initials } from '../lib/format';
import { routes, type Route } from '../lib/router';
import { SubNav } from './SubNav';

/** Barra de la Academy: la del sitio WFF Perú, con franja multicolor y marca propias. */
export function Navbar({ route }: { route: Route }) {
  const { student, checking, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const compact = route.name === 'aula';

  useEffect(() => { setOpen(false); setMenu(false); }, [route]);
  useEffect(() => {
    if (!menu) return;
    const outside = (event: MouseEvent) => { if (!menuRef.current?.contains(event.target as Node)) setMenu(false); };
    const escape = (event: KeyboardEvent) => { if (event.key === 'Escape') setMenu(false); };
    document.addEventListener('mousedown', outside);
    document.addEventListener('keydown', escape);
    return () => { document.removeEventListener('mousedown', outside); document.removeEventListener('keydown', escape); };
  }, [menu]);

  const links = [
    { href: routes.catalogo, label: 'Inicio', active: route.name === 'catalogo' && !route.section },
    { href: routes.cursos(), label: 'Cursos', active: (route.name === 'catalogo' && route.section === 'cursos') || route.name === 'curso' },
    { href: routes.misCursos, label: 'Mis cursos', active: route.name === 'mis-cursos' || compact },
    { href: routes.certificados, label: 'Certificados', active: route.name === 'certificados' },
  ];

  const isCatalog = route.name === 'catalogo';

  const signOut = () => {
    logout();
    setMenu(false);
    window.location.hash = routes.catalogo;
  };

  return (
    <header className={`nav ${compact ? 'nav--compact' : ''}${isCatalog ? ' nav--catalog' : ''}`}>
      <div className="nav-main">
        <div className="nav-inner">
          <a href={routes.catalogo} className="nav-brand" aria-label="WFF Academy, inicio">
            <img src="/img/logo-academy.webp" alt="WFF Academy" width={626} height={192} />
          </a>
          {isCatalog && <a href={SITE_URL} className="nav-chapter"><strong>WFF Perú</strong><span>Chapter</span></a>}

          <nav className={`nav-links ${open ? 'is-open' : ''}`} aria-label="Navegación principal">
            {links.map((link) => (
              <a key={link.href} href={link.href} className={link.active ? 'active' : ''} aria-current={link.active ? 'page' : undefined}>{link.label}</a>
            ))}
            <a className="nav-site-mobile" href={SITE_URL}>Web WFF Perú <ExternalLink size={14} /></a>
          </nav>

          <div className="nav-account">
            {checking ? <span className="nav-avatar nav-avatar--loading" aria-label="Comprobando sesión" /> : student ? (
              <div className="nav-user" ref={menuRef}>
                <button type="button" onClick={() => setMenu(!menu)} aria-expanded={menu} aria-haspopup="true">
                  <span className="nav-avatar">{initials(student.full_name)}</span>
                  <span className="nav-name">{student.full_name.split(' ')[0]}</span>
                  <ChevronDown size={15} />
                </button>
                {menu && (
                  <div className="nav-menu">
                    <div><strong>{student.full_name}</strong><small>{student.email}</small></div>
                    <a href={routes.misCursos}><BookOpen size={16} /> Mis cursos</a>
                    <a href={routes.certificados}><Award size={16} /> Mis certificados</a>
                    <a href={routes.cuenta}><UserRound size={16} /> Mi cuenta</a>
                    <button type="button" onClick={signOut}><LogOut size={16} /> Cerrar sesión</button>
                  </div>
                )}
              </div>
            ) : (
              <>
                <a className="btn btn-ghost nav-login" href={routes.ingresar()}>Ingresar</a>
                <a className="btn btn-gradient" href={routes.registro()}>Crear cuenta</a>
              </>
            )}
            <button type="button" className="nav-toggle" aria-label={open ? 'Cerrar menú' : 'Abrir menú'} aria-expanded={open} onClick={() => setOpen(!open)}>
              {open ? <X /> : <Menu />}
            </button>
          </div>
        </div>
      </div>
      <SubNav route={route} />
      <div className="nav-stripe" aria-hidden="true" />
    </header>
  );
}
