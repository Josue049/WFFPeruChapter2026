import { useState } from 'react';
import {
  ArrowLeft, ArrowRight, Award, BarChart3, BookOpen, Check, ChevronDown, ClipboardCheck,
  Clock, FileText, GraduationCap, Layers3, PlayCircle,
} from 'lucide-react';
import { CourseCard, Thumbnail } from '../components/CourseCard';
import { VideoPlayer } from '../components/Media';
import { Failure, Loading } from '../components/Status';
import { api, mediaUrl } from '../lib/api';
import { useAuth } from '../lib/auth';
import { duration, initials, plural } from '../lib/format';
import { routes } from '../lib/router';
import { useLoad } from '../lib/useLoad';
import type { CourseCardData, CourseDetail, LessonType, MyCourse } from '../types';

export const LESSON_ICONS: Record<LessonType, typeof PlayCircle> = { video: PlayCircle, reading: BookOpen, quiz: ClipboardCheck };

const faqs = (course: CourseDetail) => [
  { question: '¿El curso tiene algún costo?', answer: 'No. Los cursos de WFF Academy son gratuitos. Solo necesitas crear una cuenta para guardar tu avance.' },
  {
    question: '¿Cómo obtengo mi certificado?',
    answer: course.certificate_enabled
      ? `Completa todas las clases${course.has_quiz ? ` y aprueba las evaluaciones con al menos ${course.pass_score}%` : ''}. El certificado se genera automáticamente a nombre de tu cuenta y queda guardado en «Mis certificados».`
      : 'Este curso no entrega certificado. Tu avance queda registrado en «Mis cursos».',
  },
  { question: '¿Puedo estudiar a mi ritmo?', answer: 'Sí. Tu avance se guarda en tu cuenta y puedes continuar cuando quieras, desde el celular o la computadora.' },
  { question: '¿Cómo se valida un certificado?', answer: 'Cada certificado tiene un código y un código QR que cualquier persona puede consultar en la web del WFF Perú.' },
];

export function Curso({ slug }: { slug: string }) {
  const { student } = useAuth();
  const { data: course, error, retry } = useLoad(`course:${slug}`, () => api.get<CourseDetail>(`/academy/courses/${encodeURIComponent(slug)}`));
  const mine = useLoad(`mine:${student?.id ?? 0}`, () => (student ? api.get<MyCourse[]>('/academy/me/courses') : Promise.resolve([])));
  const all = useLoad('courses', () => api.get<CourseCardData[]>('/academy/courses'));
  const [closed, setClosed] = useState<number[]>([]);
  const [faq, setFaq] = useState(0);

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
  const goTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  return (
    <div className="course-page">
      <section className="course-hero" aria-labelledby="course-title">
        <div className="container course-hero-layout">
          <div>
            <a className="back-link" href={routes.cursos()}><ArrowLeft size={16} /> Todos los cursos</a>
            <span className="pill"><GraduationCap size={18} /> Curso gratuito</span>
            <h1 id="course-title">{course.title}</h1>
            <p>{course.summary}</p>
            <div className="course-actions">
              <a className="btn btn-gradient btn-lg" href={target}>{action} <ArrowRight size={18} /></a>
              {progress?.certificate && <a className="btn btn-ghost btn-lg" href={routes.certificados}><Award size={18} /> Ver mi certificado</a>}
            </div>
            {!student && <small>Ingresa o crea una cuenta para guardar tu avance.</small>}
          </div>
          <div className="course-hero-art"><Thumbnail src={course.thumbnail} title={course.title} /></div>
        </div>
        <div className="container">
          <div className="stats">
            <div><Award /><span><strong>{course.certificate_enabled ? 'Con certificado' : 'Sin certificado'}</strong><small>{course.certificate_enabled ? 'Verificable en línea' : 'Aprendizaje libre'}</small></span></div>
            <div><Layers3 /><span><strong>{plural(course.modules_count, 'módulo', 'módulos')}</strong><small>{plural(course.lessons_count, 'clase', 'clases')}</small></span></div>
            <div><Clock /><span><strong>{duration(course.minutes)}</strong><small>A tu propio ritmo</small></span></div>
            <div><BarChart3 /><span><strong>Nivel {course.level.toLowerCase()}</strong><small>{course.categories[0] ?? 'WFF Academy'}</small></span></div>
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

          <section className="block" id="modulos">
            <h2>Contenido del curso</h2>
            <p className="intro">
              {plural(course.modules_count, 'módulo', 'módulos')} · {plural(course.lessons_count, 'clase', 'clases')}
              {course.materials_count > 0 && <> · <FileText size={14} /> {plural(course.materials_count, 'material descargable', 'materiales descargables')}</>}
            </p>
            {course.modules.map((module, index) => {
              const open = !closed.includes(module.id);
              return (
                <div className={`module ${open ? 'is-open' : ''}`} key={module.id}>
                  <button type="button" aria-expanded={open} onClick={() => setClosed(open ? [...closed, module.id] : closed.filter((id) => id !== module.id))}>
                    <span className="module-number">{index + 1}</span>
                    <span><strong>{module.title}</strong><small>{plural(module.lessons.length, 'clase', 'clases')} · {duration(module.lessons.reduce((sum, lesson) => sum + lesson.minutes, 0))}</small></span>
                    <ChevronDown size={20} />
                  </button>
                  {open && (
                    <ul>
                      {module.lessons.map((lesson) => {
                        const Icon = LESSON_ICONS[lesson.type];
                        const done = progress?.completed_lesson_ids.includes(lesson.id);
                        return <li key={lesson.id}><Icon size={17} /><span>{lesson.title}</span><small>{done ? <><Check size={13} /> Completada</> : `${lesson.minutes} min`}</small></li>;
                      })}
                    </ul>
                  )}
                </div>
              );
            })}
          </section>
        </div>

        <aside className="course-side" aria-label="Información del curso">
          <section className="side-card">
            <h2>Dicta el curso</h2>
            <div className="instructor">
              {course.instructor_photo ? <img src={mediaUrl(course.instructor_photo)} alt="" /> : <span aria-hidden="true">{initials(course.instructor_name)}</span>}
              <div><strong>{course.instructor_name}</strong>{course.instructor_role && <small>{course.instructor_role}</small>}</div>
            </div>
            {course.instructor_bio && <p>{course.instructor_bio}</p>}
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
        <section className="block" id="preguntas">
          <h2>Preguntas frecuentes</h2>
          <div className="faq">
            {faqs(course).map((item, index) => (
              <div key={item.question}>
                <button type="button" aria-expanded={faq === index} onClick={() => setFaq(faq === index ? -1 : index)}>{item.question}<ChevronDown size={18} /></button>
                {faq === index && <p>{item.answer}</p>}
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
