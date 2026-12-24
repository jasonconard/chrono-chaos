#!/bin/bash
# refait les pieces demandees (toutes par defaut) puis les planches : ./tout.sh <dossier des planches> [piece ...]
cd "$(dirname "$0")/.."; D=$1; shift
/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -P parts.py -- "$@" 2>&1 </dev/null | grep -E '^PIECE|^ECART|Error|line [0-9]'
node essai/planches.mjs "$D" 2>&1 | grep -v '^planche' | cut -c1-900
