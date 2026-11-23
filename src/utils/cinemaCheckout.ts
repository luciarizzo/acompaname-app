// Compra de entradas dentro de Acompáñame: plano de la sala, precios, tarjeta guardada y código de la entrada.
// Todo se calcula a partir de la función elegida, así la misma función muestra siempre la misma sala.
import type { PaymentMethod } from './profile';

export const ROWS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'];
export const SEATS_PER_ROW = 12;
export const AISLE_AFTER = 6; // pasillo entre el asiento 6 y el 7
export const SERVICE_FEE = 650;

export interface Seat { id: string; row: string; number: number; taken: boolean }
export interface SavedCard { method: Exclude<PaymentMethod, ''>; brand: string; label: string; last4: string }

function hash(text: string) {
  let h = 2166136261;
  for (const c of text) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; }
  return h;
}

// Sala de 10 filas × 12 asientos. Ocupación según los lugares que informa el cine (si los informa).
export function seatMap(functionId: string, available: number | null = null): Seat[] {
  // Las salas reales tienen unas 250 butacas: se lleva la ocupación informada a este plano,
  // con un tope para que siempre haya lugares juntos para elegir.
  const ratio = available === null ? 0.3 + (hash(functionId) % 25) / 100 : Math.min(0.65, Math.max(0.1, 1 - available / 250));
  return ROWS.flatMap(row => Array.from({ length: SEATS_PER_ROW }, (_, i) => {
    const number = i + 1;
    const id = `${row}${number}`;
    return { id, row, number, taken: (hash(`${functionId}-${id}`) % 1000) / 1000 < ratio };
  }));
}

export const seatLabel = (id: string) => `Fila ${id.charAt(0)}, asiento ${id.slice(1)}`;

// "Elegir por mí": asientos juntos, en la misma fila, lo más cerca posible del centro de la sala.
export function bestSeats(seats: Seat[], count: number): string[] {
  const center = (SEATS_PER_ROW + 1) / 2;
  const rowOrder = ['F', 'E', 'G', 'D', 'H', 'C', 'I', 'B', 'J', 'A'];
  let best: { ids: string[]; score: number } | null = null;
  rowOrder.forEach((row, rowRank) => {
    const free = seats.filter(s => s.row === row);
    for (let start = 1; start + count - 1 <= SEATS_PER_ROW; start++) {
      const block = free.filter(s => s.number >= start && s.number < start + count);
      if (block.length !== count || block.some(s => s.taken)) continue;
      const crossesAisle = start <= AISLE_AFTER && start + count - 1 > AISLE_AFTER;
      const middle = start + (count - 1) / 2;
      const score = rowRank * 3 + Math.abs(middle - center) + (crossesAisle ? 1.5 : 0);
      if (!best || score < best.score) best = { ids: block.map(s => s.id), score };
    }
  });
  if (best) return (best as { ids: string[] }).ids;
  return seats.filter(s => !s.taken).slice(0, count).map(s => s.id); // sin lugares juntos: los primeros libres
}

export function ticketPrice(format = '') {
  const f = format.toUpperCase();
  if (/4D|D-?BOX|XD|IMAX|PREMIUM|DIRECTOR/.test(f)) return 12900;
  if (/3D/.test(f)) return 10500;
  return 8500;
}

export function totals(format: string, count: number) {
  const unit = ticketPrice(format);
  const subtotal = unit * count;
  const fee = SERVICE_FEE * count;
  return { unit, subtotal, fee, total: subtotal + fee };
}

// Tarjetas guardadas en la cuenta. Se usa primero la que la persona eligió en su perfil.
export const SAVED_CARDS: SavedCard[] = [
  { method: 'debit-card', brand: 'Visa', label: 'Visa débito', last4: '4821' },
  { method: 'credit-card', brand: 'Mastercard', label: 'Mastercard crédito', last4: '7305' },
];
export function defaultCard(preferred: PaymentMethod): SavedCard {
  return SAVED_CARDS.find(card => card.method === preferred) || SAVED_CARDS[0];
}

const CODE_CHARS = 'ACDEFGHJKMNPQRTUVWXY34679';
export function ticketCode(seed: string) {
  let h = hash(seed);
  let code = '';
  for (let i = 0; i < 8; i++) { code += CODE_CHARS[h % CODE_CHARS.length]; h = Math.imul(h ^ (h >>> 13), 2654435761) >>> 0; }
  return `${code.slice(0, 4)}-${code.slice(4)}`;
}

export const formatMoney = (value: number) => `$${Math.round(value).toLocaleString('es-AR')}`;

// Descripción de la gestión: 7 partes separadas por « · », leídas por taskFields() en Mis gestiones.
export function purchaseDescription(p: { movie: string; when: string; cinema: string; count: number; seats: string[]; total: number; code: string }) {
  return [p.movie, p.when, p.cinema, `${p.count} ${p.count === 1 ? 'entrada' : 'entradas'}`, `Butacas ${p.seats.join(', ')}`, `Pagado ${formatMoney(p.total)}`, `Código ${p.code}`].join(' · ');
}
export function isPurchasedCinema(description: string) {
  return / · Pagado \$[\d.]+ · Código [A-Z0-9-]+$/.test(description);
}
export function purchaseCode(description: string) {
  return description.match(/Código ([A-Z0-9-]+)$/)?.[1] || '';
}
