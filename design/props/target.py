"""Cible de stand de tir : panneau de bois peint sur un pied. Pivot de bascule = origine (y=0 du jeu a la hauteur de la charniere).
Le panneau (Board) et le pied (Stand) sont deux objets : le panneau tombe, le pied reste. Face avant vers -Y.
Blender -b --factory-startup -P target.py"""
import sys,os; HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,os.path.join(HERE,'..','roster'))
from tslib import *
sc=reset(); W0={}; CZ=.62; R=.42   # centre et rayon de la cible au-dessus de la charniere : identiques a sim/targets.ts
b=Build(); d=lambda r,y,n=20:[V((r*math.sin(t),y,CZ+r*math.cos(t))) for t in(2*math.pi*i/n for i in range(n))]
b.loft('face',[d(R-.012,-.022),d(R,-.014),d(R,.014),d(R-.012,.022)],W0); b.box('wood',(0,.036,.33),(.045,.014,.33),W0); b.box('wood',(0,.036,CZ+.05),(.30,.014,.04),W0)
b.loft('steel',[ring((x,0,0),.022,.022,8,Y,Z) for x in(-.10,.10)],W0)
for x in(-.17,.17): b.loft('gold',[ring((x,.0-.022,CZ+.33),.012,.012,6,X,Z),ring((x,.0-.030,CZ+.33),.008,.008,6,X,Z)],W0)
s=Build(); H=.45   # hauteur de la charniere au-dessus du sol
for x in(-.125,.125): s.box('steel',(x,0,-.05),(.012,.030,.085),W0)
s.box('wood',(0,0,-.13),(.17,.045,.028),W0); s.box('wood',(0,0,-(H+.13)/2+.0),(.035,.035,(H-.13)/2),W0); s.box('wood',(0,0,-H+.03),(.30,.055,.03),W0); s.box('wood',(0,0,-H+.028),(.055,.24,.028),W0)
def det(c):
    m=c.mix; f=c.M('face'); r=np.hypot(c.x,c.z-CZ); w=r+.006*(c.n1-.5); fr=f&(c.ny<-.3)
    m(f,'8a5a34'); m(f,'5a3418',.5*(np.sin(c.x*75+c.n1*4)*.5+.5)**3)
    for lim,col in((.395,'fff1d6'),(.315,'c8281c'),(.235,'fff1d6'),(.155,'c8281c'),(.080,'ffce7a')): m(fr&(w<lim),col)
    for lim in(.395,.315,.235,.155,.080): m(fr&(np.abs(w-lim)<.0045),'2a1016')
    m(fr,'6a3a20',.35*st(.62,.85,c.n2)); m(fr&(np.abs(((c.x+.42)/.14)%1-.5)>.485),'2a1016',.75)
MATS=dict(face=('fff1d6','plain'),wood=('8a5530','wood'),steel=('565e6a','metal'),gold=('dda43a','metal'))
objs,img=bake_paint([b,s],['Board','Stand'],MATS,det,os.path.join(HERE,'target_albedo.png'),tex=512,weapon=True)
print('TRIS',[tris(o) for o in objs])
studio(); bpy.data.objects['Floor'].location=(0,0,-H); shot(os.path.join(HERE,'renders','target.png'),(1.3,-2.6,.9),(0,0,.25),50,(700,700))
img.scale(256,256); img.pack(); bpy.ops.object.select_all(action='DESELECT')
for o in objs: o.select_set(True)
bpy.ops.export_scene.gltf(filepath=os.path.join(HERE,'target.glb'),export_format='GLB',use_selection=True,export_animations=False,export_image_format='WEBP',export_image_quality=90)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE,'target.blend')); print('GLB',os.path.getsize(os.path.join(HERE,'target.glb')))
