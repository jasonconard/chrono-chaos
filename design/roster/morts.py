"""Allure des morts-vivants (mode Horde) : Shamble (zombie), Lurch (mutant qui court), Loom (sur place), Claw (coup de griffes, buste seul), Rise (sortie de terre) Grope (sans tete, buste seul), Stumble (faux pas), Spit (crachat) et Howl (hurlement).
Un personnage est mort-vivant s'il a MORT = 'zombie' ou 'mutant' ; ALLURE = dict(penche, tete, bras, boite, cote, danse) regle sa facon d'aller ; danse : il marche et attend en rythme, les griffes d'un cote puis de l'autre.
Allure des pieds, a reporter dans PACE (src/app/render/fighter-view.ts) : Shamble 2,3 m/s, Lurch 4,8 m/s."""
from anims import *
FALL,SPIT,HOWL=2.1,.95,1.6   # FALL et PERKS (src/app/sim/perks.ts)
RISE,GROPE,CLAW=1.2,1.3,.62   # les deux premieres durees viennent de HORDE (src/app/sim/horde.ts)
sin,cos,pi=math.sin,math.cos,math.pi
def pas(p,x,SF,SL,lift,yaw=8,toe=42,traine=0):
    """un pied : au sol pendant SF, puis en l'air ; traine : il racle au lieu de se lever"""
    p%=1
    if p<SF: u=p/SF; return (x,-SL+2*SL*u,0,yaw,(1-traine)*toe*ss(.55,1,u)+traine*22*ss(.3,1,u))
    u=(p-SF)/(1-SF); return (x,SL-2*SL*smooth(u),lift*sin(pi*u),yaw,(1-traine)*toe*(1-ss(0,.7,u))+traine*26*(1-ss(.55,1,u)))
