#!/usr/bin/env bash
# İlankuşu yayın komutu: denetler, gerekirse service worker sürümünü artırır, commit edip GitHub'a gönderir.
# Kullanım (depo kökünde):  bash tools/yayinla.sh "Commit mesajı"
# Denetim hata verirse hiçbir şey gönderilmez.
set -euo pipefail
cd "$(dirname "$0")/.."
MESAJ="${1:-Güncelleme}"
node tools/veri-denetim.mjs data/ilanlar.json
node tools/resmi-kontrol.mjs data/ilanlar.json
# Uygulama kabuğundaki dosyalar değiştiyse telefonların yeni sürümü alması için SURUM'u artır
if ! git diff --quiet HEAD -- index.html manifest.json kur.html gizlilik.html kullanim.html 2>/dev/null; then
  YENI="ilankusu-$(TZ=Europe/Istanbul date +%Y%m%d-%H%M)"
  sed -i -E "s/const SURUM = '[^']*'/const SURUM = '$YENI'/" sw.js
  echo "Service worker sürümü: $YENI"
fi
for f in data index.html sw.js manifest.json kur.html gizlilik.html kullanim.html robots.txt sitemap.xml README.md DEVIR.md CNAME tools .github .well-known; do [ -e "$f" ] && git add -A "$f"; done
if git diff --cached --quiet; then echo "Gönderilecek değişiklik yok."; exit 0; fi
git commit -q -m "$MESAJ"
git pull -q --rebase
git push -q
echo "Yayınlandı: $(git log --oneline -1)"
