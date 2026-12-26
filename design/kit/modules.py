"""Les images des salles de l'editeur, avec les maillages du jeu (src/app/craft/model.ts).

Lance par tools/module-vignettes.mjs, qui donne ces maillages :
    Blender -b --factory-startup -P design/kit/modules.py -- salles.json sortie/
Le jeu a y vers le haut et z vers le sud ; Blender a z vers le haut : (x, y, z) devient (x, -z, y)."""
import json,os,sys
import bpy
from mathutils import Vector as V
JOBS,OUT=sys.argv[sys.argv.index('--')+1:][:2]; JOBS=json.load(open(JOBS))
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
w=bpy.data.worlds.new('ciel'); sc.world=w; w.use_nodes=True; sky=w.node_tree.nodes['Background'].inputs; sky[0].default_value=(.9,.9,.95,1); sky[1].default_value=.85
for force,sens in((2.6,(.65,.1,.5)),(.7,(1.0,0,-2.0))): l=bpy.data.objects.new('l',bpy.data.lights.new('l','SUN')); l.data.energy=force; l.data.angle=.2; l.rotation_euler=sens; sc.collection.objects.link(l)
cam=bpy.data.objects.new('c',bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera=cam; cam.data.type='ORTHO'; cam.data.clip_end=500
r=sc.render; r.engine='BLENDER_EEVEE'; r.film_transparent=True; r.resolution_x,r.resolution_y=768,576; r.image_settings.file_format='PNG'; r.image_settings.color_mode='RGBA'; sc.view_settings.view_transform='Standard'
def plain(name,rgb,glow=0):
    m=bpy.data.materials.new(name); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(*rgb,1); b.inputs['Roughness'].default_value=.6; b.inputs['Emission Color'].default_value=(*rgb,1); b.inputs['Emission Strength'].default_value=glow; return m
STEEL,CYAN=plain('acier',(.2,.32,.42)),plain('lueur',(.1,.75,1),1.5)
def box(lo,hi,m):
    bpy.ops.mesh.primitive_cube_add(size=1); o=bpy.context.object; o.scale=[b-a for a,b in zip(lo,hi)]; o.location=[(a+b)/2 for a,b in zip(lo,hi)]; o.data.materials.append(m); return o
def sheet(job):
    """les planches de la salle, chacune a sa place ; l'image a son origine en bas"""
    import numpy as np
    W,H=job['size']; all=np.ones((H,W,4),dtype=np.float32)
    for s in job['sheets']:
        i=bpy.data.images.load(s['file']); a=np.empty(i.size[0]*i.size[1]*4,dtype=np.float32); i.pixels.foreach_get(a); a=a.reshape(i.size[1],i.size[0],4)[::-1]; x,y=s['at']; all[y:y+a.shape[0],x:x+a.shape[1]]=a
    img=bpy.data.images.new('planche',W,H,alpha=True); img.pixels.foreach_set(all[::-1].ravel()); img.pack(); return img
def paint(img):
    m=bpy.data.materials.new('planche'); m.use_nodes=True; n=m.node_tree; b=n.nodes['Principled BSDF']; b.inputs['Roughness'].default_value=.8
    t=n.nodes.new('ShaderNodeTexImage'); t.image=img; t.interpolation='Closest'; c=n.nodes.new('ShaderNodeVertexColor'); c.layer_name='Teinte'; x=n.nodes.new('ShaderNodeMix'); x.data_type='RGBA'; x.blend_type='MULTIPLY'; x.inputs[0].default_value=1
    n.links.new(t.outputs[0],x.inputs[6]); n.links.new(c.outputs[0],x.inputs[7]); n.links.new(x.outputs[2],b.inputs['Base Color']); m.use_backface_culling=True; return m
sheets={}
for job in JOBS:
    P=job['places']; pts=[(P[k],-P[k+2],P[k+1]) for k in range(0,len(P),3)]; I=job['index']; tris=[tuple(I[k:k+3]) for k in range(0,len(I),3)]
    me=bpy.data.meshes.new('salle'); me.from_pydata(pts,[],tris); uv=me.uv_layers.new(name='UVMap'); U=job['uvs']; C=job['colors']
    uv.data.foreach_set('uv',[c for v in I for c in(U[2*v],1-U[2*v+1])]); col=me.color_attributes.new('Teinte','FLOAT_COLOR','POINT'); col.data.foreach_set('color',C); me.validate()
    key=json.dumps([job['size'],job['sheets']]); sheets.setdefault(key,None); sheets[key]=sheets[key] or paint(sheet(job)); me.materials.append(sheets[key]); o=bpy.data.objects.new('salle',me); sc.collection.objects.link(o); made=[o]
    for a,b in job['decks']: made+=[box((a[0]+.04,-b[2]+.04,a[1]),(b[0]-.04,-a[2]-.04,b[1]),STEEL),box((a[0],-b[2],b[1]-.05),(b[0],-a[2],b[1]-.01),CYAN)]
    bpy.context.view_layer.update(); pts=[V(pts[v]) for v in set(I)]+[q.matrix_world@V(c) for q in made[1:] for c in q.bound_box]   # (les points du terrain, retire, ne comptent pas)
    q=V((-.62,-1,1.25)).normalized().to_track_quat('Z','Y'); X,Y=q@V((1,0,0)),q@V((0,1,0)); u=[p.dot(X) for p in pts]; v=[p.dot(Y) for p in pts]
    cam.rotation_euler=q.to_euler(); cam.data.ortho_scale=max(max(u)-min(u),(max(v)-min(v))*4/3)*1.03; cam.location=X*(min(u)+max(u))/2+Y*(min(v)+max(v))/2+V((-.62,-1,1.25)).normalized()*80
    r.filepath=os.path.join(OUT,job['name']+'.png'); bpy.ops.render.render(write_still=True)
    for q in made: bpy.data.objects.remove(q,do_unlink=True)
