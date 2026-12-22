"""Les 11 animations du cow-boy pour chaque personnage et chaque arme (+ 'Fire', un cycle de tir pour le jeu).
Blender -b --factory-startup -P anims.py -- <id>            ecrit web/<id>.a.js
Blender -b --factory-startup -P anims.py -- <id> check      collisions bras / buste
Blender -b --factory-startup -P anims.py -- <id> sheet arme Clip Clip...   planche d'images
Jambes et bassin sont communs a toutes les armes ; buste, tete et bras sont calcules par arme."""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from tslib import *
from weapons import WEAPONS
from build import holds,attach,hold_for,TUNE
import importlib
from mathutils import Quaternion
FPS=30; LOW_B=['root','hips','thigh.L','shin.L','foot.L','thigh.R','shin.R','foot.R']; UP_B=['spine','chest','neck','head','upper_arm.L','forearm.L','hand.L','upper_arm.R','forearm.R','hand.R']; WP_B=['weapon.L','weapon.R']
FIELDS=dict(pos=2,yaw=1,off=2,hz=1,hyaw=1,hlean=1,hroll=1,fL=5,fR=5,tum=1,tp=2,tz=1,ts=1,fs=1, slean=1,sroll=1,tw=1,look=3,aL=12,aR=12,gL=3,gR=3,ay=1,ap=1,ar=1,ho=3,ro=3,wR=1,wL=1,wT=1,am=1,lb=1,lm=1,rb=1)
IX={};n_=0
for k,c in FIELDS.items(): IX[k]=slice(n_,n_+c); n_+=c
NLOW=IX['fs'].stop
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
mix=lambda a,b,t:Pose(a.v*(1-t)+b.v*t)
smooth=lambda t:t*t*(3-2*t); clamp=lambda t,a=0,b=1:max(a,min(b,t)); ss=lambda a,b,t:smooth(clamp((t-a)/(b-a))); out=lambda t:1-(1-t)**3; inn=lambda t:t**2
N=lambda*g:[c for v in g for c in V(v).normalized()]
def keys(ks,ease=smooth):
    def f(t):
        if t<=ks[0][0]: return ks[0][1]
        for (a,p,*_),(b,q,*e) in zip(ks,ks[1:]):
            if t<=b: return mix(p,q,(e[0] if e else ease)((t-a)/(b-a)))
        return ks[-1][1]
    return f
def nl(a,b,t):
    v=V(a).normalized()*(1-t)+V(b).normalized()*t; return v.normalized() if v.length>1e-4 else V(b).normalized()
def orth(u,f):
    v=u-f*u.dot(f); v=v if v.length>1e-4 else (Z-f*f.z if abs(f.z)<.9 else X-f*f.x); return v.normalized()

