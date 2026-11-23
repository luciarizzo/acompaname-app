import { CinemaCheckout } from '../components/CinemaCheckout';
import type { PaymentMethod } from '../utils/profile';
import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Clapperboard, ExternalLink, Search, Film } from 'lucide-react';
import { CinemaDateCalendar } from '../components/CinemaDateCalendar';
import { CinemaLoading } from '../components/CinemaLoading';
import { functionRequest } from '../services/common';
import { formatCinemaDate, ticketAmounts } from '../data/cinemaOptions';
import { loadFlowDraft, removeFlowDraft, saveFlowDraft } from '../utils/flowDraft';
import { matchesCinemarkCity } from '../utils/cinemaLocation';

type Theater = { id: string; name: string; slug: string; city: string; region: string; address: string };
type Showtime = { id: string; movieId: string; movie: string; date: string; time: string; room: string; format: string; language: string; available: number | null; poster?: string; slug?: string };
type Step = 'theater' | 'movie' | 'date' | 'time' | 'tickets' | 'review' | 'done';
type Draft = { step: Step; theaterId: string; movieId: string; date: string; timeId: string; count: string };
const steps: Step[] = ['theater', 'movie', 'date', 'time', 'tickets', 'review', 'done'];
const normalize = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const movieKey = (value: string) => normalize(value).replace(/\s+/g, ' ').trim();

