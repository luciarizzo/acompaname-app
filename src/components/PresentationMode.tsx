import { useState } from 'react';
import { ArrowLeft, ArrowRight, ChevronDown, ChevronUp, MonitorPlay, Navigation, X } from 'lucide-react';
import { PRESENTATION_STEPS, type PresentationTarget } from '../data/presentationSteps';

// Modo presentación: banner arriba de todo y un panel con el guion de la demo guiada.
// El panel se puede achicar para que la pantalla de la app quede a la vista.
interface Props { step: number; onStep: (step: number) => void; onGoTo: (target: PresentationTarget) => void; onExit: () => void }

export function PresentationBanner({ step, onExit, guideOpen, onToggleGuide }: { step: number; onExit: () => void; guideOpen: boolean; onToggleGuide: () => void }) {
  const current = PRESENTATION_STEPS[step];
  return <div className="presentation-banner" role="region" aria-label="Modo presentación">
    <span className="presentation-badge"><MonitorPlay size={16} aria-hidden="true"/> Modo presentación</span>
    <span className="presentation-progress">Paso {step + 1} de {PRESENTATION_STEPS.length} · {current.title}</span>
    <span className="presentation-banner-actions">
      <button type="button" onClick={onToggleGuide} aria-expanded={guideOpen}>{guideOpen ? <ChevronUp size={16}/> : <ChevronDown size={16}/>} {guideOpen ? 'Ocultar guía' : 'Ver guía'}</button>
      <button type="button" onClick={onExit}><X size={16}/> Salir</button>
    </span>
  </div>;
}

export function PresentationGuide({ step, onStep, onGoTo, onExit }: Props) {
  const current = PRESENTATION_STEPS[step];
  const last = step === PRESENTATION_STEPS.length - 1;
  // Al pasar de paso, la app va sola a la pantalla del paso nuevo si es otra.
  const move = (next: number) => {
    const target = PRESENTATION_STEPS[next];
    if (target.target !== current.target) onGoTo(target.target);
    onStep(next);
  };
  return <aside className="presentation-guide" aria-label={`Guía de la presentación: ${current.title}`}>
    <p className="presentation-guide-step">Paso {step + 1} de {PRESENTATION_STEPS.length}</p>
    <h2>{current.title}</h2>
    <p>{current.intro}</p>
    <ul>{current.points.map(point => <li key={point}>{point}</li>)}</ul>
    <button type="button" className="secondary-button full-button" onClick={() => onGoTo(current.target)}><Navigation size={17}/> Ir a esta pantalla</button>
    <div className="presentation-guide-nav">
      <button type="button" className="secondary-button" disabled={step === 0} onClick={() => move(step - 1)}><ArrowLeft size={17}/> Anterior</button>
      {last
        ? <button type="button" className="primary-button" onClick={onExit}>Terminar</button>
        : <button type="button" className="primary-button" onClick={() => move(step + 1)}>Siguiente <ArrowRight size={17}/></button>}
    </div>
  </aside>;
}

// Interruptor para activar o desactivar el modo (en la pantalla de entrada y en Mi configuración).
export function PresentationToggle({ enabled, onChange }: { enabled: boolean; onChange: (enabled: boolean) => void }) {
  return <button type="button" role="switch" aria-checked={enabled} className={`presentation-toggle${enabled ? ' on' : ''}`} onClick={() => onChange(!enabled)}>
    <span className="presentation-toggle-track" aria-hidden="true"><span className="presentation-toggle-thumb"/></span>
    <span><strong>Modo presentación</strong><small>{enabled ? 'Activado: recorrido guiado de la app' : 'Recorrido guiado para mostrar la app'}</small></span>
  </button>;
}

export function usePresentationGuide() {
  const [guideOpen, setGuideOpen] = useState(() => typeof window === 'undefined' || window.innerWidth > 650);
  return { guideOpen, setGuideOpen };
}
