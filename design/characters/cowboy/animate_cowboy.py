"""Animations du cow-boy. Part de cowboy.blend, ecrit cowboy_anims.blend, cowboy_anims.glb, web/assets.js
/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -P animate_cowboy.py [-- preview]"""
import bpy, math, os, sys, json, base64
import numpy as np
from mathutils import Vector as V, Matrix
OUT=os.path.dirname(os.path.abspath(__file__)); FPS=30
bpy.ops.wm.open_mainfile(filepath=os.path.join(OUT,'cowboy.blend'))
sc=bpy.context.scene; rig=bpy.data.objects['Cowboy_rig']; ar=rig.data
rig.animation_data_clear()
for a in list(bpy.data.actions): bpy.data.actions.remove(a)
for b in rig.pose.bones: b.matrix_basis=Matrix(); b.rotation_mode='QUATERNION'
bpy.context.view_layer.update()
# ---- un os par revolver, pivot = pontet
s2=math.sqrt(.5); U=V((0,-1,0)); guns={'.L':bpy.data.objects['Revolver_L'],'.R':bpy.data.objects['Revolver_R']}
gw={k:g.matrix_world.copy() for k,g in guns.items()}
bpy.ops.object.select_all(action='DESELECT'); rig.select_set(True); bpy.context.view_layer.objects.active=rig
bpy.ops.object.mode_set(mode='EDIT')
for k,s in(('.L',1),('.R',-1)):
    A=V((s2*s,0,-s2)); p=gw[k]@V((0,-.140,.045)); e=ar.edit_bones.new('gun'+k); e.head=p; e.tail=p+A*.1; e.align_roll(U); e.parent=ar.edit_bones['hand'+k]; e.use_deform=False
bpy.ops.object.mode_set(mode='OBJECT')
for k,g in guns.items(): g.parent_bone='gun'+k; bpy.context.view_layer.update(); g.matrix_world=gw[k]
bones=list(ar.bones); REST={b.name:b.matrix_local.copy() for b in bones}; PAR={b.name:b.parent.name if b.parent else None for b in bones}
order=[b.name for b in bones]; pb=rig.pose.bones; pb['gun.L'].rotation_mode=pb['gun.R'].rotation_mode='QUATERNION'
RL={n:(REST[PAR[n]].inverted()@REST[n] if PAR[n] else REST[n]) for n in order}
HEAD={n:RL[n].translation.copy() for n in order}
Rx=lambda d:Matrix.Rotation(math.radians(d),3,'X'); Ry=lambda d:Matrix.Rotation(math.radians(d),3,'Y'); Rz=lambda d:Matrix.Rotation(math.radians(d),3,'Z')
L1=(REST['shin.L'].translation-REST['thigh.L'].translation).length; L2=(REST['foot.L'].translation-REST['shin.L'].translation).length
A1=(REST['forearm.L'].translation-REST['upper_arm.L'].translation).length; A2=(REST['hand.L'].translation-REST['forearm.L'].translation).length

# ---- une pose = un vecteur (tout se melange lineairement). Angles en degres, avant = -Y
F=dict(pos=2,yaw=1,off=2,hz=1,hyaw=1,hlean=1,hroll=1,slean=1,sroll=1,tw=1,look=3,fL=5,fR=5,aL=12,aR=12,gL=3,gR=3)
IX={};n_=0
for k,c in F.items(): IX[k]=slice(n_,n_+c); n_+=c
class Pose:
    def __init__(s,v=None): s.v=np.zeros(n_) if v is None else v.copy()
    def __getitem__(s,k): return s.v[IX[k]]
    def set(s,**kw):
        q=Pose(s.v)
        for k,x in kw.items(): q.v[IX[k]]=x
        return q
    def add(s,**kw):
        q=Pose(s.v)
        for k,x in kw.items(): q.v[IX[k]]+=x
        return q
def mix(a,b,t): return Pose(a.v*(1-t)+b.v*t)
smooth=lambda t:t*t*(3-2*t); clamp=lambda t,a=0,b=1:max(a,min(b,t)); ss=lambda a,b,t:smooth(clamp((t-a)/(b-a)))
def twist(d0,u0,d,u):
    fr=lambda d,u:(lambda d,u:Matrix((d,u,d.cross(u))).transposed())(d,(u-d*u.dot(d)).normalized())
    return fr(d.normalized(),u)@fr(d0.normalized(),u0).transposed()
