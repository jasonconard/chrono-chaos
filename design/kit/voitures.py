"""Les vignettes des voitures de l'editeur (tools/kit-cars.mjs les met dans les kits) : la meme vue que les autres objets, l'avant vers nous.

    Blender -b --factory-startup -P design/kit/voitures.py   -> src/assets/editor/objets/<univers>/<piece>.webp"""
import os,sys
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE)
import bpy
ROOT=os.path.join(HERE,'..','..'); CARS=dict(alley=('berline','camion','taxi','coupe','livraison'),karaoke=('taxi','mini','sportive','camionnette'),manor=('voiture',))
def painted():
    """leur couleur est celle des sommets"""
    m=bpy.data.materials.new('tole'); m.use_nodes=True; nt=m.node_tree; a=nt.nodes.new('ShaderNodeVertexColor'); nt.links.new(a.outputs['Color'],nt.nodes['Principled BSDF'].inputs['Base Color']); nt.nodes['Principled BSDF'].inputs['Roughness'].default_value=.45; return m
if __name__=='__main__':
    import vignettes
    from mathutils import Matrix
    for era,names in CARS.items():
        bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
        bpy.ops.import_scene.gltf(filepath=os.path.join(ROOT,'src','assets','kit',era+'.glb'))
        for o in [o for o in bpy.data.objects if o.name.partition('/')[2] not in names]: bpy.data.objects.remove(o)
        # (le taxi vert a l'avant a l'ouest : on le retourne, pour la photo)
        if era=='karaoke': bpy.data.objects['karaoke/taxi'].data.transform(Matrix.Rotation(3.14159265,4,'Z'))
        vignettes.shoot(sc,[(n,.52) for n in names],os.path.join(ROOT,'src','assets','kit',era+'.webp'),os.path.join(ROOT,'src','assets','editor','objets',era),era+'/',painted())
