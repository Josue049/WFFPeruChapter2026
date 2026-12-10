import { clearAuthToken } from "../auth/session";
import { API_BASE_URL } from "../config/api";
import type {
  AcademyCourse,
  AcademyCourseInput,
  AcademyCourseSummary,
  AcademyLimits,
  AcademyStudentPage,
} from "../types/academy";
import { apiBlob, apiRequest } from "./api";

export interface UploadedFile {
  url: string;
  name: string;
  size_bytes: number;
}

/** Subida con porcentaje de avance (fetch no lo informa). */
function upload(token: string, kind: "video" | "file", file: File, onProgress: (percent: number) => void) {
  return new Promise<UploadedFile>((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open("POST", `${API_BASE_URL}/admin/academy/media/${kind}`);
    request.setRequestHeader("Authorization", `Bearer ${token}`);
    request.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress(Math.round((event.loaded / event.total) * 100));
    };
    request.onload = () => {
      let payload: unknown = null;
      try {
        payload = JSON.parse(request.responseText);
      } catch {
        // Respuesta no JSON (p. ej. un error del proxy).
      }
      if (request.status >= 200 && request.status < 300 && payload) {
        resolve(payload as UploadedFile);
        return;
      }
      if (request.status === 401) {
        clearAuthToken();
        window.location.replace("/loginadmin");
      }
      const detail = (payload as { detail?: unknown } | null)?.detail;
      reject(new Error(
        typeof detail === "string" ? detail
          : request.status === 413 ? "El servidor rechazó el archivo por su tamaño."
            : `No se pudo subir el archivo (error ${request.status}).`,
      ));
    };
    request.onerror = () => reject(new Error("Se interrumpió la subida. Revisa tu conexión o el tamaño del archivo."));
    const body = new FormData();
    body.append("file", file);
    request.send(body);
  });
}

export function academyApi(token: string) {
  const options = { token, redirectOnUnauthorized: true };
  const base = "/admin/academy";
  const json = (method: string, body: unknown) => ({ method, body: JSON.stringify(body) });

  return {
    courses: () => apiRequest<AcademyCourseSummary[]>(`${base}/courses`, {}, options),
    course: (id: number) => apiRequest<AcademyCourse>(`${base}/courses/${id}`, {}, options),
    create: (course: AcademyCourseInput) => apiRequest<AcademyCourse>(`${base}/courses`, json("POST", course), options),
    update: (id: number, course: AcademyCourseInput) =>
      apiRequest<AcademyCourse>(`${base}/courses/${id}`, json("PUT", course), options),
    remove: (id: number) => apiRequest<void>(`${base}/courses/${id}`, { method: "DELETE" }, options),
    certificatePreview: (course: AcademyCourseInput) =>
      apiBlob(`${base}/certificate-preview`, json("POST", course), options),
    limits: () => apiRequest<AcademyLimits>(`${base}/limits`, {}, options),
    uploadVideo: (file: File, onProgress: (percent: number) => void) => upload(token, "video", file, onProgress),
    uploadFile: (file: File, onProgress: (percent: number) => void) => upload(token, "file", file, onProgress),
    students: (q: string, page: number) =>
      apiRequest<AcademyStudentPage>(`${base}/students?${new URLSearchParams({ q, page: String(page) })}`, {}, options),
    setStudentStatus: (id: number, is_active: boolean) =>
      apiRequest<void>(`${base}/students/${id}/status`, json("PUT", { is_active }), options),
    resetPassword: (id: number) =>
      apiRequest<{ password: string }>(`${base}/students/${id}/reset-password`, { method: "POST" }, options),
  };
}

export type AcademyApi = ReturnType<typeof academyApi>;
