import { confirmAction } from "../../../utils/confirmAction";
import { useCallback, useEffect, useState } from "react";
import { ACADEMY_URL } from "../../../config/api";
import type { AcademyApi } from "../../../services/academy";
import { certificatesApi } from "../../../services/certificates";
import { ACADEMY_CATEGORIES } from "../../../types/academy";
import type { AcademyCourse, AcademyLimits, CourseLevel } from "../../../types/academy";
import type { CertificateType, CertificateTypeOption } from "../../../types/certificates";
import forms from "../AdminForms.module.css";
import { ImageField } from "../ImageField";
import styles from "./Academy.module.css";
import { emptyCourse, findProblem, move, newLesson, newModule, toDraft, toInput } from "./courseDraft";
import type { CourseDraft, LessonDraft, ModuleDraft } from "./courseDraft";
import { LESSON_TYPES, LessonEditor } from "./LessonEditor";
import { MaterialsEditor } from "./MaterialsEditor";
import { UploadField } from "./UploadField";

type Tab = "info" | "lessons" | "materials" | "certificate";

const THUMBNAIL_ASPECTS = [
  { label: "Miniatura 16:10 (recomendado)", value: 16 / 10 },
  { label: "Horizontal 16:9", value: 16 / 9 },
  { label: "Original", value: null },
];

interface CourseEditorProps {
  api: AcademyApi;
  token: string;
  course: AcademyCourse | null;
  onClose: () => void;
  onSaved: () => void;
}

