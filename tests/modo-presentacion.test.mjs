import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import vm from 'node:vm';

const require = createRequire(import.meta.url);
const ts = require('typescript');
const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
function load(path, globals = {}) {
  const compiled = ts.transpileModule(read(path), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
  const exports = {};
  vm.runInNewContext(compiled, { exports, require: () => ({}), ...globals }, { filename: path });
  return exports;
}
function fakeStorage() {
  const data = new Map();
  return { getItem: k => data.has(k) ? data.get(k) : null, setItem: (k, v) => data.set(k, String(v)), removeItem: k => data.delete(k) };
}

test('Modo presentación: el guion va de la cuenta a cine, turno y viaje', () => {
  const { PRESENTATION_STEPS } = load('../src/data/presentationSteps.ts');
  const targets = PRESENTATION_STEPS.map(s => s.target);
  for (const target of ['signup', 'onboarding', 'cinema', 'appointment', 'trip', 'tasks', 'settings']) assert.ok(targets.includes(target), target);
  assert.ok(targets.indexOf('signup') < targets.indexOf('cinema'));
  assert.ok(targets.indexOf('cinema') < targets.indexOf('appointment') && targets.indexOf('appointment') < targets.indexOf('trip'));
  assert.ok(!targets.includes('event')); // «Buscar una salida» está oculta
  for (const step of PRESENTATION_STEPS) assert.ok(step.title && step.intro && step.points.length > 0, step.id);
});

test('Modo presentación: se activa con el enlace o el interruptor y recuerda el paso', () => {
  const localStorage = fakeStorage();
  const withUrl = (search) => load('../src/data/presentationSteps.ts', { localStorage, window: { location: { search } }, URLSearchParams });
  assert.equal(withUrl('').loadPresentation().enabled, false);
  assert.equal(withUrl('?presentacion=1').loadPresentation().enabled, true);
  const mod = withUrl('');
  mod.savePresentation(true, 4);
  assert.deepEqual(JSON.parse(JSON.stringify(mod.loadPresentation())), { enabled: true, step: 4 });
  assert.equal(withUrl('?presentacion=0').loadPresentation().enabled, false);
});

test('Modo presentación: banner arriba, interruptor en entrada y configuración, versión 2.0.0', () => {
  const main = read('../src/main.tsx');
  assert.match(main, /presentation\.enabled&&<PresentationBanner/);
  assert.match(main, /presentation\.enabled && presentationGuideOpen && <PresentationGuide/);
  assert.match(main, /!presentation\.enabled && <FirstUseGuide/);
  assert.match(read('../src/components/PresentationMode.tsx'), /Modo presentación/);
  assert.match(read('../src/pages/EntryPage.tsx'), /<PresentationToggle/);
  assert.match(read('../src/pages/ProfileSettingsPage.tsx'), /<PresentationToggle/);
  assert.equal(JSON.parse(read('../package.json')).version, '2.0.0');
  assert.match(read('../src/components/BrandHeader.tsx'), /APP_VERSION = '2\.0\.0'/);
});
