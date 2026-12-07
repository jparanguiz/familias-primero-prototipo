/**
 * Teléfonos chilenos: 9 dígitos (celular parte con 9) con o sin +56.
 */
export function phoneDigits(input: string): string {
  const d = input.replace(/\D/g, '');
  return d.startsWith('56') && d.length === 11 ? d.slice(2) : d;
}

export function isValidPhone(input: string): boolean {
  return /^\d{9}$/.test(phoneDigits(input));
}

/** "+56 9 1234 5678" (celular) o "+56 2 1234 5678" (fijo). */
export function formatPhone(input: string): string {
  const d = phoneDigits(input);
  if (!/^\d{9}$/.test(d)) return input.trim();
  return `+56 ${d[0]} ${d.slice(1, 5)} ${d.slice(5)}`;
}

/** Valor para un enlace `tel:` (solo + y dígitos). */
export function telHref(input: string): string {
  const d = phoneDigits(input);
  return /^\d{9}$/.test(d) ? `tel:+56${d}` : `tel:${input.replace(/[^\d+]/g, '')}`;
}
