#!/bin/sh
set -eu
SUPERMOTION="${SUPERMOTION:-supermotion}"
cd "$(dirname "$0")/../runner"
mkdir -p ../public/stills
"$SUPERMOTION" still og.tsx --composition home -o ../public/og.png
"$SUPERMOTION" still og.tsx --composition benchmarks -o ../public/og-benchmarks.png
"$SUPERMOTION" still og.tsx --composition privacy -o ../public/og-privacy.png
"$SUPERMOTION" still og.tsx --composition missing -o ../public/og-404.png
for look in pencil riso paper comic blueprint pixel cel oil line 3d; do
  "$SUPERMOTION" still backdrop.tsx --composition wide --props "{\"look\":\"$look\"}" -o "../public/stills/$look.webp"
  "$SUPERMOTION" still backdrop.tsx --composition tall --props "{\"look\":\"$look\"}" -o "../public/stills/$look-tall.webp"
done
