import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Check, Clapperboard, CreditCard, DoorOpen, Star, Ticket } from 'lucide-react';
import { StatusMessage } from './StatusMessage';
import { saveTask } from '../utils/storage';
import type { PaymentMethod } from '../utils/profile';
import {
  AISLE_AFTER, ROWS, SAVED_CARDS, SEAT_ZONES, seatsInZone, type SeatZone, defaultCard, formatMoney, purchaseDescription, describeSeats, seatLabel, seatMap, ticketCode, totals, type SavedCard,
} from '../utils/cinemaCheckout';

// Compra de entradas dentro de Acompáñame, después de elegir la función:
// butacas → pago con la tarjeta guardada → entrada con código.
export interface CinemaFunction { id: string; movie: string; cinema: string; dateLabel: string; time: string; room?: string; format?: string; available?: number | null; poster?: string }
interface Props { show: CinemaFunction; count: number; preferredPaymentMethod: PaymentMethod; onBack: () => void; onSaved: () => void; onHome: () => void; onStepChange?: () => void }
type Step = 'seats' | 'payment' | 'processing' | 'done';

export function CinemaCheckout({ show, count, preferredPaymentMethod, onBack, onSaved, onHome, onStepChange }: Props) {
  const seats = useMemo(() => seatMap(show.id, show.available ?? null), [show.id, show.available]);
  const [step, setStep] = useState<Step>('seats');
  const [chosen, setChosen] = useState<string[]>([]);
  const [zone, setZone] = useState<SeatZone | null>(null);
  const mapRef = useRef<HTMLDivElement>(null);
  const [card, setCard] = useState<SavedCard>(() => defaultCard(preferredPaymentMethod));
  const [notice, setNotice] = useState('');
  const [code, setCode] = useState('');
  const savedRef = useRef(false);
  const price = totals(show.format || '', count);
  const sortedChosen = [...chosen].sort((a, b) => a.localeCompare(b, 'es', { numeric: true }));
  useEffect(() => { onStepChange?.(); window.scrollTo?.(0, 0); }, [step]);

  // Botones grandes: eligen los asientos en la zona pedida y los marcan en el plano.
  const chooseZone = (option: typeof SEAT_ZONES[number]) => {
    const result = seatsInZone(seats, count, option.id);
    setZone(option.id);
    setChosen(result.ids);
    setNotice(result.exact ? '' : `No quedan ${count === 1 ? 'lugares' : `${count} lugares juntos`} ${option.label.toLowerCase()}. Te elegimos los más cercanos.`);
    window.setTimeout(() => mapRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'center' }), 50);
  };
  const toggle = (id: string) => {
    setNotice('');
    setZone(null);
    if (chosen.includes(id)) { setChosen(chosen.filter(x => x !== id)); return; }
    if (chosen.length >= count) { setNotice(count === 1 ? 'Ya elegiste tu butaca. Tocala de nuevo para cambiarla.' : `Ya elegiste ${count} butacas. Tocá una elegida para cambiarla.`); return; }
    setChosen([...chosen, id]);
  };

  const pay = () => {
    setStep('processing');
    window.setTimeout(() => {
      const newCode = ticketCode(`${show.id}-${sortedChosen.join('')}-${Date.now()}`);
      setCode(newCode);
      if (!savedRef.current) {
        savedRef.current = true;
        saveTask({
          id: crypto.randomUUID(), kind: 'cinema', title: 'Entradas de cine',
          description: purchaseDescription({ movie: show.movie, when: `${show.dateLabel} ${show.time}`, cinema: show.cinema, count, seats: sortedChosen, total: price.total, code: newCode }),
          createdAt: new Date().toISOString(), mode: 'real',
        });
      }
      setStep('done');
    }, 2200);
  };

  const summary = <div className="confirm-details">
    <p><span>Película</span><strong>{show.movie}</strong></p>
    <p><span>Cine</span><strong>{show.cinema}</strong></p>
    <p><span>Fecha y hora</span><strong>{show.dateLabel} · {show.time}</strong></p>
    {(show.room || show.format) && <p><span>Sala</span><strong>{[show.room ? `Sala ${show.room}` : '', show.format].filter(Boolean).join(' · ')}</strong></p>}
    {sortedChosen.length > 0 && <p><span>Butacas</span><strong>{sortedChosen.join(', ')}</strong></p>}
  </div>;

  if (step === 'seats') return <>
    <div className="flow-heading"><h1>{count === 1 ? 'Elegí tu butaca' : `Elegí ${count} butacas`}</h1><p>Tocá un botón y elegimos por vos, o tocá los asientos en el plano.</p></div>
    <section className="form-card">
      <h2 className="seat-zone-title">¿Dónde preferís sentarte?</h2>
      <div className="seat-zones">{SEAT_ZONES.map(option => {
        const Icon = { front: ArrowUp, middle: Star, back: ArrowDown, aisle: DoorOpen }[option.id];
        return <button key={option.id} type="button" aria-pressed={zone === option.id} className={`seat-zone${zone === option.id ? ' chosen' : ''}`} onClick={() => chooseZone(option)}>
          <Icon size={26} aria-hidden="true"/><strong>{option.label}</strong><small>{option.hint}</small>
        </button>;
      })}</div>
      <p className="seat-zone-or">O tocá los asientos en el plano:</p>
      <div className="seat-legend" aria-hidden="true"><span><i className="seat-dot free"/> Libre</span><span><i className="seat-dot taken"/> Ocupada</span><span><i className="seat-dot mine"/> Tu elección</span></div>
      <div className="seat-map" role="group" aria-label="Plano de la sala" ref={mapRef}>
        <div className="seat-screen">PANTALLA</div>
        {ROWS.map(row => <div className="seat-row" key={row}>
          <span className="seat-row-label" aria-hidden="true">{row}</span>
          {seats.filter(s => s.row === row).map(seat => {
            const mine = chosen.includes(seat.id);
            return <button key={seat.id} type="button" disabled={seat.taken} aria-pressed={mine}
              aria-label={`${seatLabel(seat.id)}${seat.taken ? ', ocupada' : mine ? ', elegida' : ', libre'}`}
              className={`seat${seat.taken ? ' taken' : ''}${mine ? ' mine' : ''}${seat.number === AISLE_AFTER ? ' aisle' : ''}`} onClick={() => toggle(seat.id)}>
              {mine ? <Check size={14}/> : seat.number}
            </button>;
          })}
          <span className="seat-row-label" aria-hidden="true">{row}</span>
        </div>)}
      </div>
      <p className="seat-count" role="status">{chosen.length === 0 ? `Elegí ${count === 1 ? '1 butaca' : `${count} butacas`}.` : `Elegiste ${describeSeats(sortedChosen)}.`}{chosen.length > 0 && chosen.length < count ? ` Te ${count - chosen.length === 1 ? 'falta 1' : `faltan ${count - chosen.length}`}.` : ''}</p>
      {notice && <StatusMessage kind="info">{notice}</StatusMessage>}
      <button className="primary-button full-button" disabled={chosen.length !== count} onClick={() => setStep('payment')}>Continuar al pago <ArrowRight size={19}/></button>
      <button className="text-button full-button" onClick={onBack}><ArrowLeft size={17}/> Cambiar función o entradas</button>
    </section>
  </>;

  if (step === 'payment' || step === 'processing') return <>
    <div className="flow-heading"><h1>Pagá tus entradas</h1><p>Revisá los datos y confirmá el pago.</p></div>
    <section className="confirm-card">
      <div className="confirm-icon"><Clapperboard size={24}/></div>
      <h2>{show.movie}</h2>
      {summary}
      <div className="price-lines">
        <p><span>{count} {count === 1 ? 'entrada' : 'entradas'} × {formatMoney(price.unit)}</span><span>{formatMoney(price.subtotal)}</span></p>
        <p><span>Cargo por servicio</span><span>{formatMoney(price.fee)}</span></p>
        <p className="price-total"><span>Total</span><span>{formatMoney(price.total)}</span></p>
      </div>
      <p className="field-label" style={{ marginBottom: 8 }}>Pagás con</p>
      <div className="cinema-choices">{SAVED_CARDS.map(option => <button key={option.method} type="button" aria-pressed={card.method === option.method} disabled={step === 'processing'}
        className={`cinema-pick${card.method === option.method ? ' selected' : ''}`} onClick={() => setCard(option)}>
        <span className="cinema-pick-icon"><CreditCard size={21}/></span>
        <span className="cinema-pick-copy"><strong>{option.label} •••• {option.last4}</strong><small>{option.method === 'credit-card' ? 'En 1 pago' : 'Se debita de tu cuenta'}</small></span>
        {card.method === option.method && <span className="selected-indicator" aria-hidden="true">Elegida</span>}
      </button>)}</div>
      {step === 'processing'
        ? <StatusMessage kind="loading">Procesando el pago…</StatusMessage>
        : <button className="primary-button full-button" onClick={pay}><CreditCard size={19}/> Pagar {formatMoney(price.total)}</button>}
      {step === 'payment' && <button className="secondary-button full-button" onClick={() => setStep('seats')}>Cambiar butacas</button>}
    </section>
  </>;

  return <section className="done-card ticket-card">
    <span className="done-check"><Check size={28}/></span>
    <h1>¡Listo, ya tenés tus entradas!</h1>
    <p>Pagaste {formatMoney(price.total)} con {card.label} •••• {card.last4}.</p>
    <div className="ticket">
      <div className="ticket-head"><Ticket size={20}/> <strong>{show.movie}</strong></div>
      {summary}
      <TicketCode code={code}/>
      <p className="ticket-code">{code}</p>
      <p className="ticket-hint">Mostrá este código en la entrada de la sala. También lo tenés en Mis gestiones.</p>
    </div>
    <button className="primary-button full-button" onClick={onSaved}>Ir a Mis gestiones <ArrowRight size={18}/></button>
    <button className="text-button" onClick={onHome}>Volver al inicio</button>
  </section>;
}

