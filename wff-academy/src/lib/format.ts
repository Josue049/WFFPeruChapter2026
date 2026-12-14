export const CATEGORIES = [
  'Sistemas alimentarios',
  'Liderazgo juvenil',
  'Comunicación',
  'Agricultura sostenible',
  'Nutrición',
  'Gestión de proyectos',
];

export const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;

export function duration(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (!hours) return `${minutes} min`;
  return rest ? `${hours} h ${rest} min` : `${hours} h`;
}

/** Fecha AAAA-MM-DD sin desfase de zona horaria. */
export function longDate(value: string) {
  const [year, month, day] = value.slice(0, 10).split('-').map(Number);
  return new Date(year, month - 1, day).toLocaleDateString('es-PE', { day: 'numeric', month: 'long', year: 'numeric' });
}

export const normalize = (value: string) => value.toLocaleLowerCase('es').normalize('NFD').replace(/[̀-ͯ]/g, '');

export const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((word) => word[0]?.toUpperCase()).join('');
