"""Gags des adversaires : une reaction par zone touchee, et une chute differente quand la balle est mortelle.
gags(rg,mod) renvoie {nom:(fonction du temps, duree, boucle, cadence)}. Meme systeme de poses que anims.py.
tum > 0 bascule vers l'avant, < 0 vers l'arriere ; f=(cote, avant negatif, hauteur, cap, pointe vers le bas)."""
from anims import *
BOWED=('Aim','RunAim','Crouch','Low','Sneak','Slide')
is_bow=lambda c:c.endswith(('Bow','Pull')); is_sling=lambda c:c.endswith(('Sling','Haul')); is_rifle=lambda c:c.endswith('Rifle')   # « Pull » et « Haul » : le bras droit, tendu a fond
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
    G['Aim']=(aim,2.4,1,8); RDY=aim(0)   # les reactions partent de la visee et y reviennent
    def runaim(t): P=C['Run'](t); return A(P.set(slean=9,hlean=7,tw=P['tw'][0]*.15,look=(0,1,0)),AIM)
    G['RunAim']=(runaim,RT,1,30)
    def air(t):   # il pedale dans le vide
        p=2*pi*t/.4; return A(ST.set(hz=.02,slean=4,look=(0,12,0),fL=(.12,-.30*cos(p),.12+.10*sin(p),4,20),fR=(.12,.30*cos(p),.12-.10*sin(p),4,20)),spin(150+40*sin(p),.8),spin(150-40*sin(p),.8))
    G['Air']=(air,.4,1,20)
    # --- a couvert : par-dessus une caisse, puis accroupi derriere, les revolvers contre soi
    def crouch(t): x=sin(2*pi*t/2.4); return aim(0).set(hz=-.30,hlean=8,slean=14,look=(0,-4,0),fL=(.22,-.24,0,8,0),fR=(.20,.20,0,18,22)).add(slean=.8*x)
    G['Crouch']=(crouch,2.4,1,8)
    TUCK=N((.42,-.45,-.9),(-.05,-.55,1),(.05,-.15,1),(0,1,0))
    def duck(t): x=sin(2*pi*t/2.4); return A(ST.set(hz=-.60,hlean=10,slean=20,off=(0,.10),look=(0,-10,0),fL=(.22,-.22,0,10,0),fR=(.18,.28,0,18,50)),TUCK).add(slean=1.2*x,look=(5*x,0,0))
    G['Duck']=(duck,2.4,1,8)
    # --- tout en bas, assis sur ses talons derriere une caisse basse : la tete a la hauteur de POSTURE.tuck (sim/cover.ts)
    BALL=N((.55,-.30,-.8),(-.10,-.75,.60),(.05,-.15,1),(0,1,0))
    def tuck(t): x=sin(2*pi*t/2.4); return A(ST.set(hz=-.80,hlean=44,slean=78,off=(0,.30),look=(0,-40,0),fL=(.20,-.22,0,14,0),fR=(.17,.12,0,18,46)),BALL).add(slean=1.0*x,look=(6*x,0,0))
    G['Tuck']=(tuck,2.4,1,8)
    # --- accroupi a decouvert : la tete a la hauteur des zones touchees (sim/zones.ts), immobile puis en marche (2,8 m/s)
    LOWP=aim(0).set(hz=-.61,hlean=6,slean=17,look=(0,-2,0),off=(0,.05),fL=(.20,-.24,0,10,0),fR=(.17,.26,0,14,52))
    def low(t): return LOWP.add(slean=.8*sin(2*pi*t/2.4))
    G['Low']=(low,2.4,1,8)
    SN,SF,SL=.44,.55,.34   # duree du cycle, part au sol, demi-pas
    def sneak(t):
        def foot_(p,x):
            p%=1
            if p<SF: u=p/SF; return (x,-SL+2*SL*u,0,8,42*ss(.55,1,u))
            u=(p-SF)/(1-SF); return (x,SL-2*SL*smooth(u),.13*sin(pi*u),8,42*(1-ss(0,.7,u)))
        p=t/SN; return LOWP.set(hz=-.60+.025*cos(4*pi*(p-.05)),fL=foot_(p,.17),fR=foot_(p+.5,.17),sroll=2.5*sin(2*pi*p))
    G['Sneak']=(sneak,SN,1,30)
    # --- glissade : assis, une jambe tendue devant, l'autre repliee, les revolvers toujours pointes
    def slide(t): x=sin(2*pi*t/.4); return aim(0).set(hz=-.80,hlean=-22,slean=-12,look=(0,2,0),off=(0,-.10),fL=(.12,-.92,.03,4,-52),fR=(.24,-.56,0,20,-8)).add(slean=1.2*x,look=(0,1.5*x,0),fL=(0,0,.015*x,0,0))
    G['Slide']=(slide,.4,1,20)
    # --- roulade de cote, en 0,75 s : celle d'anims.py acceleree jusqu'au genou a terre (R : vers sa droite)
    ROLL_=.75; quick=lambda fn:lambda t:keys([(0,RDY),(.08,fn(.08*RK/ROLL_))])(t) if t<.08 else fn(min(t,ROLL_)*RK/ROLL_)
    G['RollR']=(quick(C['Roll']),ROLL_,0,30); G['RollL']=(quick(C['RollL']),ROLL_,0,30)
    # --- chevaucher une rambarde ou l'appui d'une fenetre (sim/vault.ts) : la racine monte sur l'obstacle, une main dessus, les jambes passent de cote
    PLANT=wr(.30,-.10,.10,(.9,.3,.2),(.1,-.4,-1),(0,-1,.1)); GUN_=wr(-.24,-.36,1.02,(-.9,.1,-.4),(.1,-1,.25),(0,.2,1))
    V0=A(ST.set(hz=-.16,hlean=12,slean=26,look=(0,4,0),fL=(.12,-.20,0,6,0),fR=(.12,.26,.04,8,40)),PLANT,GUN_)
    V1=A(ST.set(hz=-.70,hlean=6,slean=40,sroll=10,off=(.04,.06),look=(0,-6,-6),fL=(.04,-.42,.16,4,-6),fR=(.34,-.02,.24,26,30)),PLANT,GUN_)
    V2=V1.set(hlean=-6,slean=34,off=(.02,-.02),fL=(.10,-.72,.02,4,-14),fR=(.22,-.50,.20,14,4))
    V3=A(ST.set(hz=-.22,hlean=8,slean=16,look=(0,-2,0),fL=(.12,-.24,0,6,0),fR=(.14,.18,.03,10,30)),wr(.24,-.34,1.05,(.9,.1,-.4),(0,-1,.2),(0,.2,1)),GUN_)
    G['Vault']=(keys([(0,RDY),(.12,V0,out),(.24,V1),(.42,V2),(.52,V3,out),(.6,RDY)]),.6,0,30)
    # --- un seul revolver : tenu a deux mains, devant soi. Seul le haut du corps change (game.py)
    ONER,ONEL=wr(.015,-.47,1.33,(.6,.1,-1),(-.02,-1,0),(0,0,1)),wr(.045,-.45,1.29,(.8,.1,-1),(-.45,-1,.1),(.3,0,1))
    one=lambda fn:lambda t:fn(t).set(aR=ONER,aL=ONEL)
    for c in('Aim','RunAim','Crouch','Low','Sneak','Slide'): fn_,d_,l_,f_=G[c]; G[c+'One']=(one(fn_),d_,l_,f_)
    # --- l'arc : corde au repos, puis tendue. « Bow » : le haut du corps ; « Pull » : le seul bras droit, tendu a fond (game.py)
    kb,CB,_=clips(rg,mod,'bow'); SLACK=.16; bow=lambda fn,ro=0,rb=0:lambda t:fn(t).set(wR=1,wL=1,wT=1,am=1,ro=(0,-ro,0),rb=rb)
    for c in BOWED: fn_,d_,l_,f_=G[c]; G[c+'Bow']=(bow(fn_,SLACK),d_,l_,f_); G[c+'Pull']=(bow(fn_),0,0,8)
    B_=bow(aim,SLACK)(0); G['ReloadBow']=(keys([(0,bow(aim)(0).add(slean=-2)),(.22,B_.set(rb=1).add(look=(-6,3,0))),(.40,B_.add(ro=(-.02,.03,0))),(.5,B_)]),.5,0,20)   # il encoche la fleche suivante
    # --- le lance-pierre : pareil, l'elastique plus court, et un rechargement deux fois plus vif
    ks,_,_=clips(rg,mod,'slingshot')
    for c in BOWED: fn_,d_,l_,f_=G[c]; G[c+'Sling']=(bow(fn_,SLACK),d_,l_,f_); G[c+'Haul']=(bow(fn_),0,0,8)
    G['ReloadSling']=(keys([(0,bow(aim)(0).add(slean=-2)),(.11,B_.set(rb=1).add(look=(-6,3,0))),(.20,B_.add(ro=(-.02,.03,0))),(.25,B_)]),.25,0,20)
    # --- arme longue, tenue a deux mains contre l'epaule (d'une seule si le ventre gene) ; rechargement d'une seconde
    kr,_,_=clips(rg,mod,'kalash'); HR=dict(wR=1,wL=1,wT=1,am=1) if kr['two'] else dict(wR=1,wL=0,wT=1,am=1,aL=LOW); rif=lambda fn:lambda t:fn(t).set(**HR)
    for c in BOWED: fn_,d_,l_,f_=G[c]; G[c+'Rifle']=(rif(fn_),d_,l_,f_)
    R_=rif(aim)(0); RL_=R_.add(ho=(.02,.05,-.07),ap=16,look=(4,9,0),slean=3); G['ReloadRifle']=(keys([(0,R_),(.18,RL_),(.40,RL_.add(ho=(0,0,-.03),ap=5)),(.56,RL_),(.72,RL_.add(ho=(0,-.02,.03),ap=-6)),(1.0,R_)]),1.0,0,20)
    # --- corps a corps et armes a lancer : le bras droit arme, la main gauche en garde ; un grand coup de haut en bas
    MR,ML=wr(-.25,-.34,1.36,(-.9,.3,-.6),(.05,-1,.30),(-.10,.30,1)),wr(.17,-.36,1.24,(.8,.2,-.8),(-.55,-.8,.35),(.2,.2,1)); mel=lambda fn:lambda t:fn(t).set(aR=MR,aL=ML)
    for c in BOWED: fn_,d_,l_,f_=G[c]; G[c+'Melee']=(mel(fn_),d_,l_,f_)
    M_=mel(aim)(0); W1,W2,W3=wr(-.33,-.06,1.62,(-1,.3,-.1),(.05,-.75,.7),(.05,.8,.65)),wr(.02,-.52,1.26,(-.8,.2,-.7),(.10,-.35,-1),(.25,-1,.35)),wr(.20,-.38,.98,(-.7,.1,-.7),(.25,.2,-1),(.8,-.8,-.2))
    G['Swing']=(keys([(0,M_),(.08,M_.set(aR=W1).add(tw=-16,slean=-5),out),(.17,M_.set(aR=W2).add(tw=14,slean=8),inn),(.26,M_.set(aR=W3).add(tw=24,slean=10),out),(.42,M_)]),.42,0,30)
    # --- pied droit : cloche-pied, le pied dans les mains, en tournant sur lui-meme
    HOLD_=wr(.03,-.40,.90,(.9,.2,-.3),(-.35,-.55,-.7),(0,-1,.4)); JOLT=A(ST.set(hz=.02,hlean=-6,slean=-14,look=(0,-26,0),fL=(.14,0,0,5,20),fR=(.16,-.22,.30,5,-10)),UPS)
    HP=A(ST.set(hz=-.06,hlean=18,slean=34,look=(0,-14,0),off=(.07,.05),fL=(.06,.0,0,4,0),fR=(.05,-.36,.50,-14,-28)),HOLD_)
    def hops(P,t,t0,per,n,h=.13):
        if not t0<t<t0+per*n: return P
        a=(t-t0)/per; b=abs(sin(pi*a)); i=int(a); return P.add(hz=h*b,fL=(0,0,h*1.15*b,0,26*b),fR=(0,0,h*b,0,0),look=(0,-8*b,(9 if i%2 else -9)*b),sroll=(4 if i%2 else -4)*b)
    def foot(t):
        P=keys([(0,RDY),(.08,JOLT,out),(.22,HP),(1.06,HP),(1.18,HP.set(fR=(.2,-.1,.12,8,0),look=(-6,18,0))),(1.4,RDY)])(t); return hops(P,t,.22,.21,4).add(yaw=360*ss(.22,1.04,t))
    G['HitFoot']=(foot,1.4,0,30)
    # --- jambe droite : un petit saut sur l'autre jambe
    def leg_(t):
        U=RDY.set(hz=-.07,hlean=6,slean=15,sroll=-7,look=(-6,14,-4),off=(.06,0),fL=(.08,0,0,6,0),fR=(.17,-.10,.20,8,14))
        P=keys([(0,RDY),(.10,U.add(hz=-.04),out),(.42,U),(.50,U.set(hz=-.10,fR=(.2,-.04,.05,10,6))),(.7,RDY)])(t); h=.11*sin(pi*clamp((t-.10)/.32)); return P.add(hz=h,fL=(0,0,h*1.1,0,170*h),fR=(0,0,h,0,0))
    G['HitLeg']=(leg_,.7,0,30)
    # --- bras droit : il est chasse en arriere, puis il le secoue
    def arm(t):
        J=RDY.set(aR=N((.65,.10,-.75),(.55,-.80,.30),(.35,-.9,.45),(0,0,1)),tw=-9,sroll=4,slean=3,look=(-14,2,0)); K=J.set(aR=N((.45,-.15,-1),(.35,-1,-.25),(.25,-1,-.35),(0,0,1)),look=(-20,14,-4),tw=-4)
        x=sin(2*pi*(t-.14)/.115)*ss(.12,.18,t)*(1-ss(.42,.54,t)); P=keys([(0,RDY),(.07,J,out),(.18,K),(.48,K),(.7,RDY)])(t); return P.add(aR=[.05*x,0,0,.22*x,0,.10*x,.45*x,0,.2*x,0,0,0],sroll=.8*x)
    G['HitArm']=(arm,.7,0,30)
    # --- torse : le souffle coupe
    def torso(t):
        F=RDY.set(off=(0,.10),hz=-.09,hlean=10,slean=34,look=(0,-12,0),aL=N((.25,-.55,-1),(-.1,-1,-.35),(-.05,-1,-.4),(0,0,1)),aR=N((.25,-.55,-1),(-.1,-1,-.35),(-.05,-1,-.4),(0,0,1)))
        return keys([(0,RDY),(.09,F,out),(.24,F.add(slean=5,look=(0,8,0))),(.48,F.set(slean=16,hlean=4,hz=-.05,off=(0,.04),look=(0,2,0))),(.75,RDY)])(t)
    G['HitTorso']=(torso,.75,0,30)
    # --- tete : rejetee en arriere, puis il se secoue
    def head(t):
        B=RDY.set(slean=-10,hlean=-3,hz=-.02,look=(10,-26,8),aL=N((.35,-.9,-.35),(.15,-1,.45),(.1,-1,.5),(0,0,1)),aR=N((.35,-.9,-.35),(.15,-1,.45),(.1,-1,.5),(0,0,1)))
        x=sin(2*pi*(t-.26)/.17)*ss(.24,.30,t)*(1-ss(.52,.66,t)); P=keys([(0,RDY),(.07,B,out),(.22,B.add(look=(0,4,0))),(.36,RDY.set(slean=10,look=(0,12,0))),(.58,RDY.set(slean=9,look=(0,8,0))),(.85,RDY)])(t); return P.add(look=(17*x,0,5*x))
    G['HitHead']=(head,.85,0,30)
    # --- chutes : la derniere pose est tenue ---------------------------
    B0=dict(tp=(.08,0))
    REACH=N((.12,-1,-.10),(.05,-1,-.2),(.03,-1,-.3),(0,0,1))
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
    # --- les morts-vivants ont leur propre allure (morts.py) ; MORT dans l'environnement : pour les corps du createur
    mort=os.environ.get('MORT') or getattr(mod,'MORT',None)
    if mort: from morts import morts; G.update(morts(mod,mort,ST,A,mirror))
    if getattr(mod,'YOKAI',None): from yokai import yokai; G.update(yokai(mod,mod.YOKAI,ST,A,mirror,rg.wrist))
    if getattr(mod,'UNIJAMBE',False): from yokai import unijambe; G={c:q if c in('Hop','Leap','Loom','Claw','Rise') else unijambe(c,q) for c,q in G.items()}; C={c:unijambe(c,(fn,1,0,0))[0] for c,fn in C.items()}
    return k,kb,ks,kr,C,G
def nlrow(a,b,w): return [c for i in range(0,12,3) for c in nl(a[i:i+3],b[i:i+3],w)]
