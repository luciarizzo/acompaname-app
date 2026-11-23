# Acompáñame 2.0

Aplicación académica mobile-first para simplificar la interacción con distintos servicios digitales. Versión 2.0.0. No realiza compras, reservas ni trámites.

## Requisitos

- Node.js 20 o superior
- npm

## Iniciar localmente

```bash
npm install
npm run dev
```

Abrí la dirección local que muestra Vite (por defecto `http://localhost:5173`). `npm run dev` levanta también el back: las funciones de `netlify/functions/` responden en la misma dirección, bajo `/.netlify/functions/`. Para validar el bundle de producción:

```bash
npm run build
npm run preview
```

Los resultados demo están identificados en la interfaz y son ejemplos ficticios. Si una integración configurada falla, se muestra el error y no se reemplazan los datos silenciosamente.

La primera visita incluye una configuración de uso de cuatro pasos: para quién se prepara la app, un nombre y perfil opcionales, la ciudad, preferencias de accesibilidad y una revisión antes de guardar. La ciudad se elige de la lista oficial de localidades (Georef) y se guarda con su provincia y su ubicación. Se reutiliza en salidas, turnos y viajes para no volver a pedirla: los turnos se ofrecen en una sede de esa ciudad y las direcciones de los viajes se buscan solo ahí. Si no hay ciudad configurada, esos flujos piden elegirla primero. Estos datos se guardan solo en `localStorage` de este dispositivo. La app no guarda credenciales ni medios de pago. El único dato de salud que se guarda es el turno médico reservado (especialidad, día, horario y sede), y solo si la persona inicia sesión y lo reserva; ver «API de turnos médicos».

Durante el onboarding se pueden guardar hasta dos contactos de confianza, ambos opcionales. Los perfiles V1 existentes ven ese paso una sola vez. Después, la app muestra esos contactos y permite llamar desde el marcador del teléfono; sus datos quedan guardados solo en el dispositivo y la lista no ofrece agregar ni quitar contactos desde el uso diario. Abrir o cerrar esta ayuda no reinicia el flujo en curso. Al escribir una solicitud de salida que menciona “sábado”, la fecha se completa con el próximo sábado; el usuario puede cambiarla antes de buscar.

## Configurar la base de datos (una sola vez)

La app guarda los datos de los usuarios en Supabase. Las claves no están en el repo porque es público: cada integrante las copia a un archivo `.env` local, que nunca se sube.

1. Pedile a quien administra el proyecto que te invite a la organización de Supabase. Te llega un mail: aceptá la invitación y entrá a supabase.com.
2. En la carpeta del proyecto, copiá `.env.example` y renombrá la copia a `.env`.
3. En Supabase, abrí el proyecto `acompaname` y entrá a **Project Settings > API Keys**. Copiá estos valores en tu `.env`:
   - `VITE_SUPABASE_URL` y `SUPABASE_URL`: la URL del proyecto (por ejemplo `https://abcdefgh.supabase.co`).
   - `VITE_SUPABASE_PUBLISHABLE_KEY`: la clave que empieza con `sb_publishable_`.
   - `SUPABASE_SECRET_KEY`: la clave que empieza con `sb_secret_`.
4. Guardá el archivo. No hace falta repetir estos pasos: sirven para todas las veces que levantes el proyecto.

Nunca subas el archivo `.env` ni pegues la clave secreta en el código, en el README ni en un mensaje público: da acceso total a la base de datos.

## Proveedores de datos

La búsqueda de salidas usa una interfaz en `src/services/events/` y, al activar `VITE_ENABLE_LIVE_APIS=true`, consulta una Netlify Function para **Todas las actividades, Música, Teatro, Deportes y Otras salidas**. La función lee el listado estructurado publicado en el buscador oficial de Turismo Buenos Aires, aplica las categorías que publica el organismo y muestra el horario informado junto al enlace de cada organizador. La agenda se actualiza periódicamente; por eso solo se permiten búsquedas fechadas en los próximos siete días, y se recomienda confirmar los horarios en la fuente. En Rosario, donde no se expone un rubro estructurado en las tarjetas, se clasifica de manera conservadora por palabras del título; los casos ambiguos quedan en «Otras salidas» y también aparecen en «Todas». Los turnos médicos usan la API de turnos propia (ver más abajo) cuando la base está configurada; sin base, se muestran opciones de demostración. Los viajes y la búsqueda de lugares no forman parte de esta versión.

