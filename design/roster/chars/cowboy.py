"""Le cow-boy existant, relu sur disque (sans modifier son fichier) et adapte au squelette commun"""
from tslib import *
META=dict(name='Le Cow-boy',era='Far West',role='Pistolero',weapon='revolver',color='a8642e')
K=Skel()
STANCE=dict(hz=-.050,slean=4,hyaw=-6,look=(4,1,-4),fL=(.27,-.14,0,10,0),fR=(.28,.10,0,18,0))
def load():
    p=os.path.join(OUT,'..','characters','cowboy','cowboy.blend')
    with bpy.data.libraries.load(p) as (a,b): b.objects=['Cowboy']
    o=b.objects[0]; bpy.context.scene.collection.objects.link(o); o.animation_data_clear(); o.modifiers.clear(); o.parent=None; o.matrix_world=Matrix()
    img=next(n.image for n in o.data.materials[0].node_tree.nodes if n.type=='TEX_IMAGE'); print('  groupes',len(o.vertex_groups),'image',img.size[:]); return o,img
