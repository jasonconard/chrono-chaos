"""Les vignettes des lots de l'editeur (src/app/craft/lot-list.ts), avec les objets de Trou-les-Mouches.

Lance par tools/lot-vignettes.mjs, qui donne la liste des lots :
    Blender -b --factory-startup -P design/kit/lots.py -- lots.json sortie/ [taille]
Le jeu a y vers le haut et z vers le sud ; Blender a z vers le haut : (x, y, z) devient (x, -z, y)."""
import json,math,os,sys
import bpy
from mathutils import Matrix,Vector as V
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE); ARGS=sys.argv[sys.argv.index('--')+1:]
LOTS=json.load(open(ARGS[0])); OUT=ARGS[1]; SIZE=int(ARGS[2]) if len(ARGS)>2 else 256
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
KIT={}
for era,pre in(('town',''),('tower','tower/'),('castle','castle/'),('manor','manor/'),('alley','alley/'),('planet','planet/')):   # (les deux bibliotheques ont des objets du meme nom)
    had=set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=os.path.join(HERE,'..','decors',era+'.glb')); new=[o for o in bpy.data.objects if o not in had and o.type=='MESH']
    for o in new: KIT[pre+o.name]=o
    for o in new: o.name=era+':'+o.name
# (ceux que tower.py fait lui-meme ne sont que dans le kit, sans image : celle de la bibliotheque leur va)
had=set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=os.path.join(HERE,'..','..','src','assets','kit','tower.glb')); sheet=KIT['tower/bureau-poste'].data.materials[0]
for o in [o for o in bpy.data.objects if o not in had and o.type=='MESH']:
    if o.name.startswith('tower/') and o.name not in KIT: KIT[o.name]=o; o.data.materials.clear(); o.data.materials.append(sheet)
had=set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=os.path.join(HERE,'..','..','src','assets','kit','castle.glb')); sheet=KIT['castle/trone'].data.materials[0]
for o in [o for o in bpy.data.objects if o not in had and o.type=='MESH']:
    if o.name.startswith('castle/') and o.name not in KIT: KIT[o.name]=o; o.data.materials.clear(); o.data.materials.append(sheet)
had=set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=os.path.join(HERE,'..','..','src','assets','kit','manor.glb')); sheet=KIT['manor/canape'].data.materials[0]
for o in [o for o in bpy.data.objects if o not in had and o.type=='MESH']:
    if o.name.startswith('manor/'): KIT[o.name]=o; o.data.materials.clear(); o.data.materials.append(sheet)   # (toutes : une haie du kit fait 2 m, celle de la carte 8)
had=set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=os.path.join(HERE,'..','..','src','assets','kit','alley.glb')); sheet=KIT['alley/canape'].data.materials[0].copy()
next(n for n in sheet.node_tree.nodes if n.type=='TEX_IMAGE').image=bpy.data.images.load(os.path.abspath(os.path.join(HERE,'..','..','src','assets','kit','alley.webp')))   # (la planche du jeu n'est pas rangee comme celle de la bibliotheque)
for o in [o for o in bpy.data.objects if o not in had and o.type=='MESH']:
    if o.name.startswith('alley/') and o.name not in KIT: KIT[o.name]=o; o.data.materials.clear(); o.data.materials.append(sheet)
had=set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=os.path.join(HERE,'..','..','src','assets','kit','planet.glb')); sheet=KIT['planet/table'].data.materials[0].copy()
next(n for n in sheet.node_tree.nodes if n.type=='TEX_IMAGE').image=bpy.data.images.load(os.path.abspath(os.path.join(HERE,'..','..','src','assets','kit','planet.webp')))   # (pareil)
for o in [o for o in bpy.data.objects if o not in had and o.type=='MESH']:
    if o.name.startswith('planet/'): KIT[o.name]=o; o.data.materials.clear(); o.data.materials.append(sheet)   # (toutes : un tas de sacs du kit fait 2 m, celui de la carte 9)
had=set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=os.path.join(HERE,'..','..','src','assets','kit','karaoke.glb')); sheet=KIT['planet/table'].data.materials[0].copy()
next(n for n in sheet.node_tree.nodes if n.type=='TEX_IMAGE').image=bpy.data.images.load(os.path.abspath(os.path.join(HERE,'..','..','src','assets','kit','karaoke.webp')))
for o in [o for o in bpy.data.objects if o not in had and o.type=='MESH']:
    if o.name.startswith('karaoke/'): KIT[o.name]=o; o.data.materials.clear(); o.data.materials.append(sheet)   # (tout vient du kit : la carte ne partage pas ses pieces)
# (les voitures n'ont pas d'image : la couleur de leurs sommets, et celles des kits plutot que celles des cartes)
import voitures
TOLE=voitures.painted()
for era,names in voitures.CARS.items():
    for n in names:
        o=next(o for o in bpy.data.objects if o.name==era+'/'+n); KIT[o.name]=o; o.data.materials.clear(); o.data.materials.append(TOLE)
