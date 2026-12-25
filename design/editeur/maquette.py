import bpy,sys,os,math,json,random
# La maquette des écrans de l'éditeur : blender -b --factory-startup -P design/editeur/maquette.py [-- ensemble salle ordi visite modules]
# Images dans design/editeur/out/ (hors Git), converties en .webp dans design/images/editeur/
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path[:0]=[R+'/town',R+'/planet',R+'/decors']
from part import Part
from mathutils import Matrix,Vector as V
from bpy_extras.object_utils import world_to_camera_view as proj
os.makedirs(os.path.join(R,'editeur','out'),exist_ok=True); random.seed(3); pi=math.pi
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'out')
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
bpy.ops.import_scene.gltf(filepath=R+'/decors/town.glb')
LIB={o.name:o for o in bpy.data.objects if o.type=='MESH'}
cname=next(iter(LIB.values())).data.color_attributes[0].name if next(iter(LIB.values())).data.color_attributes else None
print('LIB',len(LIB),cname)
img=bpy.data.images.load(R+'/town/atlas.png')
def material(n,attr,alpha=1,emit=0):
    mt=bpy.data.materials.new(n); mt.use_nodes=True; nt=mt.node_tree; bs=nt.nodes['Principled BSDF']; bs.inputs['Roughness'].default_value=1; bs.inputs['Specular IOR Level'].default_value=0
    tx=nt.nodes.new('ShaderNodeTexImage'); tx.image=img; tx.interpolation='Closest'; vc=nt.nodes.new('ShaderNodeVertexColor'); vc.layer_name=attr
    mx=nt.nodes.new('ShaderNodeMix'); mx.data_type='RGBA'; mx.blend_type='MULTIPLY'; mx.inputs[0].default_value=1; nt.links.new(tx.outputs[0],mx.inputs[6]); nt.links.new(vc.outputs[0],mx.inputs[7]); nt.links.new(mx.outputs[2],bs.inputs['Base Color'])
    if emit: nt.links.new(mx.outputs[2],bs.inputs['Emission Color']); bs.inputs['Emission Strength'].default_value=emit
    if alpha<1: bs.inputs['Alpha'].default_value=alpha
    return mt
M=material('kit','Col'); ML=material('lib',cname or 'Col')
lin=lambda h:[((v+.055)/1.055)**2.4 if v>.04045 else v/12.92 for v in(int(h[i:i+2],16)/255 for i in(0,2,4))]
def bake(g,n):
    me=bpy.data.meshes.new(n); me.from_pydata([(p.x,-p.z,p.y) for p in g.v],[],g.f); uv=me.uv_layers.new(name='UVMap'); uv.data.foreach_set('uv',[c for q in g.uv for c in q])
    col=me.color_attributes.new('Col','BYTE_COLOR','CORNER'); col.data.foreach_set('color',[v for h in g.c for v in(*lin(h),1.0)]); me.materials.append(M); me.update(); o=bpy.data.objects.new(n,me); sc.collection.objects.link(o); return o
def put(id,x,y,z,turn=0,k=1):
    o=bpy.data.objects.new(id+'_',LIB[id].data); o.location=(x,-z,y); o.rotation_euler=(0,0,math.radians(turn)); o.scale=(k,k,k); sc.collection.objects.link(o)
    for i in range(len(o.data.materials)): o.data.materials[i]=ML
    return o
T=.35
def wall(g,ax,at,a,b,h,out,inn,holes=(),y=0,side=1,cut=None):
    """ax x : le long de x, a z=at. side : 1, l'exterieur est au sud (ou a l'est)"""
    top=cut or h
    def bit(p,q,y0,y1):
        y1=min(y1,y+top)
        if q-p<.01 or y1-y0<.01: return
        lo,hi=((p,y0,at-T/2),(q,y1,at+T/2)) if ax=='x' else ((at-T/2,y0,p),(at+T/2,y1,q))
        A,B=('S','N') if ax=='x' else ('E','W')
        g.box(lo,hi,'dark',**{A:out if side>0 else inn,B:inn if side>0 else out})
    e=a
    for p,q,lo,hi in holes:
        bit(e,p,y,y+h); bit(p,q,y,y+lo); bit(p,q,y+hi,y+h); e=q
    bit(e,b,y,y+h)