class Rig:
    def __init__(s,rig,K):
        s.K=K; b=list(rig.data.bones); s.o=[q.name for q in b]; s.R={q.name:q.matrix_local.copy() for q in b}; s.P={q.name:q.parent.name if q.parent else None for q in b}; s.L={n:(s.R[s.P[n]].inverted()@s.R[n] if s.P[n] else s.R[n]) for n in s.o}
        d=lambda a,b:(s.R[b].translation-s.R[a].translation).length; s.l=(d('thigh.L','shin.L'),d('shin.L','foot.L')); s.a=(d('upper_arm.L','forearm.L'),d('forearm.L','hand.L')); s.kx=(K.ank/.212)**.7; s.bad=0; s.lift={}; s.kn=0
    def torso(s,P,T):
        M={}; R=s.R; yaw=P['yaw'][0]; W=Rz(yaw)
        def put(n,Q,loc=None): m=(Q@R[n].to_3x3()).to_4x4(); m.translation=loc if loc is not None else M[s.P[n]]@s.L[n].translation; M[n]=m
        put('root',W,V((P['pos'][0],P['pos'][1],0))); o=W@V((P['off'][0],P['off'][1],0)); hl,sl=P['hlean'][0],P['slean'][0]; tw=P['tw'][0]+T
        put('hips',Rz(yaw+P['hyaw'][0])@Rx(hl)@Ry(P['hroll'][0]),V((P['pos'][0]+o.x,P['pos'][1]+o.y,.96+P['hz'][0]))); put('spine',Rz(yaw+(P['hyaw'][0]+tw)*.5)@Rx((hl+sl)*.5)@Ry((P['hroll'][0]+P['sroll'][0])*.5))
        CR=Rz(yaw+tw)@Rx(sl)@Ry(P['sroll'][0]); put('chest',CR); ly,lp,lr=P['look']; put('neck',Rz(yaw+(ly+tw)*.5)@Rx((sl+lp)*.5)); put('head',Rz(yaw+ly)@Rx(lp)@Ry(lr)); return M,put,CR,tw,M['chest']@R['chest'].inverted()@V((0,.012,1.445))
    def solve(s,P,kit,adj=None,probe=None):
        R=s.R; am=P['am'][0]; mixk=lambda a,b:(1-am)*a+am*b; M,put,CR,tw,O=s.torso(P,mixk(kit['T'],kit['aT'])*P['wT'][0]); yaw=P['yaw'][0]
        AY=Rz(yaw+tw); RA=Rz(yaw+P['ay'][0])@Rx(P['ap'][0])@Ry(P['ar'][0]); H={}
        for k in'RL': (g,f,u,p),(g2,f2,u2,p2)=kit['idle'][k],kit['aim'][k]; H[k]=[V(g).lerp(V(g2),am)+V(P['ho'])+(V(P['ro']) if k==kit['throw'] else V((0,0,0))),nl(f,f2,am),nl(u,u2,am),nl(p,p2,am)]
        W=H[kit['main']]; world=lambda q:[O+RA@q[0]]+[(RA@v).normalized() for v in q[1:]]; body=lambda g,f,u,p:[O+AY@V(g)]+[(AY@V(v)).normalized() for v in(f,u,p)]
        if kit['lm']: a,u=kit['lm']; F,Up=W[1],W[2]; A0=F.cross(Up); mag=world([W[0]+F*a+Up*u,(A0*.8+Up*.6).normalized(),F,V((.8,.3,-.8))])
        H={k:world(q) for k,q in H.items()}; bl=lambda a,b,t:[a[0].lerp(b[0],t)]+[nl(x,y,t) for x,y in zip(a[1:],b[1:])]
        if kit['lm'] and P['lm'][0]>1e-4: H['L']=bl(H['L'],mag,P['lm'][0])
        if P['lb'][0]>1e-4: H['L']=bl(H['L'],body((.265,-.09,-.40),(.05,-.45,-1),(0,-1,.4),(.8,.8,0)),P['lb'][0])
        if P['rb'][0]>1e-4: H['R']=bl(H['R'],body(*(((-.25,-.30,-.30),(-.10,-.75,-.65),(0,-.7,.75),(-1,.2,-.2)) if kit['main']=='L' else (kit['q'] or ((-.235,.07,.10),(.25,.55,.35),(-.3,-.3,1),(-1,-.1,.6))) if kit['quiver'] else ((-.285,-.09,-.38),(-.05,-.45,-1),(0,-1,.4),(-1,.5,0)))),P['rb'][0])
        for k,q in(('.L',1),('.R',-1)):
            put('clavicle'+k,CR); a=P['a'+k[1]]; f=lambda i:AY@V((a[i]*q,a[i+1],a[i+2])); du,df,dh,uh=[f(i).normalized() if f(i).length>1e-6 else V((0,0,-1)) for i in(0,3,6,9)]; w=P['w'+k[1]][0]; r0=R['hand'+k].to_3x3().col[1].normalized()
            if w>1e-4:
                G,F,Up,pole=H[k[1]]; Up=orth(Up,F); HQ=twist(r0,U,F,Up); wr=G-HQ@(R['weapon'+k].translation-R['hand'+k].translation); sh=M['clavicle'+k]@s.L['upper_arm'+k].translation; d=wr-sh; a1,a2=s.a; D=max(.12,min(d.length,(a1+a2)*.995)); s.bad=max(s.bad,(d.length-a1-a2)*w); d.normalize(); p=(pole-d*pole.dot(d)).normalized(); c=(a1*a1+D*D-a2*a2)/(2*a1*D); el=sh+d*a1*c+p*a1*math.sqrt(max(0,1-c*c)); ww=sh+d*D
                du,df,dh,uh=nl(du,el-sh,w),nl(df,ww-el,w),nl(dh,F,w),nl(uh,Up,w)
            sh=M['clavicle'+k]@s.L['upper_arm'+k].translation; a1,a2=s.a; el=sh+du*a1; wr=el+df*a2
            if k=='.L': fr_=max(P['lb'][0],P['lm'][0],1-w) if kit['two'] else 1.0 if kit['main']=='R' else 1-w
            else: fr_=0.0 if kit['two'] else 1.0 if kit['main']=='R' else max(P['rb'][0],1-w)
            if probe is not None: probe[k]=(CR.to_4x4(),O,sh,el,wr,clamp(fr_))
            if adj is not None: el,wr=s.bend(CR,O,sh,el,wr,q,adj[k][0],adj[k][1]*clamp(fr_)); du,df=(el-sh).normalized(),(wr-el).normalized()
            Ru=(CR@r0).rotation_difference(du).to_matrix()@CR; put('upper_arm'+k,Ru); Rf=(Ru@r0).rotation_difference(df).to_matrix()@Ru; ca=Rf@U; uh=orth(uh,dh); HQ=twist(r0,U,dh,uh); hu=(HQ@r0).rotation_difference(df).to_matrix()@(uh-dh*uh.dot(dh)).normalized(); th=math.atan2(df.dot(ca.cross(hu)),ca.dot(hu)-ca.dot(df)*hu.dot(df))
            put('forearm'+k,Matrix.Rotation(math.radians(58)*math.sin(th),3,df)@Rf); put('hand'+k,HQ); sp_,pu,toss=P['g'+k[1]]; pv=V((0,.055,.045)) if kit['kind'] in('dual','pistol') else V((0,.10,.03)); g=M['hand'+k]@s.L['weapon'+k]@Matrix.Translation(pv+V((0,pu,0)))@Matrix.Rotation(math.radians(sp_),4,'X')@Matrix.Translation(-pv); g.translation.z+=toss; M['weapon'+k]=g
            x,y,z,fy,fp=P['f'+k[1]]; x*=1+(s.kx-1)*P['fs'][0]; FY=Rz(yaw+fy*q); base=M['root'].translation+Rz(yaw)@V((x*q,y,z)); piv=V((0,-.17,.02)) if fp>0 else V((0,.10,0)); Rp=FY@Rx(fp); ank=base+FY@piv+Rp@(V((0,0,.13))-piv); hip=M['hips']@s.L['thigh'+k].translation; d=ank-hip; l1,l2=s.l; D=min(d.length,(l1+l2)*.998); d.normalize(); pole=FY@Rx(min(fp,0))@V((.12*q,-1,0)); pole=(pole-d*pole.dot(d)).normalized(); c=(l1*l1+D*D-l2*l2)/(2*l1*D); kn=hip+d*l1*c+pole*l1*math.sqrt(max(0,1-c*c)); an=hip+d*D
            for bn,d_,l in(('thigh'+k,kn-hip,hip),('shin'+k,an-kn,kn)): put(bn,twist(R[bn].to_3x3().col[1],U,d_,pole),l)
            put('foot'+k,Rp,an)
        L={n:(M[s.P[n]].inverted()@M[n] if s.P[n] else M[n]) for n in s.o}   # matrices locales
        if P['tum'][0] or P['tz'][0]:   # culbute : tout le corps tourne d'un bloc autour de tp (y, z), sans changer la pose
            c=V((0,P['tp'][0],P['tp'][1])); Q=(Rz(yaw)@Rx(P['tum'][0])@Rz(P['ts'][0])).to_4x4(); q0=Rz(yaw)@c; L['root']=Matrix.Translation(M['root'].translation+q0+V((0,0,P['tz'][0])))@Q@Matrix.Translation(-c)@R['root'].to_3x3().to_4x4()
        return L
    def bend(s,CR,O,sh,el,wr,q,ang,push):
        """tourne le coude autour de l'axe epaule-poignet, et ecarte le poignet du buste"""
        a1,a2=s.a; d0=(wr-sh).normalized(); p=(el-sh)-d0*(el-sh).dot(d0)
        if push>1e-5: n=CR.transposed()@(wr-O); n=V((n.x if abs(n.x)>.05 else .05*q,n.y-.02,0)); n=CR@V((n.x*.8,n.y,0)).normalized(); wr=wr+n*push
        d=wr-sh; D=min(d.length,(a1+a2)*.998); d.normalize(); p=p-d*p.dot(d); p=p.normalized() if p.length>1e-5 else (CR@V((q,0,-.3))).normalized(); p=Matrix.Rotation(math.radians(ang*q),3,d)@p; c=clamp((a1*a1+D*D-a2*a2)/(2*a1*D),-1,1); return sh+d*a1*c+p*a1*math.sqrt(max(0,1-c*c)),sh+d*D
    def body(s,ob):
        """gabarit du buste (tranches elliptiques) et epaisseur des bras, mesures sur le maillage"""
        g={v.index:v.name for v in ob.vertex_groups}; T=[]; F_=[]; K=s.K
        for v in ob.data.vertices:
            w={g[e.group]:e.weight for e in v.groups}; c=v.co
            if sum(w.get(n,0) for n in('chest','spine','hips'))>.95: T.append((abs(c.x),c.y,c.z))
            t=(V((abs(c.x),c.y,c.z))-K.SH).dot(A)
            if .14<t<.50 and sum(w.get(n+e,0) for n in('forearm','upper_arm') for e in('.L','.R'))>.9: F_.append((t,(V((abs(c.x),c.y,c.z))-K.SH-A*t).length))
        T=np.array(T); F_=np.array(F_); s.zs=np.linspace(1.0,1.56,15); sl=[T[abs(T[:,2]-z)<.045] for z in s.zs]; pc=lambda a,p:np.percentile(a,p) if len(a) else .05
        s.bw=np.array([pc(a[:,0],88) for a in sl]); s.bf=np.array([pc(-a[a[:,0]<.14][:,1],90) for a in sl]); s.bb=np.array([min(.17,pc(a[a[:,0]<.14][:,1],80)) for a in sl]); s.tr=np.linspace(.15,.49,8); s.ar=np.array([min(.085,pc(F_[abs(F_[:,0]-t)<.05][:,1],70)) for t in s.tr])
    def depth(s,CR,O,sh,el,wr):
        a1,a2=s.a; t=s.tr; pts=np.array([sh.lerp(el,x/a1) if x<a1 else el.lerp(wr,(x-a1)/a2) for x in t]+[wr,wr+(wr-el).normalized()*.07]); r=np.concatenate([s.ar,[.035,.040]]); R=np.array(CR.to_3x3()); p=(pts-np.array(O))@R+np.array((0,.012,1.445)); w=np.interp(p[:,2],s.zs,s.bw); y=p[:,1]; c=np.where(y<0,np.interp(p[:,2],s.zs,s.bf),np.interp(p[:,2],s.zs,s.bb)); n=(np.abs(p[:,0]/w)**2.4+np.abs(y/c)**2.4)**(1/2.4); sd=(n-1)*np.minimum(w,c); sd=np.where((p[:,2]>1.58)|(p[:,2]<.9),9,sd)
        e=np.array((.105,.125,.15)); h=(np.linalg.norm((p-np.array((0,-.03,1.76)))/e,axis=1)-1)*.105; pen=np.maximum(0,r*.92-np.minimum(sd,h)); pen[0]*=.4; return float(pen.sum()*100+pen.max()*150)
    def track(s,poses,kit,loop,ends,ref):
        """trajectoire (angle du coude, ecart) la moins penetrante et la plus lisse : programmation dynamique"""
        ST_=[(a,p) for p in(0,.04,.08,.13) for a in range(-90,91,15)]; S_=np.array(ST_,float); own=np.abs(S_[:,0])*.03+S_[:,1]*18; mv=np.abs(S_[:,None,0]-S_[None,:,0])*.10+np.abs(S_[:,None,1]-S_[None,:,1])*90; res=[{} for _ in poses]
        pr=[]
        for P in poses: q={}; s.solve(P,kit,probe=q); pr.append(q)
        q0={}; s.solve(ref,kit,probe=q0)
        for k,sg in(('.L',1),('.R',-1)):
            b_=q0[k]; b_=s.depth(b_[0].to_3x3(),*b_[1:5])*1.03+1.5; E=np.zeros((len(poses),len(ST_)))
            for i,q in enumerate(pr):
                CR,O,sh,el,wr,f=q[k]; CR=CR.to_3x3(); z=s.depth(CR,O,sh,el,wr)
                if z<.3 and False: continue
                for j,(a,p) in enumerate(ST_):
                    if p and f<.05: E[i,j]=E[i,j%13]+5; continue
                    e,w=s.bend(CR,O,sh,el,wr,sg,a,p*f); E[i,j]=s.depth(CR,O,sh,e,w)
            E=np.maximum(0,E-b_)+own   # b_ : contact apparent du gabarit dans une pose deja verifiee sur le vrai maillage
            if ends: E[0]+=np.abs(S_[:,0])+S_[:,1]*900; E[-1]+=np.abs(S_[:,0])+S_[:,1]*900
            X=np.concatenate([E[:-1]]*3) if loop else E; n=len(X); c=X[0].copy(); bk=np.zeros((n,len(ST_)),int)
            for i in range(1,n): m=c[None,:]+mv; bk[i]=m.argmin(1); c=m.min(1)+X[i]
            j=int(c.argmin()); path=[0]*n
            for i in range(n-1,-1,-1): path[i]=j; j=bk[i][j]
            v=S_[path]; g=np.exp(-.5*(np.arange(-6,7)/2.4)**2); g/=g.sum(); pd=np.pad(v,((6,6),(0,0)),mode='edge'); v=np.stack([np.convolve(pd[:,d],g,'valid') for d in(0,1)],1)
            if loop: L=len(E)-1; v=np.concatenate([v[L:2*L],v[L:L+1]])
            for i in range(len(poses)): res[i][k]=tuple(v[i])
        return res
    def bake(s,fn,ts,kit,loop,ends,ref):
        P=[fn(t) for t in ts]; raw=getattr(fn,'raw',None); J=s.track([raw(t) for t in ts] if raw else P,kit,loop,ends,ref)
        if raw:
            for t,j in zip(ts,J):
                e=fn.arm(t)
                for k in j: j[k]=(j[k][0]+e[k][0],j[k][1]+e[k][1])
        return P,s.calm([s.solve(p,kit,a) for p,a in zip(P,J)],loop,math.radians(960)*(ts[1]-ts[0]))
    def calm(s,rows,loop,lim):
        """aucune articulation du bras ne tourne plus vite que lim par image : un basculement est etale sur ses voisines"""
        lim=max(lim,math.radians(20)); n=len(rows)
        for b in('upper_arm.L','forearm.L','hand.L','upper_arm.R','forearm.R','hand.R'):
            Q=np.array([list(B[b].to_quaternion().normalized()) for B in rows]); m=n-1 if loop else n; q=Q[:m]; hit=np.zeros(m,bool)
            for i in range(1,m):
                if q[i]@q[i-1]<0: q[i]*=-1
            for _ in range(600):
                nx=np.roll(q,-1,0); sg=np.where((nx*q).sum(1)<0,-1,1)[:,None]; st=2*np.arccos(np.clip(np.abs((nx*q).sum(1)),0,1))
                if not loop: st[-1]=0
                if st.max()<=lim: break
                w=(st>lim)|(np.roll(st,1)>lim)
                if not loop: w[0]=w[-1]=False
                pv=np.roll(q,1,0); sp=np.where((pv*q).sum(1)<0,-1,1)[:,None]; z=q*.5+.25*(nx*sg+pv*sp); z/=np.linalg.norm(z,axis=1,keepdims=True); q=np.where(w[:,None],z,q); hit|=w
            for i in np.flatnonzero(hit):
                for B in([rows[i],rows[-1]] if loop and i==0 else [rows[i]]): t=B[b].translation.copy(); M=Quaternion(q[i]).to_matrix().to_4x4(); M.translation=t; B[b]=M
        return rows
    def wrist(s,x,y,z,pole,hd,up,sh=(.188,0,1.40)):
        a1,a2=s.a; S_=V(sh); d=V((x,y,z))-S_; D=min(d.length,(a1+a2)*.998); d.normalize(); p=V(pole); p=(p-d*p.dot(d)).normalized(); c=(a1*a1+D*D-a2*a2)/(2*a1*D); e=S_+d*a1*c+p*a1*math.sqrt(max(0,1-c*c)); w=S_+d*D; return N(e-S_,w-e,hd,up)

