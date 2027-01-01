"""Images de l'ecran de choix, sur fond transparent.
Blender -b --factory-startup -P thumbs.py -- cast <ids...>   -> src/assets/menu/cast/<id>.webp   (en pied, 240 x 440 ; MODELES=<dossier> : d'autres .glb, la securite avec sa casquette)
Blender -b --factory-startup -P thumbs.py -- arms [ids...]    -> src/assets/menu/arms/<id>.webp   (de profil, 224 x 128)"""
import bpy,os,sys,math
from mathutils import Vector
HERE=os.path.dirname(os.path.abspath(__file__)); OUT=os.path.join(HERE,'..','..','src','assets'); a=sys.argv[sys.argv.index('--')+1:]
def scene(w,h):
    s=bpy.context.scene; r=s.render; r.engine='BLENDER_EEVEE'; r.film_transparent=True; r.resolution_x,r.resolution_y=w,h; r.image_settings.file_format='WEBP'; r.image_settings.color_mode='RGBA'; r.image_settings.quality=82
    s.view_settings.view_transform='Standard'; s.world=bpy.data.worlds.new('w'); s.world.color=(.8,.74,.76)
    for n,rot,e in(('key',(58,0,5),3.6),('rim',(60,0,170),3)):
        l=bpy.data.lights.new(n,'SUN'); l.energy=e; o=bpy.data.objects.new(n,l); o.rotation_euler=[math.radians(x) for x in rot]; s.collection.objects.link(o)
    c=bpy.data.cameras.new('c'); c.type='ORTHO'; o=bpy.data.objects.new('c',c); s.collection.objects.link(o); s.camera=o; return s,o
def frame(cam,pts,yaw,pitch,ratio,pad):
    """Cadre les points au plus juste"""
    from mathutils import Euler
    e=Euler((math.radians(90-pitch),0,math.radians(yaw))); m=e.to_matrix(); q=[m.transposed()@p for p in pts]; lo=[min(p[i] for p in q) for i in range(3)]; hi=[max(p[i] for p in q) for i in range(3)]
    w,h=hi[0]-lo[0],hi[1]-lo[1]; cam.data.ortho_scale=max(w,h*ratio)*pad if ratio>=1 else max(w/ratio,h)*pad; cam.rotation_euler=e; cam.location=m@Vector(((lo[0]+hi[0])/2,(lo[1]+hi[1])/2,hi[2]+5)); cam.data.clip_end=50
def world(o):
    d=bpy.context.evaluated_depsgraph_get(); v=o.evaluated_get(d); me=v.to_mesh(); return [v.matrix_world@x.co for x in me.vertices]
def clear():
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
os.makedirs(os.path.join(OUT,'menu',a[0]),exist_ok=True)
if a[0]=='cast':
    for i in a[1:]:
        clear(); bpy.ops.import_scene.gltf(filepath=os.path.join(os.environ.get('MODELES') or os.path.join(OUT,'cast'),i+'.glb')); s,cam=scene(240,440)
        rig=next(o for o in bpy.data.objects if o.type=='ARMATURE'); act=next(x for x in bpy.data.actions if x.name.split('_')[0]=='Idle' or x.name=='Idle')
        for t in list(rig.animation_data.nla_tracks): rig.animation_data.nla_tracks.remove(t)
        rig.animation_data.action=act
        if hasattr(rig.animation_data,'action_slot') and act.slots: rig.animation_data.action_slot=act.slots[0]
        s.frame_set(int(act.frame_range[0])+6); bpy.context.view_layer.update()
        ms=[o for o in bpy.data.objects if o.type=='MESH' and o.find_armature()]; pts=[p for o in ms for p in world(o)]
        for o in bpy.data.objects:
            if o.type=='MESH' and o not in ms: o.hide_render=True
        # (tous a la meme echelle : la petite taille de Hana se voit)
        frame(cam,pts,22,4,240/440,1.0); lo=min(p.z for p in pts); cam.data.ortho_scale=2.2; c=Vector((sum((min(p[k] for p in pts)+max(p[k] for p in pts))/2 if k<2 else 0 for k in(0,)),0,0)); cam.location=cam.location*0+cam.rotation_euler.to_matrix()@Vector((0,0,5))+Vector((c.x,0,lo+1.04))
        s.render.filepath=os.path.join(OUT,'menu','cast',i+'.webp'); bpy.ops.render.render(write_still=True); print('MINI',i,os.path.getsize(s.render.filepath)//1024,'Ko')
else:
    clear(); bpy.ops.import_scene.gltf(filepath=os.path.join(OUT,'weapons','arsenal.glb')); s,cam=scene(224,128); obs=[o for o in bpy.data.objects if o.type=='MESH' and o.name[:2] in('W_','P_')]
    for o in obs:
        if o.name[:2]=='P_' or a[1:] and o.name[2:] not in a[1:]: continue
        for x in obs: x.hide_render=x is not o
        pts=world(o); d=[max(p[k] for p in pts)-min(p[k] for p in pts) for k in range(3)]
        n=o.name[2:]; n='sling' if n=='slingshot' else n
        yaw=dict(mine=-28,knuckles=-62).get(n,-90)   # (plates : de trois quarts)
        if d[2]>d[1] and yaw==-90: # (haute et fine : couchee en diagonale)
            o.rotation_mode='XYZ'; o.rotation_euler=(math.radians(62),0,0)
        bpy.context.view_layer.update(); pts=world(o); frame(cam,pts,yaw,8,224/128,1.06)
        s.render.filepath=os.path.join(OUT,'menu','arms',n+'.webp'); bpy.ops.render.render(write_still=True); print('MINI',n,os.path.getsize(s.render.filepath)//1024,'Ko')
        if n=='nine': # la paire de 9 mm : une seconde arme, un peu en retrait
            q=o.copy(); s.collection.objects.link(q); q.location+=Vector((.06,.055,.045)); bpy.context.view_layer.update(); frame(cam,pts+world(q),yaw,8,224/128,1.06)
            s.render.filepath=os.path.join(OUT,'menu','arms','ninepair.webp'); bpy.ops.render.render(write_still=True); bpy.data.objects.remove(q)
