"""planche de controle : un personnage avec les 12 armes"""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from tslib import *
from weapons import WEAPONS
from build import attach
cid=sys.argv[sys.argv.index('--')+1]; bpy.ops.wm.open_mainfile(filepath=os.path.join(OUT,cid,cid+'.blend')); rig=next(o for o in bpy.data.objects if o.type=='ARMATURE'); k=rig.scale.x
for o in list(bpy.data.objects):
    if o.name.startswith('W_'): bpy.data.objects.remove(o)
P=[]
for w in WEAPONS:
    a=bpy.data.actions[w]; rig.animation_data.action=a; rig.animation_data.action_slot=a.slots[0]; bpy.context.scene.frame_set(0); obs=attach(rig,w,None); p=os.path.join(bpy.app.tempdir,w+'.png'); shot(p,(1.9*k,-4.6*k,1.3*k),(-.02,-.1,1.05*k),74,(260,330)); P.append(p)
    for o in obs: bpy.data.objects.remove(o)
sheet(P,os.path.join(OUT,'renders','m_'+cid+'.png'))