VITE=lambda SF,SL,T:2*SL/(SF*T)
def lien(a,b,t): return N(*[tuple(lerp(p,q,t) for p,q in zip(a[i],b[i])) for i in range(4)])
BAS=((.30,-.12,-1),(.10,-.40,-1),(.0,-.35,-1),(0,-1,.3)); HAUT=((.18,-1,.04),(-.04,-1,.10),(-.05,-1,-.55),(0,-.35,1))
def morts(mod,kind,ST,A,mirror):
    a={**dict(penche=8,tete=8,bras=.7,boite=1,cote=0,danse=0),**getattr(mod,'ALLURE',{})}; b=a['bras']; q=a['penche']; h=a['tete']; G={}
    def bras(l,r,cl=0,cr=0): return dict(L=lien(BAS,HAUT,clamp(l+cl)),R=lien(BAS,HAUT,clamp(r+cr)))
    B0=ST.set(hz=-.10,hlean=4+q*.3,slean=6+q,look=(0,-2-q*.35,h),fs=1)
    lourd=N((.42,-.10,-1),(.05,-.30,-1),(-.05,-.25,-1),(0,-1,.2))   # le bras enorme pend et balance
    def pose(P,l,r,sw=0):
        k=bras(l,r); L=k['L']
        if a['cote']: L=[lourd[i]+(.45*sw if i%3==1 else 0) for i in range(12)]
        return A(P,L,k['R'])
    # --- marche : la jambe droite traine, le corps tombe sur la gauche a chaque pas
    T,SF,SL=.85,.58,.56
    def shamble(t):
        p=t/T; w=sin(2*pi*(p-.02)); d=cos(4*pi*(p-.08)); P=B0.set(hz=-.115+.022*d,off=(.045*w,0),hroll=5*w,sroll=-7*w-2,hyaw=8*cos(2*pi*p),tw=-6*cos(2*pi*p),fL=pas(p,.15,SF,SL,.12),fR=pas(p+.46,.17,SF,SL,.030,30,42,1)).add(slean=3*sin(4*pi*p),look=(5*w,3*d,9*sin(2*pi*(p-.14))))
        return pose(P,b+.10*sin(2*pi*p+1),b-.42+.10*sin(2*pi*p+2.4),sin(2*pi*p))
    G['Shamble']=(shamble if a['boite']>0 else mirror(shamble),T,1,30)
    # --- course du mutant : grandes enjambees lourdes, epaules qui roulent, le poids tombe a chaque appui
    T2,SF2,SL2=.62,.42,.625
    def lurch(t):
        p=t/T2; w=sin(2*pi*(p-.02)); d=cos(4*pi*(p-.10)); P=B0.set(hz=-.12+.050*d,off=(.03*w,0),hlean=12,slean=20+q*.6,hroll=5*w,sroll=-10*w,hyaw=12*cos(2*pi*p),tw=-20*cos(2*pi*p),fL=pas(p,.16,SF2,SL2,.24,8,56),fR=pas(p+.5,.16,SF2,SL2,.24,14,56)).add(look=(0,-10+4*d,8*w))
        s=cos(2*pi*p); arm=lambda s:N((.46,.75*s-.25,-.85),(.18,-.55+.35*s,-.75),(.05,-.45,-.9),(0,-1,.35)); L=arm(s); R=arm(-s)
        if a['cote']: L=N((.52,.55*s-.20,-.9),(.10,-.25+.45*s,-1),(-.05,-.3+.3*s,-1),(0,-1,.2)); R=lien(BAS,HAUT,.62+.14*sin(2*pi*p))
        return A(P,L,R)
    G['Lurch']=(lurch,T2,1,30)
    # --- sur place : il tangue, la tete roule d'une epaule a l'autre
    def loom(t):
        w=sin(2*pi*t/2.6); v=sin(4*pi*t/2.6+.6); P=B0.set(off=(.035*w,0),hroll=3*w,sroll=-5*w,fL=(.17,-.08,0,8,0),fR=(.19,.12,0,30,0)).add(slean=1.5*v,look=(8*w,3*v,7*sin(2*pi*t/2.6-.7))); return pose(P,b*.7+.06*v,b*.7-.30-.06*v,.4*w)
    G['Loom']=(loom,2.6,1,12)
    # --- la danse : un temps par pas ; les deux bras partent du meme cote, griffes en l'air, la tete claque a l'oppose
    if a['danse']:
        LOIN=((1,-.40,.30),(.45,-.45,1),(.55,-.75,.35),(0,-.6,-1)); PRES=((.30,-1,-.12),(-.75,-.80,.32),(-.80,-.65,-.05),(0,-.5,-1))
        def griffes(s,h): k=(s+1)/2; o=lambda q:[v+(h if i in(2,5) else 0) for i,v in enumerate(q)]; return o(lien(PRES,LOIN,k)),o(lien(PRES,LOIN,1-k))
        bat=lambda s,v=2.6:math.tanh(v*s)/math.tanh(v)   # il arrive vite, puis tient la pose
        def pas_de_danse(t):
            p=t/T; c=bat(sin(pi*(p-.06))); w=sin(2*pi*(p-.02)); d=cos(4*pi*(p-.08)); P=B0.set(hz=-.105+.030*d,off=(.045*w,0),hroll=6*w,sroll=-9*c,hyaw=8*cos(2*pi*p),tw=14*c,fL=pas(p,.15,SF,SL,.12),fR=pas(p+.46,.17,SF,SL,.030,30,42,1)).add(look=(-20*c,-3+5*d,-13*c))
            return A(P,*griffes(c,.13*d))
        G['Shamble']=(pas_de_danse,2*T,1,30)
        def sur_place(t):
            p=t/2.6; c=bat(sin(2*pi*p),3.2); d=cos(8*pi*p-.5); q=bat(sin(4*pi*p),2); P=B0.set(hz=-.085+.040*d,off=(.055*c,0),hroll=8*c,sroll=-11*c+3*q,hyaw=6*c,tw=16*c,fL=(.21,-.10,0,12,12*max(0,-c)),fR=(.21,.06,0,16,30*max(0,c))).add(slean=2*d,look=(-24*c,-2+6*d,-15*c+6*q))
            return A(P,*griffes(c,.20*d))
        loom=sur_place; G['Loom']=(loom,2.6,1,24)
    # --- griffes : les deux bras montent, puis s'abattent en croix
    L0=loom(0); UPA=N((.62,-.35,.75),(.10,-.65,1),(.0,-1,.5),(0,.4,1)); MID=N((.10,-1,.10),(-.35,-1,-.25),(-.35,-1,-.6),(0,-.5,1)); BASC=N((-.05,-.75,-.75),(-.55,-.65,-.7),(-.5,-.4,-1),(0,-1,.3))
    if a['cote']: UPB,MIB,BAB=N((.35,.10,.95),(.05,-.30,1),(.0,-.8,.8),(0,.6,1)),N((.02,-1,.25),(-.12,-1,-.05),(-.1,-1,-.3),(0,-.2,1)),N((-.02,-.8,-.7),(-.25,-.8,-.8),(-.2,-.5,-1),(0,-1,.3)); G['Claw']=(keys([(0,L0),(.17,A(L0,UPB,lien(BAS,HAUT,.3)).add(slean=-14,tw=20,look=(-6,-8,0)),out),(.27,A(L0,MIB,lien(BAS,HAUT,.2)).add(slean=12,tw=-10),inn),(.36,A(L0,BAB,lien(BAS,HAUT,.1)).add(slean=26,tw=-26,look=(8,-8,0)),out),(CLAW,L0)]),CLAW,0,30)
    else: G['Claw']=(keys([(0,L0),(.15,A(L0,UPA).add(slean=-12,look=(0,-10,0)),out),(.25,A(L0,MID,UPA).add(slean=8,tw=-12),inn),(.35,A(L0,BASC,MID).add(slean=18,tw=-6,look=(0,-6,0)),inn),(.43,A(L0,BASC).add(slean=22,tw=8),out),(CLAW,L0)]),CLAW,0,30)
    # --- sortie de terre : le jeu monte le corps de 1,9 m en 1,2 s ; d'abord les mains, puis il pousse sur le bord et s'extrait un genou apres l'autre
    HI=N((.12,-.10,1),(.02,-.12,1),(.0,-.5,1),(0,-1,.2)); HI2=N((.20,-.20,1),(-.02,-.30,1),(.0,-1,.5),(0,-.3,1)); PUSH_=N((.85,-.10,-.10),(.25,-.25,-1),(.35,-1,-.12),(0,-.1,1)); PUS2=N((.45,-.15,-.75),(.30,-.25,-1),(.35,-1,-.12),(0,-.1,1))
    D=ST.set(hz=0,hlean=0,slean=0,look=(0,-24,0),fL=(.10,0,0,4,40),fR=(.10,0,0,4,40),fs=1)
    G['Rise']=(keys([(0,A(D,HI)),(.20,A(D.add(look=(10,0,6)),HI2,HI)),(.40,A(D.add(look=(-8,6,-8)),HI,HI2)),(.56,A(D.set(slean=12,look=(0,-16,10)),PUSH_)),(.76,A(D.set(hz=-.05,hlean=16,slean=30,look=(6,-20,-6),fL=(.16,-.24,.30,8,10),fR=(.12,.10,0,8,50)),PUS2)),(.96,A(D.set(hz=-.24,hlean=20,slean=38,look=(-6,-14,8),fL=(.18,-.26,.10,8,0),fR=(.16,.24,0,14,52)),PUS2,lien(BAS,HAUT,.4))),(RISE,L0)]),RISE,0,30)
    # --- sans tete : les mains cherchent la tete sur les epaules, ne la trouvent pas, puis tatent devant
    TAP=N((.55,-.55,.15),(-.55,-.10,.95),(-.7,.1,.45),(0,-.5,1)); TAP2=N((.60,-.45,.05),(-.60,-.05,.80),(-1,.1,.1),(0,-.5,1)); FOU1=N((.35,-1,.10),(.20,-1,.05),(.15,-1,-.1),(0,-.1,1)); FOU2=N((-.05,-1,-.05),(-.25,-1,.10),(-.25,-1,-.2),(0,-.1,1))
    S0=B0.set(slean=0,look=(0,0,0)); J=A(S0.add(slean=-12),N((.8,-.3,.35),(.5,-.5,1),(.2,-.6,1),(0,.4,1)))
    G['Grope']=(keys([(0,A(S0,lien(BAS,HAUT,b))),(.10,J,out),(.28,A(S0.add(slean=4),TAP)),(.38,A(S0.add(slean=4),TAP2)),(.47,A(S0.add(slean=4),TAP)),(.56,A(S0.add(slean=4),TAP2)),(.76,A(S0.add(slean=10,tw=14),FOU1,FOU2)),(.95,A(S0.add(slean=10,tw=-14),FOU2,FOU1)),(1.12,A(S0.add(slean=12,tw=10),FOU1,FOU2)),(GROPE,A(S0.add(slean=12,tw=-6),FOU2,FOU1))]),GROPE,0,30)
    # --- faux pas : un pied accroche l'autre, il s'etale a quatre pattes, le nez par terre, s'ebroue, puis se releve un genou apres l'autre
    MOUL=N((.75,-.5,.6),(.3,-.6,1),(.1,-.6,.8),(0,.3,1)); MOU2=N((.95,-.1,.3),(.7,-.5,.7),(.3,-.7,.6),(0,.3,1)); SOL=N((.42,-.55,-.85),(.05,-.35,-1),(.1,-1,-.1),(0,-.1,1)); GEN=N((.30,-.45,-.9),(.0,-.75,-.6),(-.1,-.9,-.3),(0,-.4,1))
    PAT=ST.set(hz=-.56,hlean=68,slean=84,off=(0,.20),fL=(.16,.46,.02,6,74),fR=(.18,.50,.02,12,74),fs=1)
    G['Stumble']=(keys([(0,L0),(.12,A(L0.set(hz=-.10,slean=26,hlean=16,look=(0,-22,0),fR=(.10,.34,.10,20,50),fL=(.12,-.14,0,0,0)),MOUL,MOU2),out),(.26,A(L0.set(hz=-.24,slean=44,hlean=30,look=(8,-30,0),off=(0,-.10),fR=(.12,.40,.14,20,64),fL=(.12,.10,0,0,34)),MOU2,MOUL)),(.42,A(PAT.set(look=(0,18,0)),SOL),inn),(.50,A(PAT.set(look=(4,-10,6)).add(hz=.05),SOL),out),(.60,A(PAT.set(look=(0,16,0)),SOL)),(.95,A(PAT.set(look=(0,14,-6)).add(slean=2),SOL)),(1.08,A(PAT.set(look=(26,-14,10)),SOL)),(1.20,A(PAT.set(look=(-26,-14,-10)),SOL)),(1.32,A(PAT.set(look=(18,-18,6)),SOL)),(1.56,A(L0.set(hz=-.50,hlean=34,slean=56,look=(-4,-24,-6),fL=(.18,-.22,0,8,0),fR=(.17,.34,.01,12,66)),GEN,SOL)),(1.84,A(L0.set(hz=-.26,hlean=20,slean=34,look=(6,-8,8)),GEN,lien(BAS,HAUT,.2))),(FALL,L0)]),FALL,0,30)
    # --- crachat : il se gonfle, la tete en arriere, puis la projette en avant
    VENT=N((.40,-.35,-.9),(-.45,-.70,-.1),(-.6,-.5,0),(0,-.6,1)); OUV=N((.75,.25,-.75),(.35,-.3,-1),(.1,-.4,-1),(0,-1,.3))
    G['Spit']=(keys([(0,L0),(.22,A(L0.set(slean=2,hz=-.08),VENT).add(look=(0,6,0))),(.46,A(L0.set(slean=-20,hlean=-6,hz=-.05,look=(0,-34,0)),VENT),out),(.56,A(L0.set(slean=34,hlean=14,hz=-.16,look=(0,8,0)),OUV),out),(.70,A(L0.set(slean=30,hlean=12,hz=-.15,look=(0,4,4)),OUV)),(SPIT,L0)]),SPIT,0,30)
    # --- hurlement : elle se tasse, puis se dresse bras ecartes, la tete renversee qui tremble
    TAS=N((.35,-.45,-.8),(-.35,-.6,.6),(-.4,-.3,.8),(0,1,.3)); GRAND=N((1,.15,-.15),(1,.1,.35),(.7,-.1,.8),(0,.6,.6))
    cri=lambda s:A(L0.set(slean=-22,hlean=-6,hz=-.04,look=(7*s,-36,4*s)),GRAND)
    G['Howl']=(keys([(0,L0),(.45,A(L0.set(slean=40,hlean=20,hz=-.26,look=(0,20,0)),TAS)),(.78,A(L0.set(slean=42,hlean=20,hz=-.28,look=(0,22,0)),TAS)),(.92,cri(0),out),(1.0,cri(1)),(1.08,cri(-1)),(1.16,cri(1)),(1.24,cri(-1)),(1.32,cri(.5)),(HOWL,L0)]),HOWL,0,30)
    if kind=='zombie': G.pop('Lurch')
    if kind=='mutant': G.pop('Shamble')
    return G
