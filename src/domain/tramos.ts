import type { ProgramSession, Tramo } from './types';

/**
 * Tramos y sesiones.
 *
 * - Tramo: período en que una zona participa en una versión (inicio y fin).
 * - Sesión: un día hábil del tramo, con su horario y su fecha de cierre.
 *
 * Todas las fechas son 'YYYY-MM-DD' en hora local (no UTC).
 */

export const DEFAULT_BASE_START = '09:00';
export const DEFAULT_BASE_END = '13:00';
/** Plazo de cierre por defecto, en días hábiles después de la sesión. */
export const DEFAULT_CLOSE_BUSINESS_DAYS = 1;

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

export const isDateKey = (v: string) => DATE_RE.test(v);
export const isTimeText = (v: string) => TIME_RE.test(v);

/** Fecha 'YYYY-MM-DD' → Date a las 12:00 locales (evita saltos por zona horaria). */
function parseKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d, 12, 0, 0, 0);
}

function toKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** Día local ('YYYY-MM-DD') de un instante ISO. Reemplaza a la versión en UTC. */
export function localDayKey(iso: string): string {
  if (DATE_RE.test(iso)) return iso;
  return toKey(new Date(iso));
}

export function isBusinessDay(key: string): boolean {
  const dow = parseKey(key).getDay();
  return dow !== 0 && dow !== 6;
}

/** Suma N días hábiles (lunes a viernes). Con N = 0 devuelve el mismo día. */
export function addBusinessDays(key: string, n: number): string {
  const d = parseKey(key);
  let added = 0;
  while (added < n) {
    d.setDate(d.getDate() + 1);
    if (d.getDay() !== 0 && d.getDay() !== 6) added += 1;
  }
  return toKey(d);
}


/**
 * Fecha de cierre de una sesión: el término (23:59:59.999 local) del día hábil
 * N después de la sesión. Una sesión del viernes con N = 1 cierra al final del lunes.
 * Si la sesión cae en fin de semana, el conteo parte del siguiente día hábil.
 */
export function closesAtFor(sessionDate: string, closeBusinessDays: number): string {
  const closeDay = addBusinessDays(sessionDate, Math.max(0, closeBusinessDays));
  const d = parseKey(closeDay);
  d.setHours(23, 59, 59, 999);
  return d.toISOString();
}

/** Sesiones del tramo: una por cada día hábil entre inicio y fin (inclusive). */
export function generateSessions(tramo: Tramo, closeBusinessDays: number): ProgramSession[] {
  const out: ProgramSession[] = [];
  const end = parseKey(tramo.endDate);
  for (let d = parseKey(tramo.startDate); d <= end; d.setDate(d.getDate() + 1)) {
    const key = toKey(d);
    if (!isBusinessDay(key)) continue;
    out.push({
      id: `ses_${tramo.id}_${key}`,
      tramoId: tramo.id,
      versionId: tramo.versionId,
      zoneId: tramo.zoneId,
      date: key,
      startTime: tramo.baseStart,
      endTime: tramo.baseEnd,
      cancelled: false,
      closesAt: closesAtFor(key, closeBusinessDays),
    });
  }
  return out;
}

/** Tramo existente con el que se cruza el candidato (fechas inclusivas), si lo hay. */
export function overlappingTramo(
  candidate: { startDate: string; endDate: string },
  existing: Tramo[],
  ignoreId?: string
): Tramo | undefined {
  return existing.find(
    (t) => t.id !== ignoreId && candidate.startDate <= t.endDate && t.startDate <= candidate.endDate
  );
}

/** ¿El tramo ya inició? (hoy es igual o posterior a su fecha de inicio). */
export function isTramoStarted(tramo: Tramo | undefined, now: Date = new Date()): boolean {
  if (!tramo) return false;
  return tramo.startDate <= toKey(now);
}

/** Tramo que contiene la fecha, entre los de una zona y versión. */
export function tramoOfDate(tramos: Tramo[], dateKey: string): Tramo | undefined {
  return tramos.find((t) => t.startDate <= dateKey && dateKey <= t.endDate);
}

/** Texto legible de un tramo: "11 ene – 22 ene 2027". Usa fechas locales. */
const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
export function tramoLabel(t: { startDate: string; endDate: string }): string {
  const a = parseKey(t.startDate);
  const b = parseKey(t.endDate);
  const part = (d: Date) => `${d.getDate()} ${MONTHS[d.getMonth()]}`;
  return `${part(a)} – ${part(b)} ${b.getFullYear()}`;
}
