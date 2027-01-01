"""Planches de mains.py : les mains sur une arme, dans le cadrage du jeu. Lu par mains.py."""
import itertools
# sorte, manche, main, ongle, tissu, bord, arme
VUES=[('Buck','gant','cowboy','7c4224','7c4224','ead9b0','4e2614'),('Ruby Rivers','nue','chemise','f2c4a2','f3c9b4','b02a34','f4eedc'),('Monsieur Personne','nue','veste','ead4c4','e8cdbd','454c60','f4f0e6'),('Dorian','nue','armure','d29a6a','d9a981','b8772a','e0a848'),
 ('Brutus','robot','meca','6d7583','24252a','8a929c','c8a030'),('Soupape','robot','meca','e0aa48','5a3422','2f6b50','e0aa48'),('Barbotin','patte','bracelet','b9a68c','4a3626','f2c53a','d8382e'),('Cabriole','patte','veste','efe4d0','4a3626','c98a2c','f3e6cc'),
 ('Suaire','mort','large','aebb9f','8a7a50','2b2a35','e9e6da'),('Compost','mort','retroussee','a3ac84','7a6a40','8c4632','7c3c2c'),('Dame Rancune','yokai','large','d9d6d8','1c1820','efe6d2','c9b8a0'),('Glouglou','palme','nu','5fae5e','a8d070','5fae5e','5fae5e')]
if 'ARMES' not in globals():
    before=set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=os.path.join(HERE,'..','..','src','assets','weapons','arsenal.glb')); new=[o for o in bpy.data.objects if o not in before]; print('ARMES',[o.name for o in new][:60]); ARMES={o.name:o for o in new}
    for o in new: o.hide_render=True
OBJ={n:o for n,o in zip(names,objs)}
for o in objs: o.hide_render=True
def colore(o,cols):   # copie teintee, comme le fera le jeu
    c=o.copy(); c.data=o.data.copy(); sc.collection.objects.link(c); c.hide_render=False; m=bpy.data.materials.new('t'); m.use_nodes=True; N=m.node_tree.nodes; L=m.node_tree.links; bs=N['Principled BSDF']; bs.inputs['Roughness'].default_value=.85; bs.inputs['Specular IOR Level'].default_value=.15
    cols=(*cols,cols[0]); ca=c.data.color_attributes['Region']; k=1/(.729**2.2); cb=c.data.color_attributes.new('Teinte','FLOAT_COLOR','CORNER')
    for d,f in zip(ca.data,cb.data): f.color=(*(hexc(cols[round(d.color[0]*4)])**2.2*k),1)
    a=N.new('ShaderNodeVertexColor'); a.layer_name='Teinte'
    if FAST: L.new(a.outputs[0],bs.inputs['Base Color'])
    else: t=N.new('ShaderNodeTexImage'); t.image=img; x=N.new('ShaderNodeMix'); x.data_type='RGBA'; x.blend_type='MULTIPLY'; x.inputs[0].default_value=1; L.new(t.outputs[0],x.inputs[6]); L.new(a.outputs[0],x.inputs[7]); L.new(x.outputs[2],bs.inputs['Base Color'])
    c.data.materials.clear(); c.data.materials.append(m); return c
def grid(paths,out,cols,cut=None):
    rows=[]
    for i in range(0,len(paths),cols):
        r=[]
        for p in paths[i:i+cols]: im=bpy.data.images.load(p); w,h=im.size; a=np.empty(w*h*4,np.float32); im.pixels.foreach_get(a); a=a.reshape(h,w,4); r.append(a if not cut else a[:int(h*cut[2]),int(w*cut[0]):int(w*cut[1])]); os.remove(p)
        while len(r)<cols: r.append(np.zeros_like(r[0]))
        rows.append(np.concatenate(r,1))
    a=np.concatenate(rows[::-1],0); h,w,_=a.shape; im=bpy.data.images.new('g',w,h); im.pixels.foreach_set(a.ravel()); im.filepath_raw=out; im.file_format='PNG'; im.save()
studio(); bpy.data.objects['Floor'].hide_render=True; cam=sc.camera; cam.data.clip_start=.01
cam.matrix_world=Matrix(((-1,0,0,0),(0,0,1,0),(0,1,0,0),(0,0,0,1))); cam.data.sensor_fit='HORIZONTAL'
RD=os.path.join(HERE,'renders'); os.makedirs(RD,exist_ok=True); FORE=dict(tommy=(.285,-.005),kalash=(.29,.045),musket=(.3,.052))
def planche(nom,arme,fore,cols,vue,res,qui=VUES,pose=('Grip','Index')):
    """vue : 'jeu' (l'ecran du telephone) ou (oeil, cible, focale)"""
    T=[]; w=ARMES.get('W_'+arme) if arme else None
    if w: w.hide_render=False; w.location=(0,0,0)
    for i,(_,so,ma,*c) in enumerate(qui):
        L=[colore(OBJ[f'{so}_{x}'],c) for x in pose]; s=colore(OBJ['manche_'+ma],c); s.matrix_world=WR_['Grip'].matrix_world.copy(); L.append(s)
        if fore:
            h=colore(OBJ[so+'_Fore'],c); o=q(*fore); h.location=o; s=colore(OBJ['manche_'+ma],c); s.matrix_world=Matrix.Translation(o)@WR_['Fore'].matrix_world; L+=[h,s]
        p=os.path.join(RD,f'_{nom}{i}.png'); sc.render.filepath=p
        if vue=='jeu':
            cam.matrix_world=Matrix(((-1,0,0,0),(0,0,1,0),(0,1,0,0),(0,0,0,1))); cam.location=q(-.40,.215,.125); cam.data.angle=math.radians(95); sc.render.resolution_x,sc.render.resolution_y=res; bpy.ops.render.render(write_still=True)
        else: shot(p,q(*vue[0]),q(*vue[1]),vue[2],res)
        T.append(p)
        for o in L: bpy.data.objects.remove(o)
    grid(T,os.path.join(RD,f'mains_{nom}.png'),cols,(.33,.86,.72) if vue=='jeu' else None)
    if w: w.hide_render=True
planche('pres','kalash',(.29,.045),4,((-.20,.42,.62),(.02,-.045,.055),44),(480,400))
planche('jeu','kalash',(.29,.045),4,'jeu',(900,408))
planche('poing',None,None,4,((-.34,.30,.16),(-.01,0,0),40),(480,400),pose=('Fist',))
planche('poing2',None,None,4,((.22,.20,.38),(0,0,0),44),(480,400),pose=('Fist',))
