#!/bin/bash
# construit les personnages passes en argument, 4 a la fois
cd "$(dirname "$0")"; B=/Applications/Blender.app/Contents/MacOS/Blender
printf '%s\n' "$@" | xargs -P 4 -I{} sh -c "$B -b --factory-startup -P build.py -- {} 2>&1 | grep -E 'PERSO|trop court|Error|error|line [0-9]'"
