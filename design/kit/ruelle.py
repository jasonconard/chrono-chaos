"""Le kit de Bourbon Alley : le cinquieme univers de l'editeur de cartes, les annees trente, leurs rues de brique et leurs toits.

    python3 design/kit/planche-ruelle.py                                 (la planche, et ou est chaque matiere)
    Blender -b --factory-startup -P design/kit/ruelle.py                -> src/assets/kit/alley.glb
    Blender -b --factory-startup -P design/kit/ruelle.py -- vignettes   -> src/assets/editor/objets/alley/ aussi

Memes regles, memes reperes et memes coupes que western.py, tower.py, castle.py et villa.py. Il n'y a ici que les pieces dont la forme change ;
pour les autres (sol, plafond, barreaux…), celles du western servent, habillees par Bourbon Alley."""
import importlib.util,os,sys
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE); sys.path.insert(0,os.path.join(HERE,'..','decors'))
import bpy
from western import Kit,ROOT,bake,listed
import pancartes
OUT=os.path.join(ROOT,'src','assets','kit','alley.glb'); PRE='alley/'
P={}
def piece(name):
    def go(f): k=Kit(); f(k); P[name]=k; return f
    return go
# ---- les objets : ceux de la ruelle, et les deux pancartes
def sheet():
    s=importlib.util.spec_from_file_location('planche_ruelle',os.path.join(HERE,'planche-ruelle.py')); a=importlib.util.module_from_spec(s); s.loader.exec_module(a); return a
OWN=list(pancartes.SIGNS['alley'].items())
ALL=listed('alley-pieces.mjs'); L=[n for n in ALL if n not in dict(OWN)]
WHOLE={'chat':('chat-ruelle',[('tete-chat',(0,.35,.05)),('queue-chat',(0,.05,-.15))]),'pigeon':('pigeon',[('tete-pigeon',(0,.12,.1))])}   # la carte officielle anime leur tete a part
HUNG=['suspension','lustre']; REDONE=list(WHOLE)+['applique']+HUNG
TAKEN=[n for n in L if n not in WHOLE]+[n for a,b in WHOLE.values() for n in(a,*[c for c,_ in b])]
def shorter():
    """la planche du kit est plus courte : chaque image a change de place"""
    a=sheet(); lost=set()
    for o in bpy.data.objects:
        if o.type!='MESH' or not o.name.startswith(PRE) or not o.data.uv_layers: continue
        me=o.data; uv=me.uv_layers[0].data
        for f in me.polygons:
            Q=[(uv[i].uv[0]*1024,(1-uv[i].uv[1])*2560) for i in f.loop_indices]; cx,cy=(sum(q[k] for q in Q)/len(Q) for k in(0,1)); to=a.moved(cx,cy)
            if to is None: lost.add(o.name); to=(cx,cy%1280)
            for i,(x,y) in zip(f.loop_indices,Q): uv[i].uv=((x+to[0]-cx)/1024,1-(y+to[1]-cy)/a.HIGH)
    print('IMAGES PERDUES',sorted(lost))
def joined():
    for n,(body,parts) in WHOLE.items():
        o=bpy.data.objects[PRE+body]
        for q,(x,y,z) in parts: p=bpy.data.objects[PRE+q]; p.data.transform(__import__('mathutils').Matrix.Translation((x,-z,y)))
        bpy.ops.object.select_all(action='DESELECT'); [bpy.data.objects[PRE+q].select_set(True) for q in(body,*[c for c,_ in parts])]; bpy.context.view_layer.objects.active=o; bpy.ops.object.join(); o.name=PRE+n
def hung():
    """sur la carte officielle, les plafonds sont plus hauts : le fil de l'abat-jour et la chaine du lustre raccourcissent, pour 3,40 m"""
    from mathutils import Matrix
    for v in bpy.data.objects[PRE+'suspension'].data.vertices: v.co.z=min(v.co.z,.95)-.95
    for v in bpy.data.objects[PRE+'lustre'].data.vertices: v.co.z+=.75 if v.co.z<-.8 else 0
def bulbs(sc):
    """les ampoules, que la carte officielle allume a part"""
    a=sheet(); X,Y=a.cell('bulb'); mt=next(m for m in bpy.data.materials if m.name=='planche')
    for n,(x,y,z),r in(('applique',(0,.03,0),.1),('suspension',(0,-.93,0),.11)):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=6,ring_count=4,radius=r,location=(x,-z,y)); b=bpy.context.active_object; bpy.ops.object.transform_apply(); me=b.data; o=bpy.data.objects[PRE+n]
        me.uv_layers[0].name=o.data.uv_layers[0].name
        for u in me.uv_layers[0].data: u.uv=((X+32)/1024,1-(Y+32)/a.HIGH)
        c=me.color_attributes.new(o.data.color_attributes[0].name,'BYTE_COLOR','CORNER'); c.data.foreach_set('color',[1.0]*4*len(me.loops)); me.materials.append(mt)
        bpy.ops.object.select_all(action='DESELECT'); b.select_set(True); o.select_set(True); bpy.context.view_layer.objects.active=o; bpy.ops.object.join()
def more(sc): shorter(); joined(); hung(); bulbs(sc); [pancartes.made(sc,PRE+n,f,sheet()) for n,f in OWN]
def pictures(sc):
    """celles de docs/images/decors/alley, en 128 px ; et la meme vue pour ce qui est fait ici"""
    import vignettes
    out=os.path.join(ROOT,'src','assets','editor','objets','alley'); docs=os.path.join(ROOT,'docs','images','decors','alley'); os.makedirs(out,exist_ok=True); [os.remove(os.path.join(out,f)) for f in os.listdir(out)]
    for n in L:
        if n not in REDONE: vignettes.small(os.path.join(docs,n+'.webp'),os.path.join(out,n+'.webp'))
    vignettes.shoot(sc,[(n,-.4 if n in HUNG else .52) for n in[n for n,_ in OWN]+REDONE],os.path.join(ROOT,'src','assets','kit','alley.webp'),out,PRE)
if __name__=='__main__':
    bake(P,TAKEN,'alley',OUT,PRE,more)
    if 'vignettes' in sys.argv: pictures(bpy.context.scene)