for o in bpy.data.objects: o.hide_render=True
w=bpy.data.worlds.new('ciel'); sc.world=w; w.use_nodes=True; sky=w.node_tree.nodes['Background'].inputs; sky[0].default_value=(.9,.88,.92,1); sky[1].default_value=.8
for force,sens in((3.2,(.65,.1,.5)),(.8,(1.0,0,-2.0))): l=bpy.data.objects.new('l',bpy.data.lights.new('l','SUN')); l.data.energy=force; l.data.angle=.2; l.rotation_euler=sens; sc.collection.objects.link(l)
cam=bpy.data.objects.new('c',bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera=cam; cam.data.type='ORTHO'; cam.data.clip_end=500
r=sc.render; r.engine='BLENDER_EEVEE'; r.film_transparent=True; r.resolution_x=r.resolution_y=SIZE; r.image_settings.file_format='PNG'; r.image_settings.color_mode='RGBA'; sc.view_settings.view_transform='Standard'
def paint(name,rgb):
    m=bpy.data.materials.new(name); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(*rgb,1); b.inputs['Roughness'].default_value=.6; return m
FLOOR=dict(dedans=paint('plancher',(.42,.25,.14)),dehors=paint('terre',(.62,.42,.25)),moquette=paint('moquette',(.16,.22,.34)),gravier=paint('gravier',(.42,.43,.45)),dalles=paint('dalles',(.5,.46,.47)),paves=paint('paves',(.46,.45,.5))); WALL,PLASTER=paint('mur',(.72,.6,.45)),paint('platre',(.8,.8,.76)); ASHLAR=paint('pierre',(.66,.62,.6))
# (la villa : le sol et le mur de l'habillage ou va d'abord ce lot)
PARQUET,DAMAS=paint('parquet',(.24,.12,.07)),paint('damas',(.27,.09,.13)); VILLA=dict(library=(paint('tapis-vert',(.07,.17,.12)),paint('livres',(.24,.12,.08))),bedroom=(paint('tapis-bleu',(.1,.13,.27)),paint('roses',(.42,.24,.35))),sixties=(paint('tapis-orange',(.5,.17,.05)),paint('ronds',(.6,.38,.12))),
    kitchen=(paint('creme',(.55,.48,.34)),paint('avocat',(.27,.32,.1))),bath=(paint('avocat-sol',(.27,.32,.12)),paint('lilas',(.4,.33,.5))),lab=(paint('labo',(.27,.32,.33)),paint('carreaux',(.45,.55,.53))),crypt=(paint('crypte',(.17,.15,.2)),paint('crypte-mur',(.25,.22,.29))),mine=(paint('terreau',(.17,.11,.09)),paint('poutres',(.2,.12,.08))),
    glasshouse=(paint('terre-cuite',(.42,.17,.1)),DAMAS),garden=(paint('herbe',(.13,.2,.06)),DAMAS),yard=(paint('gravillons',(.27,.24,.23)),DAMAS))
# (Bourbon Alley : pareil)
NOYER,BRIQUE=paint('noyer',(.22,.12,.08)),paint('brique',(.33,.13,.1)); RUELLE=dict(speakeasy=(NOYER,paint('velours',(.3,.05,.08))),bank=(paint('marbre',(.62,.6,.56)),paint('marbre-vert',(.16,.27,.23))),hotel=(paint('moquette-rouge',(.33,.07,.09)),paint('rayures',(.5,.42,.3))),office=(NOYER,paint('lambris',(.27,.3,.24))),
    kitchen=(paint('damier',(.6,.58,.52)),paint('faience',(.62,.68,.62))),laundry=(paint('tomettes',(.45,.6,.6)),paint('metro',(.7,.72,.68))),garage=(paint('beton',(.3,.3,.32)),BRIQUE),cinema=(paint('moquette-prune',(.24,.07,.17)),paint('or-et-prune',(.3,.12,.2))),cellar=(paint('cave',(.2,.19,.2)),paint('cave-mur',(.24,.14,.12))),
    lane=(paint('paves-mouilles',(.17,.18,.22)),BRIQUE),roof=(paint('goudron',(.14,.14,.17)),BRIQUE))
# (la Planete K : le bunker, le vaisseau, et dehors)
COFFRE,CAILLEBOTIS=paint('coffre',(.4,.38,.33)),paint('caillebotis',(.13,.15,.17)); PLANETE=dict(bunker=(paint('beton-use',(.32,.31,.28)),COFFRE),mess=(paint('planches',(.34,.22,.12)),paint('olive',(.3,.33,.17))),dorm=(paint('couvertures',(.3,.15,.12)),paint('toile',(.36,.34,.2))),store=(CAILLEBOTIS,paint('tole',(.36,.27,.21))),command=(CAILLEBOTIS,paint('formd',(.2,.19,.18))),
    hull=(paint('ecailles',(.19,.24,.29)),paint('peau',(.12,.28,.33))),nest=(paint('mousse',(.12,.27,.13)),paint('chair',(.27,.12,.22))),bridge=(paint('ecailles-sombres',(.15,.18,.23)),paint('nuit',(.12,.08,.16))),cave=(paint('sable-fin',(.6,.38,.18)),paint('strates',(.46,.17,.08))),
    desert=(paint('sable',(.68,.42,.2)),COFFRE),slab=(paint('dalle',(.42,.38,.3)),COFFRE),deck=(paint('pont',(.19,.24,.29)),COFFRE))
# (Karaoke-cho)
CYPRES=paint('cypres',(.62,.46,.28)); TOKYO=dict(arcade=(paint('moquette-eclats',(.12,.08,.25)),paint('nuit-triangles',(.1,.08,.2))),dance=(paint('damier-net',(.4,.38,.45)),paint('carreaux-noirs',(.12,.11,.16))),ramen=(paint('carreaux-eau',(.2,.4,.36)),paint('enduit-pale',(.7,.62,.48))),sushi=(CYPRES,paint('enduit-sushi',(.7,.62,.48))),bar=(paint('parquet-bar',(.24,.12,.08)),paint('brique-bar',(.33,.13,.1))),
    konbini=(paint('carrelage-blanc',(.7,.74,.75)),paint('panneaux-blancs',(.72,.74,.74))),karaoke=(paint('moquette-grenat',(.33,.05,.1)),paint('velours-violet',(.24,.08,.3))),capsule=(paint('moquette-marine',(.09,.13,.3)),paint('coque-blanche',(.72,.74,.76))),baths=(paint('faience-bleue',(.25,.5,.65)),paint('faience-blanche',(.7,.74,.75))),tatami=(paint('tatami',(.5,.52,.28)),paint('enduit-tatami',(.7,.62,.48))),
    backroom=(paint('damier-reserve',(.45,.45,.45)),paint('beton-reserve',(.4,.4,.42))),street=(paint('asphalte',(.09,.1,.15)),CYPRES),lane=(paint('paves-tokyo',(.2,.21,.26)),CYPRES),roof=(paint('goudron-tokyo',(.13,.13,.17)),CYPRES))
def ground(lot): return next((all for pre,all in(('alley/',RUELLE),('planet/',PLANETE),('karaoke/',TOKYO)) if lot['id'].startswith(pre)),VILLA).get(lot['suits'][0].split('/')[-1],(PARQUET,DAMAS))
def box(lo,hi,m):
    bpy.ops.mesh.primitive_cube_add(size=1); o=bpy.context.object; o.scale=[b-a for a,b in zip(lo,hi)]; o.location=[(a+b)/2 for a,b in zip(lo,hi)]; o.data.materials.append(m); return o
def look(points,way,name):
    q=way.normalized().to_track_quat('Z','Y'); X,Y=q@V((1,0,0)),q@V((0,1,0)); u=[p.dot(X) for p in points]; v=[p.dot(Y) for p in points]
    cam.rotation_euler=q.to_euler(); cam.data.ortho_scale=max(max(u)-min(u),max(v)-min(v))*1.04
    cam.location=X*(min(u)+max(u))/2+Y*(min(v)+max(v))/2+way.normalized()*60; r.filepath=os.path.join(OUT,name+'.png'); bpy.ops.render.render(write_still=True)
for lot in LOTS:
    w,d=lot['w'],lot['d']; out=lot.get('outside'); villa=lot['id'].startswith(('manor/','alley/','planet/','karaoke/')); made=[box((.02,-d+.02,-.12),(w-.02,-.02,0),ground(lot)[0] if villa else FLOOR[('paves' if out else 'dalles') if lot['id'].startswith('castle/') else ('gravier' if out else 'moquette') if lot['id'].startswith('tower/') else 'dehors' if out else 'dedans'])]
    if not(out or lot.get('island')): made.append(box((.02,-.175,-.12),(w-.02,.06,3.45 if villa and any(t.get('y',0)>1.6 for t in lot['things']) else 2.45),ground(lot)[1] if villa else PLASTER if lot['id'].startswith('tower/') else ASHLAR if lot['id'].startswith('castle/') else WALL))
    for t in lot['things']:
        src=KIT[t['piece']]; o=src.copy(); sc.collection.objects.link(o); o.hide_render=False; o.parent=None
        base=src.matrix_world.to_3x3().to_4x4(); o.matrix_world=Matrix.Translation((t['x'],-t['z'],t.get('y',0)))@Matrix.Rotation(math.radians(t.get('turn',0)),4,'Z')@Matrix.Scale(t.get('scale',1),4)@base; made.append(o)
    bpy.context.view_layer.update(); P=[o.matrix_world@V(c) for o in made for c in o.bound_box]
    os.makedirs(os.path.dirname(os.path.join(OUT,lot['id'])),exist_ok=True); look(P,V((.55,-1,.85)),lot['id'])
    for o in made: bpy.data.objects.remove(o,do_unlink=True)
