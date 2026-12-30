"""Toutes les armes du jeu en un seul fichier, partage par les adversaires, les armes au sol, l'ecran de choix et la vue a la premiere personne.
Blender -b --factory-startup -P arsenal.py     lit weapons.blend et weapons2.blend a weapons5.blend, ecrit src/assets/weapons/arsenal.glb
L'arc et le lance-pierre ont une forme « rest » : la corde au repos (la forme de base est tendue a fond)."""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from tslib import *
from weapons import WEAPONS
from arms2 import ARMS2
from arms3 import ARMS3,SHOTS3
from arms4 import ARMS4
from arms5 import ARMS5,SHOTS5
reset(); obs=[]
for f,W in(('weapons.blend',WEAPONS),('weapons2.blend',ARMS2),('weapons3.blend',ARMS3),('weapons4.blend',ARMS4),('weapons5.blend',ARMS5)):
    with bpy.data.libraries.load(os.path.join(OUT,f)) as (a,b): b.objects=['W_'+w for w in W]+[*SHOTS3]*(W is ARMS3)+[*SHOTS5]*(W is ARMS5)
    for o in b.objects: bpy.context.scene.collection.objects.link(o); o.location=(0,0,0); o.rotation_euler=(0,0,0); o.scale=(1,1,1); obs.append(o)
for o in obs:
    if o.name in('W_bow','W_slingshot'):
        o.shape_key_add(name='Basis'); s=o.shape_key_add(name='rest')
        for v,d in zip(o.data.vertices,s.data):
            a,u,x=-v.co.y,v.co.z,v.co.x
            if o.name=='W_slingshot':
                if u>.115 and a<-.03 and abs(x)<.07: d.co.y-=.16*(1 if a<-.2 else (-a-.004)/.266)
            elif abs(u-.055)<.032 and abs(x)<.032 and (a<-.02 or a>.06): d.co.y-=.16
for i in bpy.data.images:
    if i.size[0]>1: n=1024 if '2' in i.name or '3' in i.name or '5' in i.name else 512; i.scale(n,n); i.pack()
bpy.ops.object.select_all(action='DESELECT')
for o in obs: o.select_set(True)
f=os.path.join(OUT,'..','..','src','assets','weapons','arsenal.glb'); bpy.ops.export_scene.gltf(filepath=f,export_format='GLB',use_selection=True,export_animations=False,export_image_format='WEBP',export_image_quality=84); print('ARSENAL',os.path.getsize(f)//1024,'Ko',sum(tris(o) for o in obs),'triangles',len(obs))
