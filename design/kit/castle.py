"""Le kit du chateau : le troisieme univers de l'editeur de cartes, dans l'esprit de Froidecuisse.

    python3 design/kit/planche-chateau.py                                (la planche, et ou est chaque matiere)
    Blender -b --factory-startup -P design/kit/castle.py                 -> src/assets/kit/castle.glb
    Blender -b --factory-startup -P design/kit/castle.py -- vignettes    -> src/assets/editor/objets/castle/ aussi

Memes regles, memes reperes et memes coupes que western.py et tower.py. Il n'y a ici que les pieces dont la forme change ;
pour les autres (sol, plafond, toit pentu, barreaux…), celles du western servent, habillees par le chateau."""
import importlib.util,math,os,sys
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE)
import bpy
import western
from western import Kit,H,TALL,STOREY,W0,W1,OPEN,ROOT,bake,listed
OUT=os.path.join(ROOT,'src','assets','kit','castle.glb'); PRE='castle/'
P={}
# ---- les objets : ce que la bibliotheque n'a pas
def sheet():
    s=importlib.util.spec_from_file_location('castle_atlas',os.path.join(ROOT,'design','castle','atlas.py')); a=importlib.util.module_from_spec(s); s.loader.exec_module(a); return a
OWN=[]
def own(n):
    """un objet fait ici : des boites, chacune d'une matiere, ou d'une image pour sa face sud"""
    def go(f): OWN.append((n,f)); return f
    return go
@own('tenture')
def _(box,image):
    """la chasse au poulet, sur sa tringle ; son bas est a l'origine"""
    box((-.72,1.86,.02),(.72,1.9,.06),'iron','N'); [box((s*.72-.03,1.84,.01),(s*.72+.03,1.92,.08),'gold','N') for s in(-1,1)]; box((-.64,0,.025),(.64,1.86,.035),'red','N'); image(-.62,.06,.62,1.72,.037,'tap1')
@own('banniere')
def _(box,image):
    """aux armes de la maison, une pointe d'or en bas"""
    box((-.4,1.5,.02),(.4,1.54,.06),'dark','N'); box((-.33,.1,.025),(.33,1.5,.035),'red','N'); image(-.32,.12,.32,1.48,.037,'ban1'); [box((s*.4-.025,1.48,.01),(s*.4+.025,1.56,.07),'gold','N') for s in(-1,1)]; box((-.33,.04,.022),(.33,.1,.04),'gold','N')
@own('portrait')
def _(box,image):
    """un ancetre, tous rates ; l'image a deja son cadre d'or"""
    box((-.36,-.45,0),(.36,.45,.04),'dark','N'); image(-.34,-.425,.34,.425,.042,'por1')
@own('rosace')
def _(box,image):
    box((-.62,-.62,0),(.62,.62,.05),'limestone','N'); image(-.58,-.58,.58,.58,.052,'rose')
@own('lustre')
def _(box,image):
    """une roue de fer carree, quatre bras, huit cires ; son dessus est au plafond"""
    box((-.02,-.62,-.02),(.02,0,.02),'iron','T'); [box((-.62,-.66,s*.6-.03),(.62,-.6,s*.6+.03),'iron') for s in(-1,1)]; [box((s*.6-.03,-.66,-.57),(s*.6+.03,-.6,.57),'iron','NS') for s in(-1,1)]; box((-.57,-.655,-.025),(.57,-.61,.025),'iron','EW'); box((-.025,-.65,-.57),(.025,-.615,.57),'iron','NS')
    for x,z in((-.6,-.6),(0,-.6),(.6,-.6),(-.6,0),(.6,0),(-.6,.6),(0,.6),(.6,.6)): box((x-.06,-.6,z-.06),(x+.06,-.58,z+.06),'iron','B'); box((x-.03,-.58,z-.03),(x+.03,-.44,z+.03),'wax','B'); box((x-.014,-.44,z-.014),(x+.014,-.37,z+.014),'fire','B')
import pancartes
OWN+=pancartes.SIGNS['castle'].items()
ALL=listed('castle-pieces.mjs'); L=[n for n in ALL if n not in dict(OWN) and n!='chandelle']+['bougie']
def more(sc):
    import bmesh; me=bpy.data.objects[PRE+'treuil'].data; b=bmesh.new(); b.from_mesh(me); bmesh.ops.delete(b,geom=[f for f in b.faces if max(v.co.z for v in f.verts)>1 or min(v.co.y for v in f.verts)<-.6],context='FACES'); b.to_mesh(me); b.free()   # (sa corde montait vers la herse)
    for v in bpy.data.objects[PRE+'pilori'].data.vertices:   # (il etait pose sur une estrade : ses poteaux descendent au sol)
        if abs(v.co.z-.6)<.01 and .2<abs(v.co.x)<.45 and abs(v.co.y)<.07: v.co.z=0
    [pancartes.made(sc,PRE+n,f,sheet()) for n,f in OWN]; bpy.data.objects[PRE+'bougie'].name=PRE+'chandelle'   # (le western a deja sa bougie)
def pictures(sc):
    """celles de docs/images/decors/castle, en 128 px ; et la meme vue pour les objets faits ici"""
    import vignettes
    out=os.path.join(ROOT,'src','assets','editor','objets','castle'); docs=os.path.join(ROOT,'docs','images','decors','castle'); os.makedirs(out,exist_ok=True); [os.remove(os.path.join(out,f)) for f in os.listdir(out)]
    for n in L: vignettes.small(os.path.join(docs,n+'.webp'),os.path.join(out,('chandelle' if n=='bougie' else n)+'.webp'))
    vignettes.shoot(sc,[(n,-.62 if n=='lustre' else .52) for n,_ in OWN],os.path.join(ROOT,'design','castle','atlas.png'),out,PRE)
if __name__=='__main__':
    bake(P,L,'castle',OUT,PRE,more)
    if 'vignettes' in sys.argv: pictures(bpy.context.scene)