def apply(P):
    M={}; yaw=P['yaw'][0]; W=Rz(yaw)
    def put(n,R,loc=None): # R = rotation monde appliquee a l'orientation de repos
        m=(R@REST[n].to_3x3()).to_4x4(); m.translation=loc if loc is not None else (M[PAR[n]]@HEAD[n]); M[n]=m
    M['root']=(W@REST['root'].to_3x3()).to_4x4(); M['root'].translation=V((P['pos'][0],P['pos'][1],0))
    o=W@V((P['off'][0],P['off'][1],0)); hl,sl,tw=P['hlean'][0],P['slean'][0],P['tw'][0]
    put('hips',Rz(yaw+P['hyaw'][0])@Rx(hl)@Ry(P['hroll'][0]),V((P['pos'][0]+o.x,P['pos'][1]+o.y,.96+P['hz'][0])))
    put('spine',Rz(yaw+(P['hyaw'][0]+tw)*.5)@Rx((hl+sl)*.5)@Ry((P['hroll'][0]+P['sroll'][0])*.5))
    CR=Rz(yaw+tw)@Rx(sl)@Ry(P['sroll'][0]); put('chest',CR); ly,lp,lr=P['look']
    HR=Rz(yaw+ly)@Rx(lp)@Ry(lr); put('neck',CR.lerp(HR,.5) if hasattr(CR,'lerp') else HR); put('head',HR)
    AY=Rz(yaw+tw)
    for s,k in(('.L',1),('.R',-1)):
        a=P['a'+s[1]]; f=lambda i:AY@V((a[i]*k,a[i+1],a[i+2])).normalized()
        du,df,dh,uh=f(0),f(3),f(6),f(9); put('clavicle'+s,CR)
        r0=(REST['upper_arm'+s].to_3x3().col[1]).normalized()
        Ru=(AY@r0).rotation_difference(du).to_matrix()@AY; put('upper_arm'+s,Ru)
        Rf=(Ru@r0).rotation_difference(df).to_matrix()@Ru; carried=Rf@U; hu=(Rf@r0).rotation_difference(dh).to_matrix().inverted()@uh
        th=math.atan2(df.dot(carried.cross(hu)),carried.dot(hu)-carried.dot(df)*hu.dot(df))
        Rf=Matrix.Rotation(math.radians(58)*math.sin(th),3,df)@Rf  # torsion partielle vers la main, continue meme autour de 180 deg
        put('forearm'+s,Rf)
        put('hand'+s,twist(r0,U,dh,uh)); sp,pu,toss=P['g'+s[1]]
        g=M['hand'+s]@RL['gun'+s]@Matrix.Translation((0,pu,0))@Matrix.Rotation(math.radians(sp),4,'X'); g.translation.z+=toss; M['gun'+s]=g
        x,y,z,fy,fp=P['f'+s[1]]; FY=Rz(yaw+fy*k); base=M['root'].translation+W@V((x*k,y,z))
        piv=V((0,-.17,.02)) if fp>0 else V((0,.10,0)); Rp=FY@Rx(fp); ank=base+FY@piv+Rp@(V((0,0,.13))-piv)
        hip=M['hips']@HEAD['thigh'+s]; d=ank-hip; D=min(d.length,(L1+L2)*.998); d.normalize(); pole=FY@Rx(min(fp,0))@V((.12*k,-1,0)); pole=(pole-d*pole.dot(d)).normalized()
        c=(L1*L1+D*D-L2*L2)/(2*L1*D); kn=hip+d*(L1*c)+pole*(L1*math.sqrt(max(0,1-c*c))); an=hip+d*D
        for bn,d_,l in(('thigh'+s,kn-hip,hip),('shin'+s,an-kn,kn)): put(bn,twist(REST[bn].to_3x3().col[1],U,d_,pole),l)
        put('foot'+s,Rp,an)
    B={n:RL[n].inverted()@((M[PAR[n]].inverted()@M[n]) if PAR[n] else M[n]) for n in order}
    return B
