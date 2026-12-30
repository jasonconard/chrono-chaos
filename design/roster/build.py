"""Construit un personnage : Blender -b --factory-startup -P build.py -- <id>"""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from tslib import *
from weapons import WEAPONS
from arms2 import ARMS2
ALL={**WEAPONS,**ARMS2}
import importlib
def holds(w,push=(0,0,0),br=0.0,over=None):
    """positions des deux mains (centre de prise, avant, dessus, coude) pour une arme"""
    m=ALL[w]; h=m['hold']; d=V(push)+Z*.006*br; pR,pL=V((-.7,.5,-.8)),V((.6,.25,-1)); T=0
    if h=='dual': R=(V((-.20,-.47,1.36)),(-.02,-1,.02),Z,pR); L=(V((.36,-.22,1.50)),(.12,-.18,1),(0,1,.1),pL)
    elif h=='pistol': R=(V((-.15,-.48,1.38)),(.04,-1,.02),Z,pR); L=(V((.35,-.08,.87)),(.15,-.45,-1),(0,-1,.3),(.5,.8,0))
    elif h=='wand': R=(V((-.23,-.40,1.25)),(-.10,-1,.08),(-.16,.05,1),pR); L=(V((.34,-.08,.89)),(.15,-.45,-1),(0,-1,.3),(.5,.8,0))
    elif h=='potion': R=(V((-.37,-.05,1.66)),(.12,-1,.30),(0,.2,1),(-.9,.2,-.5)); L=(V((.25,-.36,1.24)),(.02,-1,.10),Z,pL)
    elif h in('bow','sling'):
        T=-48 if h=='bow' else -34; F=V((-.02,-1,.02)).normalized(); Up=V((.16 if h=='bow' else -.10,0,1)); Up=(Up-F*Up.dot(F)).normalized(); G=V((.06,-.64,1.43)) if h=='bow' else V((-.075,-.60,1.33));   # lance-pierre a droite du buste : le bras qui tire ne le croise plus
        n=G+F*m['nock'][0]+Up*m['nock'][1]
        L=(G,F,Up,(.7,.2,-.6)); R=(n-F*.012,(.34,-.93,-.04) if h=='bow' else (.10,-.99,.02),Z,(-.9,.4,.25) if h=='bow' else (-1,-.15,.30))
    else:
        if h=='heavy': G,F=V((-.25,.0,1.02)),V((.12,-1,-.02)).normalized()
        else: G,F=V((-.15,-.17,1.18)),V((.45,-.88,.13)).normalized()
        if over and over.get('F'): F=V(over['F']).normalized(); G=V(over['G'])
        Up=(Z-F*Z.dot(F)).normalized(); k,a,u=m['fore']; P_=G+F*a+Up*u; A0=F.cross(Up); R=(G,F,Up,pR if h!='heavy' else V((-.7,1,-.2)))
        pL=V(over['pL']) if over and over.get('pL') else pL; L=(P_,*{'under':(A0+F*.45+Up*.35,F),'vertical':(F+A0*.55,Up),'top':(A0*.8-Up*.25+F*.35,-F)}[k],pL)
        if over and over.get('one'): L=(V((.44,-.10,.93)),(.10,-.55,-1),(0,-1,.3),(.6,.8,0))
    f=lambda q:(V(q[0])+d,)+tuple(q[1:]); return dict(R=f(R),L=f(L),tw=T)
TUNE=json.load(open(os.path.join(OUT,'tune.json'))) if os.path.exists(os.path.join(OUT,'tune.json')) else {}
def hold_for(mod,w,br=0.0):
    """holds + reglages propres au personnage (tune.json, calcule par anims.py -- <id> tune)"""
    h=holds(w,getattr(mod,'PUSH',(0,0,0)),br,getattr(mod,'HOLD',{}).get(w)); t=TUNE.get(mod.__name__,{}).get(w,{}).get('idle')
    if t:
        for k in'RL': h[k]=(h[k][0]+(V(t['d']) if k in t['mv'] else V((0,0,0))),h[k][1],h[k][2],V(t['p'+k]))
        h['tw']+=t['T']
    return h
def attach(rig,w,names):
    """arme(s) accrochee(s) aux os weapon.R / weapon.L (apercu)"""
    with bpy.data.libraries.load(os.path.join(OUT,'weapons2.blend' if w in ARMS2 else 'weapons.blend')) as (a,b): b.objects=['W_'+w]
    o=b.objects[0]; obs=[]
    for s in({'dual':'RL','potion':'RL','bow':'L','sling':'L'}.get(ALL[w]['hold'],'R')):
        q=o if not obs else o.copy(); bpy.context.scene.collection.objects.link(q); q.parent=rig; q.parent_type='BONE'; q.parent_bone='weapon.'+s; q.matrix_parent_inverse=Matrix(); q.matrix_basis=Matrix.Translation((0,-rig.data.bones['weapon.'+s].length,0))@Matrix.Rotation(math.pi,4,'Z'); obs.append(q)
    return obs
