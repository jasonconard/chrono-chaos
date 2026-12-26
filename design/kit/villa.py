"""Le kit de la villa : le quatrieme univers de l'editeur de cartes, dans l'esprit de la Villa Sepulcre et de son laboratoire.

    python3 design/kit/planche-villa.py                                  (la planche, et ou est chaque matiere)
    Blender -b --factory-startup -P design/kit/villa.py                 -> src/assets/kit/manor.glb
    Blender -b --factory-startup -P design/kit/villa.py -- vignettes    -> src/assets/editor/objets/manor/ aussi

Memes regles, memes reperes et memes coupes que western.py, tower.py et castle.py. Il n'y a ici que les pieces dont la forme change ;
pour les autres (sol, plafond, toit pentu, barreaux…), celles du western servent, habillees par la villa."""
import importlib.util,os,sys
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE)
import bpy
from western import Kit,ROOT,bake,listed
import pancartes
OUT=os.path.join(ROOT,'src','assets','kit','manor.glb'); PRE='manor/'
P={}
def piece(name):
    def go(f): k=Kit(); f(k); P[name]=k; return f
    return go
# ---- les objets : ceux de la villa, et les deux pancartes
def sheet():
    s=importlib.util.spec_from_file_location('manor_atlas',os.path.join(ROOT,'design','manor','atlas.py')); a=importlib.util.module_from_spec(s); s.loader.exec_module(a); return a
OWN=list(pancartes.SIGNS['manor'].items())
ALL=listed('manor-pieces.mjs'); L=[n for n in ALL if n not in dict(OWN)]
def hedge():
    """la haie de la carte fait 8 m : ici, ses deux metres du milieu, a mettre bout a bout"""
    import bmesh; me=bpy.data.objects[PRE+'haie'].data; b=bmesh.new(); b.from_mesh(me); bmesh.ops.remove_doubles(b,verts=b.verts,dist=1e-5); seen=set(); out=[]
    for v in b.verts:
        if v in seen: continue
        part={v}; todo=[v]
        while todo: [(part.add(w),todo.append(w)) for e in todo.pop().link_edges for w in e.verts if w not in part]
        seen|=part; X=[w.co.x for w in part]
        if max(X)-min(X)<.6 and not -.95<(max(X)+min(X))/2<.95: out+=part
    bmesh.ops.delete(b,geom=out,context='VERTS')
    for v in b.verts: v.co.x=max(-1,min(1,v.co.x))
    bmesh.ops.dissolve_degenerate(b,edges=b.edges,dist=1e-4); bmesh.ops.delete(b,geom=[f for f in b.faces if f.calc_area()<1e-6],context='FACES'); b.to_mesh(me); b.free()
def more(sc): hedge(); [pancartes.made(sc,PRE+n,f,sheet()) for n,f in OWN]
def pictures(sc):
    """celles de docs/images/decors/manor, en 128 px ; et la meme vue pour les pancartes"""
    import vignettes
    out=os.path.join(ROOT,'src','assets','editor','objets','manor'); docs=os.path.join(ROOT,'docs','images','decors','manor'); os.makedirs(out,exist_ok=True); [os.remove(os.path.join(out,f)) for f in os.listdir(out)]
    for n in L: vignettes.small(os.path.join(docs,n+'.webp'),os.path.join(out,n+'.webp'))
    vignettes.shoot(sc,[(n,.52) for n in[n for n,_ in OWN]+['haie']],os.path.join(ROOT,'design','manor','atlas.png'),out,PRE)
if __name__=='__main__':
    bake(P,L,'manor',OUT,PRE,more)
    if 'vignettes' in sys.argv: pictures(bpy.context.scene)
