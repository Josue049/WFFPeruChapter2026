import type { AcademyApi } from "../../../services/academy";
import type { AcademyLimits, AcademyMaterial } from "../../../types/academy";
import forms from "../AdminForms.module.css";
import styles from "./Academy.module.css";
import { UploadField } from "./UploadField";

const ACCEPT = ".pdf,.docx,.pptx,.xlsx,.zip,.txt,.csv,.png,.jpg,.jpeg,.webp";

interface MaterialsEditorProps {
  api: AcademyApi;
  limits: AcademyLimits | null;
  value: AcademyMaterial[];
  /** Recibe una función para no pisar cambios hechos mientras subía un archivo. */
  onChange: (update: (current: AcademyMaterial[]) => AcademyMaterial[]) => void;
  onBusy: (busy: boolean) => void;
}

export function MaterialsEditor({ api, limits, value, onChange, onBusy }: MaterialsEditorProps) {
  const patch = (index: number, changes: Partial<AcademyMaterial>) =>
    onChange((current) => current.map((item, position) => (position === index ? { ...item, ...changes } : item)));

  return (
    <div className={styles.stack}>
      {value.map((material, index) => (
        <div className={styles.material} key={index}>
          <div className={forms.field}>
            <label>Nombre del material
              <input value={material.title} maxLength={200} placeholder="Guía de estudio" onChange={(event) => patch(index, { title: event.target.value })} />
            </label>
          </div>
          <UploadField
            label="Archivo o enlace"
            value={material.url}
            accept={ACCEPT}
            maxMb={limits?.file_mb}
            placeholder="https://… o sube un archivo"
            upload={api.uploadFile}
            onBusy={onBusy}
            onChange={(url, fileName) =>
              onChange((current) => current.map((item, position) => (position === index
                ? { url, title: item.title || (fileName?.replace(/\.[^.]+$/, "") ?? "") }
                : item)))
            }
          />
          <button type="button" className={forms.dangerButton} onClick={() => onChange((current) => current.filter((_, position) => position !== index))}>
            Quitar material
          </button>
        </div>
      ))}
      <button type="button" className={`${forms.secondaryButton} ${styles.addButton}`} onClick={() => onChange((current) => [...current, { title: "", url: "" }])}>
        + Agregar material
      </button>
      <p className={styles.hint}>PDF, Word, PowerPoint, Excel, ZIP, texto o imagen{limits ? `, hasta ${limits.file_mb} MB cada uno` : ""}.</p>
    </div>
  );
}
