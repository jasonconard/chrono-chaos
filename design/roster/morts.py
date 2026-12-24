"""Allure des morts-vivants (mode Horde) : Shamble (zombie), Lurch (mutant qui court), Loom (sur place), Claw (coup de griffes, buste seul), Rise (sortie de terre) et Grope (sans tete, buste seul).
Un personnage est mort-vivant s'il a MORT = 'zombie' ou 'mutant' ; ALLURE = dict(penche, tete, bras, boite, cote) regle sa facon d'aller.
Allure des pieds, a reporter dans PACE (src/app/render/fighter-view.ts) : Shamble 2,3 m/s, Lurch 4,8 m/s."""
from anims import *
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
    a={**dict(penche=8,tete=8,bras=.7,boite=1,cote=0),**getattr(mod,'ALLURE',{})}; b=a['bras']; q=a['penche']; h=a['tete']; G={}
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
    if kind=='zombie': G.pop('Lurch')
    if kind=='mutant': G.pop('Shamble')
    return G