def wrist(x,y,z,pole,hd,up,sh=(.188,0,1.40)):
    """bras par IK : poignet cible (x vers l'exterieur), renvoie les 12 valeurs du bras"""
    S=V(sh);T=V((x,y,z));d=T-S;D=min(d.length,(A1+A2)*.998);d.normalize();p=V(pole);p=(p-d*p.dot(d)).normalized();c=(A1*A1+D*D-A2*A2)/(2*A1*D)
    e=S+d*A1*c+p*A1*math.sqrt(max(0,1-c*c));w=S+d*D; return [*(e-S).normalized(),*(w-e).normalized(),*V(hd).normalized(),*V(up).normalized()]
N=lambda*g:[c for v in g for c in V(v).normalized()]

# ---- poses de base
AIM=N((.02,-1,-.24),(-.14,-1,.06),(-.06,-1,0),(0,0,1)); LOW=N((.42,-.02,-1),(.22,-.28,-1),(.12,-.35,-1),(0,-1,.3)); UP=N((.75,-.15,-.7),(.32,-.45,.85),(.12,-.12,1),(0,1,.1))
AIR=N((.55,-.2,.65),(.15,-.1,1),(.05,-.05,1),(0,1,0)); HIP=N((.38,.25,-1),(.02,-1,-.12),(-.03,-1,0),(0,0,1))
ST=Pose().set(hz=-.055,hlean=2,slean=8,look=(0,-1,0),fL=(.29,-.10,0,8,0),fR=(.29,.12,0,14,0),aL=LOW,aR=LOW)
IDLE=ST.set(tw=-10,hyaw=-6,look=(4,-2,-3),aL=UP,aR=N((.30,-.85,-.45),(-.05,-1,.08),(-.02,-1,0),(0,0,1)))
def keys(ks,ease=smooth):
    def f(t):
        if t<=ks[0][0]: return ks[0][1]
        for (a,p,*_),(b,q,*e) in zip(ks,ks[1:]):
            if t<=b: return mix(p,q,(e[0] if e else ease)((t-a)/(b-a)))
        return ks[-1][1]
    return f
out=lambda t:1-(1-t)**3; inn=lambda t:t**2; lin=lambda t:t
CLIPS=[]
def clip(name,label,dur,fn,loop=False,events=(),speed=0): CLIPS.append(dict(name=name,label=label,dur=dur,fn=fn,loop=loop,events=[dict(t=round(e[0],3),k=e[1],**({'s':e[2]} if len(e)>2 else {})) for e in events],speed=speed))
W1=lambda t,T,ph=0:math.sin(2*math.pi*(t/T+ph))

def idle(t):
    w=W1(t,2.4); w2=W1(t,2.4,-.12); return IDLE.add(hz=-.008*w,slean=1.6*w,look=(0,-1.2*w2,0),aL=[0]*6+[.05*w2,0,0]+[0]*3,aR=[0,0,.03*w]+[0,0,.03*w2]+[0]*6)
clip('Idle','Attente',2.4,idle,True)
def leg(ph,st,f,r,lift,p0,p1,sx,yw):
    ph%=1
    if ph<st: s=ph/st; return (sx,-(f-s*(f+r)),0,yw,p0*(1-ss(0,.18,s))+p1*ss(.62,1,s))
    s=(ph-st)/(1-st); return (sx,-(-r+(f+r)*smooth(s)),lift*math.sin(math.pi*s**.85),yw,p1+(p0-p1)*ss(.0,.85,s))
WT=1.08; WS=.60; WF,WR_=.30,.33; WV=(WF+WR_)/(WT*WS)
def walk(t):
    p=t/WT; c=math.cos(2*math.pi*p); w=math.sin(2*math.pi*p); b=math.cos(4*math.pi*p)
    arm=lambda q:N((.40,.42*q,-1),(.20,-.25+.42*q,-1),(.10,-.32+.40*q,-1),(0,-1,.3))
    return Pose().set(hz=-.052-.018*b,hyaw=-9*c,hroll=-4*w,hlean=2,slean=4,sroll=3.5*w,tw=9*c,look=(0,-1+1.0*b,2*w),off=(.018*w,0),fL=leg(p,WS,WF,WR_,.075,-20,38,.115,6),fR=leg(p+.5,WS,WF,WR_,.075,-20,38,.115,6),aL=arm(c),aR=arm(-c))
