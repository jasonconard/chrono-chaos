"""Les vignettes des batiments de l'editeur, meubles, telles que le kit les dessine.

Lance par tools/houses.mjs, apres design/kit/houses.py :
    Blender -b --factory-startup -P design/kit/house-views.py -- batiments.json meubles.json src/assets/kit sortie/ [largeur]"""
import json,math,os,sys
import bpy
from mathutils import Matrix,Vector as V
SPEC,TOLD,KIT,OUT,SIZE=sys.argv[sys.argv.index('--')+1:][:5]; HERE=os.path.dirname(os.path.abspath(__file__))
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
for name in('western','western-houses'): bpy.ops.import_scene.gltf(filepath=os.path.join(KIT,name+'.glb'))
MESH={o.name:o for o in bpy.data.objects if o.type=='MESH'}
# ---- la planche, et la teinte de chaque coin
img=bpy.data.images.load(os.path.join(HERE,'planche.png'))
for m in bpy.data.materials:
    if not m.name.startswith('planche'): continue
    m.use_nodes=True; n=m.node_tree; b=next(q for q in n.nodes if q.type=='BSDF_PRINCIPLED'); b.inputs['Roughness'].default_value=1; m.use_backface_culling=True
    t=n.nodes.new('ShaderNodeTexImage'); t.image=img; t.interpolation='Closest'; c=n.nodes.new('ShaderNodeVertexColor'); x=n.nodes.new('ShaderNodeMix'); x.data_type='RGBA'; x.blend_type='MULTIPLY'; x.inputs[0].default_value=1
    n.links.new(t.outputs[0],x.inputs[6]); n.links.new(c.outputs[0],x.inputs[7]); n.links.new(x.outputs[2],b.inputs['Base Color'])
w=bpy.data.worlds.new('ciel'); sc.world=w; w.use_nodes=True; sky=w.node_tree.nodes['Background'].inputs; sky[0].default_value=(.86,.88,.96,1); sky[1].default_value=.85
sun=bpy.data.objects.new('l',bpy.data.lights.new('l','SUN')); sun.data.energy=3.2; sun.data.angle=.05; sc.collection.objects.link(sun)
cam=bpy.data.objects.new('c',bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera=cam; cam.data.type='ORTHO'; cam.data.clip_end=500
r=sc.render; r.engine='BLENDER_EEVEE'; r.film_transparent=True; r.resolution_x=int(SIZE); r.resolution_y=int(SIZE)*9//16; r.image_settings.file_format='PNG'; r.image_settings.color_mode='RGBA'; sc.view_settings.view_transform='Standard'
for o in MESH.values(): o.hide_render=True
THINGS=json.load(open(TOLD))['things']
for h in json.load(open(SPEC))['houses']:
    # (dans l'editeur, la facade d'un batiment regarde vers le bas de l'ecran)
    way=1 if h['front']=='s' else -1; mx,mz=h['corner'][0]+h['w']/2,h['corner'][1]+h['d']/2; made=[]
    for name,o in MESH.items():
        if name.split('.')[0]==h['id'] and '.' in name: o.hide_render=False; made.append(o)
    for t in THINGS[h['id']]:
        src=MESH[t['piece']]; o=src.copy(); sc.collection.objects.link(o); o.hide_render=False; made.append(o)
        o.matrix_world=Matrix.Translation((t['x']-mx,mz-t['z'],t['y']))@Matrix.Rotation(math.radians(t['turn']),4,'Z')@Matrix.Scale(t['scale'],4)@src.matrix_world.to_3x3().to_4x4()
    bpy.context.view_layer.update(); P=[o.matrix_world@V(c) for o in made for c in o.bound_box]
    sight=V((.5*way,-way,.5)).normalized(); q=sight.to_track_quat('Z','Y'); X,Y=q@V((1,0,0)),q@V((0,1,0)); u=[p.dot(X) for p in P]; v=[p.dot(Y) for p in P]
    cam.rotation_euler=q.to_euler(); cam.data.ortho_scale=max(max(u)-min(u),(max(v)-min(v))*16/9)*1.04; cam.location=X*(min(u)+max(u))/2+Y*(min(v)+max(v))/2+sight*80
    sun.rotation_euler=V((1.1*way,-.7*way,1.2)).to_track_quat('Z','Y').to_euler(); r.filepath=os.path.join(OUT,h['id']+'.png'); bpy.ops.render.render(write_still=True)
    for o in made: o.hide_render=True