export function CourseEditor({ api, token, course, onClose, onSaved }: CourseEditorProps) {
  const [saved, setSaved] = useState(course);
  const [draft, setDraft] = useState<CourseDraft>(() => (course ? toDraft(course) : emptyCourse()));
  const [dirty, setDirty] = useState(false);
  const [tab, setTab] = useState<Tab>("info");
  const [open, setOpen] = useState<string | null>(null);
  const [limits, setLimits] = useState<AcademyLimits | null>(null);
  const [types, setTypes] = useState<CertificateTypeOption[]>([]);
  const [uploads, setUploads] = useState(0);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);
  const [preview, setPreview] = useState("");
  const [previewing, setPreviewing] = useState(false);

  useEffect(() => {
    api.limits().then(setLimits).catch(() => undefined);
  }, [api]);

  // Los tipos vienen del generador de certificados; requieren su permiso, así que hay un respaldo.
  useEffect(() => {
    certificatesApi(token)
      .options()
      .then((options) => setTypes(options.types))
      .catch(() => undefined);
  }, [token]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  const update = useCallback((change: (current: CourseDraft) => CourseDraft) => {
    setDraft(change);
    setDirty(true);
    setMessage(null);
  }, []);
  const patch = (changes: Partial<CourseDraft>) => update((current) => ({ ...current, ...changes }));
  const onBusy = useCallback((busy: boolean) => setUploads((count) => Math.max(0, count + (busy ? 1 : -1))), []);

  const patchModules = (change: (modules: ModuleDraft[]) => ModuleDraft[]) =>
    update((current) => ({ ...current, modules: change(current.modules) }));
  const patchModule = (key: string, change: (module: ModuleDraft) => ModuleDraft) =>
    patchModules((modules) => modules.map((module) => (module.key === key ? change(module) : module)));
  const patchLesson = (moduleKey: string, lessonKey: string, change: (lesson: LessonDraft) => LessonDraft) =>
    patchModule(moduleKey, (module) => ({ ...module, lessons: module.lessons.map((lesson) => (lesson.key === lessonKey ? change(lesson) : lesson)) }));

  const moveToModule = (from: string, lessonKey: string, to: string) =>
    patchModules((modules) => {
      const lesson = modules.find((module) => module.key === from)?.lessons.find((item) => item.key === lessonKey);
      if (!lesson) return modules;
      return modules.map((module) => {
        if (module.key === from) return { ...module, lessons: module.lessons.filter((item) => item.key !== lessonKey) };
        if (module.key === to) return { ...module, lessons: [...module.lessons, lesson] };
        return module;
      });
    });

  const removeLesson = async (moduleKey: string, lesson: LessonDraft) => {
    const warning = lesson.id && saved?.students_count ? " Se perderá el avance registrado en ella." : "";
    if (!await confirmAction(`¿Quitar la clase «${lesson.title || "sin título"}»?${warning} El cambio se aplica al guardar.`, "Quitar clase")) return;
    patchModule(moduleKey, (module) => ({ ...module, lessons: module.lessons.filter((item) => item.key !== lesson.key) }));
  };

  const save = async () => {
    const problem = findProblem(draft);
    if (problem) {
      setMessage({ text: problem, error: true });
      return;
    }
    setSaving(true);
    setMessage(null);
    try {
      const result = saved ? await api.update(saved.id, toInput(draft)) : await api.create(toInput(draft));
      const openLesson = draft.modules.flatMap((module) => module.lessons).findIndex((lesson) => lesson.key === open);
      const next = toDraft(result);
      setSaved(result);
      setDraft(next);
      setOpen(next.modules.flatMap((module) => module.lessons)[openLesson]?.key ?? null);
      setDirty(false);
      setMessage({ text: result.published ? "Curso guardado y publicado." : "Borrador guardado. Aún no es visible en la Academy.", error: false });
      onSaved();
    } catch (reason) {
      setMessage({ text: reason instanceof Error ? reason.message : "No se pudo guardar", error: true });
    } finally {
      setSaving(false);
    }
  };

  const showPreview = async () => {
    const problem = findProblem(draft);
    if (draft.title.trim().length < 3 && problem) {
      setMessage({ text: problem, error: true });
      return;
    }
    setPreviewing(true);
    setMessage(null);
    try {
      // La vista previa solo depende de los datos generales y del certificado.
      const image = await api.certificatePreview({ ...toInput(draft), published: false, modules: [], materials: [] });
      setPreview(URL.createObjectURL(image));
    } catch (reason) {
      setMessage({ text: reason instanceof Error ? reason.message : "No se pudo generar la vista previa", error: true });
    } finally {
      setPreviewing(false);
    }
  };

  const close = async () => {
    if (uploads && !await confirmAction("Hay un archivo subiendo. ¿Salir de todos modos?", "Salir")) return;
    if (dirty && !await confirmAction("Hay cambios sin guardar. ¿Descartarlos?", "Descartar cambios")) return;
    onClose();
  };

  const lessonCount = draft.modules.reduce((sum, module) => sum + module.lessons.length, 0);
  const tabs: [Tab, string][] = [
    ["info", "Información"],
    ["lessons", `Clases (${lessonCount})`],
    ["materials", `Materiales (${draft.materials.length})`],
    ["certificate", "Certificado"],
  ];

  return (
    <div className={styles.editor}>
      <div className={styles.toolbar}>
        <button type="button" className={forms.secondaryButton} onClick={close}>← Cursos</button>
        <div className={styles.toolbarTitle}>
          <strong>{draft.title || "Curso nuevo"}</strong>
          <span>{dirty ? "Cambios sin guardar" : saved ? `${saved.students_count} inscritos · ${saved.certificates_count} certificados` : "Sin guardar"}</span>
        </div>
        <label className={styles.switch}><input type="checkbox" checked={draft.published} onChange={(event) => patch({ published: event.target.checked })} /> Publicado</label>
        {saved?.published && <a className={forms.secondaryButton} href={`${ACADEMY_URL}/#/curso/${saved.slug}`} target="_blank" rel="noreferrer">Ver ↗</a>}
        <button type="button" className={forms.primaryButton} disabled={saving || uploads > 0} onClick={() => void save()}>
          {saving ? "Guardando…" : uploads ? "Esperando subida…" : "Guardar curso"}
        </button>
      </div>

      {message && <p className={message.error ? styles.errorBox : styles.successBox} role={message.error ? "alert" : "status"}>{message.text}</p>}

      <div className={forms.managerTabs} role="tablist" aria-label="Partes del curso">
        {tabs.map(([value, label]) => (
          <button key={value} type="button" role="tab" aria-selected={tab === value} className={tab === value ? forms.managerTabActive : ""} onClick={() => setTab(value)}>{label}</button>
        ))}
      </div>

      {/* Las pestañas se ocultan sin desmontarse: una subida en curso no se pierde al cambiar. */}
      <section className={styles.panel} hidden={tab !== "info"}>
        <div className={forms.field}><label>Título del curso *<input value={draft.title} maxLength={200} onChange={(event) => patch({ title: event.target.value })} /></label></div>
        <div className={forms.field}>
          <label>Resumen<textarea rows={2} value={draft.summary} maxLength={400} onChange={(event) => patch({ summary: event.target.value })} /></label>
          <small>Se muestra en la tarjeta y en la cabecera del curso. {draft.summary.length}/400</small>
        </div>
        <ImageField label="Miniatura del curso" help="Es la imagen que aparece en el catálogo. Obligatoria para publicar." value={draft.thumbnail} token={token} aspects={THUMBNAIL_ASPECTS} maxOutputWidth={1600} onChange={(thumbnail) => patch({ thumbnail })} />
        <div className={forms.field}><label>Descripción completa<textarea rows={6} value={draft.description} maxLength={20000} onChange={(event) => patch({ description: event.target.value })} /></label></div>
        <fieldset className={styles.chips}>
          <legend>Áreas temáticas</legend>
          {ACADEMY_CATEGORIES.map((category) => (
            <label key={category}>
              <input type="checkbox" checked={draft.categories.includes(category)} onChange={(event) => patch({ categories: event.target.checked ? [...draft.categories, category] : draft.categories.filter((item) => item !== category) })} />
              {category}
            </label>
          ))}
        </fieldset>
        <div className={forms.threeColumns}>
          <div className={forms.field}><label>Nivel<select value={draft.level} onChange={(event) => patch({ level: event.target.value as CourseLevel })}><option>Principiante</option><option>Intermedio</option><option>Avanzado</option></select></label></div>
          <div className={forms.field}><label>Orden en el catálogo<input type="number" min={0} max={10000} value={draft.position} onChange={(event) => patch({ position: Math.min(10000, Math.max(0, Math.round(Number(event.target.value)) || 0)) })} /></label><small>Los números menores van primero.</small></div>
          <label className={styles.check}><input type="checkbox" checked={draft.featured} onChange={(event) => patch({ featured: event.target.checked })} /> Curso destacado</label>
        </div>
        <div className={forms.twoColumns}>
          <div className={forms.field}><label>Qué aprenderás (una idea por línea)<textarea rows={5} value={draft.outcomes} onChange={(event) => patch({ outcomes: event.target.value })} /></label></div>
          <div className={forms.field}><label>Habilidades (una por línea)<textarea rows={5} value={draft.skills} onChange={(event) => patch({ skills: event.target.value })} /></label></div>
        </div>
        <UploadField label="Video de presentación (opcional)" value={draft.intro_video_url} accept="video/mp4,video/webm,.mp4,.webm" maxMb={limits?.video_mb} placeholder="Enlace de YouTube o Vimeo, o sube un MP4" upload={api.uploadVideo} onBusy={onBusy} onChange={(intro_video_url) => patch({ intro_video_url })} />
        <h3 className={styles.heading}>Quién dicta el curso</h3>
        <div className={forms.twoColumns}>
          <div className={forms.field}><label>Nombre *<input value={draft.instructor_name} maxLength={160} onChange={(event) => patch({ instructor_name: event.target.value })} /></label></div>
          <div className={forms.field}><label>Cargo<input value={draft.instructor_role} maxLength={160} onChange={(event) => patch({ instructor_role: event.target.value })} /></label></div>
        </div>
        <div className={forms.field}><label>Reseña<textarea rows={3} value={draft.instructor_bio} maxLength={2000} onChange={(event) => patch({ instructor_bio: event.target.value })} /></label></div>
        <ImageField label="Foto (opcional)" value={draft.instructor_photo} token={token} defaultAspectIndex={4} maxOutputWidth={800} onChange={(instructor_photo) => patch({ instructor_photo })} />
      </section>

      <section className={styles.panel} hidden={tab !== "lessons"}>
        <p className={styles.hint}>El estudiante termina el curso cuando completa todas las clases y aprueba cada evaluación.</p>
        {draft.modules.map((module, moduleIndex) => (
          <div className={styles.module} key={module.key}>
            <div className={styles.moduleHeader}>
              <span>Módulo {moduleIndex + 1}</span>
              <input aria-label={`Título del módulo ${moduleIndex + 1}`} value={module.title} maxLength={200} onChange={(event) => { const title = event.target.value; patchModule(module.key, (current) => ({ ...current, title })); }} />
              <button type="button" className={styles.iconButton} aria-label="Subir módulo" disabled={moduleIndex === 0} onClick={() => patchModules((modules) => move(modules, moduleIndex, -1))}>↑</button>
              <button type="button" className={styles.iconButton} aria-label="Bajar módulo" disabled={moduleIndex === draft.modules.length - 1} onClick={() => patchModules((modules) => move(modules, moduleIndex, 1))}>↓</button>
              <button type="button" className={styles.iconButton} aria-label="Quitar módulo" onClick={async () => {
                if (module.lessons.length && !await confirmAction(`¿Quitar «${module.title}» y sus ${module.lessons.length} clases? El cambio se aplica al guardar.`, "Quitar módulo")) return;
                patchModules((modules) => modules.filter((item) => item.key !== module.key));
              }}>×</button>
            </div>
            {module.lessons.map((lesson, index) => (
              <div className={styles.lesson} key={lesson.key}>
                <div className={styles.lessonHeader}>
                  <button type="button" className={styles.lessonToggle} aria-expanded={open === lesson.key} onClick={() => setOpen(open === lesson.key ? null : lesson.key)}>
                    <span className={styles.lessonType}>{LESSON_TYPES[lesson.type]}</span>
                    <span>{index + 1}. {lesson.title || "Clase sin título"}</span>
                  </button>
                  {draft.modules.length > 1 && (
                    <select aria-label="Mover a otro módulo" value={module.key} onChange={(event) => moveToModule(module.key, lesson.key, event.target.value)}>
                      {draft.modules.map((item, position) => <option key={item.key} value={item.key}>Módulo {position + 1}</option>)}
                    </select>
                  )}
                  <button type="button" className={styles.iconButton} aria-label="Subir clase" disabled={index === 0} onClick={() => patchModule(module.key, (current) => ({ ...current, lessons: move(current.lessons, index, -1) }))}>↑</button>
                  <button type="button" className={styles.iconButton} aria-label="Bajar clase" disabled={index === module.lessons.length - 1} onClick={() => patchModule(module.key, (current) => ({ ...current, lessons: move(current.lessons, index, 1) }))}>↓</button>
                  <button type="button" className={styles.iconButton} aria-label="Quitar clase" onClick={() => removeLesson(module.key, lesson)}>×</button>
                </div>
                <div hidden={open !== lesson.key}>
                  <LessonEditor api={api} token={token} limits={limits} lesson={lesson} onBusy={onBusy} onChange={(change) => patchLesson(module.key, lesson.key, change)} />
                </div>
              </div>
            ))}
            <div className={styles.inline}>
              {(Object.keys(LESSON_TYPES) as (keyof typeof LESSON_TYPES)[]).map((type) => (
                <button key={type} type="button" className={forms.secondaryButton} onClick={() => {
                  const lesson = newLesson(type);
                  patchModule(module.key, (current) => ({ ...current, lessons: [...current.lessons, lesson] }));
                  setOpen(lesson.key);
                }}>+ {LESSON_TYPES[type]}</button>
              ))}
            </div>
          </div>
        ))}
        <button type="button" className={`${forms.primaryButton} ${styles.addButton}`} onClick={() => patchModules((modules) => [...modules, newModule(modules.length)])}>+ Agregar módulo</button>
        <div className={`${forms.field} ${styles.narrow}`}>
          <label>Nota mínima para aprobar evaluaciones (%)
            <input type="number" min={1} max={100} value={draft.pass_score} onChange={(event) => patch({ pass_score: Math.min(100, Math.max(1, Math.round(Number(event.target.value)) || 1)) })} />
          </label>
        </div>
      </section>

      <section className={styles.panel} hidden={tab !== "materials"}>
        <p className={styles.hint}>Materiales generales del curso, disponibles desde cualquier clase. Los de una clase específica se agregan dentro de ella.</p>
        <MaterialsEditor api={api} limits={limits} value={draft.materials} onBusy={onBusy} onChange={(change) => update((current) => ({ ...current, materials: change(current.materials) }))} />
      </section>

      <section className={styles.panel} hidden={tab !== "certificate"}>
        <label className={styles.check}><input type="checkbox" checked={draft.certificate_enabled} onChange={(event) => patch({ certificate_enabled: event.target.checked })} /> Entregar certificado al terminar el curso</label>
        {draft.certificate_enabled && (
          <div className={styles.certificate}>
            <div className={styles.stack}>
              <div className={forms.field}>
                <label>Tipo de certificado
                  <select value={draft.certificate_type} onChange={(event) => {
                    const certificate_type = event.target.value as CertificateType;
                    const option = types.find((item) => item.value === certificate_type);
                    patch({ certificate_type, certificate_recognition_text: option?.text || draft.certificate_recognition_text });
                  }}>
                    {(types.length ? types : [{ value: "completion", name: "Finalización" }, { value: "participation", name: "Participación" }]).map((item) => <option key={item.value} value={item.value}>{item.name}</option>)}
                  </select>
                </label>
              </div>
              {draft.certificate_type === "custom" && (
                <div className={forms.field}><label>Texto de la etiqueta<input value={draft.certificate_type_label} maxLength={60} placeholder="DE EXCELENCIA" onChange={(event) => patch({ certificate_type_label: event.target.value })} /></label></div>
              )}
              <div className={forms.field}><label>Texto de reconocimiento<textarea rows={2} value={draft.certificate_recognition_text} maxLength={300} onChange={(event) => patch({ certificate_recognition_text: event.target.value })} /></label></div>
              <div className={forms.field}>
                <label>Nombre del curso en el certificado<input value={draft.certificate_activity_name} maxLength={250} placeholder={draft.title || "Se usa el título del curso"} onChange={(event) => patch({ certificate_activity_name: event.target.value })} /></label>
                <small>Vacío = título del curso.</small>
              </div>
              <div className={forms.twoColumns}>
                <div className={forms.field}><label>Etiqueta de duración<input value={draft.certificate_duration_label} maxLength={60} onChange={(event) => patch({ certificate_duration_label: event.target.value })} /></label></div>
                <div className={forms.field}><label>Duración<input value={draft.certificate_duration_value} maxLength={80} placeholder="4 horas académicas" onChange={(event) => patch({ certificate_duration_value: event.target.value })} /></label></div>
              </div>
              <p className={styles.hint}>Si dejas la duración vacía, ese apartado no aparece en el certificado.</p>
              <label className={styles.check}><input type="checkbox" checked={draft.certificate_public_document} onChange={(event) => patch({ certificate_public_document: event.target.checked })} /> Mostrar el documento en la página pública de validación</label>
              <p className={styles.hint}>Se emite solo, a nombre de la cuenta del estudiante, con la fecha en que termina. Los cambios aquí no modifican certificados ya emitidos; esos se corrigen o revocan en «Certificados».</p>
            </div>
            <div className={styles.stack}>
              <button type="button" className={`${forms.secondaryButton} ${styles.addButton}`} disabled={previewing} onClick={() => void showPreview()}>{previewing ? "Generando…" : preview ? "Actualizar vista previa" : "Ver vista previa"}</button>
              {preview && <img className={styles.previewImage} src={preview} alt="Vista previa del certificado del curso" />}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