# cadence, recul, munitions : cycle de tir (s), instant du depart du coup, force du recul
GUN=dict(revolver=(.21,0,1),slingshot=(.62,0,.5),bow=(.72,0,.6),potion=(.80,.16,0),musket=(1.0,0,2.0),steam=(.72,0,2.2),tommy=(.10,0,.55),silenced=(.26,0,.8),kalash=(.12,0,.7),laser=(.16,0,.45),acid=(.36,0,1.1),minigun=(.07,0,.35),wand=(.46,.17,0),flintlock=(.85,0,1.9))
MAG=dict(musket=(.30,.13),steam=(.18,-.05),tommy=(.15,-.06),kalash=(.16,-.07),laser=(.14,-.03),acid=(.12,.02),minigun=(.34,.11),silenced=(-.02,-.12),flintlock=(.20,.05))
def kit(rg,mod,w,st):
    m=WEAPONS[w]; over=getattr(mod,'HOLD',{}).get(w); push=V(getattr(mod,'PUSH',(0,0,0))); h=hold_for(mod,w); kind=m['hold']; one=bool(over and over.get('one')); T=h['tw']; O=rg.torso(st,T)[4]
    rel=lambda q:(V(q[0])-O,)+tuple(V(v).normalized() for v in q[1:]); idle={k:rel(h[k]) for k in'RL'}; aim=dict(idle); aT=T
    if kind in('rifle','heavy') and not one:
        F=V((.02,-1,.0)).normalized() if kind=='rifle' else V((.05,-1,.0)).normalized(); G=V((-.105,-.175,-.055))+push if kind=='rifle' else idle['R'][0]; Up=(Z-F*Z.dot(F)).normalized(); fk,a,u=m['fore']; A0=F.cross(Up); aim=dict(R=(G,F,Up,idle['R'][3]),L=(G+F*a+Up*u,*{'under':(A0+F*.45+Up*.35,F),'vertical':(F+A0*.55,Up),'top':(A0*.8-Up*.25+F*.35,-F)}[fk],idle['L'][3])); aT=-34 if kind=='rifle' else -8
    elif one: aim['R']=(idle['R'][0],V((.03,-1,0)).normalized(),Z,idle['R'][3])
    elif kind=='wand': aim['R']=(V((-.11,-.47,.02)),V((.03,-.78,-.62)),V((0,-.62,.78)),idle['R'][3]); aT=-18   # poignet casse : la tige inclinee pointe droit devant
    elif kind=='pistol': aim['R']=(V((-.10,-.50,-.01)),V((0,-1,0)),Z,idle['R'][3]); aT=-18
    t=TUNE.get(mod.__name__,{}).get(w,{}).get('aim')
    if t: aim={k:(aim[k][0]+(V(t['d']) if k in t['mv'] else V((0,0,0))),aim[k][1],aim[k][2],V(t['p'+k])) for k in'RL'}; aT+=t['T']
    return dict(q=TUNE.get(mod.__name__,{}).get(w,{}).get('q'),w=w,kind=kind,two=kind in('rifle','heavy') and not one,one=one,T=T,aT=aT,idle=idle,aim=aim,main='L' if kind in('bow','sling') else 'R',throw='R',quiver=False,lm=MAG.get(w))

AIM=N((.02,-1,-.24),(-.14,-1,.06),(-.06,-1,0),(0,0,1)); LOW=N((.42,-.02,-1),(.22,-.28,-1),(.12,-.35,-1),(0,-1,.3)); UP=N((.75,-.15,-.7),(.32,-.45,.85),(.12,-.12,1),(0,1,.1)); AIR=N((.55,-.2,.65),(.15,-.1,1),(.05,-.05,1),(0,1,0)); HIP=N((.38,.25,-1),(.02,-1,-.12),(-.03,-1,0),(0,0,1))
rec=lambda t:0 if t<0 else min(1,t/.033+.35)*math.exp(-t*13)
RD=2.9; RK=1.16; ROLLD=2.9   # roulade : duree, instant du genou a terre, distance (m)
DUR=dict(Idle=(2.4,1,5),Walk=(1.08,1,30),Run=(.60,1,30),Jump=(1.45,0,30),Shoot=(2.0,0,30),Flourish=(3.1,0,30),Reload=(2.45,0,20),Dance=(1.6,1,30),Hit=(.85,0,30),Death=(2.6,0,30),GunBarrel=(7.48,0,20),Fire=(0,0,30),Roll=(RD,0,30),RollL=(RD,0,30))
LABEL=dict(Idle='Attente',Walk='Marche',Run='Course',Jump='Saut',Shoot='Tir',Flourish='Voltige',Reload='Rechargement',Dance='Danse',Hit='Touché',Death='Mort',Roll='Roulade',RollL='Roulade',GunBarrel='Façon James Bond')
WT=1.08; WS=.60; WF,WR_=.30,.33; WV=(WF+WR_)/(WT*WS); RT=.60; RS=.36; RF,RR=.27,.42; RV=(RF+RR)/(RT*RS)
def leg(ph,st,f,r,lift,p0,p1,sx,yw):
    ph%=1
    if ph<st: s=ph/st; return (sx,-(f-s*(f+r)),0,yw,p0*(1-ss(0,.18,s))+p1*ss(.62,1,s))
    s=(ph-st)/(1-st); return (sx,-(-r+(f+r)*smooth(s)),lift*math.sin(math.pi*s**.85),yw,p1+(p0-p1)*ss(0,.85,s))
