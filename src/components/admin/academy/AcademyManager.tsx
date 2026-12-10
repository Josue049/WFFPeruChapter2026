import { confirmAction } from "../../../utils/confirmAction";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ACADEMY_URL } from "../../../config/api";
import { academyApi } from "../../../services/academy";
import type { AcademyCourse, AcademyCourseSummary } from "../../../types/academy";
import { mediaUrl } from "../../../utils/mediaUrl";
import forms from "../AdminForms.module.css";
import styles from "./Academy.module.css";
import { CourseEditor } from "./CourseEditor";
import { StudentsPanel } from "./StudentsPanel";

type Tab = "courses" | "students";

export default function AcademyManager({ token }: { token: string }) {
  const api = useMemo(() => academyApi(token), [token]);
  const [tab, setTab] = useState<Tab>("courses");
  const [courses, setCourses] = useState<AcademyCourseSummary[] | null>(null);
  const [editing, setEditing] = useState<{ course: AcademyCourse | null; key: number } | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(
    () => api.courses().then(setCourses).catch((reason: Error) => setError(reason.message)),
    [api],
  );

  useEffect(() => {
    void load();
  }, [load]);

  const edit = async (id: number) => {
    setError("");
    try {
      setEditing({ course: await api.course(id), key: id });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "No se pudo abrir el curso");
    }
  };

  const remove = async (course: AcademyCourseSummary) => {
    if (!await confirmAction(`¿Eliminar «${course.title}»? Esta acción no se puede deshacer.`, "Eliminar curso")) return;
    setError("");
    try {
      await api.remove(course.id);
      await load();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "No se pudo eliminar");
    }
  };

  if (editing) {
    return (
      <CourseEditor
        key={editing.key}
        api={api}
        token={token}
        course={editing.course}
        onClose={() => { setEditing(null); void load(); }}
        onSaved={() => void load()}
      />
    );
  }

  return (
    <div className={styles.root}>
      <div className={styles.toolbar}>
        <div className={forms.managerTabs} role="tablist" aria-label="Academy">
          {([["courses", "Cursos"], ["students", "Estudiantes"]] as [Tab, string][]).map(([value, label]) => (
            <button key={value} type="button" role="tab" aria-selected={tab === value} className={tab === value ? forms.managerTabActive : ""} onClick={() => setTab(value)}>{label}</button>
          ))}
        </div>
        <span className={styles.spacer} />
        <a className={forms.secondaryButton} href={ACADEMY_URL} target="_blank" rel="noreferrer">Abrir Academy ↗</a>
        {tab === "courses" && <button type="button" className={forms.primaryButton} onClick={() => setEditing({ course: null, key: 0 })}>+ Nuevo curso</button>}
      </div>

      {error && <p className={styles.errorBox} role="alert">{error}</p>}

      {tab === "students" && <StudentsPanel api={api} />}

      {tab === "courses" && (
        <>
          {!courses && !error && <p className={styles.hint} role="status">Cargando cursos…</p>}
          {courses && !courses.length && <p className={styles.empty}>Aún no hay cursos. Crea el primero con «Nuevo curso».</p>}
          <div className={styles.courseGrid}>
            {courses?.map((course) => (
              <article className={styles.courseCard} key={course.id}>
                <div className={styles.thumbnail}>
                  {course.thumbnail ? <img src={mediaUrl(course.thumbnail)} alt="" /> : <span>Sin miniatura</span>}
                </div>
                <div className={styles.courseBody}>
                  <div className={styles.inline}>
                    <span className={course.published ? styles.badgeOn : styles.badgeOff}>{course.published ? "Publicado" : "Borrador"}</span>
                    {course.featured && <span className={styles.badgeOn}>Destacado</span>}
                  </div>
                  <h3>{course.title}</h3>
                  <p>{course.lessons_count} clases · {course.students_count} inscritos · {course.certificate_enabled ? `${course.certificates_count} certificados` : "sin certificado"}</p>
                  <div className={styles.inline}>
                    <button type="button" className={forms.primaryButton} onClick={() => void edit(course.id)}>Editar</button>
                    {course.students_count === 0 && <button type="button" className={forms.dangerButton} onClick={() => void remove(course)}>Eliminar</button>}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