clip('Walk','Marche',WT,walk,True,[(0.02,'step'),(WT/2+.02,'step')],WV)
RT=.60; RS=.36; RF,RR=.27,.42; RV=(RF+RR)/(RT*RS)
def run(t):
    p=t/RT; c=math.cos(2*math.pi*(p-.03)); w=math.sin(2*math.pi*p); b=math.cos(4*math.pi*(p-.18))
    arm=lambda q:N((.38,.25+.62*q,-.9),(-.05-.06*q,-1,.10-.45*q),(-.04,-1,.05-.35*q),(0,-.15,1))
    return Pose().set(hz=-.075-.045*b,hyaw=-13*c,hroll=-3*w,hlean=12,slean=19,tw=15*c,look=(0,2,0),fL=leg(p,RS,RF,RR,.30,-8,62,.085,2),fR=leg(p+.5,RS,RF,RR,.30,-8,62,.085,2),aL=arm(c),aR=arm(-c))
clip('Run','Course',RT,run,True,[(0.02,'step'),(RT/2+.02,'step')],RV)
# saut
CR=ST.set(hz=-.30,hlean=22,slean=34,look=(0,4,0),aL=N((.5,.7,-1),(.2,-.4,-1),(.1,-.4,-1),(0,-1,.3)),aR=N((.5,.7,-1),(.2,-.4,-1),(.1,-.4,-1),(0,-1,.3)))
TOP=ST.set(hz=.42,hlean=8,slean=14,look=(0,10,0),fL=(.22,-.22,.60,6,18),fR=(.20,.16,.50,8,40),aL=N((.9,-.3,.1),(.5,-.8,.3),(.1,-1,-.1),(0,0,1)),aR=N((.9,-.3,.1),(.5,-.8,.3),(.1,-1,-.1),(0,0,1)))
OFF=ST.set(hz=.0,hlean=4,slean=6,look=(0,-6,0),fL=(.27,-.08,.03,8,42),fR=(.27,.10,.03,12,42),aL=UP,aR=UP); DN=OFF.set(aL=TOP['aL'],aR=TOP['aR'],look=(0,14,0),fL=(.29,-.10,.05,8,24),fR=(.29,.12,.05,14,24))
clip('Jump','Saut',1.45,keys([(0,IDLE),(.24,CR),(.36,OFF,inn),(.62,TOP,out),(.86,DN,inn),(.98,CR.add(hz=.04),out),(1.45,IDLE)]),False,[(.36,'step'),(.88,'land')])
# tir double alterne
AI=ST.set(hz=-.10,slean=11,hlean=4,look=(0,1,0),aL=AIM,aR=AIM)
def kick(P,s,a):
    d=[0]*12; d[2]=.16*a; d[5]=.26*a; d[8]=.62*a; d[1]=.10*a; k='a'+s; return P.add(**{k:d},slean=-3.2*a,tw=(5 if s=='R' else -5)*a,look=(0,-1.5*a,0))
rec=lambda t,t0:0 if t<t0 else (min(1,(t-t0)/.033+.35))*math.exp(-(t-t0)*13)
SH=[(.34+i*.21,'R' if i%2==0 else 'L') for i in range(6)]
def shoot(t):
    P=keys([(0,IDLE),(.24,AI,out),(1.62,AI),(2.0,IDLE)])(t)
    for t0,s in SH: P=kick(P,s,rec(t,t0))
    return P
clip('Shoot','Tir alterné',2.0,shoot,False,[(a,'shot',s) for a,s in SH])
# voltige : double rotation, puis lancer/rattrape de la droite
FL=ST.set(slean=4,aL=HIP,aR=HIP); T1=FL.set(aR=wrist(.16,-.36,1.30,(.6,.3,-1),(-.05,-1,.1),(0,0,1)),look=(-6,-6,0)); T2=T1.set(look=(-6,-24,0)); DIP=T1.set(aR=wrist(.18,-.32,1.12,(.6,.3,-1),(-.05,-1,-.15),(0,0,1)),hz=-.10)
def flour(t):
    P=keys([(0,IDLE),(.25,FL),(1.05,FL),(1.25,DIP),(1.37,T1,out),(1.7,T2),(2.10,T1),(2.18,DIP,out),(2.45,AI,out),(2.75,AI),(3.1,IDLE)])(t); s=ss(.25,1.1,t); P=P.set(gL=(1080*s,.035*math.sin(math.pi*s),0),gR=(-1080*s,.035*math.sin(math.pi*s),0))
    if 1.33<t<2.10: q=(t-1.33)/.77; P=P.set(gR=(720*q,0,4*.80*q*(1-q)))
    return P
