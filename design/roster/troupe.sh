#!/bin/bash
# de build.py au jeu : regle les prises (revolver, arc, lance-pierre, arme longue), puis exporte vers src/assets/cast. 4 a la fois
# ./troupe.sh regle <id>...   puis   ./troupe.sh exporte <id>...
cd "$(dirname "$0")"; B=/Applications/Blender.app/Contents/MacOS/Blender; M=$1; shift
case $M in
regle) printf '%s\n' "$@" | ONLY=revolver,bow,slingshot,kalash xargs -P 4 -I{} sh -c "$B -b --factory-startup -P anims.py -- {} tune 2>&1 </dev/null | grep -E 'CHECK|Error|line [0-9]'"
  python3 -c "
import json,sys
t=json.load(open('tune.json'))
for c in sys.argv[1:]: t.setdefault(c,{}).update(json.load(open(c+'/tune.json')))
json.dump(t,open('tune.json','w'))" "$@";;
exporte) printf '%s\n' "$@" | xargs -P 4 -I{} sh -c "$B -b --factory-startup -P game.py -- {} 2>&1 </dev/null | grep -E 'JEU|Error|line [0-9]' && cp game/{}.glb ../../src/assets/cast/{}.glb";;
esac
