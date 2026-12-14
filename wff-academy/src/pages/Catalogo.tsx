import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  Apple, ArrowRight, Award, Globe2, GraduationCap, Leaf, MapPin, Megaphone,
  Search, Settings2, Sprout, Users, Utensils, X,
} from 'lucide-react';
import { CourseCard } from '../components/CourseCard';
import { Failure, Loading } from '../components/Status';
import { api } from '../lib/api';
import { normalize, plural } from '../lib/format';
import { navigate, routes } from '../lib/router';
import { useLoad } from '../lib/useLoad';
import type { CourseCardData } from '../types';

const topicTiles = [
  { label: 'Sistemas alimentarios', text: 'Sistemas\nalimentarios', icon: <Sprout />, className: 'topic-green' },
  { label: 'Liderazgo juvenil', text: 'Juventud\ny liderazgo', icon: <Users />, className: 'topic-amber' },
  { label: 'Comunicación', text: 'Comunicación\ny cambio social', icon: <Megaphone />, className: 'topic-coral' },
  { label: 'Agricultura sostenible', text: 'Agricultura\nsostenible', icon: <Leaf />, className: 'topic-lime' },
  { label: 'Nutrición', text: 'Nutrición y\nseguridad alimentaria', icon: <Apple />, className: 'topic-rose' },
  { label: 'Gestión de proyectos', text: 'Gestión de\nproyectos', icon: <Settings2 />, className: 'topic-blue' },
];

const paths = [
  { title: 'Ruta: Liderazgo e impacto juvenil', description: 'Desarrolla tus habilidades de liderazgo y gestión para impulsar iniciativas con impacto.', category: 'Liderazgo juvenil', icon: <Leaf />, className: 'path-green' },
  { title: 'Ruta: Sistemas alimentarios sostenibles', description: 'Conoce los retos, soluciones y herramientas para sistemas alimentarios más justos y resilientes.', category: 'Sistemas alimentarios', icon: <Utensils />, className: 'path-amber' },
  { title: 'Ruta: Comunicación para el cambio', description: 'Aprende a comunicar ideas que movilicen, inspiren y generen cambio social.', category: 'Comunicación', icon: <Megaphone />, className: 'path-coral' },
];

const steps = [
  { title: 'Crea tu cuenta', text: 'Regístrate gratis con tus nombres y apellidos: así aparecerán en tu certificado.' },
  { title: 'Completa el curso', text: 'Avanza por las clases a tu ritmo y aprueba las evaluaciones. Tu progreso queda guardado.' },
  { title: 'Recibe tu certificado', text: 'En los cursos que lo incluyen se genera al terminar. Descárgalo y compártelo: cualquiera puede validarlo.' },
];

