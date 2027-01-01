"""La casquette et les deux casques de la securite, chacun a son noeud : src/assets/props/coiffes.glb (src/app/render/helmets-view.ts).
Dans le repere de l'os de la tete ; la place du noeud est le milieu de la coiffe, autour duquel elle tourne en tombant.
Blender -b --factory-startup -P coiffes.py"""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'chars'))
from vigiles import *
import kenji,ronfle
reset()
def coiffe(mod,f,*a): b=Body(mod.K); f(b,*a); mod.F.grandir(b); return b
B=[coiffe(kenji,casquette),coiffe(kenji,casque),coiffe(ronfle,casque,'coque2','rouge')]; N=['casquette','casque','casque-chef']
mats=dict(MATS,coque2=MATS['coque'],rouge=('b3302a','plain')); uvk=dict(UVK,coque2=UVK['coque'])
def detail(c):
    X_,Z_=kenji.F.local(c); uni(c,mats,'toile','tour'); peindre_coiffe(c,X_,Z_); peindre_coiffe(c,X_,Z_,'b3302a','coque2')
objs,img=bake_paint(B,N,mats,detail,os.path.join(bpy.app.tempdir,'coiffes.png'),tex=512,uvk=uvk)
luire(objs[0],128); rig=make_rig('os',kenji.K); I=rig.data.bones['head'].matrix_local.inverted()
for o in objs:
    P=[I@v.co for v in o.data.vertices]; m=V([(min(p[k] for p in P)+max(p[k] for p in P))/2 for k in range(3)]); g=lambda p:V((p.x,-p.z,p.y))   # l'export tourne (x,y,z) en (x,z,-y)
    for v,p in zip(o.data.vertices,P): v.co=g(p-m)
    o.location=g(m); o.data.update(); print('COIFFE',o.name,'triangles',tris(o),'milieu',[round(k,3) for k in m])
bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in objs]
f=os.path.join(OUT,'..','..','src','assets','props','coiffes.glb'); bpy.ops.export_scene.gltf(filepath=f,export_format='GLB',use_selection=True,export_animations=False,export_image_format='WEBP',export_image_quality=85); print('JEU coiffes',os.path.getsize(f)//1024,'Ko')
