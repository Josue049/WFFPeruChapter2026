const configuredUrl = import.meta.env.VITE_API_URL?.trim();

export const API_BASE_URL = (
  configuredUrl || "https://api.wffperuchapter.page"
).replace(/\/$/, "");

/** WFF Academy vive en su propio subdominio. */
export const ACADEMY_URL = (
  import.meta.env.VITE_ACADEMY_URL?.trim() || "https://academy.wffperuchapter.page"
).replace(/\/$/, "");
