"""Gags des adversaires : une reaction par zone touchee, et une chute differente quand la balle est mortelle.
gags(rg,mod) renvoie {nom:(fonction du temps, duree, boucle, cadence)}. Meme systeme de poses que anims.py.
tum > 0 bascule vers l'avant, < 0 vers l'arriere ; f=(cote, avant negatif, hauteur, cap, pointe vers le bas)."""
from anims import *
SIDED=('HitFoot','HitLeg','HitArm')
def mirror(fn):
    def f(t):
        P=fn(t); q=P.set(fL=P['fR'],fR=P['fL'],aL=P['aR'],aR=P['aL'],gL=P['gR'],gR=P['gL'],off=(-P['off'][0],P['off'][1]),pos=(-P['pos'][0],P['pos'][1]),look=(-P['look'][0],P['look'][1],-P['look'][2]))
        for k in('yaw','hyaw','hroll','ts','sroll','tw'): q=q.set(**{k:-P[k][0]})
        return q
    return f
def spin(a,wide=.35):   # bras tendu qui tourne autour de l'epaule
    a=math.radians(a); d=(wide,-math.sin(a),-math.cos(a)); return N(d,d,d,(0,math.cos(a),-math.sin(a)))
def gags(rg,mod):
    k,C,_=clips(rg,mod,'revolver'); IDLE=C['Idle'](0); sin,cos,pi=math.sin,math.cos,math.pi
    ST=Pose().set(hz=-.055,hlean=2,slean=8,look=(0,-1,0),fL=(.24,-.08,0,8,0),fR=(.24,.08,0,14,0),fs=1,aL=LOW,aR=LOW)
    A=lambda P,L,R=None,**h:P.set(aL=L,aR=R or L,wR=0,wL=0,wT=0,**h)
    wr=rg.wrist
    UPS=N((.55,-.25,.8),(.25,-.1,1),(.1,-.1,1),(0,1,0)); STAR=N((1,-.05,.10),(1,-.1,.12),(1,-.1,.1),(0,0,1)); SIDE=N((.12,0,-1),(.05,-.06,-1),(.02,-.1,-1),(0,-1,.1)); LIMP=N((.25,-.1,-1),(.10,-.25,-1),(.05,-.1,-1),(0,-1,.2))
    G={}
    # --- en jeu -------------------------------------------------------
    def aim(t): x=sin(2*pi*t/2.4); return A(C['Idle'](t).set(slean=6,look=(0,1,0)),AIM).add(hz=-.03,slean=.8*x)
    G['Aim']=(aim,2.4,1,8)
    def runaim(t): P=C['Run'](t); return A(P.set(slean=9,hlean=7,tw=P['tw'][0]*.15,look=(0,1,0)),AIM)
    G['RunAim']=(runaim,RT,1,30)
    def air(t):   # il pedale dans le vide
        p=2*pi*t/.4; return A(ST.set(hz=.02,slean=4,look=(0,12,0),fL=(.12,-.30*cos(p),.12+.10*sin(p),4,20),fR=(.12,.30*cos(p),.12-.10*sin(p),4,20)),spin(150+40*sin(p),.8),spin(150-40*sin(p),.8))
    G['Air']=(air,.4,1,20)
    # --- pied droit : cloche-pied, le pied dans les mains, en tournant sur lui-meme
    HOLD_=wr(.03,-.40,.90,(.9,.2,-.3),(-.35,-.55,-.7),(0,-1,.4)); JOLT=A(ST.set(hz=.02,hlean=-6,slean=-14,look=(0,-26,0),fL=(.14,0,0,5,20),fR=(.16,-.22,.30,5,-10)),UPS)
    HP=A(ST.set(hz=-.06,hlean=18,slean=34,look=(0,-14,0),off=(.07,.05),fL=(.06,.0,0,4,0),fR=(.05,-.36,.50,-14,-28)),HOLD_)
    def hops(P,t,t0,per,n,h=.13):
        if not t0<t<t0+per*n: return P
        a=(t-t0)/per; b=abs(sin(pi*a)); i=int(a); return P.add(hz=h*b,fL=(0,0,h*1.15*b,0,26*b),fR=(0,0,h*b,0,0),look=(0,-8*b,(9 if i%2 else -9)*b),sroll=(4 if i%2 else -4)*b)
    def foot(t):
        P=keys([(0,IDLE),(.10,JOLT,out),(.30,HP),(1.55,HP),(1.72,HP.set(fR=(.2,-.1,.12,8,0),look=(-6,18,0))),(2.0,IDLE)])(t); return hops(P,t,.30,.25,5).add(yaw=360*ss(.30,1.5,t))
    G['HitFoot']=(foot,2.0,0,30)
    # --- jambe droite : il patine comme sur du verglas, grand ecart, puis se rattrape
    def leg_(t):
        u=ss(.06,.2,t)*(1-ss(1.05,1.18,t)); p=2*pi*4.6*max(0,t-.06); s_,c_=sin(p),cos(p)
        sk=A(ST.set(hz=-.13+.03*sin(2*p),off=(.03*s_,.06),hlean=-12,slean=-10+8*s_,sroll=6*c_,tw=14*c_,look=(8*s_,14,6*c_),fL=(.15,-.44*s_,.05+.12*max(0,c_),6,18*c_),fR=(.15,.44*s_,.05+.12*max(0,-c_),6,-18*c_)),spin(180+p*57.3,.5),spin(p*57.3,.5))
        SP=A(ST.set(hz=-.50,hlean=4,slean=16,look=(0,-6,0),fL=(.10,-.66,0,4,-22),fR=(.10,.60,0,4,48)),STAR); W=A(ST.set(hz=-.03,slean=-12,hlean=-4,look=(0,-12,8),fL=(.10,-.03,0,4,0),fR=(.10,.03,0,4,0)),STAR)
        P=keys([(0,IDLE),(1.05,IDLE),(1.22,SP,out),(1.42,SP.add(hz=-.03,look=(0,10,0))),(1.60,W,out),(1.76,W.set(slean=14,look=(0,10,-6))),(2.05,IDLE)])(t); return mix(P,sk,u)
    G['HitLeg']=(leg_,2.05,0,30)
    # --- bras droit : il tourne comme une helice, l'autre main finit par l'attraper
    def arm(t):
        turn=1440*(1-(1-clamp((t-.04)/1.0))**1.7); S_=spin(20+turn,.45); w=ss(0,.08,t)*(1-ss(1.04,1.14,t)); f_=sin(math.radians(turn))
        LK=A(ST.set(slean=2,sroll=7,tw=-6,look=(-46,-6,-8),fL=(.27,.05,0,10,0),fR=(.25,-.05,0,10,0)),N((.45,.1,-1),(.3,-.7,-.4),(.2,-1,0),(0,0,1)),LIMP)
        GR=LK.set(aL=wr(-.17,-.24,1.18,(.5,-.2,-1),(-1,-.2,-.1),(0,-.3,1)),aR=N((.25,-.10,-1),(.0,-.75,-.7),(0,-.8,-.6),(0,-.6,.8)),look=(-30,20,-6),slean=12)
        SH=LK.set(aR=LIMP,aL=LOW,look=(-22,14,6),sroll=-6,slean=9); x=sin(2*pi*(t-1.4)/.13)*(ss(1.40,1.46,t)-ss(1.72,1.80,t))
        P=keys([(0,IDLE),(.12,LK,out),(1.02,LK),(1.12,GR,out),(1.36,GR),(1.46,SH),(1.72,SH),(2.05,IDLE)])(t); aR=nlrow(P['aR'],S_,w); return P.set(aR=aR if abs(x)<1e-6 else nlrow(aR,spin(24*x,.3),.8)).add(sroll=5*f_*w+3*x,hz=.012*f_*w,look=(5*f_*w,8*f_*w,4*x))
    G['HitArm']=(arm,2.05,0,30)
    # --- torse : plie en deux et souleve, puis il cherche le trou sur son ventre
    REACH=N((.12,-1,-.10),(.05,-1,-.2),(.03,-1,-.3),(0,0,1)); BY=lambda s:wr(.05,-.235,1.13+.09*s,(.9,-.2,-.8),(-.75,-.35,.1),(0,-.9,.3))
    FO=A(ST.set(off=(0,.36),hz=.12,hlean=34,slean=76,look=(0,-20,0),fL=(.15,-.30,.32,4,-30),fR=(.15,-.22,.26,4,-30)),REACH); LA=FO.set(off=(0,.10),hz=-.22,slean=50,hlean=20,fL=(.24,.04,0,10,0),fR=(.24,.14,0,14,0),look=(0,-20,0))
    def torso(t):
        PT=lambda s:A(ST.set(hz=-.07,slean=17,look=(7*s,36,0),sroll=2*s),BY(s),BY(-s)); SHR=A(ST.set(hz=-.03,slean=-3,look=(0,-6,9)),N((.55,-.1,-.8),(.75,-.55,.35),(.8,-.5,.3),(0,.2,1)))
        return keys([(0,IDLE),(.10,FO,out),(.22,FO.add(hz=.05,fL=(0,0,.05,0,0),fR=(0,0,.05,0,0)),out),(.38,LA,inn),(.58,LA.add(hz=.03)),(.78,PT(1)),(.90,PT(-1)),(1.02,PT(1)),(1.14,PT(-1)),(1.26,PT(1)),(1.48,SHR,out),(1.70,SHR.set(look=(0,-4,-7))),(2.0,IDLE)])(t)
    G['HitTorso']=(torso,2.0,0,30)
    # --- tete : elle fait deux tours complets, puis vertige
    def dizzy(t,g=1.0): p=2*pi*t/.62; s_,c_=sin(p),cos(p); return A(ST.set(hz=-.12-.02*sin(2*p),off=(.10*g*s_,.07*g*c_),hroll=6*g*s_,hlean=4,slean=9+9*g*c_,sroll=-11*g*s_,tw=8*g*c_,look=(14*g*c_,8+10*g*s_,18*g*c_),fL=(.27+.05*c_,-.10,.05*max(0,s_),14,0),fR=(.27-.05*c_,.10,.05*max(0,-s_),18,0)),LIMP).add(aL=[0,-.22*s_,0,0,-.3*s_,0]+[0]*6,aR=[0,.22*s_,0,0,.3*s_,0]+[0]*6)
    def head(t):
        J=A(ST.set(hz=.0,slean=-9,hlean=-3,look=(0,-14,0),fL=(.17,-.03,0,5,14),fR=(.17,.03,0,5,14)),STAR); P=keys([(0,IDLE),(.08,J,out),(.72,J.set(slean=-2))])(t); u=ss(.70,.88,t)*(1-ss(1.95,2.2,t)); P=mix(P if t<1.2 else IDLE,dizzy(t-.7),u) if t>.7 else P
        return P.add(look=(1080*(1-(1-clamp((t-.04)/.80))**2),0,0))
    G['HitHead']=(head,2.2,0,30)
    # --- chutes : la derniere pose est tenue ---------------------------
    B0=dict(tp=(.08,0))
    PL=A(ST.set(hz=.005,hlean=0,slean=0,look=(0,0,0),fL=(.09,0,0,8,0),fR=(.09,0,0,8,0),**B0),SIDE)   # raide comme une planche
    def dhead(t): 
        P=keys([(0,IDLE.set(**B0)),(.10,PL.add(look=(0,-22,0)),out),(.24,PL,out),(.42,PL.set(tum=5)),(.60,PL.set(tum=-5)),(.72,PL.set(tum=-7)),(1.14,PL.set(tum=-90),inn),(1.24,PL.set(tum=-82),out),(1.34,PL.set(tum=-90),inn),(2.3,PL.set(tum=-90))])(t)
        q=ss(1.5,1.55,t)*(1-ss(1.9,1.95,t)); return P.add(look=(720*out(clamp((t-.02)/.5)),0,0),fL=(0,0,0,0,26*q*sin(t*42)),fR=(0,0,0,0,-26*q*sin(t*42)))
    G['DieHead']=(dhead,2.3,0,30)
    TK=ST.set(tp=(0,.95),hlean=8,slean=24,look=(0,10,0)); FLAT=A(ST.set(tp=(0,.95),hz=0,hlean=0,slean=-4,look=(0,-26,0),fL=(.22,.02,0,20,64),fR=(.24,.02,0,24,64)),N((1,-.1,.5),(.7,-.1,1),(.5,-.1,1),(0,-1,0)))
    def dtorso(t):   # salto arriere, puis a plat ventre
        P=keys([(0,IDLE.set(tp=(0,.95))),(.10,A(TK.set(off=(0,.16),slean=52,look=(0,-20,0),hz=-.05),REACH),out),(.34,A(TK.set(fL=(.13,-.26,.42,4,10),fR=(.13,-.22,.40,4,10),hlean=20,slean=40),HIP)),(.72,FLAT.set(slean=8)),(.95,FLAT.set(fL=(.24,.10,.0,20,64),fR=(.26,.06,.0,24,64)),inn),(1.06,FLAT.add(slean=-10,look=(0,-14,0),fL=(0,.12,.22,0,0),fR=(0,.12,.20,0,0)),out),(1.20,FLAT),(2.3,FLAT.set(look=(24,-6,0)))])(t)
        u=clamp((t-.10)/.80); return P.set(tum=-270*u**.9,tz=4*.72*u*(1-u),pos=(0,1.15*u))
    G['DieTorso']=(dtorso,2.3,0,30)
    def darm(t):   # toupie, vertige, puis etoile sur le dos
        TP=A(ST.set(hz=.03,hlean=0,slean=0,look=(0,-8,0),fL=(.05,-.05,0,0,34),fR=(.05,.05,0,0,34),**B0),STAR); BK=TP.set(hz=0,look=(0,-6,0),fL=(.24,0,0,24,0),fR=(.24,0,0,24,0))
        P=keys([(0,IDLE.set(**B0)),(.14,TP,out),(1.02,TP),(1.18,BK.set(tum=-4,sroll=9)),(1.34,BK.set(tum=3,sroll=-9)),(1.46,BK.set(tum=-6)),(1.84,BK.set(tum=-90),inn),(1.94,BK.set(tum=-83),out),(2.04,BK.set(tum=-90),inn),(2.4,BK.set(tum=-90,look=(18,0,0)))])(t); return P.add(yaw=-1800*(1-(1-clamp((t-.03)/1.15))**1.8))
    G['DieArm']=(darm,2.4,0,30)
    def dleg(t):   # les deux jambes partent devant : sur les fesses, puis il s'allonge
        FY=A(ST.set(hz=-.10,off=(0,.12),hlean=-34,slean=-26,look=(0,14,0),fL=(.14,-.72,.50,8,-50),fR=(.14,-.66,.62,8,-50)),UPS); SI=A(ST.set(hz=-.80,off=(0,.12),hlean=-14,slean=4,look=(0,-4,0),fL=(.20,-.72,.0,14,-66),fR=(.20,-.70,.0,18,-66)),N((.45,.35,-.8),(.35,.0,-1),(.4,-.5,-.5),(0,-.5,1)))
        LY=SI.set(hz=-.83,hlean=-88,slean=-86,look=(0,-66,0),aL=N((1,.35,-.10),(1,.7,-.02),(.8,.8,-.02),(.6,-.6,.4)),aR=N((1,.25,-.10),(1,.6,-.02),(.8,.7,-.02),(.6,-.6,.4))); u=ss(.62,.72,t)*(1-ss(1.25,1.4,t)); s_=sin(2*pi*(t-.6)/.36)
        return keys([(0,IDLE),(.20,FY,out),(.44,SI,inn),(.53,SI.add(hz=.09,fL=(0,0,.12,0,0),fR=(0,0,.10,0,0)),out),(.62,SI,inn),(1.35,SI),(1.72,LY,inn),(1.80,LY.add(slean=6,look=(0,-6,0)),out),(1.90,LY,inn),(2.4,LY)])(t).add(look=(9*s_*u,0,13*s_*u),sroll=7*s_*u)
    G['DieLeg']=(dleg,2.4,0,30)
    def dfoot(t):   # cloche-pied, puis tombe vers l'avant sans lacher son pied
        T0=dict(tp=(-.12,0)); Q=HP.set(**T0); E_=A(FLAT.set(slean=0,look=(0,-22,0),tum=90,hlean=0,fL=(.10,.0,0,6,62),fR=(.12,.24,.36,6,60),**T0),N((.9,-.15,.6),(.5,-.2,1),(.4,-.2,1),(0,-1,0))); D_=E_.set(fR=(.14,.02,0,10,62))
        P=keys([(0,IDLE.set(**T0)),(.10,JOLT.set(**T0),out),(.28,Q),(.84,Q),(.98,Q.set(tum=-9,look=(0,-30,0))),(1.14,Q.set(tum=12)),(1.50,E_,inn),(1.58,E_.set(tum=85),out),(1.66,E_,inn),(1.95,E_.add(fR=(0,.04,.06,0,0))),(2.12,D_,inn),(2.4,D_)])(t); return hops(P,t,.28,.28,2,.15)
    G['DieFoot']=(dfoot,2.4,0,30)
    return k,C,G
def nlrow(a,b,w): return [c for i in range(0,12,3) for c in nl(a[i:i+3],b[i:i+3],w)]
