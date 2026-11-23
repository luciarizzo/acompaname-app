// Guion del modo presentación: recorre la app desde crear la cuenta hasta ir al cine, sacar un turno y pedir un viaje.
// Cada paso dice qué mostrar y a qué pantalla llevar la app con «Ir a esta pantalla».

export type PresentationTarget = 'entry' | 'signup' | 'onboarding' | 'home' | 'cinema' | 'appointment' | 'trip' | 'tasks' | 'settings';
export interface PresentationStep { id: string; title: string; target: PresentationTarget; intro: string; points: string[] }

export const PRESENTATION_STEPS: PresentationStep[] = [
  {
    id: 'bienvenida', title: 'La entrada a Acompáñame', target: 'entry',
    intro: 'Acompáñame ayuda a personas mayores y con discapacidad a resolver gestiones digitales, paso a paso y con preguntas simples.',
    points: ['Se puede usar sin cuenta o con una cuenta.', 'Con cuenta, los datos y las gestiones están en cualquier celular.'],
  },
  {
    id: 'cuenta', title: 'Crear la cuenta', target: 'signup',
    intro: 'La forma más simple de entrar es con Google: no hay que inventar ni recordar una contraseña.',
    points: ['Mostrá «Continuar con Google».', 'También se puede crear con mail y contraseña: la cuenta queda lista en el momento.'],
  },
  {
    id: 'configuracion', title: 'Configuración inicial', target: 'onboarding',
    intro: 'La primera vez, la app pregunta lo mínimo para adaptarse a la persona.',
    points: ['Para quién se prepara la app: para uno mismo o para ayudar a otra persona.', 'Nombre y ciudad (de la lista oficial de localidades): turnos y viajes se buscan ahí.', 'Preferencias de accesibilidad: texto grande, contraste alto y lectura en voz alta.', 'Hasta dos contactos de confianza para pedir ayuda.'],
  },
  {
    id: 'accesibilidad', title: 'Accesibilidad en todo momento', target: 'home',
    intro: 'Arriba a la derecha están siempre las tres ayudas visuales y de lectura.',
    points: ['🔊 Escuchar la pantalla en voz alta.', 'Aa: cambiar el tamaño del texto.', '◐: activar el contraste alto.', 'El botón «Pedir ayuda» llama a un contacto de confianza.'],
  },
  {
    id: 'inicio', title: 'El inicio', target: 'home',
    intro: 'La persona puede decir o escribir lo que necesita con sus palabras, o tocar una opción.',
    points: ['Probá decir «quiero sacar un turno con el cardiólogo».', 'Opciones grandes: ir al cine, sacar un turno, pedir un viaje.'],
  },
  {
    id: 'cine-funcion', title: 'Ir al cine: elegir la función', target: 'cinema',
    intro: 'Cartelera y horarios reales de Cinemark y Showcase, cerca de la ciudad de la persona.',
    points: ['Elegí la cadena y el complejo.', 'Elegí la película (con su afiche), el día en el calendario y el horario.', 'Elegí la cantidad de entradas.'],
  },
  {
    id: 'cine-butacas', title: 'Ir al cine: elegir las butacas', target: 'cinema',
    intro: 'Dos formas de elegir, para que nadie quede afuera.',
    points: ['Botones grandes: «Adelante», «En el medio», «Al fondo» o «Junto al pasillo».', 'O tocar los asientos en el plano de la sala.'],
  },
  {
    id: 'cine-pago', title: 'Ir al cine: pagar y recibir la entrada', target: 'cinema',
    intro: 'Se paga con la tarjeta guardada en la cuenta, con un solo toque.',
    points: ['Resumen con precio, cargo por servicio y total.', 'La entrada tiene un código para mostrar en la sala y queda en Mis gestiones.'],
  },
  {
    id: 'turno', title: 'Sacar un turno médico', target: 'appointment',
    intro: 'Se elige la especialidad y aparecen pocos horarios, repartidos en distintos días, en la ciudad de la persona.',
    points: ['Elegí la especialidad y un horario.', 'Confirmá: el turno queda reservado con un código.', 'Se puede cancelar desde Mis gestiones.'],
  },
  {
    id: 'viaje', title: 'Pedir un viaje', target: 'trip',
    intro: 'Como una app de autos, pero con pasos claros y direcciones guardadas.',
    points: ['Elegí destino y origen: se escriben y se tocan de la lista (por ejemplo «Hospital…»).', 'Elegí «Auto» o «Auto con más espacio», con precio y tiempo de llegada.', 'Seguimiento en vivo: conductor, patente, PIN y llegada.'],
  },
  {
    id: 'gestiones', title: 'Mis gestiones', target: 'tasks',
    intro: 'Todo lo que se hizo queda en un solo lugar.',
    points: ['Entradas de cine con su código.', 'Turno reservado, con la opción de cancelarlo.', 'Viajes realizados.'],
  },
  {
    id: 'ajustes', title: 'Mi configuración', target: 'settings',
    intro: 'Se puede cambiar todo sin empezar de nuevo.',
    points: ['Nombre, ciudad y para quién es la app.', 'Texto grande, contraste alto y lectura en voz alta.', 'Medio de pago preferido.'],
  },
  {
    id: 'cierre', title: 'Fin del recorrido', target: 'home',
    intro: 'Acompáñame: menos pasos, preguntas simples y ayuda siempre a mano.',
    points: ['Podés volver a cualquier paso con «Anterior».', 'Para salir del modo presentación, tocá «Salir».'],
  },
];

const ENABLED_KEY = 'acompaname-presentacion';
const STEP_KEY = 'acompaname-presentacion-paso';

export function loadPresentation(): { enabled: boolean; step: number } {
  try {
    const params = new URLSearchParams(window.location.search);
    if (params.get('presentacion') === '1') localStorage.setItem(ENABLED_KEY, 'true');
    if (params.get('presentacion') === '0') localStorage.removeItem(ENABLED_KEY);
    const step = Number(localStorage.getItem(STEP_KEY) || 0);
    return { enabled: localStorage.getItem(ENABLED_KEY) === 'true', step: Number.isInteger(step) && step >= 0 && step < PRESENTATION_STEPS.length ? step : 0 };
  } catch { return { enabled: false, step: 0 }; }
}
export function savePresentation(enabled: boolean, step: number) {
  try {
    if (enabled) localStorage.setItem(ENABLED_KEY, 'true'); else localStorage.removeItem(ENABLED_KEY);
    localStorage.setItem(STEP_KEY, String(step));
  } catch { /* sin almacenamiento: el modo dura mientras la pestaña esté abierta */ }
}