También se puede cambiar la ciudad en el buscador de eventos culturales. La agenda de Rosario se obtiene del sitio oficial municipal; para Córdoba Capital, Mendoza Capital y La Plata se enlaza la fuente municipal correspondiente cuando no existe un feed verificado de actividades. Para cualquier otra ciudad, se informa que todavía no hay proveedor local automático, sin mostrar datos inventados. Las fuentes se resuelven en `netlify/lib/cultural-regions.mjs`.

Para activar eventos reales en Netlify, configurar `VITE_ENABLE_LIVE_APIS=true` en el entorno de compilación y volver a desplegar. **No hace falta API Key.** La fuente es la página pública de Turismo BA: https://turismo.buenosaires.gob.ar/es/article/que-hacer-esta-semana. Su listado estructurado **no es una API pública documentada**; si el sitio cambia, la función informa un error en vez de presentar resultados falsos. No se realiza reserva ni compra de entradas.

### Cartelera de cine real

La sección **Cine** muestra cartelera y funciones reales de Cinemark y Showcase (complejo, película, fecha, horario y cantidad de entradas). Después, la compra sigue dentro de Acompáñame (`src/components/CinemaCheckout.tsx`): plano de la sala para elegir butacas (con la opción «Elegir por mí los mejores lugares»), pago con la tarjeta guardada en la cuenta y una entrada con código, que queda en Mis gestiones. **Esta compra es simulada:** el cine no recibe la venta, la ocupación de la sala se calcula a partir de los lugares libres que informa Cinemark, los precios son de referencia y las tarjetas son de ejemplo (no se cargan ni se guardan datos de tarjetas reales).