// Dibujo del código de la entrada (cuadrícula generada a partir del código).
function TicketCode({ code }: { code: string }) {
  const size = 21;
  const cells: boolean[] = [];
  let h = 0;
  for (const c of code) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  for (let i = 0; i < size * size; i++) { h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0; cells.push((h & 3) === 0 || (h & 7) === 3); }
  const finder = (x: number, y: number) => {
    const inBox = (ox: number, oy: number) => x >= ox && x < ox + 7 && y >= oy && y < oy + 7;
    const ring = (ox: number, oy: number) => { const dx = x - ox, dy = y - oy; return dx === 0 || dy === 0 || dx === 6 || dy === 6 || (dx >= 2 && dx <= 4 && dy >= 2 && dy <= 4); };
    if (inBox(0, 0)) return ring(0, 0);
    if (inBox(size - 7, 0)) return ring(size - 7, 0);
    if (inBox(0, size - 7)) return ring(0, size - 7);
    return null;
  };
  return <svg className="ticket-qr" viewBox={`-1 -1 ${size + 2} ${size + 2}`} role="img" aria-label={`Código de la entrada ${code}`}>
    <rect x={-1} y={-1} width={size + 2} height={size + 2} fill="#fff"/>
    {cells.map((on, i) => { const x = i % size, y = Math.floor(i / size); const f = finder(x, y); return (f ?? on) ? <rect key={i} x={x} y={y} width={1} height={1} fill="#193a37"/> : null; })}
  </svg>;
}