clip('Flourish','Voltige',3.1,flour,False,[(.3,'spin'),(.6,'spin'),(.85,'spin'),(1.35,'spin'),(2.12,'click')])
# rechargement
R1=ST.set(slean=15,look=(0,20,0),aL=wrist(.10,-.27,1.18,(1,.2,-.6),(-.15,-.45,1),(-.2,1,.3)),aR=wrist(.10,-.27,1.18,(1,.2,-.6),(-.15,-.45,1),(-.2,1,.3)))
R2=R1.set(hz=-.075,aL=wrist(.27,.02,1.06,(.8,.8,0),(.05,-.45,-1),(0,-1,.4)),aR=wrist(.27,.02,1.06,(.8,.8,0),(.05,-.45,-1),(0,-1,.4)),look=(0,12,0)); R3=R1.add(aL=[0]*6+[-.35,.0,-.3]+[0]*3,aR=[0]*6+[-.35,0,-.3]+[0]*3)
def reload(t):
    P=keys([(0,IDLE),(.32,R1,out),(.78,R1),(1.05,R2),(1.25,R2),(1.52,R1),(1.72,R3),(1.82,R1,inn),(2.05,HP:=ST.set(aL=HIP,aR=HIP),out),(2.45,IDLE)])(t); sh=math.sin((t-.36)*50)*(.36<t<.76)*.012; j=[0]*12; j[5]=sh*4; j[2]=sh*3; P=P.add(aL=j,aR=j)
    q=ss(1.86,2.2,t); return P.set(gL=(360*q,.02*math.sin(math.pi*q),0),gR=(360*q,.02*math.sin(math.pi*q),0))
clip('Reload','Rechargement',2.45,reload,False,[(.42,'click'),(.52,'click'),(.62,'click'),(1.12,'click'),(1.60,'click'),(1.81,'lock'),(1.95,'spin')])
# danse : talons alternes, coups de feu en l'air
DT=1.6
def dance(t):
    b=t/DT*4; i=int(b)%4; f=b-int(b); hop=abs(math.sin(math.pi*f)); side=1 if i%2==0 else -1; k=math.sin(math.pi*f)**.7
    fr=(.12,.0,.05*hop,10,12*hop); ki=(.12+.20*k,-.36*k,.03+.07*k*hop,10+14*k,-34*k); w=math.sin(math.pi*b)
    j=lambda q:N((.62,-.25,.10+.45*q),(.10,-.25,1),(.02,-.05,1),(0,1,0))
    return Pose().set(hz=-.10+.075*hop,off=(-.045*side*k,0),hroll=5*side*k,sroll=-7*side*k,hlean=4,slean=2,tw=-10*side*k,look=(6*side*k,-5,5*side*k),fL=ki if side>0 else fr,fR=fr if side>0 else ki,aL=j(1-hop if side>0 else hop),aR=j(hop if side>0 else 1-hop))
clip('Dance','Danse',DT,dance,True,[(i*DT/4+.02,'step') for i in range(4)]+[(DT*.62,'shot','R'),(DT*.87,'shot','L')])
# touche
H1=IDLE.set(slean=-16,hlean=-6,tw=26,sroll=8,look=(26,-22,8),hz=-.09,fR=(.29,.26,0,16,0),aL=N((.95,.2,-.1),(.7,-.5,.5),(.4,-.5,.8),(0,1,.2)),aR=N((.9,.1,-.5),(.6,-.8,.1),(.5,-1,.3),(0,.2,1)))
clip('Hit','Touché',.85,keys([(0,IDLE),(.09,H1,out),(.24,H1.set(slean=14,look=(8,16,0),hz=-.15),smooth),(.85,IDLE)]),False,[(.02,'hit')])
# mort
D1=H1.set(slean=-24,look=(10,-34,4),off=(0,.10)); D2=ST.set(off=(0,.26),hz=-.12,hlean=-14,slean=-20,look=(0,14,0),tw=-16,fL=(.24,-.05,0,8,0),fR=(.24,.48,0,14,0),aL=N((.9,-.5,.2),(.5,-.7,.7),(.3,-.4,1),(0,1,.1)),aR=N((.9,-.4,.0),(.7,-.7,.5),(.4,-.5,1),(0,1,.1)))
D3=D2.set(off=(0,.42),hz=-.52,hlean=-52,slean=-46,look=(0,-14,6),tw=0,fL=(.22,-.12,0,12,-22),fR=(.26,.02,0,20,-18),aL=AIR,aR=N((1,-.4,.4),(.9,-.4,.9),(.6,-.2,1),(0,1,.1)))
D4=D3.set(off=(0,.50),hz=-.815,hlean=-90,slean=-84,look=(0,-52,10),fL=(.22,-.30,0,20,-70),fR=(.30,-.24,0,30,-62),aL=N((1,.35,-.12),(1,.7,-.02),(.8,.8,-.02),(.6,-.6,.4)),aR=N((1,.1,-.12),(1,-.35,-.02),(1,-.6,-.02),(-.4,-.7,.5)))
clip('Death','Mort',2.6,keys([(0,IDLE),(.10,D1,out),(.52,D2),(.62,D2),(.98,D3,inn),(1.20,D4,inn),(1.30,D4.add(hz=.05,slean=5,look=(0,-8,0),fL=(0,0,.05,0,0)),out),(1.42,D4,inn),(2.6,D4)]),False,[(.02,'hit'),(.75,'shot','L'),(1.20,'land')])
# ---- facon James Bond : profil (vers -X), demi-tour face camera, tir, souffle la fumee
T0=2.5*WT; X0=WV*T0
def world(P,x): # pose de marche orientee de profil
    return P.set(yaw=-90,pos=(x,0))
