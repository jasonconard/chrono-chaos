"""Allure des yokai (Horde de Karaoke-cho). mod.YOKAI = 'personne' ou 'pepin'.
Personne : Walk (il rentre du travail), Wipe (il s'essuie le visage), Rush (il accourt), Loom, Claw et Rise.
Pepin : Hop (il sautille), Leap (il se replie, bondit, retombe), Loom, Claw (coup de langue) et Rise (il sort de terre en toupie).
Durees a reporter dans PERKS (src/app/sim/perks.ts), allures dans PACE (src/app/render/fighter-view.ts)."""
from morts import *
WIPE,LEAP=1.5,1.65; WALK_V,RUSH_V,HOP_V=1.9,5.2,2.6
def uni(fn,hop=0,per=1):
    """une seule jambe : les deux pieds n'en font qu'un, au milieu ; hop : il sautille au lieu de courir"""
    def f(t):
        P=fn(t); a,b=P['fL'],P['fR']; h=hop*abs(sin(pi*t/per)) if per else hop*.5; m=(0,(a[1]+b[1])/2*(0 if hop else 1),(0 if hop else min(a[2],b[2]))+h,0,(a[4]+b[4])/2*(0 if hop else 1)+h*110); return P.set(fL=m,fR=m).add(hz=h)
    for k in('raw','arm'):
        if hasattr(fn,k): setattr(f,k,uni(fn.raw,hop,per) if k=='raw' else fn.arm)
    return f
SAUTE=dict(Run=.09,RunAim=.09,Sneak=.05)
def unijambe(c,q):
    """un geste de tout le monde, pour un corps a une jambe"""
    fn,d,l,f=q; base=next((k for k in('RunAim','Sneak','Run') if c.startswith(k)),None); return (uni(fn,SAUTE[base],d/2) if base else uni(fn),d,l,f)
