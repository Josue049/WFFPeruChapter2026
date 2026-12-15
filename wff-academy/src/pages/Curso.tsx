import { useState } from 'react';
import {
  ArrowLeft, Award, BookOpen, Check, ChevronDown, ClipboardCheck,
  Clock, FileText, Layers3, PlayCircle,
} from 'lucide-react';
import { CourseCard } from '../components/CourseCard';
import { VideoPlayer } from '../components/Media';
import { Failure, Loading } from '../components/Status';
import { api, mediaUrl } from '../lib/api';
import { useAuth } from '../lib/auth';
import { duration, initials, plural } from '../lib/format';
import { routes } from '../lib/router';
import { useLoad } from '../lib/useLoad';
import type { CourseCardData, CourseDetail, LessonType, MyCourse } from '../types';

export const LESSON_ICONS: Record<LessonType, typeof PlayCircle> = { video: PlayCircle, reading: BookOpen, quiz: ClipboardCheck };

const LESSON_LABELS: Record<LessonType, string> = { video: 'Video', reading: 'Lectura', quiz: 'Evaluación' };

const FAQS = [
  { question: '¿El curso tiene algún costo?', answer: 'No. Los cursos de WFF Academy son gratuitos. Solo necesitas crear una cuenta para guardar tu avance.' },
  { question: '¿Puedo estudiar a mi ritmo?', answer: 'Sí. Tu avance se guarda en tu cuenta y puedes continuar cuando quieras, desde el celular o la computadora.' },
  { question: '¿Cómo se valida un certificado?', answer: 'Cada certificado tiene un código y un código QR que cualquier persona puede consultar en la web del WFF Perú.' },
];

