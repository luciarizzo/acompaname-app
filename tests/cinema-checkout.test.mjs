import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import vm from 'node:vm';

// Ejecuta src/utils/cinemaCheckout.ts sin navegador (TypeScript ya es dependencia del proyecto).
const require = createRequire(import.meta.url);
const ts = require('typescript');
function load(path) {
  const source = readFileSync(new URL(path, import.meta.url), 'utf8');
  const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
  const exports = {};
  vm.runInNewContext(compiled, { exports, require: () => ({}), Math, Intl }, { filename: path });
  return exports;
}
const c = load('../src/utils/cinemaCheckout.ts');

test('Compra de cine: la sala es siempre la misma para la misma función', () => {
  const a = c.seatMap('cinemark-1-99');
  assert.equal(a.length, 120);
  assert.deepEqual(JSON.parse(JSON.stringify(c.seatMap('cinemark-1-99'))), JSON.parse(JSON.stringify(a)));
  const takenA = a.filter(s => s.taken).length;
  assert.ok(takenA > 10 && takenA < 90);
  // Si el cine informa muchos lugares libres, la sala aparece con poca gente.
  assert.ok(c.seatMap('x', 110).filter(s => s.taken).length < c.seatMap('x', 20).filter(s => s.taken).length);
});

test('Compra de cine: «Elegir por mí» da asientos libres, juntos y en la misma fila', () => {
  for (const id of ['f1', 'f2', 'f3', 'f4']) {
    const seats = c.seatMap(id);
    const best = JSON.parse(JSON.stringify(c.bestSeats(seats, 3)));
    assert.equal(best.length, 3);
    assert.ok(best.every(s => !seats.find(x => x.id === s).taken));
    assert.equal(new Set(best.map(s => s[0])).size, 1);
    const nums = best.map(s => Number(s.slice(1))).sort((x, y) => x - y);
    assert.deepEqual(nums, [nums[0], nums[0] + 1, nums[0] + 2]);
  }
});

test('Compra de cine: precio por formato y cargo por servicio', () => {
  assert.equal(c.ticketPrice('2D Subtitulada'), 8500);
  assert.equal(c.ticketPrice('3D'), 10500);
  assert.equal(c.ticketPrice('4D E-MOTION'), 12900);
  assert.equal(c.ticketPrice('DBOX 2D'), 12900);
  const t = c.totals('2D', 2);
  assert.equal(t.total, 2 * 8500 + 2 * c.SERVICE_FEE);
});

test('Compra de cine: usa la tarjeta del perfil y deja la entrada lista para Mis gestiones', () => {
  assert.equal(c.defaultCard('credit-card').last4, '7305');
  assert.equal(c.defaultCard('').method, 'debit-card');
  const code = c.ticketCode('semilla');
  assert.match(code, /^[A-Z0-9]{4}-[A-Z0-9]{4}$/);
  const description = c.purchaseDescription({ movie: 'Película', when: 'sábado, 28 de noviembre 19:30', cinema: 'Cinemark Palermo', count: 2, seats: ['F6', 'F7'], total: 18300, code });
  assert.equal(description.split(' · ').length, 7);
  assert.ok(c.isPurchasedCinema(description));
  assert.equal(c.purchaseCode(description), code);
  assert.ok(!c.isPurchasedCinema('Película · hoy 19:30 · Cinemark · 2 entradas · Compra pendiente'));
});

test('Compra de cine: los botones grandes eligen asientos juntos en la zona pedida', () => {
  const zonas = { front: 'ABCD', middle: 'DEFG', back: 'GHIJ' };
  for (const id of ['f1', 'f2', 'f3', 'f4', 'f5']) {
    const seats = c.seatMap(id);
    for (const [zone, rows] of Object.entries(zonas)) {
      const { ids, exact } = JSON.parse(JSON.stringify(c.seatsInZone(seats, 2, zone)));
      assert.equal(ids.length, 2);
      assert.ok(ids.every(s => !seats.find(x => x.id === s).taken));
      if (exact) assert.ok(rows.includes(ids[0][0]), `${zone}: ${ids}`);
    }
    // Junto al pasillo: el grupo toca el pasillo central (6|7) o un costado (1 o 12).
    const pasillo = JSON.parse(JSON.stringify(c.seatsInZone(seats, 2, 'aisle')));
    if (pasillo.exact) {
      const nums = pasillo.ids.map(s => Number(s.slice(1)));
      assert.ok(nums.some(n => [1, 6, 7, 12].includes(n)), String(pasillo.ids));
    }
  }
});

test('Compra de cine: si la zona está llena, elige los lugares más cercanos y lo avisa', () => {
  const seats = JSON.parse(JSON.stringify(c.seatMap('lleno', 200)));
  for (const s of seats) if ('ABCD'.includes(s.row)) s.taken = true;
  const result = JSON.parse(JSON.stringify(c.seatsInZone(seats, 2, 'front')));
  assert.equal(result.exact, false);
  assert.equal(result.ids.length, 2);
  assert.ok(!'ABCD'.includes(result.ids[0][0]));
});

test('Compra de cine: la selección se lee agrupada por fila', () => {
  assert.equal(c.describeSeats(['F9', 'F7', 'F8']), 'Fila F, asientos 7, 8 y 9');
  assert.equal(c.describeSeats(['A4', 'B7']), 'Fila A, asiento 4 y Fila B, asiento 7');
});
