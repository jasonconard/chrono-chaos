"""Images de controle. blender -b --python shots.py -- DOSSIER [noms]"""
import bpy,os,sys,math
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE)
from mathutils import Vector as V
A=sys.argv[sys.argv.index('--')+1:]; OUT=A[0]; import models
names=A[1:] or list(models.ALL)
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
sc.render.engine='CYCLES'; sc.cycles.samples=24; sc.cycles.use_denoising=True; sc.render.resolution_x=900; sc.render.resolution_y=560; sc.view_settings.view_transform='Standard'
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.30,.38,.55,1); w.node_tree.nodes['Background'].inputs[1].default_value=.9
sun=bpy.data.objects.new('s',bpy.data.lights.new('s','SUN')); sun.data.energy=3.6; sun.data.angle=.1; sun.rotation_euler=(.72,.1,.35); sc.collection.objects.link(sun)
g=bpy.data.meshes.new('g'); g.from_pydata([(-30,-30,0),(30,-30,0),(30,30,0),(-30,30,0)],[],[(0,1,2,3)]); go=bpy.data.objects.new('g',g); m=bpy.data.materials.new('sol'); m.use_nodes=True; m.node_tree.nodes['Principled BSDF'].inputs[0].default_value=(.10,.11,.15,1); m.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value=.8; g.materials.append(m); sc.collection.objects.link(go)
cam=bpy.data.objects.new('c',bpy.data.cameras.new('c')); cam.data.lens=50; sc.collection.objects.link(cam); sc.camera=cam
for n in names:
    for wreck in(False,True):
        o=models.ALL[n](wreck); print('TRIS',n,wreck,o['tris']); L=max(o.dimensions.x,4)/4.4
        for k,(a,h) in dict(av=(-38,1.9),ar=(-142,2.1)).items():
            a=math.radians(a); d=8.0*L; cam.location=(d*math.cos(a),d*math.sin(a),h*L+.5); t=V((0,0,.72 if L<1.1 else .95)); cam.rotation_euler=(t-cam.location).to_track_quat('-Z','Y').to_euler(); sc.render.filepath=f"{OUT}/{n}-{'abime' if wreck else 'neuf'}-{k}.png"; bpy.ops.render.render(write_still=True)
        bpy.data.objects.remove(o)