**Integraciones gratuitas de consulta:** Cinemark utiliza su servicio web público de solo lectura, con referencia técnica en el proyecto independiente [butaca](https://github.com/crafter-station/butaca) (licencia MIT). Permite elegir complejo, película, fecha y función; muestra cupos informados por el cine, sin abrir órdenes ni requerir una cuenta. Showcase usa el listado público de Voy al Cine y su servicio de funciones por película. Ambas fuentes son interfaces no documentadas para integraciones de terceros: pueden cambiar, limitar solicitudes o dejar de funcionar. Por eso conservamos los enlaces oficiales y mensajes explícitos de error. Las demás cadenas siguen con derivación oficial. La elección de butacas y el pago siempre se realizan en la web del cine; los links pueden requerir volver a seleccionar la función.

Copiá `.env.example` a `.env` si querés configurar la búsqueda real de salidas. No guardes claves reales en archivos versionados ni uses prefijo `VITE_` para secretos.

- **Ticketmaster Discovery API** (`TICKETMASTER_API_KEY`): requiere una API key del portal de desarrolladores. Los eventos reales se abren en su página oficial; Acompáñame no procesa entradas. Sin clave, se muestran eventos ficticios identificados como demostración.
- **Turnos médicos**: API propia con consultorios de prueba (ver «API de turnos médicos»). OSDE, PAMI y otros prestadores no tienen una API pública para terceros; se consideran integraciones futuras.

Netlify Functions evita exponer las llaves al navegador. `netlify.toml` configura build, funciones y fallback de rutas SPA.

## API de turnos médicos

La app tiene su propia API de turnos (`netlify/functions/turnos.mjs`) sobre Supabase. Reserva turnos en la red de consultorios **Centro Médico Acompáñame**, cargada por el equipo como datos de ejemplo para el prototipo (no corresponde a prestadores reales).

**Puesta en marcha (una sola vez):** en Supabase, abrí **SQL Editor** y ejecutá, en orden, `supabase/migrations/20261118_turnos_medicos.sql` y `supabase/migrations/20261121_ciudad_del_usuario.sql`. Crean las tablas, sedes iniciales en Mendoza, Ciudad de Buenos Aires, Córdoba, Rosario y La Plata, y horarios de lunes a viernes para las próximas tres semanas.

**La sede se adapta a la ciudad del perfil:** la primera vez que alguien busca turnos en una ciudad sin sede, la API crea un «Centro Médico Acompáñame» en esa ciudad, sobre una calle real del catálogo oficial Georef (por ejemplo «Av. Gral. San Martín 1430, Lanús»), con un profesional por especialidad y sus horarios. Si la ciudad no figura en el listado oficial, se pide revisarla en Mi configuración. Cuando quedan pocos horarios libres, la API genera los de las semanas siguientes sola.

| Pedido | Qué hace | ¿Necesita sesión? |
| --- | --- | --- |
| `GET /.netlify/functions/turnos?especialidad=Cardiología&ciudad=Lanús&provincia=Buenos Aires` | Hasta 6 horarios libres en la ciudad del perfil, como máximo 2 por día y con al menos 2 horas de anticipación | No |
| `POST /.netlify/functions/turnos` con `{ "slotId": "…" }` | Reserva el horario, genera un código de 6 caracteres y lo guarda en Mis gestiones | Sí |
| `DELETE /.netlify/functions/turnos` con `{ "slotId": "…" }` | Cancela el turno, libera el horario y lo quita de Mis gestiones | Sí |

Reglas:

- La reserva es un único `UPDATE` que solo toma el horario si sigue libre: si dos personas eligen el mismo horario a la vez, solo una lo consigue y la otra ve «Ese horario ya no está disponible».
- Cada cuenta puede tener hasta 3 turnos futuros reservados.
- Una persona sin cuenta puede ver los horarios, pero para reservar tiene que iniciar sesión. También puede guardarlo solo como consulta, sin reservarlo.
- Por privacidad (Ley 25.326, los datos de salud son sensibles) no se pide obra social, motivo de consulta ni diagnóstico. Las tablas solo son accesibles desde el back (`service_role`).
- Las tablas siguen la idea de los recursos `Schedule`, `Slot` y `Appointment` del estándar de salud FHIR, para que un prestador real pueda conectarse en el futuro sin rehacer la app.

## API de viajes (simulada)

«Pedir un viaje» funciona como una app de autos, con una API propia y simulada (`netlify/functions/viajes.mjs`): no hay autos ni cobros reales, y no usa ninguna marca de terceros.

- **Direcciones:** `netlify/functions/search-addresses.mjs` sugiere calles con altura y lugares conocidos mientras se escribe (por ejemplo «Hospital Central»), **solo dentro de unos 35 km de la ciudad del perfil**: nunca muestra direcciones de otras ciudades. Usa Photon (OpenStreetMap, gratis, sin API key) y, si no responde, Georef (catálogo oficial argentino). Para guardar una dirección hay que tocar una sugerencia: así queda ubicada en el mapa. Photon es un servicio público con límite de uso; la función guarda las búsquedas recientes y el front espera a que la persona termine de escribir para no excederlo.
- **Cotizar** (`POST {action:"estimate"}`): distancia por calles estimada desde las coordenadas, duración, precio y tiempo de llegada de «Auto» y «Auto con más espacio».
- **Pedir** (`POST {action:"request"}`): asigna conductor, puntaje, auto, patente y PIN, y devuelve un token del viaje. La API no guarda estado: todo va en el token.
- **Seguimiento** (`GET ?token=`): buscando conductor → en camino → llegó → en viaje → llegaste. Para poder mostrarlo en una presentación, **1 minuto simulado dura 6 segundos**.
- **Cancelar** (`POST {action:"cancel"}`): solo antes de subir al auto.

El viaje se guarda en Mis gestiones. Las direcciones guardadas antes de este cambio no tienen ubicación: la app pide elegirlas de nuevo en la lista la primera vez que se usan.

## Modo presentación

Recorrido guiado de 13 pasos para mostrar la app: crear la cuenta, configuración inicial, accesibilidad, ir al cine (función, butacas y pago), sacar un turno, pedir un viaje, Mis gestiones y Mi configuración.

- Se activa con el interruptor **«Modo presentación»** en la pantalla de entrada o en Mi configuración, o abriendo la app con `?presentacion=1` (`?presentacion=0` lo apaga).
- Arriba aparece el banner **«Modo presentación»** con el paso actual, «Ver/Ocultar guía» y «Salir».
- El panel de la guía dice qué mostrar en cada paso; «Ir a esta pantalla» lleva la app ahí, y «Siguiente»/«Anterior» cambian de pantalla solos cuando el paso es en otra sección.
- Queda activado en ese navegador hasta tocar «Salir». El guion está en `src/data/presentationSteps.ts`.

## Estructura

- `src/components`: piezas de UI reutilizables
- `src/pages`: inicio, flujos de tarea y Mis gestiones
- `src/services`: contratos/adapters de eventos
- `src/utils`: almacenamiento local
- `netlify/functions`: proxy serverless para servicios externos
- `public`: manifest PWA, ícono y service worker para abrir el shell previamente visitado sin conexión

## Accesibilidad

Tipografía grande, contraste alto opcional, lectura de pantalla con SpeechSynthesis, dictado cuando Web Speech está disponible, controles táctiles amplios, foco visible, navegación obvia y mensajes de carga/error con texto. La app no solicita ubicación.
