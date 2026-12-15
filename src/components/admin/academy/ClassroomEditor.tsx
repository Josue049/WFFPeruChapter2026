import { useMemo, useRef } from "react";
import type { AcademyApi } from "../../../services/academy";
import type { AcademyLimits, LessonType } from "../../../types/academy";
import { confirmAction } from "../../../utils/confirmAction";
import { mediaUrl } from "../../../utils/mediaUrl";
import { ImageField } from "../ImageField";
import room from "./ClassroomEditor.module.css";
import { move, newLesson, newModule } from "./courseDraft";
import type { CourseDraft, LessonDraft, ModuleDraft } from "./courseDraft";
import { LESSON_TYPES, QuizEditor } from "./LessonEditor";
import { MaterialsEditor } from "./MaterialsEditor";
import { UploadField } from "./UploadField";

interface ClassroomEditorProps {
  api: AcademyApi;
  token: string;
  limits: AcademyLimits | null;
  draft: CourseDraft;
  selected: string | null;
  onSelect: (key: string) => void;
  onBusy: (busy: boolean) => void;
  onPassScore: (value: number) => void;
  onModules: (change: (modules: ModuleDraft[]) => ModuleDraft[]) => void;
  onLesson: (moduleKey: string, lessonKey: string, change: (lesson: LessonDraft) => LessonDraft) => void;
  onMoveToModule: (from: string, lessonKey: string, to: string) => void;
  onRemoveLesson: (moduleKey: string, lesson: LessonDraft) => void;
}

/** Los mismos enlaces que la Academy sabe incrustar; null si es un archivo u otra cosa. */
function embedUrl(value: string): string | null {
  const youtube = /(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/))([\w-]{6,20})/.exec(value)?.[1];
  if (youtube) return `https://www.youtube-nocookie.com/embed/${youtube}?rel=0`;
  const vimeo = /vimeo\.com\/(?:video\/)?(\d+)/.exec(value)?.[1];
  return vimeo ? `https://player.vimeo.com/video/${vimeo}` : null;
}

function Player({ url, poster, label, videoRef }: { url: string; poster?: string; label: string; videoRef?: React.Ref<HTMLVideoElement> }) {
  if (!url) return <div className={room.empty}>{label}: aún sin video</div>;
  const embed = embedUrl(url);
  if (embed) return <iframe className={room.player} src={embed} title={label} allowFullScreen />;
  return <video ref={videoRef} className={room.player} controls preload="metadata" src={mediaUrl(url)} poster={poster ? mediaUrl(poster) : undefined} aria-label={label} />;
}

/** Fragmentos del WEBVTT editables uno a uno; el texto completo sigue disponible debajo. */
function Transcript({ value, onChange, onSeek }: { value: string; onChange: (value: string) => void; onSeek: (seconds: number) => void }) {
  const blocks = useMemo(() => value.replace(/\r/g, "").split(/\n\n+/), [value]);
  const cues = blocks.flatMap((block, index) => {
    const lines = block.split("\n");
    const time = lines.findIndex((line) => line.includes(" --> "));
    if (time < 0) return [];
    const start = lines[time].split(" --> ")[0];
    return [{ index, start, head: lines.slice(0, time + 1), text: lines.slice(time + 1).join("\n") }];
  });
  const edit = (cue: (typeof cues)[number], text: string) =>
    onChange(blocks.map((block, index) => (index === cue.index ? [...cue.head, text.replace(/\n{2,}/g, "\n")].join("\n") : block)).join("\n\n"));

  return (
    <section className={room.transcript}>
      <h3>Transcripción</h3>
      <div className={room.cues}>
        {cues.map((cue) => (
          <div key={cue.index}>
            <button type="button" onClick={() => onSeek(cue.start.split(":").reduce((total, part) => total * 60 + Number(part), 0))}>{cue.start.slice(0, 8)} ↗</button>
            <textarea aria-label={`Texto en ${cue.start}`} rows={2} value={cue.text} onChange={(event) => edit(cue, event.target.value)} />
          </div>
        ))}
        {!cues.length && <p>Sin fragmentos. Pega un WEBVTT abajo.</p>}
      </div>
      <details>
        <summary>Editar el texto completo (WEBVTT)</summary>
        <textarea rows={8} maxLength={300000} value={value} placeholder="WEBVTT y segmentos con tiempo de inicio y final" onChange={(event) => onChange(event.target.value)} />
      </details>
    </section>
  );
}

