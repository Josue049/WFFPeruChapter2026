import type { AcademyApi } from "../../../services/academy";
import { mediaUrl } from "../../../utils/mediaUrl";
import { ACADEMY_CATEGORIES } from "../../../types/academy";
import type { AcademyInstructor, AcademyLimits, CourseLevel } from "../../../types/academy";
import { ImageField } from "../ImageField";
import type { CourseDraft } from "./courseDraft";
import page from "./CoursePageEditor.module.css";
import { UploadField } from "./UploadField";

// Mismo formato que una miniatura de YouTube: 1280 × 720.
const THUMBNAIL_SIZE = { width: 1280, height: 720 };
const THUMBNAIL_ASPECTS = [{ label: "Miniatura 16:9 (1280 × 720)", value: 16 / 9 }];
const MAX_EXTRA_INSTRUCTORS = 10;

interface CoursePageEditorProps {
  api: AcademyApi;
  token: string;
  limits: AcademyLimits | null;
  draft: CourseDraft;
  patch: (changes: Partial<CourseDraft>) => void;
  onBusy: (busy: boolean) => void;
  onEditLessons: () => void;
}

/** Una idea por fila; el borrador las guarda como texto separado por saltos de línea. */
function LineList({ value, onChange, label, addLabel, className }: { value: string; onChange: (value: string) => void; label: string; addLabel: string; className: string }) {
  const items = value.split("\n");
  return (
    <>
      <ul className={className}>
        {items.map((item, index) => (
          <li key={index}>
            <input aria-label={`${label} ${index + 1}`} value={item} placeholder={`Escribe ${label.toLowerCase()}`} onChange={(event) => onChange(items.map((current, position) => (position === index ? event.target.value : current)).join("\n"))} />
            {items.length > 1 && <button type="button" className={page.remove} aria-label={`Quitar ${label.toLowerCase()} ${index + 1}`} onClick={() => onChange(items.filter((_, position) => position !== index).join("\n"))}>×</button>}
          </li>
        ))}
      </ul>
      {items.length < 20 && <button type="button" className={page.add} onClick={() => onChange(`${value}\n`)}>{addLabel}</button>}
    </>
  );
}