def clips(rg,mod,w):
    """renvoie {nom:(fonction du temps, evenements)} pour une arme"""
    st={**STANCE,**mod.STANCE}; own=Pose().set(**{k:st[k] for k in('off','hz','hyaw','hlean','hroll','slean','sroll','tw','look','fL','fR')}); k=kit(rg,mod,w,own); kind,two,one=k['kind'],k['two'],k['one']; cyc,at,rc=GUN[w]; wrist=rg.wrist; gap=getattr(mod,'GAP',0)
    IDLE=own.set(aL=LOW,aR=LOW,wR=1,wL=1,wT=1); D=dict(slean=(st['slean']-4)*.6,sroll=st['sroll']*.6,hlean=(st['hlean']-2)*.6,hroll=st['hroll']*.4,hz=(st['hz']+.055)*.6); ST=Pose().set(hz=-.055,hlean=2,slean=8,look=(0,-1,0),fL=(.29,-.10,0,8,0),fR=(.29,.12,0,14,0),fs=1,aL=LOW,aR=LOW).add(**D)
    def arms(P,L,R,**h):   # bras libres pour les armes a une main, mains sur l'arme pour les autres
        if two: return P.set(aL=L,aR=R,wR=1,wL=1,wT=1,**h)
        if one: return P.set(aL=L,aR=R,wR=1,wL=0,wT=1,**h)
        return P.set(aL=L,aR=R,wR=0,wL=0,wT=0)
    aimed=lambda P:P.set(wR=1,wL=1,wT=1,am=1) if kind!='dual' else P.set(aL=AIM,aR=AIM,wR=0,wL=0,wT=0)
    def fire(P,t,side='R',g=1.0):   # t = temps depuis le depart du cycle
        if t<0 or t>max(cyc,.5)+.3: return P
        if kind=='dual': a=g*rec(t); d=[0]*12; d[1],d[2],d[5],d[8]=.10*a,.16*a,.26*a,.62*a; return P.add(**{'a'+side:d},slean=-3.2*a,tw=(5 if side=='R' else -5)*a,look=(0,-1.5*a,0))
        if kind in('bow','sling'):
            a=t/cyc; h=[(0,0,(0,0,0)),(.10,0,(-.09,.05,-.02)),(.40,1,(0,0,0)),(.72,0,(-.02,-.20,0)),(1,0,(0,0,0))]; rb=0; ro=V((0,0,0))
            for (t0,b0,r0),(t1,b1,r1) in zip(h,h[1:]):
                if t0<=a<=t1: q=smooth((a-t0)/(t1-t0)); rb=b0+(b1-b0)*q; ro=V(r0).lerp(V(r1),q)
            e=rec(t)*rc*g; return P.add(rb=rb,ro=ro,ap=-3*e,slean=-1.5*e)
        if kind=='wand':   # petit moulinet : on arme en arriere, on fouette vers l'avant
            a=t/cyc; z=(0,0,0); h=[(0,0,z,0),(.18,-24,(.04,.10,.06),-3),(.37,9,(0,-.05,-.02),3),(.60,4,(0,-.02,0),1),(1,0,z,0)]; A3=(0,V(z),0)
            for (t0,p0,r0,s0),(t1,p1,r1,s1) in zip(h,h[1:]):
                if t0<=a<=t1: q=smooth((a-t0)/(t1-t0)); A3=(p0+(p1-p0)*q,V(r0).lerp(V(r1),q),s0+(s1-s0)*q)
            return P.add(ap=A3[0],ro=A3[1],slean=A3[2])
        if kind=='potion':
            a=t/cyc; z=(0,0,0); h=[(0,0,z,0),(.09,0,(-.02,.07,.03),-6),(.20,0,(.22,-.42,-.12),10),(.33,0,(.26,-.30,-.42),14),(.66,1,z,4),(1,0,z,0)]; rb=0; ro=V(z); sl=0
            for (t0,b0,r0,s0),(t1,b1,r1,s1) in zip(h,h[1:]):
                if t0<=a<=t1: q=smooth((a-t0)/(t1-t0)); rb=b0+(b1-b0)*q; ro=V(r0).lerp(V(r1),q); sl=s0+(s1-s0)*q
            return P.add(rb=rb,ro=ro,slean=sl)
        a=g*rec(t)*rc; return P.add(ho=(0,.030*a,.006*a),ap=-5.0*a,slean=-2.0*a,look=(0,-.8*a,0))
    ev={}; C={}
    def idle(t): x=math.sin(2*math.pi*t/2.4); x2=math.sin(2*math.pi*(t/2.4-.12)); return IDLE.add(hz=-.006*x,slean=1.3*x,look=(0,-1.0*x2,0),ho=(0,0,.004*x2))
    def walk(t):
        p=t/WT; c=math.cos(2*math.pi*p); x=math.sin(2*math.pi*p); b=math.cos(4*math.pi*p); arm=lambda q:N((.40,.42*q,-1),(.20,-.25+.42*q,-1),(.10,-.32+.40*q,-1),(0,-1,.3))
        P=Pose().set(hz=-.052-.018*b,hyaw=-9*c,hroll=-4*x,hlean=2,slean=4,sroll=3.5*x,tw=9*c,look=(0,-1+1.0*b,2*x),off=(.018*x,0),fL=leg(p,WS,WF,WR_,.075,-20,38,.115,6),fR=leg(p+.5,WS,WF,WR_,.075,-20,38,.115,6),fs=1).add(**D)
        return arms(P,arm(c),arm(-c),ay=5*c,ap=3+1.5*b,ho=(.008*x,-.03,.008*b))
    def run(t):
        p=t/RT; c=math.cos(2*math.pi*(p-.03)); x=math.sin(2*math.pi*p); b=math.cos(4*math.pi*(p-.18)); arm=lambda q:N((.38,.25+.62*q,-.9),(-.05-.06*q,-1,.10-.45*q),(-.04,-1,.05-.35*q),(0,-.15,1))
        P=Pose().set(hz=-.075-.045*b,hyaw=-13*c,hroll=-3*x,hlean=12,slean=19,tw=15*c,look=(0,2,0),fL=leg(p,RS,RF,RR,.30,-8,62,.085,2),fR=leg(p+.5,RS,RF,RR,.30,-8,62,.085,2),fs=1).add(**D)
        return arms(P,arm(c),arm(-c),ay=9*c,ap=4+2*b,ho=(.012*x,-.05,.02+.014*b))
    C.update(Idle=idle,Walk=walk,Run=run); ev['Walk']=[(.02,'step'),(WT/2+.02,'step')]; ev['Run']=[(.02,'step'),(RT/2+.02,'step')]
    B_=N((.5,.7,-1),(.2,-.4,-1),(.1,-.4,-1),(0,-1,.3)); T_=N((.9,-.3,.1),(.5,-.8,.3),(.1,-1,-.1),(0,0,1))
    CR=arms(ST.set(hz=-.30,hlean=22,slean=34,look=(0,4,0)),B_,B_,ap=16,ho=(0,-.05,0)); TOP=arms(ST.set(hz=.42,hlean=8,slean=14,look=(0,10,0),fL=(.22,-.22,.60,6,18),fR=(.20,.16,.50,8,40)),T_,T_,ap=-6,ho=(0,-.02,.05)); OFF=arms(ST.set(hz=0,hlean=4,slean=6,look=(0,-6,0),fL=(.27,-.08,.03,8,42),fR=(.27,.10,.03,12,42)),UP,UP,ap=-14,ho=(0,0,.05)); DN=arms(OFF.set(look=(0,14,0),fL=(.29,-.10,.05,8,24),fR=(.29,.12,.05,14,24)),T_,T_,ap=0,ho=(0,-.02,.03))
    C['Jump']=keys([(0,IDLE),(.24,CR),(.36,OFF,inn),(.62,TOP,out),(.86,DN,inn),(.98,CR.add(hz=.04),out),(1.45,IDLE)]); ev['Jump']=[(.36,'step'),(.88,'land')]
    AI=aimed(ST.set(hz=-.10,slean=11,hlean=4,look=(0,1,0))); t0=.34; sh=[]; t=t0
    while t<=1.62-min(cyc,.16): sh.append(t); t+=cyc
    if kind=='dual': sh=[.34+.21*i for i in range(6)]
    side=lambda i:'L' if kind=='dual' and i%2 else 'R'; hold_=max(1.62,sh[-1]+(cyc if kind in('bow','sling','potion') else 0))
    if hold_>1.7: sh=[x for x in sh if x+cyc<=1.72]; hold_=max(1.5,sh[-1]+cyc)
    def shoot(t):
        P=keys([(0,IDLE),(.24,AI,out),(hold_,AI),(2.0,IDLE)])(t)
        P=P.set(); P.v[:NLOW]=keys([(0,IDLE),(.24,AI,out),(1.62,AI),(2.0,IDLE)])(t).v[:NLOW]   # jambes communes a toutes les armes
        if kind=='dual':
            for i,a in enumerate(sh): P=fire(P,t-a,side(i))
            return P
        L=[a for a in sh if a<=t]; return fire(P,t-L[-1]) if L and (t-L[-1]<=cyc or kind not in('bow','sling','potion')) else P
    C['Shoot']=shoot; ev['Shoot']=[(a+at,'shot',side(i)) for i,a in enumerate(sh)]+([(a+.52,'grab') for a in sh] if kind=='potion' else [])
    n=2 if kind=='dual' else 1; C['Fire']=lambda t:(fire(fire(AI,t,'R'),t-cyc,'L') if n==2 else fire(AI,t))
    # voltige : les armes de poing tournent autour du doigt, les autres sont lancees et rattrapees
    FL=ST.set(slean=4,aL=HIP,aR=HIP); hand=wrist(.16,-.36,1.30,(.6,.3,-1),(-.05,-1,.1),(0,0,1)); dip=wrist(.18,-.32,1.12,(.6,.3,-1),(-.05,-1,-.15),(0,0,1)); mh=k['main']; a_='a'+mh; o_='aL' if mh=='R' else 'aR'
    F0=FL.set(**{o_:HIP if kind in('dual','potion') else LOW}); T1=F0.set(**{a_:hand},look=(-6 if mh=='R' else 6,-6,0)); T2=T1.set(look=(-6 if mh=='R' else 6,-24,0)); DI=T1.set(**{a_:dip}); spin1=kind in('dual','pistol')
    def flour(t):
        if spin1:
            P=keys([(0,IDLE),(.25,FL),(1.05,FL),(1.25,DI),(1.37,T1,out),(1.7,T2),(2.10,T1),(2.18,DI,out),(2.45,AI,out),(2.75,AI),(3.1,IDLE)])(t); s=ss(.25,1.1,t); q=(1080*s,.035*math.sin(math.pi*s),0); P=P.set(gR=(-q[0],q[1],0)); P=P.set(gL=q) if kind=='dual' else P
        else:
            j='L' if kind=='potion' else mh; TA=FL.set(**{'a'+j:hand,'a'+('R' if j=='L' else 'L'):HIP if kind=='potion' else LOW},look=(6 if j=='L' else -6,-6,0)); P=keys([(0,IDLE),(.25,TA.set(**{'a'+j:dip})),(.34,TA,out),(.62,TA.add(look=(0,-16,0))),(1.0,TA),(1.10,TA.set(**{'a'+j:dip}),out),(1.25,DI),(1.37,T1,out),(1.7,T2),(2.10,T1),(2.18,DI,out),(2.45,AI,out),(2.75,AI),(3.1,IDLE)])(t)
            if .30<t<1.0: q=(t-.30)/.70; P=P.set(**{'g'+j:(-360*q if kind!='potion' else 360*q,0,4*.55*q*(1-q))})
        if 1.33<t<2.10: q=(t-1.33)/.77; P=P.set(**{'g'+mh:(720*q,0,4*.80*q*(1-q))})
        return P
    C['Flourish']=flour; ev['Flourish']=([(.3,'spin'),(.6,'spin'),(.85,'spin')] if spin1 else [(.32,'spin'),(1.0,'click')])+[(1.35,'spin'),(2.12,'click')]
    # rechargement
    HP=IDLE.set(aL=HIP,aR=HIP,wR=0,wL=0,wT=0); rl=[]
    if kind=='dual':
        v=wrist(.10,-.27,1.18,(1,.2,-.6),(-.15,-.45,1),(-.2,1,.3)); v2=wrist(.27,.02,1.06,(.8,.8,0),(.05,-.45,-1),(0,-1,.4)); j3=[0]*6+[-.35,0,-.3]+[0]*3; R1=IDLE.set(wR=0,wL=0,wT=0,slean=15,look=(0,20,0),aL=v,aR=v); R2=R1.set(aL=v2,aR=v2,look=(0,12,0)); R3=R1.add(aL=j3,aR=j3)
        def reload(t):
            P=keys([(0,IDLE),(.32,R1,out),(.78,R1),(1.05,R2),(1.25,R2),(1.52,R1),(1.72,R3),(1.82,R1,inn),(2.05,HP,out),(2.45,IDLE)])(t); x=math.sin((t-.36)*50)*(.36<t<.76)*.012; j=[0]*12; j[5]=x*4; j[2]=x*3; q=ss(1.86,2.2,t); return P.add(aL=j,aR=j).set(gL=(360*q,.02*math.sin(math.pi*q),0),gR=(360*q,.02*math.sin(math.pi*q),0))
        rl=[(.42,'click'),(.52,'click'),(.62,'click'),(1.12,'click'),(1.60,'click'),(1.81,'lock'),(1.95,'spin')]
    else:
        B=IDLE.set(slean=max(8,st['slean']),look=(-4,16,0))
        if kind in('bow','sling'): G_=B.set(look=(0,4,0),ho=(0,-.02,-.04),ap=6); Q=G_.set(rb=1,look=(-10,6,0)); ks=[(0,IDLE),(.25,G_),(.55,Q),(.75,Q.add(slean=2)),(1.05,G_),(1.35,Q),(1.55,Q.add(slean=2)),(1.95,G_),(2.45,IDLE)]; rl=[(.62,'click'),(1.05,'click'),(1.42,'click'),(1.95,'lock')]
        elif kind=='wand':   # recharge magique : la baguette dessine deux cercles au-dessus de l'epaule
            G_=B.set(look=(-8,-14,0),slean=2,ho=(-.02,-.02,.20),ap=-14); ks=[(0,IDLE),(.40,G_)]+[(.40+.15*i,G_.add(ho=(.075*math.sin(i*math.pi/4),0,.055*(1-math.cos(i*math.pi/4)))),lambda t:t) for i in range(1,9)]+[(1.80,G_.add(ho=(0,-.02,.06),ap=-8),out),(2.02,G_.add(ho=(0,-.10,-.10),ap=18),out),(2.45,IDLE)]; rl=[(.42,'spin'),(.72,'spin'),(1.02,'spin'),(1.32,'spin'),(2.00,'lock')]
        elif kind=='potion': Q=B.set(rb=1,lb=1,look=(0,22,0),slean=14); ks=[(0,IDLE),(.45,Q),(1.45,Q),(2.0,IDLE.set(look=(0,-4,0))),(2.45,IDLE)]; rl=[(.55,'click'),(.85,'click'),(1.35,'lock')]
        else:
            pis=kind=='pistol' or one; G_=B.set(ho=(.12,.15,-.11) if w=='flintlock' else (.09,.05,-.04) if kind=='pistol' else (.10,-.02,.03) if one else (-.02,-.11-gap,.02),ap=-16 if kind!='heavy' else -10,ar=12 if not one else 0,ay=16 if pis else 0); O_=G_.set(lb=1); I_=G_.set(lm=1); S_=I_.add(ho=(0,0,.025),ap=-5)
            ks=[(0,IDLE),(.28,G_),(.62,O_),(.85,O_),(1.18,I_.add(ap=2)),(1.28,S_,out),(1.42,I_),(1.70,I_.add(ho=(0,.03,0),ap=-3)),(1.80,I_,inn),(2.10,G_),(2.45,IDLE)]; rl=[(.32,'click'),(.70,'click'),(1.24,'click'),(1.72,'click'),(1.80,'lock')]
            if one: ks=[(0,IDLE),(.30,G_.set(lm=0,wL=0)),(.62,G_.set(wL=0,ap=20,look=(-4,18,0))),(.85,G_.set(wL=0,ap=-10)),(1.80,G_.set(wL=0,ap=-14)),(1.92,G_.set(wL=0,ap=6),out),(2.45,IDLE)]; rl=[(.62,'click'),(.95,'spin'),(1.25,'spin'),(1.92,'lock')]
        reload=keys(ks)
        if kind in('rifle','heavy') and one: r0=reload; reload=lambda t:r0(t).set(gR=(720*ss(.88,1.78,t),.02*math.sin(math.pi*ss(.88,1.78,t)),0))   # une seule main : la machine fait tourner l'arme
    C['Reload']=reload; ev['Reload']=rl; q=TUNE.get(mod.__name__,{}).get(w,{}).get('reload')
    if q: C['Reload']=retouch(reload,q)
    DT=1.6
    def dance(t):
        b=t/DT*4; i=int(b+1e-9)%4; f=b-int(b+1e-9); hop=abs(math.sin(math.pi*f)); s=1 if i%2==0 else -1; q=max(0,math.sin(math.pi*f))**.7; fr=(.12,0,.05*hop,10,12*hop); ki=(.12+.20*q,-.36*q,.03+.07*q*hop,10+14*q,-34*q); j=lambda q:N((.62,-.25,.10+.45*q),(.10,-.25,1),(.02,-.05,1),(0,1,0))
        P=Pose().set(hz=-.10+.075*hop,off=(-.045*s*q,0),hroll=5*s*q,sroll=-7*s*q,hlean=4,slean=2,tw=-10*s*q,look=(6*s*q,-5,5*s*q),fL=ki if s>0 else fr,fR=fr if s>0 else ki,fs=1); return arms(P,j(1-hop if s>0 else hop),j(hop if s>0 else 1-hop),ay=-12*s*q,ap=-8-10*hop,ar=8*s*q,ho=(0,-.05,.02+.09*hop))
    C['Dance']=dance; ev['Dance']=[(i*DT/4+.02,'step') for i in range(4)]+([(DT*.62,'shot','R'),(DT*.87,'shot','L')] if kind=='dual' else [])
    H1=arms(IDLE.set(slean=-16,hlean=-6,tw=26,sroll=8,look=(26,-22,8),hz=st['hz']-.035,fR=(.29,.26,0,16,0)),N((.95,.2,-.1),(.7,-.5,.5),(.4,-.5,.8),(0,1,.2)),N((.9,.1,-.5),(.6,-.8,.1),(.5,-1,.3),(0,.2,1)),ay=getattr(mod,'HITYAW',8),ap=-20,ho=(-.02,-.10,.03)); H2=H1.set(slean=14,look=(8,16,0),hz=st['hz']-.095,ap=8 if two or one else 0)
    C['Hit']=keys([(0,IDLE),(.09,H1,out),(.24,H2),(.85,IDLE)]); ev['Hit']=[(.02,'hit')]
    fr=dict(wR=0,wL=0,wT=0); D1=H1.set(slean=-24,look=(10,-34,4),off=(0,.10)); D2=ST.set(off=(0,.26),hz=-.12,hlean=-14,slean=-20,look=(0,14,0),tw=-16,fL=(.24,-.05,0,8,0),fR=(.24,.48,0,14,0),aL=N((.9,-.5,.2),(.5,-.7,.7),(.3,-.4,1),(0,1,.1)),aR=N((.9,-.4,0),(.7,-.7,.5),(.4,-.5,1),(0,1,.1)),**fr)
    D3=D2.set(off=(0,.42),hz=-.52,hlean=-52,slean=-46,look=(0,-14,6),tw=0,fL=(.22,-.12,0,12,-22),fR=(.26,.02,0,20,-18),aL=AIR,aR=N((1,-.4,.4),(.9,-.4,.9),(.6,-.2,1),(0,1,.1))); D4=D3.set(off=(0,.50),hz=-.815,hlean=-90,slean=-84,look=(0,-52,10),fL=(.22,-.30,0,20,-70),fR=(.30,-.24,0,30,-62),aL=N((1,.35,-.12),(1,.7,-.02),(.8,.8,-.02),(.6,-.6,.4)),aR=N((1,.1,-.12),(1,-.35,-.02),(1,-.6,-.02),(-.4,-.7,.5)))
    C['Death']=keys([(0,IDLE),(.10,D1,out),(.52,D2),(.62,D2),(.98,D3,inn),(1.20,D4,inn),(1.30,D4.add(hz=.05,slean=5,look=(0,-8,0),fL=(0,0,.05,0,0)),out),(1.42,D4,inn),(2.6,D4)]); ev['Death']=[(.02,'hit'),(1.20,'land')]+([(.75,'shot','L')] if kind=='dual' else [])
    # roulade : plongeon sur le cote, passage sur l'epaule, un genou a terre, tir
    KN=ST.set(hz=-.435-rg.kn,hlean=3,slean=9,look=(0,1,0),fL=(.21,-.34,0,10,0),fR=(.13,.40,0,4,62))
    def roll(sd):
        def mi(P):
            if sd>0: return P
            q=P.set(fL=P['fR'],fR=P['fL'],off=(-P['off'][0],P['off'][1]),look=(-P['look'][0],P['look'][1],-P['look'][2]))
            for f in('yaw','hyaw','hroll','ts','sroll','tw'): q=q.set(**{f:-P[f][0]})
            return q
        RE=N((.22,-.60,.80),(-.02,-.45,.90),(-.03,-.6,.8),(0,.8,.6)); TU=N((.42,-.45,-.80),(-.30,-.75,-.45),(-.20,-.8,-.5),(0,-.5,.85)); HG=N((.45,.35,-.82),(-.42,.05,-.85),(-.35,-.05,-.9),(0,-1,.1)); SW=N((.45,.35,-.9),(.15,-.10,-1),(.1,-.2,-1),(0,-1,.3))
        cr=mi(arms(ST.set(yaw=-50,hz=-.24,hlean=24,slean=34,look=(0,8,0),fL=(.14,-.20,0,10,0),fR=(.16,.16,0,14,20)),SW,SW,ap=20,ho=(0,-.03,0)))
        of=mi(arms(ST.set(yaw=-88,hz=-.02,hlean=10,slean=8,look=(0,-24,0),fL=(.12,.16,.0,6,50),fR=(.13,-.20,.20,6,10),tum=48,tp=(0,.25),tz=.02),RE,RE,ap=-22,ho=(0,-.10,.10)))
        fl=mi(arms(ST.set(yaw=-90,hz=0,hlean=2,slean=4,look=(0,-22,0),fL=(.12,.26,.06,6,60),fR=(.14,.10,.22,6,55),tum=88,tp=(0,.80),tz=.02,ts=8),RE,RE,ap=-28,ho=(0,-.12,.14)))
        tk=dict(hz=-.24,hlean=42,slean=72,fL=(.13,-.24,.40,4,10),fR=(.12,-.20,.36,4,14),tp=(-.16,.80)); tuck=lambda tum,ts,lk=104:mi(arms(ST.set(yaw=-90,look=(0,lk,0),tum=tum,ts=ts,**tk),HG,HG,ap=66,ho=(0,.03,-.02)))
        t1=tuck(138,34,96).add(hz=.08,slean=-14,hlean=-12); t2=tuck(214,30); t3=tuck(286,14,92)
        up=mi(arms(ST.set(yaw=-50,hz=-.40,hlean=26,slean=34,look=(0,14,0),fL=(.18,-.26,.02,8,0),fR=(.14,.16,.04,6,50),tum=345,tp=(-.10,.45)),TU,TU,ap=26,ho=(0,0,-.02)))
        kn=aimed(KN).set(tum=360,tp=(0,.45)); en=IDLE.set(tum=360,tp=(0,.45)); S0=[(0,IDLE),(.13,cr,out),(.27,of,inn),(.42,fl,out),(.56,t1),(.70,t2,lambda t:t),(.83,t3,lambda t:t),(.97,up,out),(RK,kn,out)]
        RS=[]; t=RK+.06
        while t<=2.30-min(cyc,.16) and (t+min(cyc,.9)<=2.36 or not RS): RS.append(t); t+=.21 if kind=='dual' else cyc
        he=max(2.30,min(2.42,RS[-1]+(cyc if kind in('bow','sling','potion') else 0))); lk=keys(S0+[(2.32,kn),(RD,en)]); uk=keys(S0+[(he,kn),(RD,en)])
        def f(t):
            P=uk(t).set(); P.v[:NLOW]=lk(t).v[:NLOW]
            if sd in rg.lift: P=P.add(tz=float(np.interp(t,*rg.lift[sd])))
            if kind=='dual':
                for i,a in enumerate(RS): P=fire(P,t-a,side(i))
                return P
            L=[a for a in RS if a<=t]; return fire(P,t-L[-1]) if L and (t-L[-1]<=cyc or kind not in('bow','sling','potion')) else P
        return f,[(.24,'step'),(.27,'dive'),(.55,'land'),(.95,'step')]+[(round(a+at,3),'shot',side(i)) for i,a in enumerate(RS)]+([(a+.52,'grab') for a in RS] if kind=='potion' else [])
    C['Roll'],ev['Roll']=roll(1); C['RollL'],ev['RollL']=roll(-1)
    # facon James Bond
    T0=2.5*WT; X0=WV*T0; XE=-.10; T1_=T0+.36; TS=T1_+.22; world=lambda P,x:P.set(yaw=-90,pos=(x,0))
    def rebase(P,yaw,x):
        d=P['yaw'][0]-yaw; q=P.set(yaw=yaw,pos=(x,0),tw=P['tw'][0]+d,hyaw=P['hyaw'][0]+d,ay=P['ay'][0]+d,look=(P['look'][0]+d,P['look'][1],P['look'][2])); R=Rz(d); dx=Rz(-yaw)@V((P['pos'][0]-x,P['pos'][1],0))
        for s,j in(('L',1),('R',-1)): f=P['f'+s]; e=1+(rg.kx-1)*P['fs'][0]; p=R@V((f[0]*e*j,f[1],0))+dx; q=q.set(**{'f'+s:(p.x*j/e,p.y,f[2],f[3]+d*j,f[4])})
        o=R@V((P['off'][0],P['off'][1],0))+dx; return q.set(off=(o.x,o.y))
    gun1=kind in('dual','pistol'); BA=ST.set(hz=-.17,hlean=6,slean=14,hyaw=8,look=(0,2,-3),fL=(.36,.10,0,16,0),fR=(.32,-.16,0,10,0)); BA=BA.set(tw=14,aR=N((-.05,-1,-.14),(.04,-1,.10),(.06,-1,.05),(0,0,1)),aL=N((.95,.35,-.35),(.75,-.15,-.65),(.5,-.3,-.8),(0,-1,.3))) if gun1 else aimed(BA)
    SM=ST.set(hz=-.055,slean=3,tw=4,hyaw=0,sroll=-3,look=(-4,7,-5),fL=(.30,-.02,0,12,0),fR=(.26,.02,0,12,0),aL=LOW,aR=LOW)
    if gun1: SM=SM.set(aR=wrist(.02,-.335,1.215,(.8,.1,-1),(0,.03,1),(0,1,0))); E2=SM.set(aR=HIP,look=(0,-2,0))
    else:
        if kind in('rifle','heavy'): SM=SM.set(look=(-4,-4,-5),aR=wrist(.25,-.27,1.16,(.7,.5,-.8),(.22,-.02,1),(.1,-1,0)),aL=wrist(.27,.02,1.02,(1,.35,.1),(-.5,-.35,-.6),(.2,-1,.3)))
        if kind=='wand': SM=SM.set(aR=wrist(.045,-.265,1.13,(.8,.1,-1),(.02,-.62,.78),(0,.78,.62)))   # l'etoile fumante devant les levres
        E2=SM.add(look=(4,4,3)) if kind!='wand' else SM.set(look=(0,-2,0),aR=HIP)
    def bond(t):
        if t<=T0: return world(walk(t),X0-WV*t)
        s=rebase(world(walk(T0),0),0,XE)
        if t<T1_: q=(t-T0)/(T1_-T0); P=mix(s,BA,ss(0,1,q)).set(pos=(XE,0)); u=ss(0,.72,q); P=P.set(look=s['look']*(1-u)+BA['look']*u); l=math.sin(math.pi*clamp(q/.85)); r=math.sin(math.pi*clamp((q-.15)/.85)); return P.add(fL=(0,0,.05*l,0,0),fR=(0,0,.09*r,0,0),hz=-.03*l)
        P=keys([(T1_,BA),(TS+.95,BA),(TS+1.75,SM),(TS+2.75,SM),(TS+3.35,E2),(TS+4.2,E2)])(t).add(pos=(XE,0)); u=t-TS; P=fire(P,u,'R',1.25) if kind not in('bow','sling','potion') or 0<=u<=cyc else P
        if gun1: q=ss(TS+3.2,TS+3.95,t); P=P.set(gR=(-720*q,.03*math.sin(math.pi*q),0))
        return P
    C['GunBarrel']=bond; ev['GunBarrel']=[(WT/2*i+.02,'step') for i in range(1,6)]+[(T1_-.03,'step'),(TS+at,'shot','R')]+([(TS+2.0,'blow'),(TS+3.3,'spin'),(TS+3.6,'spin')] if gun1 else [(TS+2.0,'blow'),(TS+3.4,'spin')] if kind=='wand' else [(TS+.52,'grab')] if kind=='potion' else [(TS+1.6,'click')] if two or one else [])
    return k,C,ev
