#!/usr/bin/env bash
# Genera el PDF ATS del CV a partir de cv/cv-ats.html usando Chrome headless.
set -euo pipefail
cd "$(dirname "$0")"
OUT="../public/Francisco_Estupinan_CV_ATS.pdf"
google-chrome-stable --headless=new --disable-gpu --no-pdf-header-footer \
  --generate-pdf-document-outline --virtual-time-budget=2000 \
  --print-to-pdf="$OUT" "file://$PWD/cv-ats.html" 2>/dev/null
echo "PDF generado: $OUT"
