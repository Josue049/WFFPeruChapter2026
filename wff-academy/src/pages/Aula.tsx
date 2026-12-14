import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight, Award, Check, ChevronDown, ChevronRight, Circle, Download, FileText,
  FolderOpen, Menu, NotebookPen, Search, ScrollText, X,
} from 'lucide-react';
import { RichText, VideoPlayer } from '../components/Media';
import { Failure, Loading } from '../components/Status';
import { api, ApiError, downloadCertificate, mediaUrl } from '../lib/api';
import { useAuth } from '../lib/auth';
import { duration, normalize, plural } from '../lib/format';
import { routes } from '../lib/router';
import { useLoad } from '../lib/useLoad';
import type { Classroom, Lesson, Material, Progress, QuizResult } from '../types';
import { LESSON_ICONS } from './Curso';

type Tool = 'transcript' | 'notes' | 'materials';
const TYPE_LABEL = { video: 'Video', reading: 'Lectura', quiz: 'Evaluación' } as const;

/** Evita «Módulo 1: Módulo 1» cuando el módulo conserva su nombre por defecto. */
const moduleLabel = (index: number, title: string) => {
  const number = `Módulo ${index + 1}`;
  return title.trim().toLowerCase() === number.toLowerCase() ? number : `${number}: ${title}`;
};

function readNotes(key: string): Record<string, string> {
  try { return JSON.parse(localStorage.getItem(key) ?? '{}') as Record<string, string>; } catch { return {}; }
}

function Quiz({ lesson, passScore, done, bestScore, onResult }: { lesson: Lesson; passScore: number; done: boolean; bestScore?: number; onResult: (result: QuizResult) => void }) {
  const [answers, setAnswers] = useState<(number | null)[]>(() => lesson.quiz.map(() => null));
  const [result, setResult] = useState<QuizResult | null>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  const submit = async () => {
    setSending(true);
    setError('');
    try {
      const response = await api.post<QuizResult>(`/academy/lessons/${lesson.id}/quiz`, { answers });
      setResult(response);
      onResult(response);
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : 'No se pudo enviar la evaluación.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="quiz">
      <p className="quiz-info">Necesitas al menos {passScore}% para aprobar.{done && bestScore !== undefined && <strong> Ya la aprobaste con {bestScore}%.</strong>}</p>
      {lesson.body && <RichText text={lesson.body} />}
      {lesson.quiz.map((question, index) => (
        <fieldset key={index}>
          <legend>{index + 1}. {question.question}</legend>
          {question.options.map((option, optionIndex) => (
            <label key={optionIndex} className={answers[index] === optionIndex ? 'is-chosen' : ''}>
              <input
                type="radio"
                name={`q-${lesson.id}-${index}`}
                checked={answers[index] === optionIndex}
                onChange={() => { setAnswers(answers.map((value, position) => (position === index ? optionIndex : value))); setResult(null); }}
              />
              {option}
            </label>
          ))}
        </fieldset>
      ))}
      {result && (
        <p className={`feedback ${result.passed ? 'is-ok' : 'is-fail'}`} role="status">
          {result.passed ? '¡Aprobaste! ' : 'Aún no alcanzas la nota mínima. '}
          Acertaste {result.correct_count} de {result.total} ({result.score}%).{!result.passed && ' Revisa tus respuestas e inténtalo de nuevo.'}
        </p>
      )}
      {error && <p className="feedback is-fail" role="alert">{error}</p>}
      <button type="button" className="btn btn-gradient" disabled={sending || answers.includes(null)} onClick={() => void submit()}>
        {sending ? 'Revisando…' : 'Enviar respuestas'} <ArrowRight size={16} />
      </button>
    </div>
  );
}

function MaterialList({ title, items }: { title: string; items: Material[] }) {
  if (!items.length) return null;
  return (
    <>
      <h4>{title}</h4>
      {items.map((item) => (
        <a className="material" key={item.id} href={mediaUrl(item.url)} target="_blank" rel="noopener noreferrer">
          <FileText size={22} />
          <span><strong>{item.title}</strong><small>{item.url.startsWith('/uploads/') ? item.url.split('.').pop()?.toUpperCase() : 'Enlace externo'}</small></span>
          <Download size={17} />
        </a>
      ))}
    </>
  );
}

function CertificateDialog({ progress, onClose }: { progress: Progress; onClose: () => void }) {
  const dialog = useRef<HTMLDivElement>(null);
  const [error, setError] = useState('');
  const certificate = progress.certificate;
  useEffect(() => {
    dialog.current?.focus();
    const escape = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose(); };
    window.addEventListener('keydown', escape);
    return () => window.removeEventListener('keydown', escape);
  }, [onClose]);

  return (
    <div className="dialog-backdrop" onClick={onClose}>
      <div className="dialog" role="dialog" aria-modal="true" aria-labelledby="done-title" tabIndex={-1} ref={dialog} onClick={(event) => event.stopPropagation()}>
        <button type="button" className="dialog-close" aria-label="Cerrar" onClick={onClose}><X size={18} /></button>
        <span className="dialog-icon"><Award size={42} /></span>
        <h2 id="done-title">¡Curso completado!</h2>
        {certificate?.status === 'valid' ? (
          <>
            <p>Generamos tu certificado a nombre de <strong>{certificate.recipient_name}</strong>.</p>
            <code>{certificate.code}</code>
            <button type="button" className="btn btn-gradient" onClick={() => downloadCertificate(certificate.code).catch((e: Error) => setError(e.message))}><Download size={17} /> Descargar PDF</button>
            <a className="btn btn-ghost" href={routes.certificados}>Ver mis certificados</a>
          </>
        ) : (
          <>
            <p>{progress.certificate_error ?? (certificate ? 'Tu certificado figura como revocado. Escríbenos si crees que es un error.' : 'Tu avance quedó registrado.')}</p>
            <a className="btn btn-gradient" href={progress.certificate_error ? routes.certificados : routes.cursos()}>
              {progress.certificate_error ? 'Ir a mis certificados' : 'Explorar más cursos'}
            </a>
          </>
        )}
        {error && <p className="feedback is-fail" role="alert">{error}</p>}
      </div>
    </div>
  );
}

