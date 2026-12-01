// Smoke test: arranca cada escena (WebGL y Canvas), recorre la elección final y los cuatro finales.
// Requiere el servidor de desarrollo activo: npm run dev
import { chromium } from 'playwright';

const BASE = process.env.URL ?? 'http://localhost:5173/';
const OUT = process.env.SHOTS ?? null;
let browser;
try {
  browser = await chromium.launch();
} catch {
  browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
}
let failures = 0;
const ok = (msg) => console.log(`  ✓ ${msg}`);
const bad = (msg) => {
  failures++;
  console.log(`  ✗ ${msg}`);
};

async function open(query, viewport = { width: 960, height: 540 }) {
  const ctx = await browser.newContext({ viewport });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error' && !/vibrate/.test(m.text())) errors.push(m.text());
  });
  await page.goto(BASE + '?' + query);
  return { page, ctx, errors };
}

const active = (page) =>
  page.evaluate(() => window.__game?.scene.getScenes(true).map((s) => s.scene.key) ?? []);

async function waitScene(page, key, ms) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    if ((await active(page)).includes(key)) return true;
    await page.waitForTimeout(500);
  }
  return false;
}

console.log('Escenas:');
const scenes = ['Menu', 'Intro', 'Train', 'Libreta', 'DreamReme', 'DreamSamu', 'DreamMarisol', 'DreamJairo', 'DreamChepe', 'DreamEfrain', 'DreamAbel', 'DreamCeleste'];
for (const mode of ['', '&canvas']) {
  for (const sc of scenes) {
    const { page, ctx, errors } = await open(`scene=${sc}&skip${mode}`);
    await page.waitForTimeout(sc === 'DreamAbel' ? 5000 : 2500);
    const act = await active(page);
    if (act.includes(sc) && errors.length === 0) ok(`${sc}${mode ? ' (Canvas)' : ''}`);
    else bad(`${sc}${mode}: activas=${act.join(',')} errores=${errors.join(' | ')}`);
    if (OUT && !mode) await page.screenshot({ path: `${OUT}/smoke-${sc}.png` });
    await ctx.close();
  }
}

console.log('Celular en horizontal (812×375):');
{
  const { page, ctx, errors } = await open('scene=Train', { width: 812, height: 375 });
  await page.waitForTimeout(2500);
  const box = await page.evaluate(() => {
    const r = window.__game.canvas.getBoundingClientRect();
    return { w: Math.round(r.width), h: Math.round(r.height) };
  });
  if (box.h <= 375 && box.w <= 812 && errors.length === 0) ok(`el lienzo cabe (${box.w}×${box.h})`);
  else bad(`lienzo ${box.w}×${box.h}, errores ${errors.join(' | ')}`);
  await ctx.close();
}

console.log('Historia: elección ante Abel → sueño de Celeste:');
{
  const { page, ctx, errors } = await open('all&abeldone&auto&scene=Train');
  const reached = await waitScene(page, 'DreamCeleste', 40000);
  const choice = await page.evaluate(() => JSON.parse(localStorage.getItem('trasnocho.save') ?? '{}').abelChoice);
  if (reached && choice === 'bajar' && errors.length === 0) ok('se elige «bajarse» y empieza el sueño de Celeste');
  else bad(`llegó=${reached} elección=${choice} errores=${errors.join(' | ')}`);
  await ctx.close();
}

console.log('Finales:');
const endings = [
  ['choice=quedarse&tickets=40&secrets=8', 'via_muerta'],
  ['choice=solo&tickets=40&secrets=8', 'cada_quien'],
  ['choice=bajar&tickets=10', 'cada_quien'],
  ['choice=bajar&tickets=20&secrets=2', 'anden_lleno'],
  ['choice=bajar&tickets=36&secrets=7', 'trasnocho'],
];
for (const [q, want] of endings) {
  const { page, ctx, errors } = await open(`all&abeldone&${q}&scene=Ending`);
  await page.waitForTimeout(2500);
  const got = await page.evaluate(() => window.__game.scene.getScene('Ending').ending);
  if (got === want && errors.length === 0) ok(`${q} → ${got}`);
  else bad(`${q}: esperaba ${want}, salió ${got}; errores ${errors.join(' | ')}`);
  if (OUT) await page.screenshot({ path: `${OUT}/smoke-ending-${want}.png` });
  await ctx.close();
}

await browser.close();
console.log(failures ? `\n${failures} fallas` : '\nTodo bien.');
process.exit(failures ? 1 : 0);