def retouch(fn,q):
    """reglage du rechargement (anims.py -- <id> rtune) : nul au debut et a la fin du geste"""
    rp=q.get('rp',0); env=lambda t:ss(0,(.30,.16)[rp],t)*(1-ss((2.02,2.26)[rp],2.45,t)); f=lambda t:fn(t).add(**{k:np.array(q[k])*env(t) for k in('ho','ay','slean','tw')}); f.raw=fn; f.arm=lambda t:{'.L':(q['eL']*env(t),q['pL']*env(t)),'.R':(q['eR']*env(t),q['pR']*env(t))}; return f
def ground(rg,rig,ob,mod):
    """hauteur de la culbute : a chaque image le point le plus bas du corps (sans bras ni tete) touche juste le sol"""
    if rg.lift: return
    g={v.index:v.name for v in ob.vertex_groups}; ok=np.array([sum(e.weight for e in v.groups if g[e.group].split('.')[0] in('upper_arm','forearm','hand','clavicle','weapon','head','neck'))<.3 for v in ob.data.vertices]); _,_,ts=times('Roll','revolver'); out_={}
    def low_z(fn,t,ok,q):
        for n,m in rg.solve(fn(t),k).items(): b=rig.pose.bones[n]; b.matrix_basis=rg.L[n].inverted()@m
        bpy.context.view_layer.update(); e=ob.evaluated_get(bpy.context.evaluated_depsgraph_get()); me=e.to_mesh(); a=np.empty(len(me.vertices)*3); me.vertices.foreach_get('co',a); e.to_mesh_clear(); return float(np.quantile(a.reshape(-1,3)[ok][:,2],q))
    kv=np.array([sum(e.weight for e in v.groups if g[e.group] in('thigh.R','shin.R'))>.85 and .28<v.co.z<.75 for v in ob.data.vertices])   # le genou droit descend jusqu'au sol
    for _ in range(4): k,C,_e=clips(rg,mod,'revolver'); d=low_z(C['Roll'],RK+.05,kv,.01); rg.kn=max(.07,min(.16,rg.kn+d))
    k,C,_e=clips(rg,mod,'revolver'); print('GENOU',mod.__name__,int(kv.sum()),'verts, descente',round(rg.kn,3),'reste',round(low_z(C['Roll'],RK+.05,kv,.01),3))
    for sd,c in((1,'Roll'),(-1,'RollL')):
        z=[]
        for t in ts:
            if not .24<t<1.12: z.append(0); continue
            m=-low_z(C[c],t,ok,.025); w=ss(.50,.58,t)*(1-ss(.90,1.08,t)); z.append(m*w+max(0,m)*(1-w)*(t<.6))
        q=np.pad(z,1,mode='edge'); out_[sd]=(np.array(ts),q[:-2]*.2+q[1:-1]*.6+q[2:]*.2)
    rg.lift=out_
    for b in rig.pose.bones: b.matrix_basis=Matrix()
