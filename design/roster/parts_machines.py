"""Createur de personnages, corps « femme » : la garde-robe des robots, de la plante et du coprin, tiree de parts_machines_homme.py et ramenee aux mesures de la femme par parts.porter.
Blender -b --factory-startup -P parts_machines.py -- [piece ...]   -> src/assets/parts/femme/"""
import sys,os,importlib; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import parts as P
def chez_lui():
    """parts_machines_homme.py avec les mesures de l'homme, sans toucher a celles d'ici (voir parts.homme)"""
    H=P.homme(); G={k:sys.modules.get(k) for k in('parts','parts_homme','parts_tenues_homme')}; sys.modules.update({'parts':H.P,'parts_homme':H}); sys.modules.pop('parts_tenues_homme',None)
    try: M=importlib.import_module('parts_machines_homme')
    finally:
        for k,m in G.items():
            if m: sys.modules[k]=m
            else: sys.modules.pop(k,None)
    H.PIECES.update(M.PIECES); return M
P.PLAFOND['haut-chaudiere']=P.math.inf   # sur elle, le plastron simplifie traverserait le cadran
M=chez_lui(); PIECES={}
for n,q in M.PIECES.items():
    PIECES[n]={**q,**P.porter(n,q['famille'],(.960,P.BASQUE) if q['famille']=='haut' else None)}
    if q['famille'] in('haut','tenue'): PIECES[n]['voisins']=('visage-victoria','corps')
P.PIECES={**P.PIECES,**PIECES}
if __name__=='__main__':
    for n in (sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []) or list(PIECES): P.ranger({n:P.fabriquer(n)})   # a la fin de leur famille : la premiere piece sert par defaut
