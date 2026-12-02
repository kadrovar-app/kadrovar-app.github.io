// Yeni eklenen ilanlar için OneSignal üzerinden telefon bildirimi gönderir.
import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
const APP_ID = '45fa98e4-e855-459f-8f2f-b2826e92be55';
const KEY = process.env.ONESIGNAL_API_KEY;
const SITE = 'https://kadrovar-app.github.io/';
if (!KEY) { console.log('ONESIGNAL_API_KEY tanımlı değil; bildirim atlanıyor.'); process.exit(0); }

async function gonder(baslik, metin, url) {
  const r = await fetch('https://api.onesignal.com/notifications?c=push', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8', Authorization: 'Key ' + KEY },
    body: JSON.stringify({
      app_id: APP_ID, target_channel: 'push', included_segments: ['Total Subscriptions'],
      headings: { en: baslik, tr: baslik }, contents: { en: metin, tr: metin },
      url, chrome_web_icon: SITE + 'icons/icon-192.png', chrome_web_badge: SITE + 'icons/favicon-32.png'
    })
  });
  const t = await r.text(); console.log(r.status, t);
  if (!r.ok) process.exitCode = 1;
}

if (process.env.TEST === 'evet') {
  await gonder('KadroVar', 'Test bildirimi: bildirimler çalışıyor.', SITE);
  process.exit();
}

const oku = s => { try { return JSON.parse(s).ilanlar || []; } catch (e) { return []; } };
const simdi = oku(readFileSync('data/ilanlar.json', 'utf8'));
let once = [];
try { once = oku(execSync('git show HEAD~1:data/ilanlar.json', { encoding: 'utf8', maxBuffer: 64 << 20 })); } catch (e) { console.log('Önceki sürüm yok; bildirim atlanıyor.'); process.exit(0); }
const eski = new Set(once.map(i => i.id));
const yeni = simdi.filter(i => !eski.has(i.id));
console.log('Yeni ilan:', yeni.map(i => i.id).join(', ') || 'yok');
if (!yeni.length) process.exit(0);
const tarih = s => { try { return new Date(s).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', timeZone: 'Europe/Istanbul' }); } catch (e) { return ''; } };
if (yeni.length <= 3) {
  for (const i of yeni) {
    const son = i.basvuru && i.basvuru.bitis ? ' · Son başvuru ' + tarih(i.basvuru.bitis) : '';
    await gonder('Yeni ilan: ' + (i.kurumKisa || i.kurum), (i.kadroSayisi ? i.kadroSayisi + ' kişi · ' : '') + i.baslik + son, SITE + '#ilan-' + i.id);
  }
} else {
  await gonder(yeni.length + ' yeni kamu ilanı', yeni.slice(0, 4).map(i => i.kurumKisa || i.kurum).join(', ') + (yeni.length > 4 ? ' ve diğerleri' : ''), SITE);
}
