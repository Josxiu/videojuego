import { chromium } from 'playwright';
let b; try { b = await chromium.launch(); } catch { b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' }); }
const p = await b.newPage({ viewport: { width: 960, height: 540 } });
const q = process.argv[2];
await p.goto('http://localhost:5173/?' + q);
for (let i = 0; i < Number(process.argv[3] ?? 10); i++) {
  await p.waitForTimeout(2000);
  console.log(await p.evaluate(() => { const g = window.__game; const act = g.scene.getScenes(true).map(s => s.scene.key).join(','); const s = g.scene.getScene('DreamCeleste'); return [act, s.act, Math.round(s.p?.x), Math.round(s.p?.y), s.landed, s.ended, s.tinCount].join(' '); }));
}
await b.close();