g=Part()
# --- le terrain : une dalle posee sur la nuit
X0,X1,Z0,Z1=-15,17,-11,13
g.box((X0,-1.2,Z0),(X1,0,Z1),'rock',T='adobe')
g.tint='ffd9a4'
g.box((X0,-.0,Z0),(X1,.02,Z1),'adobe',no='B')
g.tint='ffffff'
H=3.2
# --- le saloon : 10 x 8
g.box((-6,.02,-8),(4,.1,0),'wood')
wall(g,'x',-8,-6,4,H,'clap','paperr',[(-3.5,-1.9,1,2.3),(0.3,1.9,1,2.3)],side=-1)
wall(g,'z',-6,-8,0,H,'clap','paperr',[(-5.1,-2.9,0,2.6)],side=-1)
wall(g,'z',4,-8,0,H,'clap','paperr',[(-5,-3,0,2.6)],cut=1.1)
wall(g,'x',0,-6,4,H,'clap','paperr',[(-4.9,-3.3,.9,2.3),(-2.1,-.1,0,2.6),(1.3,2.9,.9,2.3)],cut=1.1)
# --- le couloir : 4 x 2
g.box((4,.02,-5),(8,.1,-3),'wood'); wall(g,'x',-5,4,8,H,'clap','plaster',side=-1); wall(g,'x',-3,4,8,H,'clap','plaster',cut=1.1)
# --- le bureau : 6 x 6
g.box((8,.02,-7),(14,.1,-1),'dirtwood')
wall(g,'x',-7,8,14,H,'stone','plaster',[(10.2,11.8,1,2.3)],side=-1); wall(g,'z',8,-7,-1,H,'stone','plaster',[(-5,-3,0,2.6)],side=-1); wall(g,'z',14,-7,-1,H,'stone','plaster',[(-5,-3.4,1,2.3)],cut=1.1); wall(g,'x',-1,8,14,H,'stone','plaster',[(10,12,0,2.6)],cut=1.1)
# --- la reserve : 5 x 4
g.box((-11,.02,-6),(-6,.1,-2),'dirtwood')
wall(g,'x',-6,-11,-6,H,'log','wood',side=-1); wall(g,'z',-11,-6,-2,H,'log','wood',[(-4.6,-3.4,1,2.2)],side=-1); wall(g,'x',-2,-11,-6,H,'log','wood',[(-9.5,-7.5,0,2.6)],cut=1.1)
# --- la grange, en original : son toit reste
g.tint='d06a50'
for ax,at,a,b,ho,s in(('x',12,-13.5,-6.5,[(-11.2,-8.8,0,2.8)],1),('x',5,-13.5,-6.5,[],-1),('z',-13.5,5,12,[],-1),('z',-6.5,5,12,[(7.4,9.6,0,2.6)],1)): wall(g,ax,at,a,b,H,'batten','wood',ho,side=s)
g.gable(-13.5,-6.5,5,12,H,2.6,'shingle','batten','z')
g.tint='ffffff'
# --- le porche du saloon
g.box((-6,.02,.17),(4,.16,2),'wood'); [g.box((x-.07,.1,1.8),(x+.07,1.1,1.94),'dark') for x in(-5.9,-2.6,.4,3.9)]
# --- la cloture
for x in range(X0,X1): 
    for z in(Z0+.3,Z1-.3):
        if z>0 and 0<=x<4: continue
        g.box((x,.02,z-.05),(x+.1,1.1,z+.05),'dark'); g.box((x,.75,z-.03),(x+1,.87,z+.03),'wood'); g.box((x,.4,z-.03),(x+1,.5,z+.03),'wood')
