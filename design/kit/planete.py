"""Le kit de la Planete K : le sixieme univers de l'editeur de cartes, un bunker dans le sable et un vaisseau vivant.

    python3 design/kit/planche-planete.py                                (la planche, et ou est chaque matiere)
    Blender -b --factory-startup -P design/kit/planete.py               -> src/assets/kit/planet.glb
    Blender -b --factory-startup -P design/kit/planete.py -- vignettes  -> src/assets/editor/objets/planet/ aussi

Memes regles, memes reperes et memes coupes que western.py, tower.py, castle.py, villa.py et ruelle.py. Seules les pieces dont la forme change
sont refaites ; pour les autres (sol, plafond, barreaux…), celles du western servent, habillees par la Planete K. Le bunker est la
forme de l'univers (pieces_bunker.py), et « nu/… » celle de sa soute et de la grotte ; le vaisseau a la sienne, « vaisseau/… »
(pieces_vaisseau.py). Une facade d'etage, sans sable a son pied : « haut/… » (shapeOf, src/app/craft/rim-pieces.ts)."""
import importlib.util,os,sys
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE); sys.path.insert(0,os.path.join(HERE,'..','decors'))
import bpy
from western import ROOT,bake,listed
import pancartes,pieces_bunker,pieces_vaisseau
OUT=os.path.join(ROOT,'src','assets','kit','planet.glb'); PRE='planet/'
P={**pieces_bunker.P,**pieces_vaisseau.P}
# ---- les objets : ceux de la planete, et les deux pancartes
def sheet():
    s=importlib.util.spec_from_file_location('planche_planete',os.path.join(HERE,'planche-planete.py')); a=importlib.util.module_from_spec(s); s.loader.exec_module(a); return a
OWN=list(pancartes.SIGNS['planet'].items())
ALL=listed('planet-pieces.mjs'); L=[n for n in ALL if n not in dict(OWN)]
REDONE=['sacs']
def islands(b):
    seen=set(); out=[]
    for v in b.verts:
        if v in seen: continue
        part=[]; todo=[v]; seen.add(v)
        while todo:
            w=todo.pop(); part.append(w)
            for e in w.link_edges:
                o=e.other_vert(w)
                if o not in seen: seen.add(o); todo.append(o)
        out.append(part)
    return out
def bags():
    """le mur de sacs de la carte fait 9,6 m : ici, ses deux metres du milieu, a mettre bout a bout"""
    import bmesh; me=bpy.data.objects[PRE+'sacs'].data; b=bmesh.new(); b.from_mesh(me); bmesh.ops.remove_doubles(b,verts=b.verts,dist=1e-4); out=[]
    for part in islands(b):
        X=[w.co.x for w in part]
        if not -1.02<(max(X)+min(X))/2<1.02: out+=part
    bmesh.ops.delete(b,geom=out,context='VERTS'); lo=min(v.co.z for v in b.verts)
    for v in b.verts: v.co.x=max(-1,min(1,v.co.x)); v.co.z-=lo
    bmesh.ops.dissolve_degenerate(b,edges=b.edges,dist=1e-4); bmesh.ops.delete(b,geom=[f for f in b.faces if f.calc_area()<1e-6],context='FACES'); b.to_mesh(me); b.free()
def lower():
    """le reacteur touche le plafond a 3,40 m : dix centimetres de moins"""
    for v in bpy.data.objects[PRE+'reacteur'].data.vertices: v.co.z*=3.3/3.4
def more(sc): bags(); lower(); [pancartes.made(sc,PRE+n,f,sheet()) for n,f in OWN]
def pictures(sc):
    """celles de docs/images/decors/planet, en 128 px ; et la meme vue pour ce qui est fait ici"""
    import vignettes
    out=os.path.join(ROOT,'src','assets','editor','objets','planet'); docs=os.path.join(ROOT,'docs','images','decors','planet'); os.makedirs(out,exist_ok=True); [os.remove(os.path.join(out,f)) for f in os.listdir(out)]
    for n in L:
        if n not in REDONE: vignettes.small(os.path.join(docs,n+'.webp'),os.path.join(out,n+'.webp'))
    vignettes.shoot(sc,[(n,.52) for n in[n for n,_ in OWN]+REDONE],os.path.join(ROOT,'src','assets','kit','planet.webp'),out,PRE)
if __name__=='__main__':
    bake(P,L,'planet',OUT,PRE,more)
    if 'vignettes' in sys.argv: pictures(bpy.context.scene)
