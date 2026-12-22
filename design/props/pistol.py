"""Le revolver a ramasser dans l'arene : celui des personnages, seul, centre sur son origine, le canon vers x.
Blender -b --factory-startup -P pistol.py        ecrit pistol.glb"""
import bpy,os
from mathutils import Vector
HERE=os.path.dirname(os.path.abspath(__file__))
bpy.ops.wm.read_factory_settings(use_empty=True)
with bpy.data.libraries.load(os.path.join(HERE,'..','roster','weapons.blend')) as (a,b): b.objects=['W_revolver']
o=b.objects[0]; bpy.context.scene.collection.objects.link(o); o.parent=None; o.matrix_world.identity(); o.name='Pistol'
P=[v.co.copy() for v in o.data.vertices]; lo=Vector(map(min,zip(*P))); hi=Vector(map(max,zip(*P))); c=(lo+hi)/2
for v in o.data.vertices: v.co-=c
for i in bpy.data.images:
    if i.size[0]>1: i.scale(256,256); i.pack()
o.select_set(True); f=os.path.join(HERE,'pistol.glb')
bpy.ops.export_scene.gltf(filepath=f,export_format='GLB',use_selection=True,export_image_format='WEBP',export_image_quality=86)
print('PISTOLET',[round(x,2) for x in hi-lo],len(o.data.polygons),os.path.getsize(f)//1024,'Ko')
