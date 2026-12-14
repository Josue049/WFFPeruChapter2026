import { useEffect, useState } from 'react';
import { Play } from 'lucide-react';
import { api, SITE_URL } from '../lib/api';
import { useAuth } from '../lib/auth';
import { routes, type Route } from '../lib/router';
import type { MyCourse } from '../types';

const lastKey = (studentId: number) => `wff-academy-last:${studentId}`;

function readLast(studentId: number) {
  try { return localStorage.getItem(lastKey(studentId)); } catch { return null; }
}

/**
 * Franja bajo el navbar. Quien estudia vuelve a su curso en progreso;
 * los demás ven cómo funciona la Academy y dónde validar certificados.
 */
export function SubNav({ route }: { route: Route }) {
  const { student } = useAuth();
  const [mine, setMine] = useState<{ owner: number; courses: MyCourse[] }>();
  const studentId = student?.id;
  const inClass = route.name === 'aula';
  const openSlug = route.name === 'aula' ? route.slug : undefined;

  useEffect(() => {
    if (!studentId || !openSlug) return;
    try { localStorage.setItem(lastKey(studentId), openSlug); } catch { /* sin almacenamiento */ }
  }, [studentId, openSlug]);

  useEffect(() => {
    if (!studentId || inClass) return;
    let active = true;
    api.get<MyCourse[]>('/academy/me/courses')
      .then((courses) => { if (active) setMine({ owner: studentId, courses }); })
      // Sin datos se muestran los enlaces generales.
      .catch(() => {});
    return () => { active = false; };
  }, [studentId, inClass, route]);

  if (inClass) return null;

  const pending = studentId && mine?.owner === studentId
    ? mine.courses.filter((item) => item.course.published && !item.progress.completed_at)
    : [];
  const last = studentId ? readLast(studentId) : null;
  const resume = pending.find((item) => item.course.slug === last) ?? pending[0];

  if (route.name === 'catalogo' && !resume) return null;

  // El enlace no cambia la dirección si ya se está en la sección: se desplaza igual.
  const showSteps = () => document.getElementById('como-funciona')?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  return (
    <nav className="nav-sub" aria-label="Accesos de la Academy">
      <div className={`nav-sub-inner ${resume ? 'nav-sub-inner--resume' : ''}`}>
        {resume ? (
          <a className="nav-resume" href={routes.aula(resume.course.slug)}>
            <Play size={13} fill="currentColor" aria-hidden="true" />
            <span className="nav-resume-title">Continuar: {resume.course.title}</span>
            <span className="nav-resume-bar" aria-hidden="true"><span style={{ width: `${resume.progress.percent}%` }} /></span>
            <span>{resume.progress.percent} %</span>
          </a>
        ) : (
          <a href={routes.comoFunciona} onClick={showSteps}>Cómo funciona</a>
        )}
        <a href={`${SITE_URL}/certificados/validar`}>Validar certificado</a>
        {!resume && <a className="nav-sub-site" href={SITE_URL}>Web WFF Perú ↗</a>}
      </div>
    </nav>
  );
}
