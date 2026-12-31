#!/bin/bash
# Rebuilds public/assets from ../audio and ../design. Run again whenever a sound or picture changes.
set -euo pipefail
cd "$(dirname "$0")/.."
# Built beside the live folder and swapped in at the end, so an open game never finds pictures missing.
LIVE=public/assets
OUT=node_modules/.assets-build
rm -rf "$OUT"; mkdir -p "$OUT"/{sfx,music,voices,chars}
# Eight jobs at a time. One that fails leaves a mark, and the live folder stays as it is.
n=0; job() { { "$@" || touch "$OUT/failed"; } & (( ++n % 8 )) || wait; }
# M4A (AAC) is the one format every phone and computer browser plays.
# Effects and music use ffmpeg's own encoder: it keeps the exact length, so loops have no gap. Apple's adds up to 16 ms.
for f in ../audio/sfx/*.wav; do job ffmpeg -v error -nostdin -y -i "$f" -c:a aac -b:a 64k "$OUT/sfx/$(basename "$f" .wav).m4a"; done
for f in ../audio/music/*.wav; do job ffmpeg -v error -nostdin -y -i "$f" -c:a aac -b:a 96k "$OUT/music/$(basename "$f" .wav).m4a"; done
for f in ../audio/voices/*.{wav,mp3}; do
  [ -e "$f" ] || continue
  job ffmpeg -v error -nostdin -y -i "$f" -ac 1 -ar 48000 -c:a aac_at -b:a 48k "$OUT/voices/$(basename "${f%.*}").m4a"
done
# Characters are drawn at 1000 pixels wide and used at half that.
for f in ../design/characters/*/*.png; do
  case "$f" in *-sheet.png) continue;; esac
  d="$OUT/chars/$(basename "$(dirname "$f")")"; mkdir -p "$d"
  job cwebp -quiet -m 6 -q 75 -alpha_q 80 -resize 500 0 "$f" -o "$d/$(basename "$f" .png).webp"
done
for f in ../design/pieces/*/*.{jpg,png}; do
  [ -e "$f" ] || continue
  case "$f" in */ui/map.*) continue;; esac # the first map, replaced by map-12
  d="$OUT/art/$(basename "$(dirname "$f")")"; mkdir -p "$d"
  job cwebp -quiet -m 6 -q 78 -alpha_q 85 "$f" -o "$d/$(basename "${f%.*}").webp"
done
wait
[ ! -e "$OUT/failed" ] || { echo "Some files failed, nothing was changed."; exit 1; }
rm -rf "$LIVE"; mv "$OUT" "$LIVE"
# The list of pictures, so the game knows which looks are drawn, and the rig points for turning arms.
node - "$LIVE" <<'JS'
const fs = require('fs'), out = process.argv[2]
const list = (dir, prefix, end = '.webp') => fs.readdirSync(`${out}/${dir}`, { recursive: true }).filter(f => f.endsWith(end)).map(f => prefix + f.slice(0, -end.length)).sort()
const pictures = [...list('chars', ''), ...list('art', 'art/')]
// The hero's clothes for each stage go into one file per stage: game sites limit the number of files. `packs` has each picture's size, in the order of the list.
const packs = {}
for (const look of fs.readdirSync(`${out}/chars`).filter(d => d.startsWith('hero-'))) {
  const parts = pictures.filter(p => p.startsWith(`${look}/`)).map(p => fs.readFileSync(`${out}/chars/${p}.webp`))
  packs[look] = parts.map(b => b.length)
  fs.writeFileSync(`${out}/chars/${look}.bin`, Buffer.concat(parts))
  fs.rmSync(`${out}/chars/${look}`, { recursive: true })
}
const rigFile = '../design/characters/rig.json'
const rig = fs.existsSync(rigFile) ? JSON.parse(fs.readFileSync(rigFile)) : {}
fs.writeFileSync('src/art.json', JSON.stringify({ pictures, packs, voices: list('voices', '', '.m4a'), rig }, null, 1))
JS
