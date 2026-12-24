"""Les pieces de decor d'une carte, chacune seule : un objet nomme par piece dans design/decors/<carte>.glb, une vignette dans docs/images/decors/<carte>/,
et la liste pieces.json a cote du decor. Appele a la fin du placement par le script de chaque carte :
    Blender -b --factory-startup -P design/<carte>/<carte>.py -- pieces        (n'ecrit que l'index : ni la carte, ni son .blend)
puis node tools/decors.mjs reunit toutes les cartes (design/decors/catalogue.json, docs/decors.md)."""
import json,math,os,subprocess,tempfile
import bpy
from mathutils import Vector as V
import kit,part
HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.join(HERE,'..','..'); CWEBP='/opt/homebrew/bin/cwebp'; SIDE=176
lin=lambda h:[((v+.055)/1.055)**2.4 if v>.04045 else v/12.92 for v in(int(h[i:i+2],16)/255 for i in(0,2,4))]
def write(carte,where):
    """la liste seule, avec les places : a refaire chaque fois que le decor change"""
    L=kit.index(); open(os.path.join(where,'pieces.json'),'w').write('{"carte":"%s","unite":"m","pieces":[\n'%carte+',\n'.join(json.dumps(p,ensure_ascii=False) for p in L)+'\n]}\n'); print('pieces',len(L),'posees',sum(len(p['places']) for p in L)); return L
def _alone(id,e,mat):
    """les faces d'une piece, dans son propre repere"""
    g,n,m,inv=e['src']; F=g.f[m:m+e['count']]
    pts=[inv@g.v[i] for f in F for i in f]; at=0; faces=[]
    for f in F: faces.append(tuple(range(at,at+len(f)))); at+=len(f)
    me=bpy.data.meshes.new(id); me.from_pydata([(p.x,-p.z,p.y) for p in pts],[],faces); uv=me.uv_layers.new(name='UVMap'); uv.data.foreach_set('uv',[c for f in F for i in f for c in g.uv[i]])
    col=me.color_attributes.new('Col','BYTE_COLOR','CORNER'); col.data.foreach_set('color',[v for f in F for i in f for v in(*lin(g.c[i]),1.0)]); me.color_attributes.active_color=col
    me.materials.append(mat); me.update(); o=bpy.data.objects.new(id,me); o['nom']=kit.REG[id]['nom']; o['theme']=kit.REG[id]['theme']; bpy.context.scene.collection.objects.link(o); return o
def _material(atlas):
    img=bpy.data.images.load(atlas); img.pack(); mt=bpy.data.materials.new('planche'); mt.use_nodes=True; nt=mt.node_tree; bs=nt.nodes['Principled BSDF']; bs.inputs['Roughness'].default_value=1; tx=nt.nodes.new('ShaderNodeTexImage'); tx.image=img; tx.interpolation='Closest'; vc=nt.nodes.new('ShaderNodeVertexColor'); vc.layer_name='Col'
    mx=nt.nodes.new('ShaderNodeMix'); mx.data_type='RGBA'; mx.blend_type='MULTIPLY'; mx.inputs[0].default_value=1; nt.links.new(tx.outputs[0],mx.inputs[6]); nt.links.new(vc.outputs[0],mx.inputs[7]); nt.links.new(mx.outputs[2],bs.inputs['Base Color']); return mt
def _light(sc):
    w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.86,.88,.95,1); w.node_tree.nodes['Background'].inputs[1].default_value=.75
    for e,r in((3.0,(.75,.15,.55)),(1.0,(1.0,0,-2.0))): l=bpy.data.objects.new('l',bpy.data.lights.new('l','SUN')); l.data.energy=e; l.rotation_euler=r; sc.collection.objects.link(l)
    cam=bpy.data.objects.new('c',bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera=cam; cam.data.type='ORTHO'; cam.data.clip_end=500; r=sc.render; r.engine='BLENDER_EEVEE'; r.film_transparent=True; r.resolution_x=r.resolution_y=SIDE; r.image_settings.file_format='PNG'; r.image_settings.color_mode='RGBA'; sc.view_settings.view_transform='Standard'; return cam
def _picture(sc,cam,o,path):
    P=[V(c) for c in o.bound_box]; mid=(P[0]+P[6])/2; d=V((.62,-1,.52)).normalized(); flat=max(P[6].x-P[0].x,P[6].z-P[0].z)>8*(P[6].y-P[0].y)
    if flat: d=V((.25,-1,.18)).normalized()
    q=d.to_track_quat('Z','Y'); X,Y=q@V((1,0,0)),q@V((0,1,0)); u=[(p-mid).dot(X) for p in P]; v=[(p-mid).dot(Y) for p in P]; cam.data.ortho_scale=max(max(u)-min(u),max(v)-min(v))*1.08; cam.location=mid+X*(max(u)+min(u))/2+Y*(max(v)+min(v))/2+d*60; cam.rotation_euler=q.to_euler()
    sc.render.filepath=path; bpy.ops.render.render(write_still=True)
def export(carte,where):
    """la liste, la bibliotheque et les vignettes"""
    write(carte,where); bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; mt=_material(os.path.join(where,'atlas.png')); O=[_alone(i,e,mt) for i,e in sorted(kit.PLACED.items())]
    f=os.path.join(HERE,carte+'.glb'); bpy.ops.object.select_all(action='SELECT'); bpy.ops.export_scene.gltf(filepath=f,export_format='GLB',use_selection=True,export_image_format='AUTO',export_animations=False,export_vertex_color='ACTIVE',export_extras=True); part.pack(f); print('BIBLIOTHEQUE',len(O),'objets,',os.path.getsize(f)//1024,'Ko')
    out=os.path.join(ROOT,'docs','images','decors',carte); os.makedirs(out,exist_ok=True); [os.remove(os.path.join(out,n)) for n in os.listdir(out)]; cam=_light(sc)
    for o in O: o.hide_render=True
    with tempfile.TemporaryDirectory() as t:
        for o in O: o.hide_render=False; p=os.path.join(t,'a.png'); _picture(sc,cam,o,p); o.hide_render=True; subprocess.run([CWEBP,'-quiet','-q','78','-alpha_q','60',p,'-o',os.path.join(out,o.name+'.webp')],check=True)
    print('VIGNETTES',len(O))