export function Catalogo({ category, search = '', section }: { category?: string; search?: string; section?: 'cursos' | 'como-funciona' }) {
  const { data: courses, error, retry } = useLoad('courses', () => api.get<CourseCardData[]>('/academy/courses'));
  const [text, setText] = useState(search);
  const coursesRef = useRef<HTMLElement>(null);
  const loaded = !!courses;

  useEffect(() => setText(search), [search]);
  useEffect(() => {
    if (section) document.getElementById(section)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    // Al llegar los cursos cambia la altura de la página y hay que reubicarse.
  }, [section, category, search, loaded]);

  const filtered = useMemo(() => {
    const query = normalize(search.trim());
    return (courses ?? []).filter((course) =>
      (!category || course.categories.includes(category))
      && (!query || normalize([course.title, course.summary, course.instructor_name, ...course.categories].join(' ')).includes(query)));
  }, [courses, category, search]);

  const filtering = !!(category || search);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    navigate(routes.cursos({ buscar: text.trim() }));
    coursesRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="catalog">
      <section className="hero" aria-labelledby="hero-title">
        <div className="container hero-layout">
          <div className="hero-copy">
            <span className="pill"><GraduationCap size={18} /> WFF Academy · Cursos gratuitos</span>
            <h1 id="hero-title">Aprende, lidera y <span>transforma</span> los sistemas alimentarios</h1>
            <p>Programas de aprendizaje gratuitos del WFF Perú para jóvenes que quieren generar un impacto positivo en la alimentación, las personas y el planeta.</p>
            <form className="hero-search" onSubmit={submit} role="search">
              <Search size={19} aria-hidden="true" />
              <input type="search" aria-label="Buscar cursos" value={text} onChange={(event) => setText(event.target.value)} placeholder="Buscar cursos o temas..." />
              <button type="submit" className="btn btn-gradient">Buscar</button>
            </form>
            <span className="hero-note"><Award size={17} /> Certificado verificable al completar cada curso que lo incluye</span>
          </div>
          <img className="hero-art" src="/images/hero-students-clean.png" alt="Jóvenes en un puesto de mercado con alimentos frescos" />
        </div>
      </section>

      <section className="container topics" id="areas">
        <h2 className="section-title">Explora por área temática</h2>
        <div className="topic-grid">
          {topicTiles.map((topic) => (
            <a key={topic.label} className={`topic ${topic.className} ${category === topic.label ? 'is-active' : ''}`} href={routes.cursos({ area: category === topic.label ? undefined : topic.label })}>
              {topic.icon}<span>{topic.text}</span>
            </a>
          ))}
        </div>
      </section>

      <section className="container featured" id="cursos" ref={coursesRef}>
        <div className="section-heading">
          <div>
            <h2 className="section-title">{category ? `Cursos de ${category.toLowerCase()}` : search ? 'Resultados de tu búsqueda' : 'Cursos disponibles'}</h2>
            <p>{filtering && courses ? `${plural(filtered.length, 'curso encontrado', 'cursos encontrados')}.` : 'Elige un curso y comienza hoy tu aprendizaje.'}</p>
          </div>
          {filtering && <a className="btn btn-ghost" href={routes.cursos()}>Quitar filtros <X size={15} /></a>}
        </div>
        {error ? <Failure message={error.message} onRetry={retry} /> : !courses ? <Loading label="Cargando cursos…" /> : filtered.length ? (
          <div className="course-grid">{filtered.map((course) => <CourseCard key={course.id} course={course} />)}</div>
        ) : (
          <div className="empty">
            <Search size={34} />
            <h3>{filtering ? 'No encontramos cursos con esos filtros' : 'Pronto publicaremos nuevos cursos'}</h3>
            <p>{filtering ? 'Intenta buscar otro tema o revisa todos los cursos disponibles.' : 'Estamos preparando los contenidos. Vuelve en unos días.'}</p>
            {filtering && <a className="btn btn-gradient" href={routes.cursos()}>Ver todos los cursos <ArrowRight size={17} /></a>}
          </div>
        )}
      </section>

      <section className="container paths" aria-labelledby="paths-title">
        <div className="paths-intro">
          <h2 id="paths-title" className="section-title">Rutas de aprendizaje para empezar</h2>
          <p>Sigue un camino según tus intereses y fortalece tus habilidades de manera progresiva.</p>
          <MapPin size={30} aria-hidden="true" />
        </div>
        {paths.map((path) => (
          <a className={`path ${path.className}`} key={path.title} href={routes.cursos({ area: path.category })}>
            <span className="path-icon">{path.icon}</span>
            <h3>{path.title}</h3>
            <p>{path.description}</p>
            <span className="path-arrow"><ArrowRight size={19} /></span>
          </a>
        ))}
      </section>

      <section className="container steps" id="como-funciona" aria-labelledby="steps-title">
        <h2 id="steps-title" className="section-title">Cómo funciona</h2>
        <ol>
          {steps.map((step, index) => (
            <li key={step.title}>
              <span className="step-number" aria-hidden="true">{index + 1}</span>
              <h3>{step.title}</h3>
              <p>{step.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="container why" id="por-que-wff">
        <h2>¿Por qué aprender con el WFF Perú?</h2>
        <div><GraduationCap /><p>Cursos 100% gratuitos y accesibles</p></div>
        <div><Users /><p>Formación pensada para jóvenes</p></div>
        <div><Award /><p>Certificados que cualquiera puede validar</p></div>
        <div><Globe2 /><p>Una comunidad nacional e internacional que te impulsa</p></div>
      </section>
    </div>
  );
}