export function CinemarkLiveFlow({ city, preferredPaymentMethod = '', onBack, onHome, onSaved, onStepChange }: { city: string; preferredPaymentMethod?: PaymentMethod; onBack: () => void; onHome: () => void; onSaved: () => void; onStepChange: () => void }) {
  const [previous] = useState(() => loadFlowDraft<Draft>('cinemark-live'));
  const [resume, setResume] = useState(!!previous);
  const [step, setStep] = useState<Step>(previous && steps.includes(previous.step) && previous.step !== 'done' ? previous.step : 'theater');
  const [theaterId, setTheaterId] = useState(previous?.theaterId || '');
  const [movieId, setMovieId] = useState(previous?.movieId || '');
  const [date, setDate] = useState(previous?.date || '');
  const [timeId, setTimeId] = useState(previous?.timeId || '');
  const [count, setCount] = useState(previous?.count || '1');
  const [query, setQuery] = useState('');
  const [showAllTheaters, setShowAllTheaters] = useState(false);
  const [theaters, setTheaters] = useState<Theater[]>([]);
  const [showtimes, setShowtimes] = useState<Showtime[]>([]);
  const [theatersLoading, setTheatersLoading] = useState(true);
  const [showtimesLoading, setShowtimesLoading] = useState(false);
  const [theatersError, setTheatersError] = useState('');
  const [showtimesError, setShowtimesError] = useState('');
  const theater = theaters.find(x => x.id === theaterId);
  // Cinemark devuelve IDs distintos para formatos/variantes de una misma película.
  // La selección representa el título, sin perder las funciones de los otros IDs.
  const availableMovies = useMemo(() => {
    const grouped = new Map<string, { id: string; name: string; poster: string; slug: string }>();
    for (const session of showtimes) {
      const key = movieKey(session.movie);
      const previous = grouped.get(key);
      grouped.set(key, { id: key, name: previous?.name || session.movie,
        poster: previous?.poster || session.poster || '', slug: previous?.slug || session.slug || '' });
    }
    return [...grouped.values()];
  }, [showtimes]);
  const dates = useMemo(() => [...new Set(showtimes.filter(x => movieKey(x.movie) === movieId).map(x => x.date))].sort(), [showtimes, movieId]);
  const times = useMemo(() => showtimes.filter(x => movieKey(x.movie) === movieId && x.date === date).sort((a,b) => a.time.localeCompare(b.time)), [showtimes, movieId, date]);
  const selectedMovie = availableMovies.find(x => x.id === movieId);
  const selectedTime = times.find(x => x.id === timeId);
  const index = steps.indexOf(step);
  useEffect(() => { onStepChange(); }, [step]);
  useEffect(() => {
    if (resume) return;
    if (step === 'done' || (step === 'theater' && !theaterId)) { removeFlowDraft('cinemark-live'); return; }
    saveFlowDraft('cinemark-live', { step, theaterId, movieId, date, timeId, count } satisfies Draft);
  }, [resume, step, theaterId, movieId, date, timeId, count]);
  useEffect(() => {
    if (resume) return;
    let active = true;
    setTheatersLoading(true); setTheatersError('');
    functionRequest<{ theaters: Theater[] }>('cinemark-live', { action: 'theaters' })
      .then(result => { if (active) setTheaters(result.theaters); })
      .catch(err => { if (active) setTheatersError(String(err.message || err)); })
      .finally(() => { if (active) setTheatersLoading(false); });
    return () => { active = false; };
  }, [resume]);
  useEffect(() => {
    if (resume || !theaterId) return;
    let active = true;
    setShowtimesLoading(true); setShowtimesError(''); setShowtimes([]);
    functionRequest<{ showtimes: Showtime[] }>('cinemark-live', { action: 'showtimes', theaterId })
      .then(result => { if (active) setShowtimes(result.showtimes); })
      .catch(err => { if (active) setShowtimesError(String(err.message || err)); })
      .finally(() => { if (active) setShowtimesLoading(false); });
    return () => { active = false; };
  }, [resume, theaterId]);
  const localTheaters = theaters.filter(x => matchesCinemarkCity(city, x));
  const filteredTheaters = (showAllTheaters ? theaters : localTheaters).filter(x => {
    const text = normalize([x.name, x.city, x.region, x.address].join(' '));
    return text.includes(normalize(query.trim()));
  }).sort((a,b) => {
    const relevant = (x: Theater) => matchesCinemarkCity(city, x) ? 1 : 0;
    return relevant(b) - relevant(a) || a.name.localeCompare(b.name);
  });
  const choose = (label: string, detail: string, chosen: boolean, action: () => void, disabled = false) =>
    <button type="button" aria-pressed={chosen} disabled={disabled} className={`cinema-pick${chosen ? ' selected' : ''}`} onClick={action}><span className="cinema-pick-copy"><strong>{label}</strong>{detail && <small>{detail}</small>}</span>{chosen && <span className="selected-indicator" aria-hidden="true">Elegido</span>}</button>;
  const busy = step === 'theater' ? theatersLoading : ['movie','date','time'].includes(step) ? showtimesLoading : false;
  const error = step === 'theater' ? theatersError : ['movie','date','time'].includes(step) ? showtimesError : '';
  const allowed = step === 'theater' ? !!theater : step === 'movie' ? !!selectedMovie : step === 'date' ? dates.includes(date) : step === 'time' ? !!selectedTime && selectedTime.available !== 0 : true;
  const reset = () => { removeFlowDraft('cinema'); removeFlowDraft('cinemark-live'); setStep('theater'); setTheaterId(''); setMovieId(''); setDate(''); setTimeId(''); setCount('1'); setResume(false); };
  return <main id="main" className="page flow-page cinema-flow">
    <div className="flow-top"><button className="back-button" onClick={() => index === 0 ? onBack() : step === 'done' ? onHome() : setStep(steps[index-1])}><ArrowLeft size={20}/> Volver</button>{step !== 'done' && <button className="home-link" onClick={onHome}>Ir al inicio</button>}</div>
    {resume && <section className="draft-resume"><h2>Tenías una salida al cine sin terminar</h2><p>Podés retomarla o empezar de nuevo; no reservamos entradas.</p><div className="draft-resume-actions"><button className="primary-button" onClick={() => setResume(false)}>Retomar</button><button className="secondary-button" onClick={reset}>Empezar de nuevo</button></div></section>}
    <div className="flow-progress"><span className="flow-mark"><Clapperboard size={20}/></span><span>Cinemark · funciones reales</span><span className="step-label">{step === 'done' ? 'Listo' : step === 'review' ? 'Butacas y pago' : `Paso ${index+1} de 5`}</span></div>
    {!resume && !['review','done'].includes(step) && <>
      <div className="flow-heading"><h1>{({ theater: 'Elegí un complejo Cinemark', movie: '¿Qué película querés ver?', date: '¿Qué día querés ir?', time: '¿Qué función preferís?', tickets: '¿Cuántas entradas?' } as Record<string,string>)[step]}</h1><p>{step === 'theater' ? 'Primero aparecen complejos cercanos a tu localidad cuando hay coincidencias.' : 'Opciones informadas por Cinemark, sujetas a cambios hasta la compra.'}</p></div>
      <section className="form-card">
        {busy && <CinemaLoading message={step === 'theater' ? 'Buscando complejos disponibles…' : 'Cargando películas y funciones reales…'}/>}
        {error && <p role="alert" className="inline-message">{error}</p>}
        {(!!error || (!busy && step === 'movie' && !availableMovies.length)) && <p><a href="https://www.cinemark.com.ar/" target="_blank" rel="noopener noreferrer">Consultar la cartelera en Cinemark <ExternalLink size={15}/></a></p>}
        {step === 'theater' && !busy && <><label htmlFor="cinemark-search" className="cinema-search-label">Buscar complejo</label><div className="cinema-search"><Search size={21} aria-hidden="true"/><input id="cinemark-search" type="search" value={query} placeholder="Ej.: Palermo, Abasto…" onChange={e=>setQuery(e.target.value)}/></div><p className="cinema-result-count">{showAllTheaters ? 'Todos los complejos' : `Complejos de ${city || 'tu zona'}`} · {filteredTheaters.length} resultados</p><div className="cinema-choices cinema-theater-choices">{filteredTheaters.map(x => <div key={x.id}>{choose(x.name, [x.city,x.address].filter(Boolean).join(' · '), theaterId === x.id, () => { setTheaterId(x.id); setMovieId(''); setDate(''); setTimeId(''); setQuery(''); })}</div>)}</div>{!filteredTheaters.length && <p>No encontramos complejos en esta zona con ese nombre.</p>}<button type="button" className="text-button cinema-location-toggle" onClick={()=>{setShowAllTheaters(value=>!value);setQuery('');}}>{showAllTheaters ? 'Mostrar solo mi zona' : 'Ver complejos de otras zonas'}</button></>}
        {step === 'movie' && !busy && <><label htmlFor="cinemark-movie-search" className="cinema-search-label">Buscar película</label><div className="cinema-search"><Search size={21} aria-hidden="true"/><input id="cinemark-movie-search" type="search" placeholder="Escribí parte del título…" value={query} onChange={e=>setQuery(e.target.value)}/></div><p className="cinema-result-count">{availableMovies.filter(x=>normalize(x.name).includes(normalize(query.trim()))).length} películas encontradas</p><div className="cinema-movie-grid">{availableMovies.filter(x=>normalize(x.name).includes(normalize(query.trim()))).map(x => <button key={x.id} type="button" className={`cinema-movie-card${!x.poster?' no-poster':''}${movieId===x.id?' selected':''}`} aria-pressed={movieId===x.id} onClick={()=>{setMovieId(x.id);setDate('');setTimeId('');}}>{x.poster ? <img loading="lazy" src={x.poster} alt=""/> : <span className="cinema-movie-placeholder"><Film size={36}/></span>}<span className="cinema-movie-title">{x.name}</span>{movieId===x.id && <span className="cinema-movie-selected">✓ Elegida</span>}</button>)}</div>{!availableMovies.length && !error && <p>No hay funciones publicadas en este complejo.</p>}</>}
        {step === 'date' && !busy && <CinemaDateCalendar dates={dates} selected={date} onSelect={x=>{setDate(x);setTimeId('');}}/>}
        {step === 'time' && !busy && <div className="cinema-choices">{times.map(x => <div key={x.id}>{choose(x.time + (x.available === 0 ? ' · Sin lugares' : ''), [x.format,x.language,x.room ? `Sala ${x.room}` : '',x.available !== null ? `${x.available} lugares disponibles` : ''].filter(Boolean).join(' · '), timeId === x.id, () => setTimeId(x.id), x.available === 0)}</div>)}</div>}
        {step === 'tickets' && <div className="cinema-choices cinema-quantity">{ticketAmounts.map(x=><button key={x} type="button" aria-pressed={count === x} className={`choice-button${count === x ? ' chosen' : ''}`} onClick={()=>setCount(x)}>{x} {x === '1' ? 'entrada' : 'entradas'}</button>)}</div>}
        <button className="primary-button full-button" disabled={!allowed || busy || !!error} onClick={()=>setStep(steps[index+1])}>Continuar <ArrowRight size={19}/></button>
      </section>
    </>}
    {!resume && step === 'review' && theater && selectedMovie && selectedTime && <CinemaCheckout
      show={{ id: `cinemark-${theater.id}-${selectedTime.id}`, movie: selectedMovie.name, cinema: `Cinemark ${theater.name}`, dateLabel: formatCinemaDate(date), time: selectedTime.time, room: selectedTime.room || undefined, format: selectedTime.format, available: selectedTime.available }}
      count={Number(count)} preferredPaymentMethod={preferredPaymentMethod} onBack={() => setStep('tickets')} onSaved={() => { removeFlowDraft('cinemark-live'); onSaved(); }} onHome={() => { removeFlowDraft('cinemark-live'); onHome(); }} onStepChange={onStepChange}/>}
  </main>;
}