export function Curso({ slug }: { slug: string }) {
  const { student } = useAuth();
  const { data: course, error, retry } = useLoad(`course:${slug}`, () => api.get<CourseDetail>(`/academy/courses/${encodeURIComponent(slug)}`));
  const mine = useLoad(`mine:${student?.id ?? 0}`, () => (student ? api.get<MyCourse[]>('/academy/me/courses') : Promise.resolve([])));
  const all = useLoad('courses', () => api.get<CourseCardData[]>('/academy/courses'));
  const [closed, setClosed] = useState<number[]>([]);
  const [faq, setFaq] = useState(-1);

  if (error) {
    return (
      <Failure title={error.status === 404 ? 'Curso no disponible' : 'No pudimos cargar el curso'} message={error.message} onRetry={error.status === 404 ? undefined : retry}>
        <a className="btn btn-ghost" href={routes.cursos()}>Ver todos los cursos</a>
      </Failure>
    );
  }
  if (!course) return <Loading label="Cargando curso…" />;

  const progress = mine.data?.find((item) => item.course.id === course.id)?.progress;
  const target = student ? routes.aula(course.slug) : routes.ingresar(routes.aula(course.slug));
  const action = progress?.completed_at ? 'Repasar el curso' : progress ? `Continuar (${progress.percent}%)` : 'Inscribirme gratis';
  const related = (all.data ?? [])
    .filter((item) => item.id !== course.id)
    .sort((a, b) => Number(b.categories.some((c) => course.categories.includes(c))) - Number(a.categories.some((c) => course.categories.includes(c))))
    .slice(0, 3);
  const people = [{ name: course.instructor_name, role: course.instructor_role, bio: course.instructor_bio, photo: course.instructor_photo }, ...(course.co_instructors ?? [])];
  const goTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  return (
    <div className="course-page">
      <section className="course-hero" aria-labelledby="course-title">
        <div className="container course-hero-body">
          <a className="back-link" href={routes.cursos()}><ArrowLeft size={16} /> Todos los cursos</a>
          <h1 id="course-title">{course.title}</h1>
          <p className="course-hero-summary">{course.summary}</p>

          <div className="course-hero-people">
            {course.categories.map((category) => <span className="course-tag" key={category}>{category}</span>)}
            {course.in_progress && <span className="release-note"><Clock size={15} /> {course.release_note || 'Se publican nuevas clases periódicamente'}</span>}
          </div>

          <div className="course-actions">
            <a className="btn btn-gradient course-cta" href={target}>
              <strong>{action}</strong>
              <small>A tu propio ritmo</small>
            </a>
            {progress?.certificate && <a className="btn btn-ghost btn-lg" href={routes.certificados}><Award size={18} /> Ver mi certificado</a>}
          </div>
          {!student && <p className="course-hero-hint">Ingresa o crea una cuenta para guardar tu avance.</p>}
        </div>
        <div className="container">
          <div className="stats">
            <div><strong>{plural(course.modules_count, 'módulo', 'módulos')}</strong><small>{plural(course.lessons_count, 'clase', 'clases')}</small></div>
            <div><strong>{course.certificate_enabled ? 'Con certificado' : 'Sin certificado'}</strong><small>{course.certificate_enabled ? 'Verificable en línea' : 'Aprendizaje libre'}</small></div>
            <div><strong>Nivel {course.level.toLowerCase()}</strong><small>{course.categories[0] ?? 'WFF Academy'}</small></div>
            <div><strong>{duration(course.minutes)}</strong><small>Duración total</small></div>
          </div>
        </div>
      </section>

      <div className="container">
        <nav className="tabs" aria-label="Secciones del curso">
          <button type="button" onClick={() => goTo('acerca')}>Acerca de</button>
          <button type="button" onClick={() => goTo('modulos')}>Contenido</button>
          {related.length > 0 && <button type="button" onClick={() => goTo('relacionados')}>Recomendaciones</button>}
          <button type="button" onClick={() => goTo('preguntas')}>Preguntas frecuentes</button>
        </nav>
      </div>

      <div className="container course-columns">
        <div className="course-content">
          <section id="acerca">
            {course.outcomes.length > 0 && (
              <div className="block">
                <h2>Qué aprenderás</h2>
                <ul className="outcomes">{course.outcomes.map((item) => <li key={item}><Check size={18} /> {item}</li>)}</ul>
              </div>
            )}
            {course.skills.length > 0 && (
              <div className="block">
                <h2>Habilidades que obtendrás</h2>
                <div className="skills">{course.skills.map((item) => <span key={item}>{item}</span>)}</div>
              </div>
            )}
            <div className="block">
              <h2>Sobre este curso</h2>
              <p className="description">{course.description || course.summary}</p>
              {course.intro_video_url && <VideoPlayer url={course.intro_video_url} poster={course.thumbnail} title={`Presentación de ${course.title}`} />}
            </div>
          </section>

          <section className="block syllabus" id="modulos">
            <header className="syllabus-head">
              <h2>Contenido del curso</h2>
              <ul>
                <li><Layers3 size={15} /> {plural(course.modules_count, 'módulo', 'módulos')}</li>
                <li><PlayCircle size={15} /> {plural(course.lessons_count, 'clase', 'clases')}</li>
                <li><Clock size={15} /> {duration(course.minutes)}</li>
                {course.materials_count > 0 && <li><FileText size={15} /> {plural(course.materials_count, 'material', 'materiales')}</li>}
              </ul>
            </header>
            {course.modules.map((module, index) => {
              const open = !closed.includes(module.id);
              return (
                <div className={`syllabus-module ${open ? 'is-open' : ''}`} key={module.id}>
                  <h3>
                    <button type="button" aria-expanded={open} onClick={() => setClosed(open ? [...closed, module.id] : closed.filter((id) => id !== module.id))}>
                      <span>
                        <small>Módulo {index + 1} · {duration(module.lessons.reduce((sum, lesson) => sum + lesson.minutes, 0))}</small>
                        <strong>{module.title}</strong>
                      </span>
                      <ChevronDown size={20} />
                    </button>
                  </h3>
                  {open && (
                    <ol>
                      {module.lessons.map((lesson) => {
                        const Icon = LESSON_ICONS[lesson.type];
                        const done = progress?.completed_lesson_ids.includes(lesson.id);
                        return (
                          <li className={`is-${lesson.type} ${done ? 'is-done' : ''}`} key={lesson.id}>
                            <span className="syllabus-node" aria-hidden="true">{done ? <Check size={18} /> : <Icon size={18} />}</span>
                            <div>
                              <small>{LESSON_LABELS[lesson.type]}{done && ' · Completada'}</small>
                              <strong>{lesson.title}</strong>
                            </div>
                            <span className="syllabus-time">{lesson.minutes} min</span>
                          </li>
                        );
                      })}
                    </ol>
                  )}
                </div>
              );
            })}
          </section>
        </div>

        <aside className="course-side" aria-label="Información del curso">
          <section className="side-card" id="docentes">
            <h2>Docentes:</h2>
            {people.map((person, index) => (
              <div className="instructor-entry" key={index}>
                <div className="instructor">
                  {person.photo ? <img src={mediaUrl(person.photo)} alt="" /> : <span aria-hidden="true">{initials(person.name)}</span>}
                  <div><strong>{person.name}</strong>{person.role && <small>{person.role}</small>}</div>
                </div>
                {person.bio && <p>{person.bio}</p>}
              </div>
            ))}
          </section>
          <section className="side-card">
            <h2>Ofrecido por</h2>
            <img className="offered-logo" src="/img/WFFPeru.webp" alt="WFF Perú Chapter" />
            <p>El Capítulo Nacional de Juventud del World Food Forum en Perú impulsa la participación juvenil para transformar los sistemas agroalimentarios hacia modelos más sostenibles, justos y resilientes.</p>
          </section>
          {course.certificate_enabled && (
            <section className="side-card side-card--cert">
              <Award size={34} />
              <h2>Certificación</h2>
              <p>Al completar las clases{course.has_quiz ? ' y aprobar las evaluaciones' : ''} recibes un certificado del WFF Perú con código de verificación.</p>
            </section>
          )}
        </aside>
      </div>

      <div className="container">
        {related.length > 0 && (
          <section className="block" id="relacionados">
            <h2>Explora más cursos de WFF Academy</h2>
            <div className="course-grid">{related.map((item) => <CourseCard key={item.id} course={item} />)}</div>
          </section>
        )}
        <section className="faq" id="preguntas">
          <h2>Preguntas frecuentes</h2>
          <div className="faq-list">
            {FAQS.map(({ question, answer }, index) => {
              const open = faq === index;
              return (
                <div className={`faq-item ${open ? 'is-open' : ''}`} key={question}>
                  <h3>
                    <button type="button" id={`faq-q${index}`} aria-expanded={open} aria-controls={`faq-a${index}`} onClick={() => setFaq(open ? -1 : index)}>
                      <ChevronDown size={18} />
                      <span>{question}</span>
                    </button>
                  </h3>
                  <p id={`faq-a${index}`} role="region" aria-labelledby={`faq-q${index}`} hidden={!open}>{answer}</p>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
