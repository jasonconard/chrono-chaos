"""Les deux mains gantees de la vue a la premiere personne, seules : elles tiennent n'importe quelle arme d'arsenal.glb.
Prises telles quelles dans revolver.blend (lire seulement). HandR : dans le repere de l'arme ; HandL : autour de l'axe du fut, centree a l'origine.
Blender -b --factory-startup -P hands.py     ecrit hands.glb"""
import bpy,os
HERE=os.path.dirname(os.path.abspath(__file__)); LH=(-.62,-.50,.46)
src=os.path.join(HERE,'revolver.py'); N={'__file__':src,'__name__':'revolver'}; exec(compile(open(src).read().split('# ---- texture')[0],src,'exec'),N); pid,seen=list(N['g'].p),list(N['g'].pids)   # la matiere de chaque face
bpy.ops.wm.open_mainfile(filepath=os.path.join(HERE,'revolver.blend')); ob=next(o for o in bpy.data.objects if o.type=='MESH' and o.vertex_groups); assert len(ob.data.polygons)==len(pid)
out=[]; g={v.name:v.index for v in ob.vertex_groups}; me=ob.data; soft={seen.index(n) for n in('glove','gloveD','shirt')}
for name,groups,o in(('HandR',('weapon','finger'),(0,0,0)),('HandL',('handL',),LH)):
    keep={g[n] for n in groups}; ok=[pid[p.index] in soft and all(any(e.group in keep and e.weight>.5 for e in me.vertices[v].groups) for v in p.vertices) for p in me.polygons]
    n=me.copy(); q=bpy.data.objects.new(name,n); bpy.context.scene.collection.objects.link(q); q.vertex_groups.clear()
    import bmesh; b=bmesh.new(); b.from_mesh(n); b.faces.ensure_lookup_table(); bmesh.ops.delete(b,geom=[f for f in b.faces if not ok[f.index]],context='FACES'); b.verts.ensure_lookup_table()
    for v in b.verts: v.co.x-=o[2]; v.co.y+=o[0]; v.co.z-=o[1]
    b.to_mesh(n); b.free(); out.append(q); print('MAIN',name,sum(len(p.vertices)-2 for p in n.polygons),[round(x,2) for x in q.dimensions],len(seen))
bpy.ops.object.select_all(action='DESELECT')
for q in out: q.select_set(True)
f=os.path.join(HERE,'..','..','src','assets','weapons','hands.glb'); bpy.ops.export_scene.gltf(filepath=f,export_format='GLB',use_selection=True,export_animations=False,export_skins=False,export_image_format='WEBP',export_image_quality=86); print('GLB',os.path.getsize(f)//1024,'Ko')