function Room({ course, initial }: { course: Classroom; initial: Progress }) {
  const { student } = useAuth();
  const lessons = useMemo(() => course.modules.flatMap((module) => module.lessons), [course]);
  const [progress, setProgress] = useState(initial);
  const [selectedId, setSelectedId] = useState(() => (lessons.find((lesson) => !initial.completed_lesson_ids.includes(lesson.id)) ?? lessons[0])?.id);
  const [expanded, setExpanded] = useState<number[]>(() => course.modules.filter((module) => module.lessons.some((lesson) => lesson.id === selectedId)).map((module) => module.id));
  const [sidebar, setSidebar] = useState(false);
  const [tool, setTool] = useState<Tool | null>(null);
  const [search, setSearch] = useState('');
  const [showDone, setShowDone] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const notesKey = `wff-academy-notes:${student?.id}`;
  const [notes, setNotes] = useState(() => readNotes(notesKey));
  const area = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try { localStorage.setItem(notesKey, JSON.stringify(notes)); } catch { /* sin almacenamiento */ }
  }, [notes, notesKey]);

  const index = Math.max(0, lessons.findIndex((lesson) => lesson.id === selectedId));
  const lesson = lessons[index];
  if (!lesson) return <Failure title="Curso sin clases" message="Este curso todavía no tiene clases disponibles."><a className="btn btn-ghost" href={routes.misCursos}>Volver</a></Failure>;

  const moduleIndex = course.modules.findIndex((module) => module.lessons.some((item) => item.id === lesson.id));
  const done = progress.completed_lesson_ids.includes(lesson.id);
  const query = normalize(search.trim());
  const outline = course.modules
    .map((module, position) => ({ ...module, position, lessons: query ? module.lessons.filter((item) => normalize(item.title).includes(query)) : module.lessons }))
    .filter((module) => !query || module.lessons.length);
  const hasMaterials = lesson.materials.length + course.materials.length > 0;

  const select = (next: Lesson) => {
    const owner = course.modules.find((module) => module.lessons.some((item) => item.id === next.id));
    setSelectedId(next.id);
    if (owner) setExpanded((open) => (open.includes(owner.id) ? open : [...open, owner.id]));
    setSidebar(false);
    setError('');
    area.current?.scrollTo(0, 0);
    if (window.matchMedia('(max-width: 900px)').matches) window.scrollTo(0, 0);
  };

  const apply = (next: Progress) => {
    // Se avisa una sola vez, en el momento en que se termina el curso.
    if (next.completed_at && !progress.completed_at) setShowDone(true);
    setProgress(next);
  };

  const complete = async (target: Lesson) => {
    if (progress.completed_lesson_ids.includes(target.id)) return true;
    setSaving(true);
    setError('');
    try {
      apply(await api.post<Progress>(`/academy/lessons/${target.id}/complete`));
      return true;
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : 'No se pudo guardar tu avance.');
      return false;
    } finally {
      setSaving(false);
    }
  };

  const next = async () => {
    if (lesson.type !== 'quiz' && !(await complete(lesson))) return;
    if (lessons[index + 1]) select(lessons[index + 1]);
    else if (progress.completed_at) setShowDone(true);
    else {
      const pending = lessons.find((item) => item.id !== lesson.id && !progress.completed_lesson_ids.includes(item.id));
      if (pending) select(pending);
    }
  };

  const isLast = index === lessons.length - 1;

  return (
    <div className="room">
      {sidebar && <button type="button" className="room-backdrop" aria-label="Cerrar temario" onClick={() => setSidebar(false)} />}
      <aside className={`outline ${sidebar ? 'is-open' : ''}`} aria-label="Temario del curso">
        <div className="outline-head">
          <div><h1><a href={routes.curso(course.slug)}>{course.title}</a></h1><p>{plural(course.modules_count, 'módulo', 'módulos')} · {plural(lessons.length, 'clase', 'clases')} · {duration(course.minutes)}</p></div>
          <button type="button" className="outline-close" aria-label="Cerrar temario" onClick={() => setSidebar(false)}><X size={20} /></button>
        </div>
        <div className="outline-progress">
          <div><span>{progress.completed_lesson_ids.length} de {lessons.length} clases</span><strong>{progress.percent}%</strong></div>
          <div className="bar" role="progressbar" aria-label="Progreso del curso" aria-valuenow={progress.percent} aria-valuemin={0} aria-valuemax={100}><span style={{ width: `${progress.percent}%` }} /></div>
          {progress.completed_at && <button type="button" className="link-button" onClick={() => setShowDone(true)}><Award size={15} /> Curso completado</button>}
        </div>
        <label className="outline-search"><Search size={16} /><input type="search" aria-label="Buscar clases" placeholder="Buscar una clase..." value={search} onChange={(event) => setSearch(event.target.value)} /></label>
        <div className="outline-scroll">
          {!outline.length && <p className="outline-empty">No encontramos clases con ese nombre.</p>}
          {outline.map((module) => {
            const open = !!query || expanded.includes(module.id);
            return (
              <section key={module.id}>
                <button type="button" className="outline-module" aria-expanded={open} onClick={() => setExpanded(open ? expanded.filter((id) => id !== module.id) : [...expanded, module.id])}>
                  <span>{module.title.trim().toLowerCase() !== `módulo ${module.position + 1}` && <small>Módulo {module.position + 1}</small>}{module.title}</span>
                  {open ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
                </button>
                {open && module.lessons.map((item) => {
                  const finished = progress.completed_lesson_ids.includes(item.id);
                  const Icon = LESSON_ICONS[item.type];
                  return (
                    <button type="button" key={item.id} className={`outline-lesson ${item.id === lesson.id ? 'is-selected' : ''}`} aria-current={item.id === lesson.id ? 'step' : undefined} onClick={() => select(item)}>
                      <span className={`outline-check ${finished ? 'is-done' : ''}`} aria-label={finished ? 'Completada' : 'Pendiente'}>{finished ? <Check size={14} strokeWidth={3} /> : <Circle size={21} />}</span>
                      <span>{item.title}<small><Icon size={12} /> {TYPE_LABEL[item.type]} · {item.minutes} min</small></span>
                    </button>
                  );
                })}
              </section>
            );
          })}
        </div>
      </aside>

      <section className="stage" aria-label="Contenido de la clase" ref={area}>
        <button type="button" className="btn btn-ghost outline-open" onClick={() => setSidebar(true)}><Menu size={17} /> Temario · {progress.percent}%</button>
        <article className="lesson" key={lesson.id}>
          {lesson.type === 'video' && <VideoPlayer url={lesson.video_url} poster={lesson.poster_image || course.thumbnail} title={lesson.title} onEnded={() => void complete(lesson)} />}
          <div className="lesson-head">
            <span className="chip chip--module">{moduleLabel(moduleIndex, course.modules[moduleIndex].title)}</span>
            <span className="chip">{TYPE_LABEL[lesson.type]} · {lesson.minutes} min</span>
          </div>
          <h2>{lesson.title}</h2>
          {lesson.type === 'quiz'
            ? <Quiz lesson={lesson} passScore={course.pass_score} done={done} bestScore={progress.scores[lesson.id]} onResult={(result) => apply(result.progress)} />
            : lesson.body && <RichText text={lesson.body} />}
          {error && <p className="feedback is-fail" role="alert">{error}</p>}
          <footer className="lesson-foot">
            <div>
              Clase {index + 1} de {lessons.length}
              {done ? <span className="done-label"><Check size={14} /> Completada</span> : lesson.type !== 'quiz' && <button type="button" className="link-button" disabled={saving} onClick={() => void complete(lesson)}>Marcar como completada</button>}
            </div>
            {(!isLast || lesson.type !== 'quiz' || done) && (
              <button type="button" className="btn btn-gradient" disabled={saving} onClick={() => void next()}>
                {isLast ? 'Finalizar el curso' : 'Siguiente clase'} <ArrowRight size={18} />
              </button>
            )}
          </footer>
        </article>
      </section>

      <aside className="tools" aria-label="Herramientas de aprendizaje">
        {([['transcript', ScrollText, 'Transcripción'], ['notes', NotebookPen, 'Notas'], ['materials', FolderOpen, 'Materiales']] as const).map(([id, Icon, label]) => (
          <button type="button" key={id} className={tool === id ? 'is-active' : ''} aria-pressed={tool === id} onClick={() => setTool(tool === id ? null : id)}><Icon size={24} /><span>{label}</span></button>
        ))}
      </aside>

      {tool && (
        <div className="tool-panel">
          <header>
            <h3>{tool === 'transcript' ? 'Transcripción' : tool === 'notes' ? 'Mis notas' : 'Materiales'}</h3>
            <button type="button" aria-label="Cerrar panel" onClick={() => setTool(null)}><X size={20} /></button>
          </header>
          <div className="tool-body">
            {tool === 'transcript' && (lesson.transcript ? <RichText text={lesson.transcript} /> : <p className="hint">Esta clase no tiene transcripción.</p>)}
            {tool === 'notes' && (
              <>
                <label htmlFor="note">Notas de «{lesson.title}»</label>
                <textarea id="note" placeholder="Escribe aquí tus ideas, preguntas o aprendizajes..." value={notes[lesson.id] ?? ''} onChange={(event) => setNotes({ ...notes, [lesson.id]: event.target.value })} />
                <p className="hint">Se guardan automáticamente solo en este navegador.</p>
              </>
            )}
            {tool === 'materials' && (
              <>
                <MaterialList title="De esta clase" items={lesson.materials} />
                <MaterialList title="Del curso" items={course.materials} />
                {!hasMaterials && <p className="hint">Todavía no hay materiales para esta clase.</p>}
              </>
            )}
          </div>
        </div>
      )}

      {showDone && <CertificateDialog progress={progress} onClose={() => setShowDone(false)} />}
    </div>
  );
}

export function Aula({ slug }: { slug: string }) {
  const { data, error, retry } = useLoad(`learn:${slug}`, () => api.post<{ course: Classroom; progress: Progress }>(`/academy/learn/${encodeURIComponent(slug)}`));
  if (error) {
    return (
      <Failure title="No pudimos abrir la clase" message={error.message} onRetry={error.status === 404 ? undefined : retry}>
        <a className="btn btn-ghost" href={routes.misCursos}>Ir a mis cursos</a>
      </Failure>
    );
  }
  if (!data) return <Loading label="Preparando tu aula…" />;
  return <Room course={data.course} initial={data.progress} />;
}
