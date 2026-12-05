// Resmî kaynak denetimi: node tools/resmi-kontrol.mjs [data/ilanlar.json]
// Her ilanın resmî ilan metnine bağlandığını ve kaynak olarak aracı/haber sitesi gösterilmediğini denetler.
import { readFileSync } from 'node:fs';

const yol = process.argv[2] || new URL('../data/ilanlar.json', import.meta.url);
const d = JSON.parse(readFileSync(yol, 'utf8'));

// Resmî sayılan alan adları: kamu uzantıları ve kamu tüzel kişiliği olan kurumların kendi alan adları
const RESMI_UZANTI = ['.gov.tr', '.bel.tr', '.edu.tr', '.tsk.tr', '.pol.tr', '.k12.tr'];
const RESMI_ALAN = new Set([
  'dika.org.tr', 'iski.istanbul', 'zeytinburnu.istanbul', 'turkak.org.tr', 'istka.org.tr', 'oka.org.tr', 'doka.org.tr', 'oran.org.tr', 'zafer.org.tr'
]);
const YASAK = ['memurlar.net', 'kadroatlasi', 'kamuilan', 'isinolsa', 'milligazete', 'politikam', 'haber', 'memurlarnet', 'kamudanhaber', 'sozcu', 'hurriyet', 'sabah.com', 'ntv.com', 'cnnturk', 'aa.com.tr'];

const host = u => { try { return new URL(u).hostname.toLowerCase(); } catch { return ''; } };
const resmiMi = u => {
  const h = host(u);
  if (!h) return false;
  if (RESMI_UZANTI.some(x => h.endsWith(x))) return true;
  return [...RESMI_ALAN].some(a => h === a || h.endsWith('.' + a));
};
const tarihMi = t => /^\d{4}-\d{2}-\d{2}$/.test(t || '');

const hatalar = [];
const hata = (id, m) => hatalar.push(id + ': ' + m);
const idler = new Set();

function urlleriTopla(o, yolu, cikti) {
  if (typeof o === 'string') { if (/^https?:\/\//.test(o)) cikti.push([yolu, o]); return; }
  if (Array.isArray(o)) { o.forEach((x, i) => urlleriTopla(x, yolu + '[' + i + ']', cikti)); return; }
  if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) urlleriTopla(v, yolu ? yolu + '.' + k : k, cikti);
}

for (const il of d.ilanlar) {
  const id = il.id || '(kimliksiz)';
  if (idler.has(id)) hata(id, 'kimlik tekrar ediyor');
  idler.add(id);
  const r = il.resmi;
  if (!r) { hata(id, 'resmi alanı yok'); continue; }
  for (const k of ['baslik', 'yayin', 'tarih', 'metinUrl']) if (!r[k]) hata(id, 'resmi.' + k + ' boş');
  if (r.tarih && !tarihMi(r.tarih)) hata(id, 'resmi.tarih YYYY-AA-GG olmalı: ' + r.tarih);
  if (r.kontrol && !tarihMi(r.kontrol)) hata(id, 'resmi.kontrol YYYY-AA-GG olmalı: ' + r.kontrol);
  if (il.resmiLink !== r.metinUrl) hata(id, 'resmiLink, resmi.metinUrl ile aynı olmalı');
  if (!(il.kaynaklar || []).length) hata(id, 'kaynak listesi boş');
  else if (il.kaynaklar[0].url !== r.metinUrl) hata(id, 'ilk kaynak resmî ilan metni olmalı');
  const urller = [];
  urlleriTopla(il, '', urller);
  for (const [yer, u] of urller) {
    const h = host(u);
    if (YASAK.some(y => h.includes(y))) hata(id, 'aracı/haber sitesi bağlantısı (' + yer + '): ' + u);
    else if (!resmiMi(u)) hata(id, 'resmî olmayan alan adı (' + yer + '): ' + u);
  }
}
const metaUrl = [];
// 'beklenen' duyurular henüz resmî ilanı olmayan alımlar içindir; haber kaynağı açıkça etiketlenerek gösterilebilir
const metaKopya = Object.assign({}, d.meta || {}, { duyurular: ((d.meta || {}).duyurular || []).filter(x => x.tur !== 'beklenen') });
urlleriTopla(metaKopya, 'meta', metaUrl);
for (const [yer, u] of metaUrl) if (!resmiMi(u)) hata('meta', 'resmî olmayan kaynak (' + yer + '): ' + u);

const kontrollu = d.ilanlar.filter(il => il.resmi && il.resmi.kontrol).length;
if (hatalar.length) {
  console.error('RESMÎ KAYNAK DENETİMİ BAŞARISIZ (' + hatalar.length + ')');
  hatalar.forEach(h => console.error('  - ' + h));
  process.exit(1);
}
const yayin = {};
d.ilanlar.forEach(il => { yayin[il.resmi.yayin] = (yayin[il.resmi.yayin] || 0) + 1; });
console.log('Resmî kaynak denetimi geçti: ' + d.ilanlar.length + ' ilan, ' + kontrollu + ' tanesi resmî metinle karşılaştırılmış.');
console.log('Yayın yerleri:', Object.entries(yayin).map(([k, v]) => k + ' ' + v).join(', '));