for z in range(Z0,Z1):
    for x in(X0+.3,X1-.3): g.box((x-.05,.02,z),(x+.05,1.1,z+.1),'dark'); g.box((x-.03,.75,z),(x+.03,.87,z+1),'wood'); g.box((x-.03,.4,z),(x+.03,.5,z+1),'wood')
bake(g,'kit')
g=Part(); g.box((-6,3.2,-8),(4,3.35,0),'wood'); g.box((-11,3.2,-6),(-6,3.35,-2),'wood'); g.box((4,3.2,-5),(8,3.35,-3),'wood')
[g.box((-6,2.98,z-.1),(4,3.2,z+.1),'dark') for z in(-6.4,-4,-1.6)]
wall(g,'x',0,-6,4,3.2,'clap','paperr',[(-4.9,-3.3,.9,2.3),(-2.1,-.1,0,2.6),(1.3,2.9,.9,2.3)]); wall(g,'z',4,-8,0,3.2,'clap','paperr',[(-5,-3,0,2.6)])
ROOF=bake(g,'plafond')
f=.1
P=[('comptoir',-1.2,f,-6.6,0),('table-tonneau',-3.9,f,-2.2,20),('table-tonneau',1.8,f,-2.6,60),('piano',3.3,f,-6.4,180),('commode',-5.4,f,-6.9,0),('lustre-roue',-1,f+2.1,-3.4,0),('crachoir',-2.6,f,-5.6,0),('tonneau',-5.4,f,-.7,0),
 ('bureau-sherif',11.2,f,-5.2,90),('chalit',12.4,f,-1.9,0),('ratelier',9.4,f,-6.75,0),('coffre',13.2,f,-6.2,0),('tonneau',8.8,f,-1.7,0),
 ('tonneau',-10.3,f,-5.3,0),('tonneau',-9.5,f,-5.4,40),('sac',-8.6,f,-5.3,20),('sac',-8.1,f,-5.2,70),('fagot',-9.9,f,-2.7,0),('coffre',-6.9,f,-5.5,0),
 ('puits',7.2,0,5.6,0),('abreuvoir',2.6,0,3.5,0),('cheval',2.4,0,4.9,180),('diligence',11.6,0,8.2,20),('charrette-foin',-2.4,0,9.6,-15),('cactus',15.4,0,2.2,30),('cactus',-13.6,0,1.4,80),('poteau-directions',4.7,0,9.8,0),('latrines',-13.4,0,-9,0),('niche',-10.6,0,-8.9,20),('poule',-4.4,0,6.1,50),('poule',-3.7,0,5.4,170),('ane',-4.9,0,8.4,90),('tombe',9.5,0,-9.4,0),('tombe',11.2,0,-9.4,5),('croix-pierre',12.9,0,-9.4,0),('touffe-seche',7,0,-9,0),('touffe-seche',0,0,11.3,40),('touffe-seche',14.4,0,11.2,80),('crane-boeuf',14.9,.2,5.2,40),('pasteques',14.6,0,-.2,0)]
for p in P:
    if p[0] in LIB: put(*p)
    else: print('MANQUE',p[0])