def rebase(P,yaw,x,feet=True): # exprime la meme pose avec un autre cap (pieds et regards inchanges au monde)
    d=P['yaw'][0]-yaw; q=P.set(yaw=yaw,pos=(x,0),tw=P['tw'][0]+d,hyaw=P['hyaw'][0]+d,look=(P['look'][0]+d,P['look'][1],P['look'][2])); R=Rz(d); dx=Rz(-yaw)@V((P['pos'][0]-x,P['pos'][1],0))
    for s,k in(('L',1),('R',-1)): f=P['f'+s]; p=R@V((f[0]*k,f[1],0))+dx; q=q.set(**{'f'+s:(p.x*k,p.y,f[2],f[3]+d*k,f[4])})
    o=R@V((P['off'][0],P['off'][1],0))+dx; return q.set(off=(o.x,o.y))
BA=ST.set(hz=-.17,hlean=6,slean=14,tw=14,hyaw=8,look=(0,2,-3),fL=(.36,.10,0,16,0),fR=(.32,-.16,0,10,0),aR=N((-.05,-1,-.14),(.04,-1,.10),(.06,-1,.05),(0,0,1)),aL=N((.95,.35,-.35),(.75,-.15,-.65),(.5,-.3,-.8),(0,-1,.3)))
SM=ST.set(hz=-.055,slean=3,tw=4,hyaw=0,sroll=-3,look=(-4,7,-5),fL=(.30,-.02,0,12,0),fR=(.26,.02,0,12,0),aR=wrist(.02,-.335,1.215,(.8,.1,-1),(.0,.03,1),(0,1,0)),aL=LOW)
T_=T0+.36; TS=T_+.22
XE=-.10
def bond(t):
    if t<=T0: return world(walk(t),X0-WV*t)
    s=rebase(world(walk(T0),0),0,XE)
    if t<T_:
        q=(t-T0)/(T_-T0); P=mix(s,BA,ss(0,1,q)); P=P.set(pos=(XE,0)); u=ss(.0,.72,q); P=P.set(look=s['look']*(1-u)+BA['look']*u)
        l=math.sin(math.pi*clamp(q/.85)); r=math.sin(math.pi*clamp((q-.15)/.85)); return P.add(fL=(0,0,.05*l,0,0),fR=(0,0,.09*r,0,0),hz=-.03*l)
    P=keys([(T_,BA),(TS+.95,BA),(TS+1.75,SM),(TS+2.75,SM),(TS+3.35,E2:=ST.set(aR=HIP,look=(0,-2,0))),(TS+4.2,E2)])(t).add(pos=(XE,0))
    P=kick(P,'R',1.25*rec(t,TS)); q=ss(TS+3.2,TS+3.95,t); return P.set(gR=(-720*q,.03*math.sin(math.pi*q),0))
clip('GunBarrel','Canon de revolver',TS+4.2,bond,False,[(WT/2*i+.02,'step') for i in range(1,6)]+[(T_-.03,'step'),(TS,'shot','R'),(TS+2.0,'blow'),(TS+3.3,'spin'),(TS+3.6,'spin')])