/** La página del curso tal como la ve el estudiante, con sus textos e imágenes editables. */
export function CoursePageEditor({ api, token, limits, draft, patch, onBusy, onEditLessons }: CoursePageEditorProps) {
  const lessons = draft.modules.flatMap((module) => module.lessons);
  const minutes = lessons.reduce((sum, lesson) => sum + (Number(lesson.minutes) || 0), 0);
  const people: AcademyInstructor[] = [
    { name: draft.instructor_name, role: draft.instructor_role, bio: draft.instructor_bio, photo: draft.instructor_photo },
    ...draft.co_instructors,
  ];
  const updatePerson = (index: number, changes: Partial<AcademyInstructor>) => {
    if (index === 0) {
      patch(Object.fromEntries(Object.entries(changes).map(([key, value]) => [`instructor_${key}`, value])));
      return;
    }
    patch({ co_instructors: draft.co_instructors.map((item, position) => (position === index - 1 ? { ...item, ...changes } : item)) });
  };

  return (
    <>
      <p className={page.notice}>Así verá el curso el estudiante. Haz clic en cualquier texto para editarlo y pulsa «Guardar curso».</p>

      <div className={page.hero}>
        <div className={page.heroLayout}>
            <span className={page.back}>← Todos los cursos</span>
            <div className={page.release}>
              <label><input type="checkbox" checked={draft.in_progress} onChange={(event) => patch({ in_progress: event.target.checked })} /> Aún faltan clases por subir</label>
              {draft.in_progress && (
                <>
                  <input aria-label="Frecuencia de publicación" list="release-notes" maxLength={160} placeholder="Ej.: Nueva clase cada semana" value={draft.release_note} onChange={(event) => patch({ release_note: event.target.value })} />
                  <datalist id="release-notes"><option value="Nueva clase cada semana" /><option value="Nueva clase cada dos semanas" /><option value="Nueva clase cada mes" /></datalist>
                  <small>Mientras esté marcado, nadie termina el curso ni recibe certificado.</small>
                </>
              )}
            </div>
            <textarea className={page.title} aria-label="Título del curso" rows={1} maxLength={200} placeholder="Título del curso *" value={draft.title} onChange={(event) => patch({ title: event.target.value })} />
            <textarea className={page.summary} aria-label="Resumen" rows={2} maxLength={400} placeholder="Resumen: se muestra aquí y en la tarjeta del catálogo" value={draft.summary} onChange={(event) => patch({ summary: event.target.value })} />
            <small className={page.counter}>{draft.summary.length}/400</small>
            <span className={page.cta} aria-hidden="true">Inscribirme gratis →</span>
        </div>
        <div className={page.stats}>
          <div><strong>{draft.modules.length} {draft.modules.length === 1 ? "módulo" : "módulos"}</strong><small>{lessons.length} {lessons.length === 1 ? "clase" : "clases"}</small></div>
          <div><strong>{draft.in_progress ? "Certificado pendiente" : draft.certificate_enabled ? "Con certificado" : "Sin certificado"}</strong><label><input type="checkbox" disabled={draft.in_progress} checked={draft.certificate_enabled && !draft.in_progress} onChange={(event) => patch({ certificate_enabled: event.target.checked })} /> Entregar certificado</label>{draft.in_progress && <small>Faltan clases por subir</small>}</div>
          <div><label>Nivel <select value={draft.level} onChange={(event) => patch({ level: event.target.value as CourseLevel })}><option>Principiante</option><option>Intermedio</option><option>Avanzado</option></select></label><small>{draft.categories[0] ?? "WFF Academy"}</small></div>
          <div><strong>{minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h ${minutes % 60} min`}</strong><small>Duración total</small></div>
        </div>
      </div>

      <div className={page.columns}>
        <div>
          <section className={page.block}>
            <h2>Qué aprenderás</h2>
            <LineList className={page.outcomes} label="Idea" addLabel="+ Agregar idea" value={draft.outcomes} onChange={(outcomes) => patch({ outcomes })} />
          </section>
          <section className={page.block}>
            <h2>Habilidades que obtendrás</h2>
            <LineList className={page.skills} label="Habilidad" addLabel="+ Agregar habilidad" value={draft.skills} onChange={(skills) => patch({ skills })} />
          </section>
          <section className={page.block}>
            <h2>Sobre este curso</h2>
            <textarea className={page.description} aria-label="Descripción completa" rows={4} maxLength={20000} placeholder={draft.summary || "Descripción completa del curso"} value={draft.description} onChange={(event) => patch({ description: event.target.value })} />
            <UploadField label="Video de presentación (opcional)" value={draft.intro_video_url} accept="video/mp4,video/webm,.mp4,.webm" maxMb={limits?.video_mb} placeholder="Enlace de YouTube o Vimeo, o sube un MP4" upload={api.uploadVideo} onBusy={onBusy} onChange={(intro_video_url) => patch({ intro_video_url })} />
          </section>
          <section className={page.block}>
            <h2>Contenido del curso</h2>
            {draft.modules.map((module, index) => (
              <div className={page.module} key={module.key}>
                <header><span>{index + 1}</span><strong>{module.title || "Módulo sin título"}</strong></header>
                <ul>{module.lessons.map((lesson) => <li key={lesson.key}><span>{lesson.title || "Clase sin título"}</span><small>{lesson.minutes} min</small></li>)}</ul>
              </div>
            ))}
            <button type="button" className={page.add} onClick={onEditLessons}>Editar módulos y clases →</button>
          </section>
        </div>

        <aside>
          <section className={page.block}>
            <h2>Docentes:</h2>
            {people.map((person, index) => (
              <div className={page.person} key={index}>
                <div className={page.identity}>
                  {person.photo
                    ? <img className={page.avatar} src={mediaUrl(person.photo)} alt="" />
                    : <span className={page.avatar} aria-hidden="true">{person.name.trim().split(/\s+/).slice(0, 2).map((word) => word[0]?.toUpperCase()).join("")}</span>}
                  <div>
                    <input className={page.name} aria-label={`Nombre del docente ${index + 1}`} maxLength={160} placeholder="Nombre *" value={person.name} onChange={(event) => updatePerson(index, { name: event.target.value })} />
                    <input className={page.role} aria-label={`Cargo del docente ${index + 1}`} maxLength={160} placeholder="Cargo" value={person.role} onChange={(event) => updatePerson(index, { role: event.target.value })} />
                  </div>
                </div>
                <textarea className={page.bio} aria-label={`Reseña del docente ${index + 1}`} rows={2} maxLength={2000} placeholder="Reseña" value={person.bio} onChange={(event) => updatePerson(index, { bio: event.target.value })} />
                <div className={page.photo}>
                  <ImageField label="Foto (opcional)" value={person.photo} token={token} defaultAspectIndex={4} maxOutputWidth={800} onChange={(photo) => updatePerson(index, { photo })} />
                </div>
                {index > 0 && <button type="button" className={page.add} onClick={() => patch({ co_instructors: draft.co_instructors.filter((_, position) => position !== index - 1) })}>Quitar docente</button>}
              </div>
            ))}
            {draft.co_instructors.length < MAX_EXTRA_INSTRUCTORS && (
              <button type="button" className={page.add} onClick={() => patch({ co_instructors: [...draft.co_instructors, { name: "", role: "", bio: "", photo: "" }] })}>+ Agregar docente</button>
            )}
          </section>
          <section className={page.block}>
            <h2>Ofrecido por</h2>
            <p className={page.fixed}>WFF Perú Chapter. Este bloque y las preguntas frecuentes son iguales en todos los cursos.</p>
          </section>
          {draft.certificate_enabled && !draft.in_progress && (
            <section className={page.block}>
              <h2>Certificación</h2>
              <p className={page.fixed}>Al completar las clases recibes un certificado del WFF Perú con código de verificación. Sus datos se editan en la pestaña «Certificado».</p>
            </section>
          )}
        </aside>
      </div>

      <section className={page.block}>
        <h2>Ajustes del catálogo <small>(no aparecen en la página)</small></h2>
        <div className={page.art}>
              <ImageField label="Miniatura del curso" help="Obligatoria para publicar. Se muestra en el catálogo, no en esta página." value={draft.thumbnail} token={token} aspects={THUMBNAIL_ASPECTS} exactSize={THUMBNAIL_SIZE} onChange={(thumbnail) => patch({ thumbnail })} />
        </div>
        <fieldset className={page.categories}>
          <legend>Áreas temáticas</legend>
          {ACADEMY_CATEGORIES.map((category) => (
            <label key={category}>
              <input type="checkbox" checked={draft.categories.includes(category)} onChange={(event) => patch({ categories: event.target.checked ? [...draft.categories, category] : draft.categories.filter((item) => item !== category) })} />
              {category}
            </label>
          ))}
        </fieldset>
        <div className={page.settings}>
          <label>Orden en el catálogo <input type="number" min={0} max={10000} value={draft.position} onChange={(event) => patch({ position: Math.min(10000, Math.max(0, Math.round(Number(event.target.value)) || 0)) })} /></label>
          <label><input type="checkbox" checked={draft.featured} onChange={(event) => patch({ featured: event.target.checked })} /> Curso destacado</label>
        </div>
      </section>
    </>
  );
}
