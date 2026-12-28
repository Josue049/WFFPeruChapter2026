import { SITE_URL } from '../lib/api';

const SOCIAL = [
  {
    href: 'https://www.facebook.com/WFFPeruChapter',
    label: 'Facebook WFF Perú Chapter',
    d: 'M14 8.5V7c0-.8.2-1.3 1.4-1.3H17V3.1C16.7 3 15.8 3 14.8 3 12.5 3 11 4.4 11 6.9v1.6H8.5v3H11V21h3v-9.5h2.4l.4-3H14Z',
  },
  {
    href: 'https://www.linkedin.com/company/wffperuchapter/posts/?feedView=all',
    label: 'LinkedIn WFF Perú Chapter',
    d: 'M4.5 9h3v10.5h-3V9ZM6 4a1.75 1.75 0 1 1 0 3.5A1.75 1.75 0 0 1 6 4Zm4 5h2.9v1.4h.1c.4-.8 1.4-1.7 3-1.7 3.1 0 3.7 2 3.7 4.7v6.1h-3v-5.4c0-1.3 0-3-1.8-3s-2.1 1.4-2.1 2.9v5.5h-3V9Z',
  },
  {
    href: 'https://www.instagram.com/wff_peru_chapter/',
    label: 'Instagram WFF Perú Chapter',
    d: 'M8 3h8a5 5 0 0 1 5 5v8a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5V8a5 5 0 0 1 5-5Zm0 2a3 3 0 0 0-3 3v8a3 3 0 0 0 3 3h8a3 3 0 0 0 3-3V8a3 3 0 0 0-3-3H8Zm4 2.5a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9Zm0 2a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5Zm5-3.2a1.1 1.1 0 1 1 0 2.2 1.1 1.1 0 0 1 0-2.2Z',
  },
];

const sectionLinks: [string, string][] = [
  ['/nosotros', 'Nosotros'],
  ['/hitos', 'Hitos'],
  ['/voces', 'Voces'],
];

const areaLinks: [string, string][] = [
  ['/educacionycultura', 'Educación y Cultura'],
  ['/politicasygobernanza', 'Políticas y Gobernanza'],
  ['/relacionamiento', 'Relacionamiento y Gestión de Recursos'],
  ['/cienciaeinnovacion', 'Ciencia e Innovación'],
  ['/comunicaciones', 'Gestión de las Comunicaciones'],
  ['/empoderamiento-femenino', 'Empoderamiento Femenino'],
];

export function Footer() {
  return (
    <footer className="wff-footer">
      <div className="wff-footer__inner">
        <div className="wff-footer__main">
          <div className="wff-footer__brand">
            <a href="#/" className="wff-footer__logo" aria-label="WFF Academy, inicio">
              <img className="wff-footer__logo-mark" src="/img/logo-academy.webp" alt="" width="626" height="192" />
              <img className="wff-footer__logo-type" src="/img/logo-academy.webp" alt="" width="626" height="192" />
            </a>
            <p>
              Capítulo Nacional de Juventud del World Food Forum en Perú. Impulsamos la participación juvenil para
              transformar los sistemas agroalimentarios hacia modelos más sostenibles.
            </p>
          </div>

          <nav className="wff-footer__group" aria-label="Secciones">
            <h2>Secciones</h2>
            <ul>
              {sectionLinks.map(([path, label]) => (
                <li key={path}><a href={`${SITE_URL}${path}`}>{label}</a></li>
              ))}
            </ul>
          </nav>

          <nav className="wff-footer__group" aria-label="Áreas">
            <h2>Áreas</h2>
            <ul>
              {areaLinks.map(([path, label]) => (
                <li key={path}><a href={`${SITE_URL}${path}`}>{label}</a></li>
              ))}
            </ul>
          </nav>
        </div>

        <div className="wff-footer__bottom">
          <div className="wff-footer__legal">
            <p>© {new Date().getFullYear()} WFF Perú Chapter. Todos los derechos reservados.</p>
            <p>
              Iniciativa de <a href={`${SITE_URL}/cienciaeinnovacion`}>Ciencia e Innovación</a> · Diseño y desarrollo:{' '}
              <a href={`${SITE_URL}/creditos`}>Josué Gutiérrez Cuéllar</a>
            </p>
          </div>
          <a className="wff-footer__verify" href={`${SITE_URL}/certificados/validar`}>Validar certificado</a>
          <ul className="wff-footer__social" aria-label="Síguenos">
            {SOCIAL.map((s) => (
              <li key={s.href}>
                <a href={s.href} title={s.label} aria-label={s.label} target="_blank" rel="noopener noreferrer">
                  <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d={s.d} /></svg>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
}