def yokai(mod,kind,ST,A,mirror,wr):
    G={}
    if kind=='personne':
        M=morts(mod,'zombie',ST,A,mirror); G={k:M[k] for k in('Claw','Rise')}
        POCHE=lambda s:N((.30,-.02+.30*s,-1),(.06,-.34+.30*s,-1),(.0,-.3,-1),(0,-1,.3)); B0=ST.set(hz=-.045,hlean=3,slean=11,look=(0,9,0),fs=1)
        # --- il rentre : petit pas, dos rond, le bras gauche tient la sacoche
        T=.92; SF=.60; SL=WALK_V*SF*T/2; SAC=N((.42,.02,-1),(.10,-.30,-1),(.0,-.4,-1),(0,-1,.2))
        def walk(t):
            p=t/T; w=sin(2*pi*(p-.02)); c=cos(2*pi*p); d=cos(4*pi*(p-.08)); P=B0.set(hz=-.055+.018*d,off=(.022*w,0),hroll=3*w,sroll=-3*w,hyaw=6*c,tw=-7*c,fL=pas(p,.115,SF,SL,.10,5,38),fR=pas(p+.5,.115,SF,SL,.10,5,38)).add(look=(3*w,2*d,3*w)); return A(P,SAC,POCHE(.9*c))
        G['Walk']=(walk,T,1,30)
        def loom(t): w=sin(2*pi*t/3); return A(B0.set(off=(.018*w,0),hroll=2*w,sroll=-2*w,fL=(.13,-.04,0,8,0),fR=(.13,.06,0,14,0)).add(look=(5*w,2*sin(4*pi*t/3),3*w)),SAC,POCHE(0))
        G['Loom']=(loom,3,1,12)
        # --- le mouchoir : il le sort, s'eponge le front, tout le visage, puis l'ecarte : plus rien
        L0=loom(0); PO=N((.30,-.42,-.86),(-.62,-.62,.48),(-.7,-.3,.5),(0,-.6,1)); MAIN=lambda x,z,r=.15:wr(x,-.27,z,(-.9,-.1,-.8),(1,.10,r),(-r,.0,1)); V1,V2,V3=MAIN(-.15,1.72),MAIN(-.09,1.66,.05),MAIN(-.16,1.58,.25); BAS_=N((.62,-.62,-.62),(.05,-1,.10),(-.2,-1,-.3),(0,-.3,1)); BOU=N((.62,-.80,.12),(.10,-1,.55),(.0,-1,.25),(0,-.2,1))
        G['Wipe']=(keys([(0,L0),(.22,A(L0.add(look=(-6,6,0)),SAC,PO),out),(.42,A(L0.set(slean=4,look=(4,2,6)),SAC,V1)),(.56,A(L0.set(slean=5,look=(-9,6,-4)),SAC,V2)),(.70,A(L0.set(slean=4,look=(9,4,5)),SAC,V1)),(.86,A(L0.set(slean=6,look=(-6,14,-3)),SAC,V3)),(1.02,A(L0.set(slean=8,look=(0,20,0)),SAC,V3)),(1.16,A(L0.set(slean=16,hlean=6,hz=-.07,look=(0,-12,10)),SAC,BAS_),out),(1.34,A(L0.set(slean=20,hlean=8,hz=-.08,look=(0,-14,16)),BOU)),(WIPE,A(L0.set(slean=20,hlean=8,hz=-.08,look=(0,-8,0)),BOU))]),WIPE,0,30)
        # --- il accourt : genoux hauts, les deux mains devant, la tete penchee
        T2=.44; SF2=.36; SL2=RUSH_V*SF2*T2/2
        def rush(t):
            p=t/T2; w=sin(2*pi*(p-.02)); c=cos(2*pi*p); d=cos(4*pi*(p-.10)); P=ST.set(hz=-.09+.040*d,off=(.02*w,0),hlean=11,slean=27,hroll=4*w,sroll=-6*w,hyaw=10*c,tw=-12*c,fs=1,fL=pas(p,.11,SF2,SL2,.26,4,58),fR=pas(p+.5,.11,SF2,SL2,.26,4,58)).set(look=(4*c,-9+3*d,12+5*w)); g=lambda s:N((.26,-1,.10+.22*s),(-.06,-1,.32+.25*s),(-.05,-1,.1),(0,-.3,1)); return A(P,g(c),g(-c))
        G['Rush']=(rush,T2,1,30)
        return G
    # ================= Pepin : une jambe =================
    pied=lambda y=0,z=0,p=0:dict(fL=(0,y,z,0,p),fR=(0,y,z,0,p)); AK=N((.95,.05,-.62),(.10,-.12,-1),(.3,-.3,-1),(0,-1,.3)); HAU=N((1,-.10,.35),(.45,-.15,1),(.5,-.2,1),(0,-.6,1)); PLI=N((.72,.42,-.62),(.12,-.10,-1),(.2,-.1,-1),(0,-1,.3)); ARR=N((.90,.62,.10),(.62,.70,.30),(.6,.7,.4),(0,-.4,1)); BAL=lambda s:N((1,-.15,-.10+.40*s),(.72,-.35,.10+.75*s),(.6,-.4,.1+.7*s),(0,-1,.4))
    B0=ST.set(hz=-.045,hlean=0,slean=2,look=(0,0,0),fs=0,**pied()); lk=lambda a,b,k:[lerp(x,y,clamp(k)) for x,y in zip(a,b)]
    # --- il sautille : ecrase a l'appui, tendu en l'air, les bras battent comme des ailes
    T=.60; SF=.40; SL=HOP_V*SF*T/2
    def hop(t):
        p=(t/T)%1
        if p<SF: u=p/SF; y=-SL+2*SL*u; e=sin(pi*u); return A(B0.set(hz=-.05-.17*e,slean=8-6*e,look=(0,6*e,0),**pied(y,0,34*ss(.6,1,u))),BAL(-.2-.8*e))
        u=(p-SF)/(1-SF); h=sin(pi*u); return A(B0.set(hz=-.02+.23*h,slean=8+5*h,sroll=5*sin(2*pi*u),look=(0,-5*h,4*sin(2*pi*u)),**pied(SL-2*SL*smooth(u),.20*h,34*(1-ss(0,.6,u)))),BAL(-.2+1.2*h))
    G['Hop']=(hop,T,1,30)
    def loom(t):   # il se dandine, puis fait un petit bond sur place
        p=t/1.8; w=sin(2*pi*p); q=clamp((p-.62)/.30); h=max(0,sin(pi*q)); e=max(0,sin(2*pi*clamp((p-.50)/.24)*.5))*(1-h); return A(B0.set(hz=-.04+.13*h-.09*e,sroll=7*w,hroll=4*w,off=(.02*w,0),look=(10*w,0,6*w),**pied(0,.13*h,28*h)),lk(AK,BAL(.5),h))
    G['Loom']=(loom,1.8,1,24); L0=loom(0)
    # --- le bond : il se replie en tremblant, part comme un ressort, plane bras ecartes, s'ecrase
    PL=A(B0.set(hz=-.37,hlean=12,slean=20,look=(0,-6,0),**pied(.02)),PLI)
    def leap(t):
        P=keys([(0,L0),(.26,PL,out),(.58,PL.add(hz=-.03)),(.68,A(B0.set(hz=.06,hlean=20,slean=28,look=(0,-12,0),**pied(.24,0,60)),ARR),out),(.86,A(B0.set(hz=.05,hlean=26,slean=34,look=(0,-20,0),**pied(.36,.10,70)),HAU)),(1.10,A(B0.set(hz=.02,hlean=4,slean=8,look=(0,4,0),**pied(-.14,.06,6)),HAU)),(1.24,A(B0.set(hz=-.34,hlean=8,slean=22,look=(0,14,0),**pied(-.04)),HAU),out),(1.42,A(B0.set(hz=-.05,slean=-3,look=(0,-6,0),**pied()),BAL(.2))),(LEAP,L0)])(t)
        k=ss(.20,.32,t)*(1-ss(.56,.62,t)); return P.add(sroll=2.6*sin(t*88)*k,look=(0,0,3*sin(t*88)*k))
    G['Leap']=(leap,LEAP,0,30)
    # --- la langue claque : il se cambre, puis se jette en avant (buste seul ; la langue, elle, est calculee dans le jeu)
    G['Claw']=(keys([(0,L0),(.16,A(L0.set(slean=-20,look=(0,-14,0)),ARR),out),(.28,A(L0.set(slean=24,look=(0,8,0)),BAL(.4)),inn),(.42,A(L0.set(slean=20,look=(6,6,8)),BAL(.1))),(CLAW,L0)]),CLAW,0,30)
    # --- il sort de terre en toupie, ferme comme une vis
    G['Rise']=(keys([(0,A(B0.set(hz=0,slean=0,yaw=0,**pied(0,0,20)),HI:=N((.30,.10,1),(.02,.0,1),(0,0,1),(0,-1,0)))),(.78,A(B0.set(hz=0,slean=0,yaw=900,**pied(0,0,20)),HI),lambda t:t),(.94,A(B0.set(hz=-.26,yaw=1080,slean=10,**pied()),HAU),out),(1.06,A(B0.set(hz=.0,yaw=1080,**pied()),BAL(.6))),(RISE,L0.set(yaw=1080))]),RISE,0,30)
    return G