/** Las clases del curso con la forma del aula del estudiante: temario a la izquierda y la clase al centro. */
export function ClassroomEditor({ api, token, limits, draft, selected, onSelect, onBusy, onPassScore, onModules, onLesson, onMoveToModule, onRemoveLesson }: ClassroomEditorProps) {
  const player = useRef<HTMLVideoElement>(null);
  const all = draft.modules.flatMap((module) => module.lessons.map((lesson) => ({ module, lesson })));
  const current = all.find((item) => item.lesson.key === selected) ?? all[0];
  const position = current ? all.indexOf(current) : -1;

  const patch = (changes: Partial<LessonDraft>) => current && onLesson(current.module.key, current.lesson.key, (lesson) => ({ ...lesson, ...changes }));
  const patchModule = (key: string, change: (module: ModuleDraft) => ModuleDraft) =>
    onModules((modules) => modules.map((module) => (module.key === key ? change(module) : module)));

  const removeModule = async (module: ModuleDraft) => {
    if (module.lessons.length && !await confirmAction(`¿Quitar «${module.title}» y sus ${module.lessons.length} clases? El cambio se aplica al guardar.`, "Quitar módulo")) return;
    onModules((modules) => modules.filter((item) => item.key !== module.key));
  };

  const lesson = current?.lesson;
  const moduleNumber = current ? draft.modules.indexOf(current.module) + 1 : 0;

  return (
    <div className={room.room}>
      <aside className={room.outline} aria-label="Temario del curso">
        <header>
          <strong>{draft.title || "Curso nuevo"}</strong>
          <small>{draft.modules.length} módulos · {all.length} bloques</small>
        </header>
        {draft.modules.map((module, moduleIndex) => (
          <div className={room.module} key={module.key}>
            <div className={room.moduleHead}>
              <span>Módulo {moduleIndex + 1}</span>
              <button type="button" aria-label="Subir módulo" disabled={moduleIndex === 0} onClick={() => onModules((modules) => move(modules, moduleIndex, -1))}>↑</button>
              <button type="button" aria-label="Bajar módulo" disabled={moduleIndex === draft.modules.length - 1} onClick={() => onModules((modules) => move(modules, moduleIndex, 1))}>↓</button>
              <button type="button" aria-label="Quitar módulo" onClick={() => void removeModule(module)}>×</button>
            </div>
            <textarea aria-label={`Título del módulo ${moduleIndex + 1}`} rows={1} maxLength={200} value={module.title} onChange={(event) => { const title = event.target.value.replace(/\n/g, " "); patchModule(module.key, (item) => ({ ...item, title })); }} />
            {module.lessons.map((item, index) => (
              <div className={`${room.item} ${item.key === lesson?.key ? room.selected : ""}`} key={item.key}>
                <button type="button" aria-current={item.key === lesson?.key ? "step" : undefined} onClick={() => onSelect(item.key)}>
                  {item.title || "Clase sin título"}
                  <small>{LESSON_TYPES[item.type]} · {item.minutes} min</small>
                </button>
                <span>
                  <button type="button" aria-label="Subir clase" disabled={index === 0} onClick={() => patchModule(module.key, (value) => ({ ...value, lessons: move(value.lessons, index, -1) }))}>↑</button>
                  <button type="button" aria-label="Bajar clase" disabled={index === module.lessons.length - 1} onClick={() => patchModule(module.key, (value) => ({ ...value, lessons: move(value.lessons, index, 1) }))}>↓</button>
                  <button type="button" aria-label="Quitar clase" onClick={() => onRemoveLesson(module.key, item)}>×</button>
                </span>
              </div>
            ))}
            <div className={room.adds}>
              {(Object.keys(LESSON_TYPES) as LessonType[]).map((type) => (
                <button key={type} type="button" onClick={() => {
                  const created = newLesson(type);
                  patchModule(module.key, (value) => ({ ...value, lessons: [...value.lessons, created] }));
                  onSelect(created.key);
                }}>+ {LESSON_TYPES[type]}</button>
              ))}
            </div>
          </div>
        ))}
        <button type="button" className={room.addModule} onClick={() => onModules((modules) => [...modules, newModule(modules.length)])}>+ Agregar módulo</button>
        <label className={room.passScore}>Nota mínima en evaluaciones (%)
          <input type="number" min={1} max={100} value={draft.pass_score} onChange={(event) => onPassScore(Math.min(100, Math.max(1, Math.round(Number(event.target.value)) || 1)))} />
        </label>
      </aside>

      {!current || !lesson ? (
        <article className={room.lesson}><p>Agrega una clase desde el temario para empezar a editarla.</p></article>
      ) : (
        <article className={room.lesson} key={lesson.key}>
          <div className={room.chips}>
            <span className={room.chipModule}>Módulo {moduleNumber}</span>
            <label>Tipo
              <select value={lesson.type} onChange={(event) => {
                const type = event.target.value as LessonType;
                onLesson(current.module.key, lesson.key, (item) => ({ ...item, type, quiz: type === "quiz" && !item.quiz.length ? newLesson("quiz").quiz : item.quiz }));
              }}>
                {Object.entries(LESSON_TYPES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </label>
            <label><input type="number" aria-label="Minutos" min={1} max={600} value={lesson.minutes} onChange={(event) => patch({ minutes: Math.min(600, Math.max(1, Math.round(Number(event.target.value)) || 1)) })} /> min</label>
            {draft.modules.length > 1 && (
              <select aria-label="Mover a otro módulo" value={current.module.key} onChange={(event) => onMoveToModule(current.module.key, lesson.key, event.target.value)}>
                {draft.modules.map((item, index) => <option key={item.key} value={item.key}>En el módulo {index + 1}</option>)}
              </select>
            )}
          </div>
          <textarea className={room.title} aria-label="Título de la clase" rows={1} maxLength={200} placeholder="Título de la clase *" value={lesson.title} onChange={(event) => patch({ title: event.target.value.replace(/\n/g, " ") })} />
          {lesson.type !== "quiz" && (
            <div className={room.teacher}>
              <input aria-label="Docente de esta clase" maxLength={160} placeholder="Docente de esta clase" value={lesson.instructor_name ?? ""} onChange={(event) => patch({ instructor_name: event.target.value })} />
              <input aria-label="Cargo o afiliación" maxLength={160} placeholder="Cargo o afiliación" value={lesson.instructor_role ?? ""} onChange={(event) => patch({ instructor_role: event.target.value })} />
            </div>
          )}
          <textarea className={room.body} aria-label="Texto de la clase" rows={lesson.type === "reading" ? 10 : 2} maxLength={60000} value={lesson.body}
            placeholder={lesson.type === "reading" ? "Contenido de la lectura" : lesson.type === "quiz" ? "Indicaciones (opcional)" : "Descripción (opcional)"}
            onChange={(event) => patch({ body: event.target.value })} />
          <small className={room.help}>Línea en blanco = párrafo nuevo · «## » subtítulo · «- » lista.</small>

          {lesson.type === "video" && (
            <>
              <div className={room.videos}>
                <div>
                  <Player videoRef={player} url={lesson.video_url} poster={lesson.secondary_video_url ? undefined : lesson.poster_image || draft.thumbnail} label="Video de la clase" />
                  <UploadField label="Video de la clase" value={lesson.video_url} accept="video/mp4,video/webm,.mp4,.webm" maxMb={limits?.video_mb} placeholder="Enlace de YouTube o Vimeo, o sube un MP4" upload={api.uploadVideo} onBusy={onBusy} onChange={(video_url) => patch({ video_url })} />
                </div>
                <div>
                  <Player url={lesson.secondary_video_url ?? ""} label="Segundo video" />
                  <UploadField label="Segundo video sincronizado (cámara)" value={lesson.secondary_video_url ?? ""} accept="video/mp4,video/webm,.mp4,.webm" maxMb={limits?.video_mb} placeholder="URL de un MP4 o WebM" upload={api.uploadVideo} onBusy={onBusy} onChange={(secondary_video_url) => patch({ secondary_video_url })} />
                  <Transcript value={lesson.transcript} onChange={(transcript) => patch({ transcript })} onSeek={(seconds) => { if (player.current) player.current.currentTime = seconds; }} />
                </div>
              </div>
              <ImageField label="Imagen de portada del video (opcional)" value={lesson.poster_image} token={token} onChange={(poster_image) => patch({ poster_image })} />
            </>
          )}

          {lesson.type === "quiz" && <QuizEditor token={token} questions={lesson.quiz} image={lesson.poster_image || draft.thumbnail} onChange={(quiz) => patch({ quiz })} />}

          <section className={room.materials}>
            <h3>Materiales de esta clase</h3>
            <MaterialsEditor api={api} limits={limits} value={lesson.materials} onBusy={onBusy}
              onChange={(change) => onLesson(current.module.key, lesson.key, (item) => ({ ...item, materials: change(item.materials) }))} />
          </section>

          <footer className={room.foot}>
            <span>Bloque {position + 1} de {all.length}</span>
            {lesson.type === "video" && <label><input type="checkbox" checked={lesson.requires_video_completion ?? false} onChange={(event) => patch({ requires_video_completion: event.target.checked })} /> Completar solo al terminar el video</label>}
            <button type="button" disabled={position >= all.length - 1} onClick={() => onSelect(all[position + 1].lesson.key)}>Continuar al siguiente bloque →</button>
          </footer>
        </article>
      )}
    </div>
  );
}
