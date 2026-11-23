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

// "Fila F, asientos 7, 8 y 9" (agrupado por fila, más fácil de leer y de escuchar).
export function describeSeats(ids: string[]): string {
  const join = (items: string[]) => items.length > 1 ? `${items.slice(0, -1).join(', ')} y ${items[items.length - 1]}` : items[0] || '';
  const rows = [...new Set(ids.map(id => id.charAt(0)))].sort();
  return join(rows.map(row => {
    const nums = ids.filter(id => id.charAt(0) === row).map(id => Number(id.slice(1))).sort((a, b) => a - b).map(String);
    return `Fila ${row}, ${nums.length === 1 ? 'asiento' : 'asientos'} ${join(nums)}`;
  }));
}

// Zonas que se eligen con botones grandes, para quien tiene dificultad para tocar asientos chicos.
export type SeatZone = 'front' | 'middle' | 'back' | 'aisle';
export const SEAT_ZONES: { id: SeatZone; label: string; hint: string }[] = [
  { id: 'front', label: 'Adelante', hint: 'Cerca de la pantalla' },
  { id: 'middle', label: 'En el medio', hint: 'Los mejores lugares' },
  { id: 'back', label: 'Al fondo', hint: 'Lejos de la pantalla' },
  { id: 'aisle', label: 'Junto al pasillo', hint: 'Para entrar y salir fácil' },
];
// Filas de cada zona, de la preferida a la menos preferida.
const ZONE_ROWS: Record<SeatZone, string[]> = {
  front: ['C', 'B', 'D', 'A'],
  middle: ['F', 'E', 'G', 'D'],
  back: ['H', 'I', 'J', 'G'],
  aisle: ['F', 'E', 'G', 'D', 'H', 'C', 'I', 'B', 'J', 'A'],
};
const ALL_ROWS_BY_PREFERENCE = ['F', 'E', 'G', 'D', 'H', 'C', 'I', 'B', 'J', 'A'];

function searchBlock(seats: Seat[], count: number, rows: string[], zone: SeatZone) {
  const center = (SEATS_PER_ROW + 1) / 2;
  let best: { ids: string[]; score: number } | null = null;
  rows.forEach((row, rowRank) => {
    const inRow = seats.filter(s => s.row === row);
    for (let start = 1; start + count - 1 <= SEATS_PER_ROW; start++) {
      const end = start + count - 1;
      const block = inRow.filter(s => s.number >= start && s.number <= end);
      if (block.length !== count || block.some(s => s.taken)) continue;
      const crossesAisle = start <= AISLE_AFTER && end > AISLE_AFTER;
      // Junto al pasillo: el grupo tiene que tocar el pasillo central o un costado de la fila.
      const touchesAisle = end === AISLE_AFTER || start === AISLE_AFTER + 1 || start === 1 || end === SEATS_PER_ROW;
      if (zone === 'aisle' && (!touchesAisle || crossesAisle)) continue;
      const centerDistance = Math.abs(start + (count - 1) / 2 - center);
      const score = rowRank * 3 + (zone === 'aisle' ? (start === 1 || end === SEATS_PER_ROW ? 1 : 0) : centerDistance) + (crossesAisle ? 1.5 : 0);
      if (!best || score < best.score) best = { ids: block.map(s => s.id), score };
    }
  });
  return best ? (best as { ids: string[] }).ids : null;
}

// Elige asientos juntos, en la misma fila, en la zona pedida.
// exact es false cuando en esa zona no había lugares juntos y se eligieron los más cercanos.
export function seatsInZone(seats: Seat[], count: number, zone: SeatZone): { ids: string[]; exact: boolean } {
  const inZone = searchBlock(seats, count, ZONE_ROWS[zone], zone);
  if (inZone) return { ids: inZone, exact: true };
  const anywhere = searchBlock(seats, count, ALL_ROWS_BY_PREFERENCE, 'middle');
  if (anywhere) return { ids: anywhere, exact: false };
  return { ids: seats.filter(s => !s.taken).slice(0, count).map(s => s.id), exact: false }; // sin lugares juntos: los primeros libres
}

// "Elegir por mí": los mejores lugares, en el medio de la sala.
export function bestSeats(seats: Seat[], count: number): string[] {
  return seatsInZone(seats, count, 'middle').ids;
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
