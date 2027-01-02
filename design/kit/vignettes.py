"""Les vignettes des objets faits dans design/kit/ (pas dans une bibliotheque) : la meme vue que les autres, en 128 px."""
import os,subprocess,tempfile
import bpy
from mathutils import Vector as V

def small(a,b): subprocess.run(['/opt/homebrew/bin/cwebp','-quiet','-q','82','-alpha_q','70','-resize','128','128',a,'-o',b],check=True)
def shoot(sc,shots,sheet,out,pre='',matter=None):
    """« shots » : (nom, hauteur du regard) ; un plafonnier se regarde d'en bas ; « matter » : leur matiere, si ce n'est pas la planche"""
    os.makedirs(out,exist_ok=True)
    img=bpy.data.images.load(sheet); mt=bpy.data.materials.new('vue'); mt.use_nodes=True; nt=mt.node_tree; tx=nt.nodes.new('ShaderNodeTexImage'); tx.image=img; tx.interpolation='Closest'; nt.links.new(tx.outputs[0],nt.nodes['Principled BSDF'].inputs['Base Color'])
    w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.86,.88,.95,1); w.node_tree.nodes['Background'].inputs[1].default_value=.75; l=bpy.data.objects.new('l',bpy.data.lights.new('l','SUN')); l.data.energy=3; l.rotation_euler=(.75,.15,.55); sc.collection.objects.link(l)
    cam=bpy.data.objects.new('c',bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera=cam; cam.data.type='ORTHO'; r=sc.render; r.engine='BLENDER_EEVEE'; r.film_transparent=True; r.resolution_x=r.resolution_y=256; r.image_settings.file_format='PNG'; r.image_settings.color_mode='RGBA'; sc.view_settings.view_transform='Standard'
    for n,up in shots:
        for o in sc.objects: o.hide_render=o.type=='MESH' and o.name!=pre+n
        o=bpy.data.objects[pre+n]; o.data.materials.clear(); o.data.materials.append(matter or mt); d=V((.62,-1,up)).normalized(); q=d.to_track_quat('Z','Y'); X,Y=q@V((1,0,0)),q@V((0,1,0)); P=[v.co for v in o.data.vertices]; u=[p.dot(X) for p in P]; v=[p.dot(Y) for p in P]
        cam.rotation_euler=q.to_euler(); cam.location=X*(max(u)+min(u))/2+Y*(max(v)+min(v))/2+d*60; cam.data.ortho_scale=1.08*max(max(u)-min(u),max(v)-min(v))
        with tempfile.TemporaryDirectory() as t: r.filepath=os.path.join(t,'a.png'); bpy.ops.render.render(write_still=True); small(r.filepath,os.path.join(out,n+'.webp'))
    print('VIGNETTES',[n for n,_ in shots])
