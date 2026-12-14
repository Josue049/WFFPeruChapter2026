import { useEffect, useState } from 'react';

/** Router mínimo basado en hash: funciona en cualquier hosting estático. */
export type Route =
  | { name: 'catalogo'; section?: 'cursos' | 'como-funciona'; category?: string; search?: string }
  | { name: 'curso'; slug: string }
  | { name: 'aula'; slug: string }
  | { name: 'ingresar' | 'registro'; back: string }
  | { name: 'mis-cursos' | 'certificados' | 'cuenta' }
  | { name: 'no-encontrada' };

export function parseHash(hash: string): Route {
  const [path, query = ''] = hash.replace(/^#\/?/, '').split('?');
  const [first, second] = path.split('/').filter(Boolean).map(safeDecode);
  const params = new URLSearchParams(query);
  if (!first) return { name: 'catalogo' };
  if (first === 'como-funciona') return { name: 'catalogo', section: first };
  if (first === 'cursos') {
    return { name: 'catalogo', section: 'cursos', category: params.get('area') ?? undefined, search: params.get('buscar') ?? undefined };
  }
  if ((first === 'curso' || first === 'aula') && second) return { name: first, slug: second };
  if (first === 'ingresar' || first === 'registro') {
    // Solo rutas internas, para no redirigir fuera de la Academy.
    const back = params.get('volver') ?? '';
    return { name: first, back: back.startsWith('#/') ? back : '#/mis-cursos' };
  }
  if (first === 'mis-cursos' || first === 'certificados' || first === 'cuenta') return { name: first };
  return { name: 'no-encontrada' };
}

function safeDecode(value: string) {
  try { return decodeURIComponent(value); } catch { return value; }
}

const withBack = (path: string, back?: string) => (back ? `${path}?volver=${encodeURIComponent(back)}` : path);

export const routes = {
  catalogo: '#/',
  cursos: (filter: { area?: string; buscar?: string } = {}) => {
    const query = new URLSearchParams(Object.entries(filter).filter((entry): entry is [string, string] => !!entry[1])).toString();
    return query ? `#/cursos?${query}` : '#/cursos';
  },
  curso: (slug: string) => `#/curso/${encodeURIComponent(slug)}`,
  aula: (slug: string) => `#/aula/${encodeURIComponent(slug)}`,
  ingresar: (back?: string) => withBack('#/ingresar', back),
  registro: (back?: string) => withBack('#/registro', back),
  comoFunciona: '#/como-funciona',
  misCursos: '#/mis-cursos',
  certificados: '#/certificados',
  cuenta: '#/cuenta',
};

export function navigate(path: string, replace = false) {
  if (replace) window.location.replace(path);
  else window.location.hash = path;
}

export function useRoute(): Route {
  const [route, setRoute] = useState<Route>(() => parseHash(window.location.hash));
  useEffect(() => {
    const onChange = () => setRoute(parseHash(window.location.hash));
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return route;
}
