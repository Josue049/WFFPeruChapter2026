import { confirmAction } from "../../../utils/confirmAction";
import { useCallback, useEffect, useState } from "react";
import { ACADEMY_URL } from "../../../config/api";
import type { AcademyApi } from "../../../services/academy";
import { certificatesApi } from "../../../services/certificates";
import type { AcademyCourse, AcademyLimits } from "../../../types/academy";
import type { CertificateType, CertificateTypeOption } from "../../../types/certificates";
import forms from "../AdminForms.module.css";
import styles from "./Academy.module.css";
import { emptyCourse, findProblem, toDraft, toInput } from "./courseDraft";
import type { CourseDraft, LessonDraft, ModuleDraft } from "./courseDraft";
import { ClassroomEditor } from "./ClassroomEditor";
import { MaterialsEditor } from "./MaterialsEditor";
import { CoursePageEditor } from "./CoursePageEditor";
import page from "./CoursePageEditor.module.css";

type Tab = "info" | "lessons" | "materials" | "certificate";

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
      <div className={page.root} hidden={tab !== "info"}>
        <CoursePageEditor api={api} token={token} limits={limits} draft={draft} patch={patch} onBusy={onBusy} onEditLessons={() => setTab("lessons")} />
      </div>

      <div hidden={tab !== "lessons"}>
        <ClassroomEditor api={api} token={token} limits={limits} draft={draft} selected={open} onSelect={setOpen} onBusy={onBusy}
          onPassScore={(pass_score) => patch({ pass_score })} onModules={patchModules} onLesson={patchLesson} onMoveToModule={moveToModule} onRemoveLesson={removeLesson} />
      </div>

      <section className={styles.panel} hidden={tab !== "materials"}>
        <p className={styles.hint}>Materiales generales del curso, disponibles desde cualquier clase. Los de una clase específica se agregan dentro de ella.</p>
        <MaterialsEditor api={api} limits={limits} value={draft.materials} onBusy={onBusy} onChange={(change) => update((current) => ({ ...current, materials: change(current.materials) }))} />
      </section>

      <section className={styles.panel} hidden={tab !== "certificate"}>
        <label className={styles.check}><input type="checkbox" disabled={draft.in_progress} checked={draft.certificate_enabled && !draft.in_progress} onChange={(event) => patch({ certificate_enabled: event.target.checked })} /> Entregar certificado al terminar el curso</label>
        {draft.in_progress && <p className={styles.hint} role="status">No se puede activar mientras el curso esté marcado como «Aún faltan clases por subir» (pestaña «Información»).</p>}
        {draft.certificate_enabled && !draft.in_progress && (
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
