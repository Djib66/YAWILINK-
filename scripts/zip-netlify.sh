#!/usr/bin/env bash
# Fabrique yawilink-netlify.zip : la version statique du site, à glisser-déposer sur Netlify
# (Netlify › Deploys › « Drag and drop your project folder here »).
# Les variables NEXT_PUBLIC_… sont lues dans .env.local au moment de la construction.
set -euo pipefail
cd "$(dirname "$0")/.."
rm -rf out
YAWILINK_ZIP=1 npx next build
cat > out/_redirects <<'R'
# Pages dynamiques : une seule page modèle sert pour toutes les adresses
/p/*               /p/_.html               200
/service/*         /service/_.html         200
/mission/*         /mission/_.html         200
/suivi/*           /suivi/_.html           200
/avis/*            /avis/_.html            200
/mes-demandes/*    /mes-demandes/_.html    200
/pro/mission/*     /pro/mission/_.html     200
R
cat > out/_headers <<'H'
/sw.js
  Cache-Control: no-cache
  Service-Worker-Allowed: /
/manifest.json
  Content-Type: application/manifest+json
/_next/static/*
  Cache-Control: public, max-age=31536000, immutable
H
rm -f yawilink-netlify.zip
(cd out && zip -qr ../yawilink-netlify.zip .)
echo "Prêt : yawilink-netlify.zip"