def finish(cid,mod,objs,img,rig,K):
    M=mod.META; ps=Poser(rig,K); ad=rig.animation_data_create(); W=[*WEAPONS,*([M['weapon']] if M['weapon'] in ARMS2 else [])]
    for w in W:
        act=bpy.data.actions.new(w); act.use_fake_user=True; ad.action=act; prev={}; stance={**mod.STANCE,**(getattr(mod,'SIG',{}) if w==M['weapon'] else {})}
        for i in range(0,73,6):
            br=math.sin(2*math.pi*i/72); s_={**STANCE,**stance}; s_['slean']+=1.3*br; s_['hz']-=.006*br; s_['look']=(s_['look'][0],s_['look'][1]-1.0*math.sin(2*math.pi*(i/72-.12)),s_['look'][2]); ps.key(ps.solve(s_,hold_for(mod,w,br)),i,prev)
        linear(rig)
        if ps.bad: print('  bras trop court',w,ps.bad)
    d=os.path.join(OUT,cid); os.makedirs(d,exist_ok=True); o=objs[0]; print('PERSO',cid,'triangles',tris(o))
    glb([rig,o],os.path.join(d,cid+'.glb'),True,True); t=os.path.join(bpy.app.tempdir,cid+'.glb'); glb([rig,o],t,False,True)
    open(os.path.join(OUT,'web',cid+'.js'),'w').write('(window.CAST=window.CAST||{})["'+cid+'"]='+json.dumps(dict(meta={**M,'scale':K.scale,'tris':tris(o)},tex=jpg(img,86),glb=base64.b64encode(open(t,'rb').read()).decode()),ensure_ascii=False)+';\n')
    ad.action=bpy.data.actions[M['weapon']]; ad.action_slot=ad.action.slots[0]; bpy.context.scene.frame_set(0); attach(rig,M['weapon'],W); studio(); r=os.path.join(OUT,'renders'); k=K.scale; rig.scale=(k,k,k); hd=(rig.matrix_world@rig.pose.bones['head'].matrix).translation
    P=[os.path.join(r,cid+x+'.png') for x in('_a','_b','_c')]; shot(P[0],(1.5*k,-4.7*k,1.15*k),(0,-.08,.98*k),62,(700,900)); shot(P[1],(-1.9*k,4.5*k,1.35*k),(0,-.05,.98*k),62,(640,900)); shot(P[2],(hd.x+.42,hd.y-1.25,hd.z+.12),(hd.x,hd.y,hd.z+.10),66,(700,900)); sheet(P,os.path.join(r,cid+'.png'))
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(d,cid+'.blend'))
def repose(cid,mod):
    """recalcule les poses de base a partir du .blend deja construit, sans refaire maillage ni texture"""
    bpy.ops.wm.open_mainfile(filepath=os.path.join(OUT,cid,cid+'.blend')); rig=bpy.data.objects[cid+'_rig']; o=next(c for c in rig.children if c.type=='MESH' and not c.name.startswith('W_'))
    for q in list(bpy.data.objects):
        if q not in(rig,o): bpy.data.objects.remove(q)
    rig.animation_data_clear(); rig.scale=(1,1,1)
    for a in list(bpy.data.actions): bpy.data.actions.remove(a)
    img=next(n.image for n in o.data.materials[0].node_tree.nodes if n.type=='TEX_IMAGE'); finish(cid,mod,[o],img,rig,mod.K)
if __name__=='__main__':
    if 'pose' in sys.argv: cid=sys.argv[sys.argv.index('pose')+1]; sys.path.insert(0,os.path.join(OUT,'chars')); repose(cid,importlib.import_module(cid)); sys.exit()
    cid=sys.argv[sys.argv.index('--')+1]; sys.path.insert(0,os.path.join(OUT,'chars')); mod=importlib.import_module(cid); reset(); K=mod.K
    if hasattr(mod,'load'): o,img=mod.load(); rig=make_rig(cid+'_rig',K); o.parent=rig; o.modifiers.new('Armature','ARMATURE').object=rig; finish(cid,mod,[o],img,rig,K); sys.exit()
    b=Body(K); mod.build(b); d=os.path.join(OUT,cid); os.makedirs(d,exist_ok=True)
    objs,img=bake_paint([b],[cid],mod.MATS,mod.detail,os.path.join(d,cid+'_albedo.png'),uvk=getattr(mod,'UVK',None)); rig=make_rig(cid+'_rig',K); skin(objs[0],rig,b.w); getattr(mod,'fini',lambda o:0)(objs[0]); finish(cid,mod,objs,img,rig,K)
