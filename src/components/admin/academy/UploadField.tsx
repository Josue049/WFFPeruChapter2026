import { useId, useRef, useState } from "react";
import type { ReactNode } from "react";
import type { UploadedFile } from "../../../services/academy";
import forms from "../AdminForms.module.css";
import styles from "./Academy.module.css";

interface UploadFieldProps {
  label: string;
  value: string;
  accept: string;
  maxMb?: number;
  placeholder: string;
  help?: ReactNode;
  upload: (file: File, onProgress: (percent: number) => void) => Promise<UploadedFile>;
  onChange: (url: string, fileName?: string) => void;
  /** Avisa mientras sube, para no guardar el curso a medias. */
  onBusy: (busy: boolean) => void;
}

/** Enlace externo o archivo subido al servidor (video o material). */
export function UploadField({ label, value, accept, maxMb, placeholder, help, upload, onChange, onBusy }: UploadFieldProps) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState("");

  const send = async (file: File) => {
    setError("");
    if (maxMb && file.size > maxMb * 1024 * 1024) {
      setError(`El archivo supera el límite de ${maxMb} MB.`);
      return;
    }
    setProgress(0);
    onBusy(true);
    try {
      const result = await upload(file, setProgress);
      onChange(result.url, result.name);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "No se pudo subir el archivo");
    } finally {
      setProgress(null);
      onBusy(false);
    }
  };

  return (
    <div className={forms.field}>
      <label htmlFor={id}>{label}</label>
      <div className={styles.uploadRow}>
        <input id={id} value={value} placeholder={placeholder} onChange={(event) => onChange(event.target.value.trim())} />
        <button type="button" className={forms.uploadButton} disabled={progress !== null} onClick={() => input.current?.click()}>
          {progress === null ? "Subir archivo" : progress < 100 ? `Subiendo ${progress}%` : "Procesando…"}
        </button>
        {value && <button type="button" className={forms.secondaryButton} onClick={() => onChange("")}>Quitar</button>}
        <input
          ref={input}
          type="file"
          accept={accept}
          className={forms.hiddenInput}
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (file) void send(file);
          }}
        />
      </div>
      {progress !== null && <progress className={styles.progress} max={100} value={progress} />}
      {help && <small>{help}</small>}
      {error && <small className={forms.error} role="alert">{error}</small>}
    </div>
  );
}
