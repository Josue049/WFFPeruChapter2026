import { confirmAction } from "../../../utils/confirmAction";
import { useCallback, useEffect, useState } from "react";
import type { AcademyApi } from "../../../services/academy";
import type { AcademyStudent, AcademyStudentPage } from "../../../types/academy";
import forms from "../AdminForms.module.css";
import styles from "./Academy.module.css";

const day = (value: string | null) => (value ? new Date(value).toLocaleDateString("es-PE") : "—");

export function StudentsPanel({ api }: { api: AcademyApi }) {
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<AcademyStudentPage | null>(null);
  const [error, setError] = useState("");
  const [temporary, setTemporary] = useState<{ email: string; password: string } | null>(null);

  const load = useCallback(
    () => api.students(query, page).then((result) => { setData(result); setError(""); }).catch((reason: Error) => setError(reason.message)),
    [api, query, page],
  );

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 250);
    return () => window.clearTimeout(timer);
  }, [load]);

  const toggle = async (student: AcademyStudent) => {
    if (student.is_active && !await confirmAction(`¿Desactivar la cuenta de ${student.full_name}? No podrá iniciar sesión.`, "Desactivar cuenta")) return;
    try {
      await api.setStudentStatus(student.id, !student.is_active);
      await load();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "No se pudo cambiar la cuenta");
    }
  };

  const reset = async (student: AcademyStudent) => {
    if (!await confirmAction(`¿Generar una contraseña temporal para ${student.email}? La actual dejará de funcionar.`, "Generar contraseña")) return;
    try {
      const { password } = await api.resetPassword(student.id);
      setTemporary({ email: student.email, password });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "No se pudo restablecer la contraseña");
    }
  };

  const pages = data ? Math.max(1, Math.ceil(data.total / data.page_size)) : 1;

  return (
    <section className={styles.panel}>
      <div className={forms.field}>
        <label>Buscar estudiante
          <input type="search" value={query} maxLength={160} placeholder="Nombre o correo" onChange={(event) => { setQuery(event.target.value); setPage(1); }} />
        </label>
      </div>
      {error && <p className={styles.errorBox} role="alert">{error}</p>}
      {temporary && (
        <div className={styles.successBox} role="status">
          Contraseña temporal de <strong>{temporary.email}</strong>: <code>{temporary.password}</code>. Cópiala ahora y compártela en privado; no se volverá a mostrar.
          <button type="button" className={forms.secondaryButton} onClick={() => setTemporary(null)}>Cerrar</button>
        </div>
      )}
      {!data && !error && <p className={styles.hint} role="status">Cargando…</p>}
      {data && !data.items.length && <p className={styles.empty}>{query ? "No hay estudiantes con esa búsqueda." : "Todavía no hay cuentas registradas."}</p>}
      {data && data.items.length > 0 && (
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead><tr><th>Estudiante</th><th>Registro</th><th>Último ingreso</th><th>Cursos</th><th>Terminados</th><th>Certificados</th><th>Acciones</th></tr></thead>
            <tbody>
              {data.items.map((student) => (
                <tr key={student.id}>
                  <td><strong>{student.full_name}</strong><span>{student.email}</span>{!student.is_active && <em>Desactivada</em>}</td>
                  <td>{day(student.created_at)}</td>
                  <td>{day(student.last_login_at)}</td>
                  <td>{student.courses_count}</td>
                  <td>{student.completed_count}</td>
                  <td>{student.certificates_count}</td>
                  <td>
                    <div className={styles.inline}>
                      <button type="button" className={forms.secondaryButton} onClick={() => void reset(student)}>Contraseña</button>
                      <button type="button" className={student.is_active ? forms.dangerButton : forms.secondaryButton} onClick={() => void toggle(student)}>{student.is_active ? "Desactivar" : "Activar"}</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {data && pages > 1 && (
        <div className={styles.pager}>
          <button type="button" className={forms.secondaryButton} disabled={page <= 1} onClick={() => setPage(page - 1)}>Anterior</button>
          <span>Página {page} de {pages}</span>
          <button type="button" className={forms.secondaryButton} disabled={page >= pages} onClick={() => setPage(page + 1)}>Siguiente</button>
        </div>
      )}
    </section>
  );
}
