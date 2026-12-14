const clean = (value: string | undefined, fallback: string) => (value?.trim() || fallback).replace(/\/$/, '');

export const API_URL = clean(import.meta.env.VITE_API_URL, import.meta.env.DEV ? '/api-local' : 'https://api.wffperuchapter.page');
export const SITE_URL = clean(import.meta.env.VITE_SITE_URL, 'https://www.wffperuchapter.page');

export const mediaUrl = (value: string) => (value.startsWith('/uploads/') ? `${API_URL}${value}` : value);

const TOKEN_KEY = 'wff-academy-token';
export const getToken = () => {
  try { return localStorage.getItem(TOKEN_KEY); } catch { return null; }
};
export const setToken = (token: string | null) => {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch { /* Sin almacenamiento, la sesión dura mientras la página esté abierta. */ }
};

export class ApiError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

/** Se avisa a la sesión cuando el servidor rechaza el token. */
export const SESSION_EXPIRED = 'wff-academy-session-expired';

const FIELDS: Record<string, string> = { full_name: 'Nombre', email: 'Correo', password: 'Contraseña', new_password: 'Contraseña nueva' };

async function errorMessage(response: Response) {
  try {
    const { detail } = (await response.json()) as { detail?: string | { msg: string; type: string; loc: (string | number)[] }[] };
    if (typeof detail === 'string') return detail;
    if (Array.isArray(detail) && detail.length) {
      const [first] = detail;
      const field = FIELDS[String(first.loc.at(-1))];
      if (first.type === 'string_too_short') return `${field ?? 'El dato'}: es demasiado corto.`;
      if (first.type === 'string_too_long') return `${field ?? 'El dato'}: es demasiado largo.`;
      return first.msg.replace(/^Value error, /, '');
    }
  } catch { /* respuesta sin JSON */ }
  return `Ocurrió un error (${response.status}). Inténtalo de nuevo.`;
}

async function send(path: string, method: string, body?: unknown) {
  const headers: Record<string, string> = {};
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  } catch {
    throw new ApiError('No pudimos conectar con el servidor. Revisa tu conexión.', 0);
  }
  if (!response.ok) {
    const message = await errorMessage(response);
    // En el acceso, un 401 significa credenciales erradas, no sesión vencida.
    if (response.status === 401 && token && !path.startsWith('/academy/auth/')) window.dispatchEvent(new Event(SESSION_EXPIRED));
    throw new ApiError(message, response.status);
  }
  return response;
}

export const api = {
  get: async <T>(path: string) => (await send(path, 'GET')).json() as Promise<T>,
  post: async <T>(path: string, body?: unknown) => (await send(path, 'POST', body)).json() as Promise<T>,
  put: async <T>(path: string, body: unknown) => (await send(path, 'PUT', body)).json() as Promise<T>,
  blob: async (path: string) => (await send(path, 'GET')).blob(),
};

export async function downloadCertificate(code: string) {
  const url = URL.createObjectURL(await api.blob(`/academy/me/certificates/${encodeURIComponent(code)}/pdf`));
  const link = document.createElement('a');
  link.href = url;
  link.download = `${code}.pdf`;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
