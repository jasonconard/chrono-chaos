"""Une arme a ramasser dans l'arene : celle des personnages, seule, centree sur son origine.
Blender -b --factory-startup -P pistol.py               ecrit pistol.glb
Blender -b --factory-startup -P pistol.py -- bow bow    ecrit bow.glb (arme de roster/weapons.py, nom du fichier)"""
import bpy,os,sys
arm,out=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else ('revolver','pistol')
from mathutils import Vector
HERE=os.path.dirname(os.path.abspath(__file__))
bpy.ops.wm.read_factory_settings(use_empty=True)
with bpy.data.libraries.load(os.path.join(HERE,'..','roster','weapons.blend')) as (a,b): b.objects=['W_'+arm]
o=b.objects[0]; bpy.context.scene.collection.objects.link(o); o.parent=None; o.matrix_world.identity(); o.name=out.capitalize()
P=[v.co.copy() for v in o.data.vertices]; lo=Vector(map(min,zip(*P))); hi=Vector(map(max,zip(*P))); c=(lo+hi)/2
for v in o.data.vertices: v.co-=c
for i in bpy.data.images:
    if i.size[0]>1: i.scale(256,256); i.pack()
o.select_set(True); f=os.path.join(HERE,out+'.glb')
bpy.ops.export_scene.gltf(filepath=f,export_format='GLB',use_selection=True,export_image_format='WEBP',export_image_quality=86)
print('ARME',out,[round(x,2) for x in hi-lo],len(o.data.polygons),os.path.getsize(f)//1024,'Ko')