for o in LIB.values(): o.hide_render=True; o.hide_viewport=True
# --- lumieres
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.52,.62,.95,1); w.node_tree.nodes['Background'].inputs[1].default_value=.62
s=bpy.data.objects.new('sun',bpy.data.lights.new('sun','SUN')); s.data.energy=3.2; s.data.color=(1,.82,.58); s.data.angle=.03; s.rotation_euler=(.72,.12,.75); sc.collection.objects.link(s)
def lamp(x,y,z,e,c=(1,.62,.28)): l=bpy.data.objects.new('l',bpy.data.lights.new('l','POINT')); l.data.energy=e; l.data.color=c; l.data.shadow_soft_size=.15; l.location=(x,-z,y); sc.collection.objects.link(l)
lamp(-1,2.1,-3.4,190); lamp(11,2.2,-4,120); lamp(-8.5,2.2,-4,80); lamp(6,2.3,-4,40)
r=sc.render; r.engine='BLENDER_EEVEE'; r.film_transparent=True; sc.view_settings.view_transform='Standard'; sc.eevee.taa_render_samples=48
try: sc.eevee.use_shadows=True
except Exception: pass
cam=bpy.data.objects.new('c',bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera=cam; cam.data.clip_end=400
PTS={'saloon':[(-6,0,-8),(4,0,-8),(4,0,0),(-6,0,0)],'saloonHaut':[(-6,H,-8),(4,H,-8),(4,1.1,0),(-6,1.1,0)],'bureau':[(8,0,-7),(14,0,-7),(14,0,-1),(8,0,-1)],'reserve':[(-11,0,-6),(-6,0,-6),(-6,0,-2),(-11,0,-2)],'couloir':[(4,0,-5),(8,0,-5),(8,0,-3),(4,0,-3)],
 'porteEst':[(4,0,-5),(4,0,-3),(4,2.6,-3),(4,2.6,-5)],'porteSud':[(-2.1,0,0),(-.1,0,0),(-.1,1.1,0),(-2.1,1.1,0)],'terrain':[(X0,0,Z0),(X1,0,Z0),(X1,0,Z1),(X0,0,Z1)],'puits':[(7.2,3,5.6),(7.2,0,5.6)],'comptoir':[(-3.5,.1,-7.05),(1.1,.1,-7.05),(1.1,.1,-6.1),(-3.5,.1,-6.1)],
 'table':[(-3.9,1.3,-2.2),(-3.9,0,-2.2)],'coffre':[(13.2,.9,-6.2)],'grange':[(-13.5,0,5),(-6.5,0,5),(-6.5,0,12),(-13.5,0,12),(-10,5.8,8.5)],'arme':[(-9.2,.1,-3.8),(11,0,-2.8),(-1,0,-1.4),(9.5,0,3.2),(-10,0,8.5)],'depart':[(-13.8,0,-6),(15.4,0,-8.6),(14.6,0,11.4),(-3.6,0,11.6),(5.8,0,-9.4),(6,0,2)],'zone':[(5.2,0,6),(11,0,-4),(-8.5,0,-4)],'soin':[(2.8,0,-1.2),(-12.6,0,2.2)],
 'libre':[(5,0,1),(9,0,1),(9,0,6),(5,0,6)],'lustre':[(-1,2.4,-3.4)],'interrupteur':[(-5.8,1.4,-1.6)]}

MODS={}
def mod(n,w,d,walls,floor='wood',more=None,x0=200):
    x=x0+len(MODS)*30; g=Part(); floor and g.box((x,-.25,0),(x+w,.1,d),'dark',T=floor)
    for ax,at,a,b,holes,cut in walls: wall(g,ax,at+(x if ax=='z' else 0),a+(x if ax=='x' else 0),b+(x if ax=='x' else 0),3.0,'clap','paperr',[(p+(x if ax=='x' else 0),q+(x if ax=='x' else 0),l,t) for p,q,l,t in holes],side=-1 if at==0 else 1,cut=cut)
    if more: more(g,x)
    bake(g,n); MODS[n]=(x+w/2,d/2,max(w,d))
def box4(w,d,holes=(),lo=.9): return [('x',0,0,w,[(w/2-.8,w/2+.8,1,2.2)],None),('z',0,0,d,[],None),('x',d,0,w,[(w/2-.9,w/2+.9,0,2.4)],lo),('z',w,0,d,[(d/2-.9,d/2+.9,0,2.4)],lo)]
def steps(x,g,n=9,z=.4,wd=1.6):
    for k in range(n): g.box((x+k*.42,.1,z),(x+k*.42+.42,.1+(k+1)*.34,z+wd),'wood')
mod('petite',4,4,box4(4,4)); mod('grande',8,6,box4(8,6))
mod('couloir',6,2,[('x',0,0,6,[],None),('x',2,0,6,[],.9)])
mod('angle',5,5,floor=None,walls=[('x',0,0,5,[],None),('z',0,0,5,[],None),('x',2,2,5,[],.9),('z',2,2,5,[],.9)],more=lambda g,x:(g.box((x,-.25,0),(x+5,.1,2.17),'dark',T='wood'),g.box((x,-.25,2.17),(x+2.17,.1,5),'dark',T='wood')))
mod('escalier',5,2.6,[('x',0,0,5,[],None),('z',0,0,2.6,[],None)],more=lambda g,x:steps(x+.6,g))
mod('hall',7,7,[('x',0,0,7,[(1.2,2.6,1,2.2),(4.4,5.8,1,2.2)],None),('z',0,0,7,[],None),('x',7,0,7,[(2.4,4.6,0,2.4)],.9),('z',7,0,7,[],.9)],more=lambda g,x:(g.box((x,2.0,0),(x+7,2.15,1.6),'wood'),[g.box((x+k,2.15,1.5),(x+k+.1,2.95,1.6),'dark') for k in range(7)],g.box((x,2.9,1.48),(x+7,3,1.62),'dark'),steps(x+2.8,g,6,1.6,1.4)))
mod('cour',7,6,[('x',0,0,7,[],1.0),('z',0,0,6,[],1.0),('x',6,0,7,[(2.4,4.6,0,2.4)],1.0),('z',7,0,6,[],1.0)],floor='adobe')
mod('cave',5,4,[('x',0,0,5,[],None),('z',0,0,4,[],None),('x',4,0,5,[(1.5,3.3,0,2.4)],.9),('z',5,0,4,[],.9)],floor='rock')
info={}
def shot(n,eye,aim,fov,W,Hh,extra={}):
    ROOF.hide_render=n!='visite'; r.film_transparent=True
    cam.location=(eye[0],-eye[2],eye[1]); d=V((aim[0]-eye[0],-(aim[2]-eye[2]),aim[1]-eye[1])); cam.rotation_euler=d.to_track_quat('-Z','Y').to_euler(); cam.data.angle=math.radians(fov); r.resolution_x=W*2; r.resolution_y=Hh*2; bpy.context.view_layer.update()
    r.filepath=os.path.join(OUT,n+'.png'); bpy.ops.render.render(write_still=True)
    info[n]={k:[[round(c.x*W,1),round((1-c.y)*Hh,1)] for c in(proj(sc,cam,V((p[0],-p[2],p[1]))) for p in v)] for k,v in{**PTS,**extra}.items()}
only=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
def icons(n):
    for m,(x,z,k) in MODS.items(): shot('module-'+m,(x+16,17,z+20),(x,.9,z),k*2.9+2.5,96,72)
def night(n):
    b=w.node_tree.nodes['Background']; o=(s.data.energy,tuple(s.data.color),b.inputs[1].default_value); s.data.energy=.9; s.data.color=(.55,.68,1); b.inputs[1].default_value=.35
    shot(n,(3,9,13),(1,.6,-2),50,320,200); s.data.energy,s.data.color,b.inputs[1].default_value=o
S_=dict(
 modules=icons,
 photo1=lambda n:shot(n,(-1,5.5,16),(-6,1.6,4),50,320,200),
 photo2=lambda n:shot(n,(15.5,7,12),(5,1,-1),48,320,200),
 photo3=lambda n:shot(n,(4,2.0,-1),(-3,1.3,-6),75,320,200),
 nuit=night,
 ensemble=lambda n:shot(n,(1.2,31,29),(1,0,-.6),52,827,374),
 salle=lambda n:shot(n,(1.5,19,15),(.4,0,-2.3),52,827,374),
 ordi=lambda n:shot(n,(1.5,30,31),(1,0,2),44,1440,810),
 visite=lambda n:shot(n,(2.6,1.7,-1.1),(-2.6,.95,-6.2),78,827,374),
)
for n,k in S_.items():
    if not only or n in only: k(n)
json.dump(info,open(os.path.join(OUT,'points.json' if not only else 'points-'+'-'.join(only)+'.json'),'w'))