# ---- bake des actions
ad=rig.animation_data_create(); LOC={'root','hips','gun.L','gun.R'}; sc.render.fps=FPS
for c in CLIPS:
    act=bpy.data.actions.new(c['name']); act.use_fake_user=True; ad.action=act; nf=round(c['dur']*FPS); prev={}
    for i in range(nf+1):
        B=apply(c['fn'](min(i*c['dur']/nf,c['dur'])))
        for n,m in B.items():
            q=m.to_quaternion()
            if n in prev and prev[n].dot(q)<0: q.negate()
            prev[n]=q; pb[n].rotation_quaternion=q; pb[n].keyframe_insert('rotation_quaternion',frame=i)
            if n in LOC: pb[n].location=m.translation; pb[n].keyframe_insert('location',frame=i)
    c['dur']=nf/FPS
    # LINEAIRE obligatoire : en glTF les courbes de Bezier deviennent des splines cubiques, qui retournent l'os
    # de 180 deg quand deux quaternions voisins sont exportes avec des signes opposes
    for fc in act.layers[0].strips[0].channelbag(ad.action_slot).fcurves:
        for k in fc.keyframe_points: k.interpolation='LINEAR'
print('CLIPS',[(c['name'],round(c['dur'],2)) for c in CLIPS],'vitesses',round(WV,2),round(RV,2))
if 'preview' in sys.argv:
    sel=sys.argv[sys.argv.index('preview')+1:]; pv=sel[0]; sc.render.resolution_x,sc.render.resolution_y=300,340
    os.makedirs(pv,exist_ok=True); cam=sc.camera; cam.data.lens=42; sc.eevee.taa_render_samples=4
    for c in CLIPS:
        if len(sel)>1 and c['name'] not in sel[1:]: continue
        ad.action=bpy.data.actions[c['name']]; ad.action_slot=ad.action.slots[0]; K=8
        for j in range(K):
            sc.frame_set(round(c['dur']*FPS*j/(K if c['loop'] else K-1))); rx=pb['hips'].matrix.translation.x
            loc=(rx+2.2,-3.9,1.25) if c['name']!='GunBarrel' else (rx,-4.6,1.1); cam.location=loc; cam.rotation_euler=(V((rx,0,.98))-V(loc)).to_track_quat('-Z','Y').to_euler()
            sc.render.filepath=os.path.join(pv,f"{c['name']}_{j}.png"); bpy.ops.render.render(write_still=True)
    sys.exit()
ad.action=bpy.data.actions['Idle']; ad.action_slot=ad.action.slots[0]; sc.frame_set(0)
bpy.ops.object.select_all(action='DESELECT')
for o in(rig,bpy.data.objects['Cowboy'],*guns.values()): o.select_set(True)
kw=dict(export_format='GLB',use_selection=True,export_animations=True,export_animation_mode='ACTIONS',export_force_sampling=False,export_optimize_animation_size=True)
bpy.ops.export_scene.gltf(filepath=os.path.join(OUT,'cowboy_anims.glb'),**kw)
# version web : GLB sans image + texture JPEG a part, en base64 (marche aussi en double-cliquant la page)
W=os.path.join(OUT,'web'); os.makedirs(W,exist_ok=True); tmp=os.path.join(bpy.app.tempdir,'w.glb'); bpy.ops.export_scene.gltf(filepath=tmp,export_image_format='NONE',**kw)
img=bpy.data.images['cowboy_albedo']; jp=os.path.join(bpy.app.tempdir,'t.jpg'); s=sc.render.image_settings; s.file_format='JPEG'; s.quality=88; img.save_render(jp,scene=sc); s.file_format='PNG'
b64=lambda p:base64.b64encode(open(p,'rb').read()).decode()
meta=[{k:c[k] for k in('name','label','dur','loop','events','speed')} for c in CLIPS]
open(os.path.join(W,'assets.js'),'w').write('window.COWBOY={clips:'+json.dumps(meta,ensure_ascii=False)+',\ntex:"data:image/jpeg;base64,'+b64(jp)+'",\nglb:"'+b64(tmp)+'"};\n')
print('WEB glb',os.path.getsize(tmp)//1024,'Ko tex',os.path.getsize(jp)//1024,'Ko')
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT,'cowboy_anims.blend'))
