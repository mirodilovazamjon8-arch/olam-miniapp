#!/usr/bin/env bash
# GLB modelni kichraytirish (telefon interneti uchun muhim).
# Muhim: Draco OXIRIDA qo'llanadi — shunda g'ildirak nodelari va nomlar saqlanadi.
#
#   ./optimize-model.sh kirish.glb chiqish.glb [tekstura_olchami]
#
# Talab: node + npx (gltf-transform)
set -euo pipefail
IN="${1:?kirish fayl}"
OUT="${2:?chiqish fayl}"
SIZE="${3:-1024}"
TMP="$(mktemp -d)"
npx --yes @gltf-transform/cli webp   "$IN"     "$TMP/1.glb" --slots "*"
npx --yes @gltf-transform/cli resize "$TMP/1.glb" "$TMP/2.glb" --width "$SIZE" --height "$SIZE"
npx --yes @gltf-transform/cli draco  "$TMP/2.glb" "$OUT"
ls -la "$IN" "$OUT"
rm -rf "$TMP"
