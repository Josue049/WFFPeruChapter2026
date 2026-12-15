import { SyncedLesson } from '../components/SyncedLesson';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight, Award, Check, ChevronDown, ChevronRight, Circle, Download, FileText,
  FolderOpen, ListChecks, Menu, NotebookPen, Search, Target, Timer, X,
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

type Tool = 'notes' | 'materials';
const TYPE_LABEL = { video: 'Video', reading: 'Lectura', quiz: 'Evaluación' } as const;

/** Evita «Módulo 1: Módulo 1» cuando el módulo conserva su nombre por defecto. */
const moduleLabel = (index: number, title: string) => {
  const number = `Módulo ${index + 1}`;
  return title.trim().toLowerCase() === number.toLowerCase() ? number : `${number}: ${title}`;
};

function readNotes(key: string): Record<string, string> {
  try { return JSON.parse(localStorage.getItem(key) ?? '{}') as Record<string, string>; } catch { return {}; }
}

function Quiz({ lesson, image, passScore, done, bestScore, onResult }: { lesson: Lesson; image: string; passScore: number; done: boolean; bestScore?: number; onResult: (result: QuizResult) => void }) {
  const total = lesson.quiz.length;
  const secondsOf = (index: number) => lesson.quiz[index]?.seconds ?? 30;
  const totalSeconds = lesson.quiz.reduce((sum, _, index) => sum + secondsOf(index), 0);
  // -1 = sin responder: el servidor la cuenta como incorrecta.
  const [answers, setAnswers] = useState<number[]>(() => lesson.quiz.map(() => -1));
  const [step, setStep] = useState(0);
  const [deadline, setDeadline] = useState<number | null>(null);
  const [now, setNow] = useState(0);
  const [result, setResult] = useState<QuizResult | null>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  const show = (index: number) => {
    const time = Date.now();
    setStep(index);
    setNow(time);
    setDeadline(time + secondsOf(index) * 1000);
  };

  const start = () => {
    setAnswers(lesson.quiz.map(() => -1));
    setResult(null);
    setError('');
    show(0);
  };

  const submit = async () => {
    setDeadline(null);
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

  const advance = () => (step < total - 1 ? show(step + 1) : void submit());

  useEffect(() => {
    if (deadline === null) return;
    const timer = window.setTimeout(() => {
      const time = Date.now();
      if (time >= deadline) advance();
      else setNow(time);
    }, 200);
    return () => window.clearTimeout(timer);
  });

  const question = lesson.quiz[step];
  const left = deadline === null ? 0 : Math.max(0, Math.ceil((deadline - now) / 1000));
  const titleId = `q-${lesson.id}-${step}`;
  const idle = deadline === null && !result && !sending && !error;

  return (
    <div className="quiz">
      {!idle && <p className="quiz-info">Necesitas al menos {passScore}% para aprobar.{done && bestScore !== undefined && <strong> Ya la aprobaste con {bestScore}%.</strong>}</p>}
      {lesson.body && <RichText text={lesson.body} />}

      {idle && (
        <div className="quiz-intro">
          <div className="quiz-intro-head">
            <span className="quiz-intro-shapes" aria-hidden="true"><i /><i /><i /><i /></span>
            <h3>{done ? '¡Ya la aprobaste!' : '¿Listo para el reto?'}</h3>
            <p>{done && bestScore !== undefined ? `Tu mejor resultado es ${bestScore}%. Puedes rendirla otra vez.` : 'Demuestra lo que aprendiste en este módulo.'}</p>
          </div>
          <ul className="quiz-intro-facts">
            <li><ListChecks size={22} /><strong>{total}</strong><small>{total === 1 ? 'pregunta' : 'preguntas'}</small></li>
            <li><Timer size={22} /><strong>{totalSeconds} s</strong><small>en total</small></li>
            <li><Target size={22} /><strong>{passScore}%</strong><small>para aprobar</small></li>
          </ul>
          <p className="quiz-intro-rule">Cada pregunta tiene su propio tiempo. Cuando se agota, pasas a la siguiente y no puedes volver.</p>
          <button type="button" className="btn btn-gradient btn-lg" onClick={start}>Comenzar <ArrowRight size={18} /></button>
        </div>
      )}

      {deadline !== null && (
        <>
          <div className="quiz-board">
            <div className="quiz-progress">
              <span>Pregunta {step + 1} de {total}</span>
              <progress max={total} value={step + 1} />
            </div>
            <h3 className="quiz-question" id={titleId}>{question.question}</h3>
            <div className="quiz-stage">
              <p className={`quiz-counter ${left <= 5 ? 'is-ending' : ''}`} role="timer" aria-label={`${left} segundos restantes`}><strong>{left}</strong></p>
              {question.image || image ? <img src={mediaUrl(question.image || image)} alt="" /> : <span />}
              <p className="quiz-total"><strong>{step + 1}/{total}</strong><small>preguntas</small></p>
            </div>
            <div className="quiz-options" role="radiogroup" aria-labelledby={titleId} key={step}>
              {question.options.map((option, optionIndex) => (
                <label key={optionIndex} className={answers[step] < 0 ? '' : answers[step] === optionIndex ? 'is-chosen' : 'is-dimmed'}>
                  <input
                    type="radio"
                    name={titleId}
                    checked={answers[step] === optionIndex}
                    onChange={() => setAnswers(answers.map((value, position) => (position === step ? optionIndex : value)))}
                  />
                  <span className="quiz-shape" aria-hidden="true" />
                  <span>{option}</span>
                  {answers[step] === optionIndex && <Check className="quiz-check" size={22} />}
                </label>
              ))}
            </div>
          </div>
          <div className="quiz-nav">
            <button type="button" className="btn btn-gradient" disabled={answers[step] < 0} onClick={advance}>
              {step < total - 1 ? 'Siguiente pregunta' : 'Enviar respuestas'} <ArrowRight size={16} />
            </button>
          </div>
        </>
      )}

      {sending && <p className="quiz-info" role="status">Revisando…</p>}
      {result && (
        <>
          <div className={`quiz-board quiz-panel quiz-score ${result.passed ? 'is-ok' : 'is-fail'}`} role="status">
            <strong>{result.score}%</strong>
            <p>{result.passed ? '¡Aprobaste!' : `Aún no alcanzas el ${result.required}% necesario. Vuelve a rendir la evaluación completa.`}</p>
          </div>
          <div className="quiz-nav"><button type="button" className="btn btn-ghost" onClick={() => setResult(null)}>Intentar de nuevo</button></div>
        </>
      )}
      {error && (
        <>
          <p className="feedback is-fail" role="alert">{error}</p>
          <div className="quiz-nav"><button type="button" className="btn btn-gradient" onClick={() => void submit()}>Reintentar envío</button></div>
        </>
      )}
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
    const player = area.current?.querySelector('video[controls]');
    if (player) remember(player);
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

  const complete = async (target: Lesson, ended = false) => {
    if (progress.completed_lesson_ids.includes(target.id)) return true;
    setSaving(true);
    setError('');
    try {
      apply(await api.post<Progress>(`/academy/lessons/${target.id}/complete${ended ? "?video_ended=true" : ""}`));
      return true;
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : 'No se pudo guardar tu avance.');
      return false;
    } finally {
      setSaving(false);
    }
  };

  const playbackKey = `wff-playback:${student?.id}:${lesson.id}:${lesson.video_url}`;
  const playback = () => {
    try {
      const saved = JSON.parse(localStorage.getItem(playbackKey) || '{}');
      return { position: Number(saved.position) || 0, watched: Number(saved.watched) || 0 };
    } catch { return { position: 0, watched: 0 }; }
  };
  const remember = (target: EventTarget) => {
    if (!(target instanceof HTMLVideoElement) || !target.controls || !target.dataset.restored) return 0;
    let { watched } = playback();
    for (let i = 0; i < target.played.length; i++) {
      if (target.played.start(i) > watched + 0.5) break;
      watched = Math.max(watched, target.played.end(i));
    }
    const position = target.ended ? 0 : target.currentTime;
    try { localStorage.setItem(playbackKey, JSON.stringify({ position, watched })); } catch { /* almacenamiento desactivado */ }
    return watched;
  };
  const restore = (target: EventTarget) => {
    if (!(target instanceof HTMLVideoElement) || !target.controls || target.dataset.restored) return;
    const { position } = playback();
    target.dataset.restored = 'true';
    if (position > 0 && position < target.duration) target.currentTime = position;
  };
  const finishVideo = (video: HTMLVideoElement) => {
    const watched = remember(video);
    if (!done && lesson.requires_video_completion && watched < video.duration - 0.5) {
      setError('Quedan fragmentos sin ver. Retoma el video desde el primer tramo pendiente.');
      video.currentTime = watched;
      return;
    }
    void complete(lesson, true);
  };

  const next = async () => {
    if (!done && lesson.type !== 'quiz' && !(await complete(lesson))) return;
    if (lessons[index + 1]) select(lessons[index + 1]);
    else if (course.in_progress) return;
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
          <div><h1><a href={routes.curso(course.slug)}>{course.title}</a></h1><p>{plural(course.modules_count, 'módulo', 'módulos')} · {plural(lessons.length, 'bloque', 'bloques')} · {duration(course.minutes)}</p></div>
          <button type="button" className="outline-close" aria-label="Cerrar temario" onClick={() => setSidebar(false)}><X size={20} /></button>
        </div>
        <div className="outline-progress">
          <div><span>{progress.completed_lesson_ids.length} de {lessons.length} bloques</span><strong>{progress.percent}%</strong></div>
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
                  const selected = item.id === lesson.id;
                  return (
                    <button type="button" key={item.id} className={selected ? 'outline-lesson is-selected' : 'outline-lesson'} aria-current={selected ? 'step' : undefined} onClick={() => select(item)}>
                      <span className={finished ? 'outline-check is-done' : 'outline-check'} aria-label={finished ? 'Completada' : 'Pendiente'}>{finished ? <Check size={14} /> : <Circle size={21} />}</span>
                      <span>{item.title === module.title ? TYPE_LABEL[item.type] : item.title}<small><Icon size={12} /> {item.type === 'quiz' ? plural(item.quiz.length, 'pregunta', 'preguntas') : item.minutes + ' min'}</small></span>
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
        <article className="lesson" key={lesson.id}
          onLoadedMetadataCapture={event => restore(event.target)}
          onTimeUpdateCapture={event => remember(event.target)}
          onSeekedCapture={event => remember(event.target)}
          onPauseCapture={event => remember(event.target)}>
          <div className="lesson-head">
            <span className="chip chip--module">{moduleLabel(moduleIndex, course.modules[moduleIndex].title === lesson.title ? '' : course.modules[moduleIndex].title).replace(/: $/, '')}</span>
            <span className="chip">{TYPE_LABEL[lesson.type]} · {lesson.minutes} min</span>
          </div>
          <h2>{lesson.title}</h2>
          {lesson.instructor_name && !lesson.secondary_video_url && <p className="hint">{[lesson.instructor_name, lesson.instructor_role].filter(Boolean).join(' · ')}</p>}
          {lesson.type !== 'quiz' && lesson.body && <RichText text={lesson.body} />}
          {lesson.type === 'video' && (lesson.secondary_video_url
            ? <SyncedLesson lesson={lesson} onEnded={finishVideo} />
            : <VideoPlayer url={lesson.video_url} poster={lesson.poster_image || course.thumbnail} title={lesson.title} onEnded={finishVideo} />)}
          {lesson.type === 'quiz' && <Quiz lesson={lesson} image={lesson.poster_image || course.thumbnail} passScore={course.pass_score} done={done} bestScore={progress.scores[lesson.id]} onResult={result => apply(result.progress)} />}
          {error && <p className="feedback is-fail" role="alert">{error}</p>}
          {isLast && course.in_progress && <p className="hint">Este curso sigue en publicación. {course.release_note || 'Pronto habrá más clases.'}</p>}
          <footer className="lesson-foot">
            <div>
              Bloque {index + 1} de {lessons.length}
              {done ? <span className="done-label"><Check size={14} /> Completada</span> : lesson.type === 'video' && lesson.requires_video_completion && <span className="hint">Mira el video hasta el final para continuar.</span>}
            </div>
            {(
              <button type="button" className="btn btn-gradient" disabled={saving || (isLast && course.in_progress && (done || lesson.type === 'quiz')) || (!done && (lesson.type === 'quiz' || (lesson.type === 'video' && lesson.requires_video_completion)))} onClick={() => void next()}>
                {!isLast ? 'Continuar al siguiente bloque' : !course.in_progress ? 'Finalizar el curso' : done ? 'Más clases próximamente' : 'Guardar avance'} <ArrowRight size={18} />
              </button>
            )}
          </footer>
        </article>
      </section>

      <aside className="tools" aria-label="Herramientas de aprendizaje">
        {([['notes', NotebookPen, 'Notas'], ['materials', FolderOpen, 'Materiales']] as const).map(([id, Icon, label]) => (
          <button type="button" key={id} className={tool === id ? 'is-active' : ''} aria-pressed={tool === id} onClick={() => setTool(tool === id ? null : id)}><Icon size={24} /><span>{label}</span></button>
        ))}
      </aside>

      {tool && (
        <div className="tool-panel">
          <header>
            <h3>{tool === 'notes' ? 'Mis notas' : 'Materiales'}</h3>
            <button type="button" aria-label="Cerrar panel" onClick={() => setTool(null)}><X size={20} /></button>
          </header>
          <div className="tool-body">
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