def travel(t):   # avancee (0 a 1) et cap (0 a 1) de la roulade
    return float(np.interp(t,(0,.10,.27,.56,.83,.97,1.12),(0,0,.13,.55,.86,.965,1)))
def times(c,w):
    d,loop,fps=DUR[c]; d=d or (GUN[w][0]*2 if w=='revolver' else GUN[w][0]+(0 if WEAPONS[w]['hold'] in('bow','sling','potion') else .4)); n=max(2,round(d*fps)); return d,loop,[i*d/n for i in range(n+1)]
ref=lambda C,c,w:C['Fire'](GUN[w][0]) if c in('Fire','Shoot') and w!='revolver' else C['Idle'](0)
SPIN={'Flourish','Reload','GunBarrel'}
def load(cid):
    sys.path.insert(0,os.path.join(OUT,'chars')); mod=importlib.import_module(cid); return mod
if __name__=='__main__':
    A_=sys.argv[sys.argv.index('--')+1:]; cid=A_[0]; mod=load(cid); K=mod.K
    ONLY=[w for w in os.environ.get('ONLY','').split(',') if w]; TAG=os.environ.get('TAG',''); WLIST=ONLY or list(WEAPONS)   # ONLY=arme,arme : ne regler ou controler que celles-ci
    if 'tune' in A_:
        for w in WLIST: TUNE.get(cid,{}).pop(w,None)
    if len(A_)==1:
        bpy.ops.wm.open_mainfile(filepath=os.path.join(OUT,cid,cid+'.blend')); rig=bpy.data.objects[cid+'_rig']; rg=Rig(rig,K); rg.body(next(c for c in rig.children if c.type=='MESH' and not c.name.startswith('W_'))); ground(rg,rig,next(c for c in rig.children if c.type=='MESH' and not c.name.startswith('W_')),mod); C3=Matrix.Rotation(-math.pi/2,4,'X'); buf=[]; pos=0; low={}; up={}; evs={}; worst=0
        def pack(rows,bones,loc=()):
            global pos
            a=[]
            for n in bones:
                pr=None; q_=[]
                for B in rows:
                    q=(C3@B[n] if n=='root' else B[n]).to_quaternion().normalized()
                    if pr and pr.dot(q)<0: q.negate()
                    pr=q; q_+=[q.x,q.y,q.z,q.w]
                a.append(np.array(q_)*32767)
            for n in loc: a.append(np.array([c for B in rows for c in (C3@B[n] if n=='root' else B[n]).translation])*4096)
            a=np.round(np.concatenate(a)); assert abs(a).max()<32768; buf.append(a.astype('<i2')); o=pos; pos+=len(a); return o
        for w in WEAPONS:
            rg.bad=0; k,C,ev=clips(rg,mod,w); up[w]={}; evs[w]={c:[dict(t=round(e[0],3),k=e[1],**({'s':e[2]} if len(e)>2 else {})) for e in v] for c,v in ev.items()}
            for c,fn in C.items():
                d,loop,ts=times(c,w); P,rows=rg.bake(fn,ts,k,loop,not loop and c not in('Fire','Death','GunBarrel'),ref(C,c,w))
                if c!='Fire':
                    L=np.array([p.v[:NLOW] for p in P])
                    if c not in low: low[c]=[pack(rows,LOW_B,('root','hips')),len(ts),round(d,4),L]
                    else: assert np.allclose(low[c][3],L,atol=1e-6),(c,w)
                up[w][c]=[pack(rows,UP_B+(WP_B if c in SPIN else []),WP_B if c in SPIN else ()),len(ts),round(d,4)]
            if rg.bad>.02: print('  bras trop court',cid,w,round(rg.bad,3))
        a=np.concatenate(buf); clean=lambda n:n.replace('.',''); js=dict(low={c:v[:3] for c,v in low.items()},up=up,ev=evs,bl=[clean(n) for n in LOW_B],bu=[clean(n) for n in UP_B],bw=[clean(n) for n in WP_B],spin=sorted(SPIN),label=LABEL,loop=[c for c,v in DUR.items() if v[1]],speed=dict(Walk=WV,Run=RV),roll=dict(dist=ROLLD,knee=RK,move=[round(travel(t),4) for t in times('Roll','bow')[2]],turn=[round(float(abs(C['Roll'](t)['yaw'][0])/90),4) for t in times('Roll','bow')[2]]),gun={w:dict(cyc=g[0],at=g[1],rc=g[2]) for w,g in GUN.items()},data=base64.b64encode(a.tobytes()).decode())
        f=os.path.join(OUT,'web',cid+'.a.js'); open(f,'w').write('(window.MOVES=window.MOVES||{})["'+cid+'"]='+json.dumps(js,ensure_ascii=False)+';\n'); print('ANIM',cid,os.path.getsize(f)//1024,'Ko'); sys.exit()
    from mathutils.bvhtree import BVHTree
    bpy.ops.wm.open_mainfile(filepath=os.path.join(OUT,cid,cid+'.blend')); rig=bpy.data.objects[cid+'_rig']; rig.animation_data_clear(); sc=rig.scale.x; rg=Rig(rig,K); ob=next(c for c in rig.children if c.type=='MESH' and not c.name.startswith('W_')); rg.body(ob); ground(rg,rig,ob,mod)
    for o in list(bpy.data.objects):
        if o.name.startswith('W_'): bpy.data.objects.remove(o)
    def pose(P,k,B=None):
        for n,m in (B or rg.solve(P,k)).items(): b=rig.pose.bones[n]; b.matrix_basis=rg.L[n].inverted()@m
        bpy.context.view_layer.update()
    if A_[1] in('check','tune','rtune'):
        me=ob.data; g={v.index:v.name for v in ob.vertex_groups}; WG=[{g[e.group]:e.weight for e in v.groups} for v in me.vertices]; X_=[v.co.copy() for v in me.vertices]; tor={'chest','spine','hips'}
        def armv(i,s): v=WG[i]; t=(V((abs(X_[i].x),X_[i].y,X_[i].z))-K.SH).dot(A); return sum(v.get(n+s,0) for n in('forearm','hand','upper_arm'))>.95 and t>.13
        me.calc_loop_triangles(); T=[tuple(t.vertices) for t in me.loop_triangles]; TT=[t for t in T if all(sum(WG[i].get(n,0) for n in tor)>.95 and X_[i].z>1.10 for i in t)]; AR={s:[t for t in T if all(armv(i,s) for i in t)] for s in('.L','.R')}; res=[]
        def over(P,k):
            pose(P,k); e=ob.evaluated_get(bpy.context.evaluated_depsgraph_get()); m=e.to_mesh(); vs=[v.co.copy() for v in m.vertices]; e.to_mesh_clear(); tb=BVHTree.FromPolygons(vs,TT); return {s:len(tb.overlap(BVHTree.FromPolygons(vs,AR['.'+s]))) for s in'RL'}
        if A_[1]=='tune':
            T_={}; angs=sorted(range(-105,106,15),key=abs)
            for w in WLIST:
                T_[w]={}
                for ph in('idle','aim'):
                    k,C,_=clips(rg,mod,w); kind=k['kind']
                    if ph=='aim' and kind=='dual': continue
                    P0=C['Idle'](0) if ph=='idle' else C['Fire'](GUN[w][0]-1e-9); P0=P0.set(ro=(0,0,0),rb=0); VAR=[P0]
                    if k['two']: VAR=[P0.add(ho=(0,.045,0),ap=-6),P0] if ph=='aim' else [P0.add(ay=7,ho=(0,.01,0)),P0.add(ay=-7,ap=5),C['Walk'](0),C['Walk'](WT/2)]
                    mv='RL' if k['two'] or kind in('bow','sling') else 'R'; two=mv=='RL'; base={q:k[ph][q] for q in'RL'}; b0=k['T'] if ph=='idle' else k['aT']; key='T' if ph=='idle' else 'aT'
                    combos=[(dx,dy,dz,dT) for dx in((0,-.04,.04,-.08) if two else (0,-.04)) for dy in(0,-.04,-.08,-.12,-.16) for dz in((0,-.04,.04) if two else (0,)) for dT in((0,-10,-20,-30) if k['two'] else (0,8,16) if two else (0,))]; pen=lambda c:abs(c[0])*60+abs(c[1])*50+abs(c[2])*60+abs(c[3])*.15; combos.sort(key=pen); best={}; bc=1e9
                    for c in combos:
                        if pen(c)>=bc: break
                        d=V(c[:3]); H={q:list(base[q]) for q in'RL'}
                        for q in mv: H[q][0]=base[q][0]+d
                        k[key]=b0+c[3]; sb={'R':(1e9,None),'L':(1e9,None)}
                        O=rg.torso(P0,k[key]*P0['wT'][0])[4]; CRm=Rz(P0['tw'][0]+k[key])
                        for a in angs:
                            if all(sb[q][0]<=abs(a)*.12+pen(c)*0 for q in'RL'): break
                            for q in'RL': sh=CRm@V(((K.SH.x if q=='L' else -K.SH.x),0,0)); ax=(H[q][0]-sh).normalized(); H[q][3]=Matrix.Rotation(math.radians(a if q=='L' else -a),3,ax)@base[q][3]
                            k[ph]={q:tuple(H[q]) for q in'RL'}; rg.bad=0; n=[over(p,k) for p in VAR]; n={q:max(x[q] for x in n) for q in'RL'}; short=max(0,rg.bad)
                            for q in'RL':
                                v=n[q]+abs(a)*.12+short*2500
                                if v<sb[q][0]: sb[q]=(v,tuple(H[q][3]))
                        v=sb['R'][0]+sb['L'][0]+pen(c)
                        if v<bc: bc=v; best=dict(d=c[:3],T=c[3],mv=mv,pR=sb['R'][1],pL=sb['L'][1],cost=round(v,1))
                    T_[w][ph]=best; TUNE.setdefault(cid,{}).setdefault(w,{})[ph]=best
                if WEAPONS[w]['hold']=='bow':
                    bc=1e9; k,C,_=clips(rg,mod,w); P0=C['Idle'](0).set(rb=1)
                    for x in(-.235,-.27,-.30,-.33):
                        for y in(.07,.0,-.06):
                            for z in(.10,.16,.22,.28):
                                for p in((-1,-.1,.6),(-1,-.6,.3),(-1,.2,1)):
                                    k['q']=((x,y,z),(.25,.55,.35),(-.3,-.3,1),p); rg.bad=0; v=over(P0,k)['R']+rg.bad*2500*(rg.bad>0)+(abs(x+.235)+abs(y-.07)+abs(z-.10))*30
                                    if v<bc: bc=v; T_[w]['q']=k['q']
            json.dump(T_,open(os.path.join(OUT,cid,'tune'+TAG+'.json'),'w')); print('CHECK tune',cid,' '.join(f"{w}:{t['idle']['cost']}/{t.get('aim',{}).get('cost','-')}" for w,t in T_.items())); sys.exit()
        if A_[1]=='rtune':
            T_={}; Z0=dict(ho=(0,0,0),ay=0,slean=0,tw=0,eL=0,eR=0,pL=0,pR=0,rp=0); d,_,ts=times('Reload','bow'); I_=range(2,len(ts)-2)
            hv=lambda i,B,lo:sum(WG[i].get(n,0) for n in B)>lo
            HT=[t for t in T if all(hv(i,('head','neck'),.9) for i in t)]; HA=[t for t in T if all(hv(i,('hand.L','hand.R','forearm.L','forearm.R'),.9) for i in t)]
            for w in WLIST:
                for o in list(bpy.data.objects):
                    if o.name.startswith('W_'): bpy.data.objects.remove(o)
                obs=attach(rig,w,None); old=TUNE.get(cid,{}).get(w,{}).pop('reload',None); k,C,_=clips(rg,mod,w); fn=C['Reload']; J=rg.track([fn(t) for t in ts],k,False,True,ref(C,'Reload',w)); bad0=None; seen={}; ex0=None
                def cost(q):
                    global bad0,ex0
                    key=json.dumps(q)
                    if key in seen: return seen[key]
                    f=retouch(fn,q); rg.bad=0; n=[]
                    rows=[]
                    for i,t in enumerate(ts): e=f.arm(t); rows.append(rg.solve(f(t),k,{x:(J[i][x][0]+e[x][0],J[i][x][1]+e[x][1]) for x in e}))
                    rg.calm(rows,False,math.radians(960)*(ts[1]-ts[0]))
                    ex=np.zeros(3)
                    for i in I_:
                        pose(None,k,rows[i]); n.append(raw_over())
                        if i%2==0: ex=np.maximum(ex,extra())
                    if ex0 is None: ex0=ex
                    ex=float(np.maximum(0,ex-ex0).sum())
                    if bad0 is None: bad0=max(rg.bad,.02)
                    n=np.array(n).sum(1); h=q['ho']; pen=30*(abs(h[0])+abs(h[1])+abs(h[2]))+.06*abs(q['ay'])+.12*abs(q['slean'])+.08*abs(q['tw'])+.03*(abs(q['eL'])+abs(q['eR']))+35*(q['pL']+q['pR'])
                    seen[key]=(float(n.max()+n.mean()+pen+ex*1.0+max(0,rg.bad-bad0)*1500),int(n.max()+ex)); return seen[key]
                def extra():   # mains/tete, arme/tete, arme/buste
                    dg=bpy.context.evaluated_depsgraph_get(); e=ob.evaluated_get(dg); m=e.to_mesh(); vs=[e.matrix_world@v.co for v in m.vertices]; e.to_mesh_clear(); tb=BVHTree.FromPolygons(vs,HT); tt=BVHTree.FromPolygons(vs,TT); x=[len(tb.overlap(BVHTree.FromPolygons(vs,HA))),0,0]
                    for o in obs: q_=o.evaluated_get(dg); me_=q_.to_mesh(); me_.calc_loop_triangles(); wb=BVHTree.FromPolygons([q_.matrix_world@v.co for v in me_.vertices],[tuple(t.vertices) for t in me_.loop_triangles]); q_.to_mesh_clear(); x[1]+=len(tb.overlap(wb)); x[2]+=len(tt.overlap(wb))
                    return np.array(x)
                def raw_over():
                    e=ob.evaluated_get(bpy.context.evaluated_depsgraph_get()); m=e.to_mesh(); vs=[v.co.copy() for v in m.vertices]; e.to_mesh_clear(); tb=BVHTree.FromPolygons(vs,TT); return [len(tb.overlap(BVHTree.FromPolygons(vs,AR[x]))) for x in AR]
                q=dict(Z0); c0=cost(q)
                if old: old={**Z0,**old}; old['ho']=tuple(old['ho'])
                if c0[1]<=1 or (old and cost(old)[1]<=2): T_.update({w:old} if old and c0[1]>1 else {}); continue
                best=c0; G=[('eL',(-60,-40,-20,20,40,60)),('eR',(-60,-40,-20,20,40,60)),('ho1',(-.10,-.05,.04)),('ho0',(-.08,-.04,.04,.08)),('ho2',(-.08,-.04,.04,.08)),('ay',(-16,-8,8,16)),('tw',(-16,-8,8,16)),('pL',(.03,.06,.10)),('pR',(.03,.06,.10)),('slean',(-8,-4,4)),('rp',(1,))]
                S0=[z for z in(old,{**Z0,'rp':1,'eL':40,'ho':(.06,-.05,.06)},{**Z0,'rp':1,'ho':(0,-.10,-.06),'eL':-20},{**Z0,'rp':1,'ho':(.04,-.05,.12),'ay':12,'tw':-10,'eL':30},{**Z0,'rp':1,'pL':.05,'pR':.05,'eL':30,'eR':30}) if z]; z=min(S0,key=lambda z:cost(z)[0])
                if cost(z)[0]<best[0]: q=z; best=cost(z)
                for rnd in range(3):
                    b0=best[0]
                    for name,vals in G:
                        base=q
                        for v in(0,)+tuple(vals)+((base[name]-10,base[name]+10) if name in('eL','eR') else ()):
                            z=dict(base)
                            if name[:2]=='ho': h=list(base['ho']); h[int(name[2])]=v; z['ho']=tuple(h)
                            else: z[name]=v
                            c=cost(z)
                            if c[0]<best[0]-.05: best=c; q=z
                        if best[1]==0 and rnd: break
                    if best[0]>b0-.3: break
                T_[w]=q; print('CHECK rtune',cid,w,c0[1],'->',best[1],{a:b for a,b in q.items() if b!=Z0[a]},flush=True)
            json.dump(T_,open(os.path.join(OUT,cid,'rtune'+TAG+'.json'),'w')); sys.exit()
        cl=A_[2:] or ['Idle','Walk','Run','Jump','Fire','Reload','Dance','Hit']
        for w in WLIST:
            k,C,_=clips(rg,mod,w)
            for c in cl:
                d,loop,ts=times(c,w); _,rows=rg.bake(C[c],ts,k,loop,not loop and c not in('Fire','Death','GunBarrel'),ref(C,c,w))
                for i in sorted({int(x) for x in np.linspace(0,len(ts)-1,1 if c=='Idle' else 9)}):
                    t=ts[i]; pose(None,k,rows[i]); ev_=ob.evaluated_get(bpy.context.evaluated_depsgraph_get()); m=ev_.to_mesh(); vs=[v.co.copy() for v in m.vertices]; ev_.to_mesh_clear(); tb=BVHTree.FromPolygons(vs,TT)
                    for s in AR: n=len(tb.overlap(BVHTree.FromPolygons(vs,AR[s]))); res.append((n,cid,w,c,round(float(t),2),s))
        by={}
        for n,_,w,c,t,s in res: q=by.setdefault((w,c,s),[0,0]); 
        for r in res:
            q=by[(r[2],r[3],r[5])]
            if r[0]>q[0]: q[0],q[1]=r[0],r[4]
        top=sorted(((v[0],k_,v[1]) for k_,v in by.items()),reverse=True); print('CHECK',cid,'|',' ; '.join(f'{n} {"/".join(k_)}@{t}' for n,k_,t in top[:9] if n>0),'| Idle:',' '.join(f'{w}{s}={v[0]}' for (w,c,s),v in by.items() if c=='Idle' and v[0]))
    if A_[1]=='sheet':
        P_=[]
        for w in A_[2].split(','):
            k,C,_=clips(rg,mod,w); obs=attach(rig,w,None)
            for c in A_[3:]:
                c,_,sub=c.partition('@'); d,loop,_=times(c,w); n=int(sub or 6)
                ts=times(c,w)[2]; _,rows=rg.bake(C[c],ts,k,loop,not loop and c not in('Fire','Death','GunBarrel'),ref(C,c,w))
                for i in range(n):
                    fa,fb=(float(x) for x in os.environ.get('SPAN','0,1').split(',')); pose(None,k,rows[round((len(ts)-1)*(fa+(fb-fa)*i/(n if loop else n-1)))]); h=rig.pose.bones['hips'].matrix.translation*sc; p=os.path.join(bpy.app.tempdir,f'{w}{c}{i}.png'); ca=math.radians(float(os.environ.get('CAMA','29'))); shot(p,(h.x+5*sc*math.sin(ca),-5*sc*math.cos(ca),float(os.environ.get('CAMZ','1.4'))*sc),(h.x,-.1,float(os.environ.get('AIMZ','1.0'))*sc),float(os.environ.get('LENS','58')),(230,290)); P_.append(p)
            for o in obs: bpy.data.objects.remove(o)
        sheet(P_,os.path.join(OUT,'renders','a_'+cid+os.environ.get('TAG','')+'.png'))
