#!/bin/bash
# refait les pieces demandees (toutes par defaut) puis les planches : ./tout.sh <corps> <dossier des planches> [piece ...]
cd "$(dirname "$0")/.."; C=$1; D=$2; shift 2; S=parts.py; [ $C = femme ] || S=parts_$C.py
/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -P $S -- "$@" 2>&1 </dev/null | grep -E '^PIECE|^ECART|Error|line [0-9]'
node essai/planches.mjs $C "$D" 2>&1 | grep -v '^planche' | cut -c1-900
