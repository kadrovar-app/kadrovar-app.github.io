import { chromium } from 'playwright';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
// İlankuşu simgelerini üretir: node tools/logo/render.mjs (Playwright gerekir).
// Önce Rubik yazı tipini indir: curl -L -o tools/logo/rubik.ttf https://raw.githubusercontent.com/google/fonts/main/ofl/rubik/Rubik%5Bwght%5D.ttf
const D = new URL('.', import.meta.url).pathname;
mkdirSync(D + 'out', { recursive: true });
const font = readFileSync(D + 'rubik.ttf').toString('base64');
const css = `@font-face{font-family:Rubik;src:url(data:font/ttf;base64,${font}) format('truetype');font-weight:100 900;}html,body{margin:0;background:transparent}`;
const b = await chromium.launch(); const p = await b.newPage();
async function png(svgFile, size, out) {
  const s = readFileSync(D + svgFile, 'utf8').replace('<svg ', `<svg width="${size}" height="${size}" `);
  await p.setViewportSize({ width: size, height: size });
  await p.setContent(`<style>${css}</style>${s}`); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(150);
  await p.locator('svg').screenshot({ path: D + 'out/' + out, omitBackground: true });
}
async function banner(w, h, out) {
  const k = readFileSync(D + 'logo-yuvarlak.svg', 'utf8').replace('<svg ', `<svg width="${Math.round(h*0.62)}" height="${Math.round(h*0.62)}" `);
  await p.setViewportSize({ width: w, height: h });
  await p.setContent(`<style>${css} .b{width:${w}px;height:${h}px;background:#2B2118;display:flex;align-items:center;gap:${Math.round(h*0.08)}px;padding:0 ${Math.round(w*0.08)}px;box-sizing:border-box;font-family:Rubik}
  h1{margin:0;color:#F4E3C3;font-weight:900;font-size:${Math.round(h*0.2)}px;letter-spacing:-1px;line-height:1}
  p{margin:${Math.round(h*0.035)}px 0 0;color:#FFD43D;font-weight:700;font-size:${Math.round(h*0.062)}px;line-height:1.3;max-width:${Math.round(w*0.5)}px}</style>
  <div class="b">${k}<div><h1>İlankuşu</h1><p>Memur ve sözleşmeli personel ilanları, son gün hatırlatması, KPSS tercih robotu</p></div></div>`);
  await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(150);
  await p.locator('.b').screenshot({ path: D + 'out/' + out });
}
await png('logo-yuvarlak.svg', 512, 'icon-512.png');
await png('logo-yuvarlak.svg', 192, 'icon-192.png');
await png('logo-maskable.svg', 512, 'icon-maskable-512.png');
await png('logo-kare.svg', 180, 'apple-touch-icon.png');
await png('logo-sade.svg', 32, 'favicon-32.png');
await png('logo-kare.svg', 512, 'play-icon-512.png');
await png('logo-yuvarlak.svg', 96, 'bildirim-96.png');
await banner(1200, 630, 'og-ilankusu.png');
await banner(1024, 500, 'play-feature-1024x500.png');
await b.close();
