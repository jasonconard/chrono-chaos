"""Allure des yokai (Horde de Karaoke-cho). mod.YOKAI = 'personne', 'pepin', 'glouglou', 'etirette', 'rancune' ou 'filandre'.
Personne : Walk (il rentre du travail), Wipe (il s'essuie le visage), Rush (il accourt), Loom, Claw et Rise.
Pepin : Hop (il sautille), Leap (il se replie, bondit, retombe), Loom, Claw (coup de langue) et Rise (il sort de terre en toupie).
Glouglou : Waddle (il se dandine), Droop (a sec), Spout (il crache), Salut (il salue et renverse son eau), Loom, Claw et Rise.
Etirette : Glide (a petits pas), Stretch (son cou se dresse et file ; le cou, lui, est calcule dans le jeu), Daze (sonnee, puis elle le ramene), Loom, Claw et Rise.
Rancune : Drift (elle glisse sans marcher), Sob (elle pleure dans ses mains, puis s'affaisse dans l'encre), Surge (elle jaillit et griffe), Reel (sonnee, elle tient son masque), Crack (le masque se fend), Loom, Claw et Rise.
Filandre : Crawl (ses doigts la portent, ses pieds pendent), Weave (elle s'eveille et jette son fil), Plunge (suspendue, puis elle tombe), Flop (sur le dos, puis elle se retourne), Loom, Claw et Rise. Ses six doigts sont poses a part (doigts.py ; en direct dans le jeu).
Durees a reporter dans PERKS (src/app/sim/perks.ts), allures dans PACE (src/app/render/fighter-view.ts)."""
from morts import *
WIPE,LEAP=1.5,1.65; WALK_V,RUSH_V,HOP_V=1.9,5.2,2.6; SPOUT,BOW,STRETCH,DAZE=1.5,2.1,2.2,2.0; WADDLE_V,DROOP_V,GLIDE_V=1.8,1.1,2.2
SOB,SURGE,REEL,CRACK=1.3,1.1,2.5,1.5; WEAVE,PLUNGE,FLOP=1.7,2.1,3.2; DRIFT_V,CRAWL_V=4.2,3.0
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
    if kind=='glouglou':
        # ================= le kappa : lourd, les bras ecartes de la carapace, la tete bien droite (son eau !)
        M=morts(mod,'zombie',ST,A,mirror); G['Rise']=M['Rise']; B0=ST.set(hz=-.12,hlean=2,slean=8,look=(0,0,0),fs=1); BR=lambda s:N((.80,-.30+.28*s,-.62),(.15,-.72+.28*s,-.62),(-.1,-.7,-.5),(0,-.5,1)); PEND=lambda s:N((.40,-.35+.2*s,-1),(.05,-.30+.2*s,-1),(0,-.3,-1),(0,-1,.2))
        def pas_lourd(T,SF,V_,bras,hz,lean,tete,roule):
            SL=V_*SF*T/2
            def f(t):
                p=t/T; w=sin(2*pi*(p-.02)); c=cos(2*pi*p); d=cos(4*pi*(p-.08)); return A(B0.set(hz=hz+.022*d,off=(.05*w,0),hroll=roule*w,sroll=-roule*1.1*w,hyaw=9*c,tw=-8*c,slean=lean,fL=pas(p,.17,SF,SL,.09,16,26),fR=pas(p+.5,.17,SF,SL,.09,16,26)).add(look=(4*w,tete,roule*.25*w)),bras(c),bras(-c))
            return f
        G['Waddle']=(pas_lourd(.96,.60,WADDLE_V,BR,-.12,8,0,7),.96,1,30); G['Droop']=(pas_lourd(1.24,.64,DROOP_V,PEND,-.19,30,-2,5),1.24,1,30)
        def loom(t): w=sin(2*pi*t/2.8); return A(B0.set(off=(.03*w,0),hroll=3*w,sroll=-3.4*w,fL=(.18,-.05,0,16,0),fR=(.18,.05,0,20,0)).add(slean=1.4*sin(4*pi*t/2.8),look=(7*w,0,2*w)),BR(.2*w),BR(-.2*w))
        G['Loom']=(loom,2.8,1,12); L0=loom(0)
        # --- il crache : les mains sur le ventre, il se remplit, gonfle, puis tout part par le bec
        VEN=N((.62,-.42,-.66),(-.70,-.60,-.12),(-.9,-.2,-.1),(0,-.3,1)); OUV=N((.92,.30,-.45),(.62,.10,-.75),(.4,-.2,-.9),(0,-1,.2))
        def spout(t):
            P=keys([(0,L0),(.20,A(L0.set(hz=-.17,slean=16,look=(0,10,0)),VEN),out),(.44,A(L0.set(hz=-.08,hlean=-8,slean=-13,look=(0,-14,0)),VEN)),(.70,A(L0.set(hz=-.05,hlean=-12,slean=-20,look=(0,-22,0)),VEN)),(.80,A(L0.set(hz=-.22,hlean=12,slean=30,look=(0,2,0)),OUV),inn),(1.06,A(L0.set(hz=-.21,hlean=10,slean=27,look=(0,5,0)),OUV)),(1.24,A(L0.set(hz=-.14,slean=10,look=(6,2,0)),VEN)),(SPOUT,L0)])(t); k=ss(.30,.45,t)*(1-ss(.70,.76,t)); q=ss(.78,.84,t)*(1-ss(1.0,1.1,t)); return P.add(sroll=1.8*sin(t*62)*k,look=(2.2*sin(t*70)*q,0,2*sin(t*62)*k))
        G['Spout']=(spout,SPOUT,0,30)
        # --- le salut : surpris, il se redresse, les mains le long des cuisses, s'incline bien bas... et tout se renverse ; il tate sa coupelle
        DR=N((.42,-.05,-1),(.12,-.16,-1),(.0,-.2,-1),(0,-1,.2)); CUI=N((.42,-.42,-1),(.02,-.40,-1),(.0,-.3,-1),(0,-1,.2)); TET=N((.95,-.25,.62),(-.42,-.12,1),(-.9,.1,.35),(0,-.3,-1)); DEB=dict(fL=(.13,0,0,10,0),fR=(.13,0,0,10,0)); BA=A(L0.set(hz=-.06,off=(0,.10),hlean=34,slean=80,look=(0,74,0),**DEB),CUI)
        G['Salut']=(keys([(0,L0),(.24,A(L0.set(hz=-.015,hlean=-2,slean=-3,look=(0,-4,0),**DEB),DR),out),(.46,A(L0.set(hz=-.015,hlean=-2,slean=-3,look=(0,-2,0),**DEB),DR)),(.94,BA),(1.26,BA.add(slean=2)),(1.52,A(L0.set(hz=-.08,hlean=6,slean=16,look=(0,-6,0)),PEND(0),TET),out),(1.66,A(L0.set(hz=-.09,slean=14,look=(-8,-4,6)),TET)),(1.78,A(L0.set(hz=-.09,slean=14,look=(8,-4,-6)),TET)),(BOW,A(L0.set(hz=-.19,slean=30,look=(0,4,0)),PEND(0)))]),BOW,0,30)
        # --- une grande claque du plat de la main
        LEV=N((.85,.45,.35),(.35,.10,1),(.1,-.3,1),(0,-1,.2)); CLQ=N((.05,-1,-.10),(-.45,-.85,-.25),(-.4,-.9,-.1),(-1,0,.2)); FIN_=N((-.35,-.85,-.45),(-.95,-.30,-.30),(-1,-.2,-.2),(0,1,.2))
        G['Claw']=(keys([(0,L0),(.18,A(L0.set(tw=26,slean=2,look=(-14,0,0)),BR(0),LEV),out),(.29,A(L0.set(tw=-10,slean=18),BR(0),CLQ),inn),(.40,A(L0.set(tw=-28,slean=22,look=(14,0,0)),BR(0),FIN_),out),(CLAW,L0)]),CLAW,0,30)
        return G
    if kind=='etirette':
        # ================= la femme au long cou : le buste droit, les mains dans les manches, des pas de souris
        B0=ST.set(hz=-.02,hlean=0,slean=2,look=(0,0,0),fs=0,fL=(.075,0,0,-3,0),fR=(.075,0,0,-3,0)); MAN=N((.40,-.42,-.82),(-.86,-.50,.10),(-.95,-.3,.05),(0,-.5,1)); MA2=lambda s:N((.40,-.42+.04*s,-.82),(-.86,-.50,.10+.05*s),(-.95,-.3,.05),(0,-.5,1))
        T=.52; SF=.62; SL=GLIDE_V*SF*T/2
        def glide(t):
            p=t/T; w=sin(2*pi*(p-.02)); c=cos(2*pi*p); d=cos(4*pi*p); return A(B0.set(hz=-.055+.006*d,off=(.010*w,0),hroll=1.4*w,sroll=-1.4*w,hyaw=5*c,tw=-5*c,slean=5,fL=pas(p,.070,SF,SL,.045,-3,24),fR=pas(p+.5,.070,SF,SL,.045,-3,24)).add(look=(1.5*w,0,2.5*w)),MA2(d))
        G['Glide']=(glide,T,1,30)
        def loom(t): w=sin(2*pi*t/3.2); return A(B0.set(off=(.012*w,0),hroll=1.5*w,sroll=-2*w).add(look=(9*w,0,7*w)),MA2(sin(4*pi*t/3.2)))
        G['Loom']=(loom,3.2,1,12); L0=loom(0)
        # --- les manches s'ouvrent, elle se cambre pendant que le cou monte ; il file : elle le suit du buste ; il rentre, elle referme ses manches
        AIL=N((.95,-.22,-.20),(.72,-.45,.42),(.5,-.5,.7),(0,-.4,1)); GRI=N((.50,-.86,-.10),(.14,-1,.18),(.0,-1,-.15),(0,-.1,1)); RET=N((.62,-.40,-.62),(-.10,-.95,.20),(-.2,-.8,.5),(0,-.2,1)); FEN=dict(fL=(.09,-.17,0,0,0),fR=(.09,.15,0,8,16))
        def stretch(t):
            P=keys([(0,L0),(.20,A(L0.set(hz=-.07,slean=9,look=(0,6,0)),MAN),out),(.55,A(L0.set(hz=.0,hlean=-3,slean=-8),AIL),out),(.85,A(L0.set(hz=-.01,hlean=-4,slean=-11),AIL)),(1.02,A(L0.set(hz=-.10,hlean=6,slean=17,**FEN),GRI),out),(1.42,A(L0.set(hz=-.10,hlean=6,slean=16,**FEN),GRI)),(1.80,A(L0.set(hz=-.03,slean=-5),RET)),(2.04,A(L0.set(hz=-.02,slean=2,look=(0,4,0)),MAN)),(STRETCH,L0)])(t); k=ss(.3,.5,t)*(1-ss(.8,.9,t)); return P.add(sroll=2.4*sin(t*8)*k)
        G['Stretch']=(stretch,STRETCH,0,30)
        # --- sonnee : le cou pend devant elle, elle vacille, les bras ballants, puis le ramene a pleines mains
        MOU=N((.62,-.55,-.62),(.12,-.60,-1),(.0,-.4,-1),(0,-1,.3)); PRE=N((.38,-1,-.06),(-.10,-1,.12),(-.1,-1,.0),(0,-.2,1)); TIR=N((.62,.10,-.72),(-.10,-.90,.42),(-.2,-.8,.4),(0,-.3,1)); PLO=dict(hz=-.13,hlean=8,slean=24,**FEN)
        def daze(t):
            u=clamp((t-1.28)/.60); r=.5-.5*cos(2*pi*u*2); tir=lk_(PRE,TIR,r),lk_(PRE,TIR,1-r); P=keys([(0,A(L0.set(hz=-.06,hlean=-6,slean=-10),AIL)),(.22,A(L0.set(**PLO),MOU),out),(1.18,A(L0.set(**PLO),MOU)),(1.34,A(L0.set(hz=-.12,hlean=2,slean=4,**FEN),*tir)),(1.86,A(L0.set(hz=-.06,hlean=0,slean=-3,**FEN),*tir)),(DAZE,L0)])(t); k=ss(.15,.3,t)*(1-ss(1.1,1.3,t)); w=sin(2*pi*(t-.2)/.62); return P.add(off=(.035*w*k,0),hroll=4*w*k,sroll=7*w*k,tw=9*sin(2*pi*(t-.35)/.62)*k)
        lk_=lambda a,b,k:[lerp(x,y,clamp(k)) for x,y in zip(a,b)]; G['Daze']=(daze,DAZE,0,30)
        # --- un revers de manche
        HA=N((.10,-.95,.45),(-.95,-.35,.40),(-.9,-.1,.6),(0,-.6,1)); GIF=N((.95,-.45,.10),(.90,-.50,.05),(.9,-.4,-.1),(0,-.3,1))
        G['Claw']=(keys([(0,L0),(.17,A(L0.set(tw=-20,slean=0,look=(8,0,-6)),MAN,HA),out),(.29,A(L0.set(tw=16,slean=9,look=(-8,0,4)),MAN,GIF),inn),(.42,A(L0.set(tw=20,slean=8,look=(-6,2,4)),MAN,GIF)),(CLAW,L0)]),CLAW,0,30)
        # --- elle monte toute droite, les bras croises sur la poitrine, puis ouvre les yeux
        CRX=N((.35,-.62,-.70),(-.75,-.40,.62),(-.7,-.2,.8),(0,-1,.2)); G['Rise']=(keys([(0,A(L0.set(hz=0,slean=0,look=(0,26,0)),CRX)),(.86,A(L0.set(hz=0,slean=0,look=(0,24,0)),CRX)),(1.04,A(L0.set(slean=-4,look=(0,-8,0)),AIL),out),(RISE,L0)]),RISE,0,30)
        return G
    if kind=='rancune':
        # ================= l'onryo : elle ne marche pas, elle glisse ; tout pend, sauf la tete qui vous suit
        pend=lambda z,p=52:dict(fL=(.055,.05,z,-4,p),fR=(.050,.10,z+.02,-2,p+6)); B0=ST.set(hz=.035,hlean=5,slean=11,look=(0,-2,9),fs=0,**pend(.06))
        MOL=lambda s,k=0:N((.34,-.62+.10*s,-.80),(-.02,-.94,-.02+.22*s+k),(-.02,-.30,-1),(0,-1,.25)); TOM=N((.26,-.10,-1),(.02,-.34,-1),(.0,-.2,-1),(0,-1,.2))
        def drift(t): w=sin(2*pi*t/2.4); c=cos(2*pi*t/2.4); return A(B0.set(hz=.05+.018*c,hlean=12,slean=20,off=(.020*w,0),hroll=2.5*w,sroll=-4*w,**pend(.10+.02*c,64+5*w)).add(look=(3*w,-14,5*w)),MOL(w),MOL(-w,-.10))
        G['Drift']=(drift,2.4,1,20)
        # --- sur place : elle penche la tete, trop loin, d'un coup sec
        def loom(t): w=sin(2*pi*t/4); k=ss(1.5,1.62,t)*(1-ss(3.1,3.6,t)); return A(B0.set(off=(.016*w,0),hroll=2*w,sroll=-3*w).add(hz=.012*sin(4*pi*t/4),look=(7*w,4*k,26*k)),MOL(.2*w,-.55),TOM)
        G['Loom']=(loom,4,1,24); L0=loom(0)
        # --- le sanglot : le masque dans les mains, les epaules secouees ; puis elle s'affaisse, le jeu l'enfonce dans l'encre
        VIS=lambda d=0:wr(-.052,-.300,1.585+d,(-.8,-.5,-1),(.30,-.05,1),(0,1,.05)); CO=VIS()
        def sob(t):
            P=keys([(0,L0),(.26,A(L0.set(slean=20,hlean=8,look=(0,26,0)),CO),out),(.80,A(L0.set(hz=-.02,slean=26,hlean=10,look=(0,30,4)),VIS(-.02))),(SOB,A(L0.set(hz=-.34,slean=44,hlean=20,look=(0,34,8),fL=(.10,-.04,0,8,30),fR=(.10,.14,0,8,50)),VIS(-.10)),inn)])(t); k=ss(.2,.35,t)*(1-ss(.95,1.1,t)); return P.add(slean=3.2*abs(sin(t*15))*k,hz=-.010*abs(sin(t*15))*k)
        G['Sob']=(sob,SOB,0,30)
        # --- elle jaillit : raide comme une lame, les griffes en l'air, puis les deux mains s'abattent et jettent
        LAM=N((.20,-.10,1),(.06,-.16,1),(.05,-.35,1),(0,-1,0)); ARM_=N((.70,.10,.80),(.10,.10,1),(.2,-.6,.8),(0,-1,.2)); FRA=N((.22,-1,-.05),(-.18,-1,-.20),(-.1,-1,-.5),(0,-.3,-1)); JET=N((.75,-.62,-.55),(.62,-.62,-.62),(.6,-.4,-.8),(0,-.4,-1)); FEN=dict(fL=(.08,-.20,.04,0,30),fR=(.08,.22,.06,4,66))
        G['Surge']=(keys([(0,A(L0.set(hz=.10,hlean=0,slean=-2,look=(0,-6,0),**pend(.16,76)),LAM)),(.24,A(L0.set(hz=.17,hlean=-4,slean=-14,look=(0,-4,14),**pend(.24,78)),ARM_),out),(.38,A(L0.set(hz=.15,hlean=-5,slean=-18,look=(0,2,-12),**pend(.22,78)),ARM_)),(.50,A(L0.set(hz=-.03,hlean=14,slean=30,look=(0,-22,0),**FEN),FRA),inn),(.64,A(L0.set(hz=-.06,hlean=16,slean=36,look=(0,-26,8),**FEN),JET),out),(SURGE,L0)]),SURGE,0,30)
        # --- sonnee : tiree de sa flaque, elle vacille, une main sur le masque, l'autre cherche un appui
        AP=N((.85,-.50,-.30),(.55,-.75,-.20),(.4,-.8,.3),(0,-.6,-1)); TI=wr(-.070,-.300,1.640,(-.9,-.3,-.7),(.35,-.05,1),(0,1,.05)); TIT=dict(hz=-.09,hlean=8,slean=20)
        def reel(t):
            P=keys([(0,A(L0.set(hz=.06,hlean=-10,slean=-26,look=(0,-24,0),**pend(.12,70)),N((.90,-.30,.40),(.62,-.40,.70),(.4,-.6,.6),(0,-1,0)))),(.24,A(L0.set(fL=(.15,-.12,0,12,0),fR=(.13,.16,0,10,26),**TIT),AP,TI),out),(2.05,A(L0.set(fL=(.15,-.12,0,12,0),fR=(.13,.16,0,10,26),**TIT),AP,TI)),(REEL,L0)])(t); k=ss(.15,.35,t)*(1-ss(1.9,2.2,t)); w=sin(2*pi*t/.95); return P.add(off=(.05*w*k,0),hroll=5*w*k,sroll=8*w*k,tw=10*sin(2*pi*(t-.2)/.95)*k,look=(12*w*k,8*k,10*w*k))
        G['Reel']=(reel,REEL,0,30)
        # --- le masque se fend : prise de secousses, elle s'arrache la tete en arriere et hurle
        SER=wr(-.120,-.20,1.74,(-1,-.3,-.4),(.20,.05,1),(.6,.8,0)); ECA=N((.92,-.12,-.35),(.70,-.50,-.30),(.5,-.7,.2),(0,-.9,.5))
        def crack(t):
            P=keys([(0,L0),(.18,A(L0.set(slean=30,hlean=10,look=(0,28,0)),SER),out),(.52,A(L0.set(slean=34,hlean=12,look=(0,30,0)),SER)),(.64,A(L0.set(hz=.12,hlean=-8,slean=-24,look=(0,-26,10),**pend(.18,76)),ECA),out),(1.18,A(L0.set(hz=.12,hlean=-8,slean=-22,look=(0,-24,-8),**pend(.18,76)),ECA)),(CRACK,L0)])(t); k=ss(.12,.3,t)*(1-ss(.52,.58,t)); q=ss(.62,.7,t)*(1-ss(1.1,1.25,t)); return P.add(look=(9*sin(t*58)*k+4*sin(t*74)*q,0,7*sin(t*49)*k),sroll=3*sin(t*66)*k+2*sin(t*70)*q)
        G['Crack']=(crack,CRACK,0,30)
        # --- un coup de griffes, de haut en travers
        LEV=N((.62,.12,.78),(.10,-.20,1),(.1,-.6,.8),(0,-1,.2)); TRA=N((.10,-1,.02),(-.34,-.94,-.12),(-.3,-.9,-.4),(-.4,-.3,-1)); FIN_=N((-.28,-.80,-.62),(-.72,-.52,-.58),(-.7,-.4,-.7),(-.6,.2,-1))
        G['Claw']=(keys([(0,L0),(.16,A(L0.set(tw=24,slean=2,look=(-14,-4,12)),MOL(0,-.4),LEV),out),(.27,A(L0.set(tw=-10,slean=22,look=(4,-10,-4)),MOL(0,-.4),TRA),inn),(.39,A(L0.set(tw=-26,slean=26,look=(12,-10,-8)),MOL(0,-.4),FIN_),out),(CLAW,L0)]),CLAW,0,30)
        # --- elle monte toute droite, la tete basse ; en haut seulement, elle la releve
        G['Rise']=(keys([(0,A(L0.set(slean=4,hlean=0,look=(0,40,0)),TOM)),(.86,A(L0.set(slean=4,hlean=0,look=(0,40,0)),TOM)),(1.02,A(L0.set(slean=2,look=(0,-6,20)),MOL(0,-.4),TOM),out),(RISE,L0)]),RISE,0,30)
        return G
    if kind=='filandre':
        # ================= la femme-araignee : ses doigts la portent ; elle, elle se tient droite, les pieds dans le vide, tres polie
        vide=lambda z=.17,p=58:dict(fL=(.050,.02,z,-3,p),fR=(.050,.05,z+.015,-3,p+6)); B0=ST.set(hz=.10,hlean=2,slean=4,look=(0,0,0),fs=0,**vide()); MAN=lambda s=0:N((.36,-.40+.05*s,-.84),(-.70,-.72,.12+.05*s),(-.9,-.4,.0),(0,-.2,1))
        def crawl(t): w=sin(2*pi*t/.62); c=cos(4*pi*t/.62); return A(B0.set(hz=.11+.014*c,off=(.018*w,0),hlean=7,slean=9,hroll=2.4*w,sroll=-3*w,hyaw=3*w,**vide(.19+.014*c,60+7*c)).add(look=(2*w,-9,3*w)),MAN(c))
        G['Crawl']=(crawl,.62,1,30)
        # --- sur place : immobile, sauf la tete, qui change de cote par petits coups d'insecte
        def loom(t): k=ss(.70,.78,t)-ss(1.50,1.58,t); q=ss(2.2,2.28,t)-ss(3.3,3.4,t); w=sin(2*pi*t/3.6); return A(B0.set(hz=.10+.010*w).add(look=(16*k-14*q,5*k,-14*k+17*q),sroll=1.5*w),MAN(w))
        G['Loom']=(loom,3.6,1,24); L0=loom(0)
        # --- le fil : tout s'ouvre (0,7 s), le cocon passe par-dessus, puis les deux mains tirent la soie et la jettent
        OUV=N((.90,-.20,.25),(.55,-.35,.75),(.4,-.7,.6),(0,-1,.1)); TIR=N((.55,.30,.20),(-.20,-.40,.90),(-.3,-.5,.8),(0,-1,0)); LAN=N((.24,-1,.02),(.02,-1,.10),(.05,-1,.30),(0,-.5,-1))
        def weave(t):
            P=keys([(0,L0),(.24,A(L0.set(hz=.06,hlean=20,slean=16,look=(0,-24,0)),MAN(1)),out),(.52,A(L0.set(hz=.03,hlean=38,slean=24,look=(0,-46,0),**vide(.16,40)),OUV)),(.68,A(L0.set(hz=.02,hlean=42,slean=18,look=(0,-46,6),**vide(.16,40)),TIR)),(.80,A(L0.set(hz=.05,hlean=30,slean=34,look=(0,-44,0),**vide(.16,46)),LAN),inn),(1.12,A(L0.set(hz=.05,hlean=28,slean=32,look=(0,-42,-6),**vide(.16,46)),LAN)),(WEAVE,L0)])(t); k=ss(.3,.45,t)*(1-ss(.72,.8,t)); return P.add(look=(3*sin(t*46)*k,0,3*sin(t*39)*k))
        G['Weave']=(weave,WEAVE,0,30)
        # --- la chute : pendue a son fil, recroquevillee, elle ouvre les bras (0,9 s) ; elle tombe, s'ecrase, se redresse
        FIL_=N((.18,-.12,1),(-.10,-.04,1),(-.05,-.2,1),(0,-1,0)); ETR=N((.88,-.30,.36),(.42,-.80,.30),(.2,-1,-.1),(0,-.4,-1)); ECR=N((.62,-.62,-.50),(.12,-.86,-.46),(.05,-1,-.1),(0,-.2,-1)); BOU=dict(fL=(.07,-.12,.36,4,60),fR=(.07,-.06,.40,4,66))
        def plunge(t):
            P=keys([(0,A(L0.set(hz=.10,hlean=10,slean=22,look=(0,34,0),**BOU),FIL_)),(.62,A(L0.set(hz=.10,hlean=12,slean=26,look=(0,38,0),**BOU),FIL_)),(.88,A(L0.set(hz=.12,hlean=24,slean=30,look=(0,12,0),**BOU),ETR),out),(1.12,A(L0.set(hz=.14,hlean=20,slean=24,look=(0,18,0),**vide(.30,70)),ETR)),(1.22,A(L0.set(hz=-.20,hlean=20,slean=40,look=(0,-22,0),fL=(.10,-.12,.0,8,30),fR=(.10,.12,.0,8,56)),ECR),out),(1.46,A(L0.set(hz=-.16,hlean=16,slean=34,look=(0,-30,12),fL=(.10,-.12,.0,8,30),fR=(.10,.12,.0,8,56)),ECR)),(PLUNGE,L0)])(t); k=1-ss(.85,1.0,t); return P.add(sroll=2.4*sin(2*pi*t/1.1)*k,tw=5*sin(2*pi*t/1.5)*k)
        G['Plunge']=(plunge,PLUNGE,0,30)
        # --- sur le dos, le ventre offert : elle bat des bras et des pieds, puis se retourne d'un coup de reins
        DOS=dict(tp=(.10,.62),hlean=0,slean=-4); BAT=lambda s:N((.80,-.70,.25*s),(.10+.25*s,-1,.20*s),(.1,-1,.4*s),(0,-.2,1)); PIE=lambda s:dict(fL=(.08,-.34-.08*s,.30+.10*s,4,30),fR=(.08,-.34+.08*s,.30-.10*s,4,30))
        def flop(t):
            w=sin(2*pi*t/.52); D=A(L0.set(tum=-90,tz=-.02,hz=-.06,look=(10*w,20,12*w),**DOS,**PIE(w)),BAT(w),BAT(-w)); return keys([(0,A(L0.set(tum=-28,look=(0,-20,0),**DOS,**vide()),N((.9,-.2,.5),(.6,-.4,.7),(.4,-.6,.6),(0,-1,0)))),(.20,D.set(tum=-90),inn),(.28,D.set(tum=-83),out),(.36,D),(2.46,D),(2.62,D.set(tum=-104,tz=.02)),(2.86,A(L0.set(tum=8,hz=-.10,look=(0,-14,0),**{**DOS,'slean':24}),ECR),out),(FLOP,L0.set(tp=(.10,.62)))])(t)
        G['Flop']=(flop,FLOP,0,30)
        # --- un revers : la main sort de la manche, ongles en avant (un doigt frappe en meme temps, voir doigts.py)
        HA=N((.10,-.90,.55),(-.80,-.35,.70),(-.7,-.3,.8),(0,-.8,.6)); GIF=N((.92,-.60,.02),(.80,-.62,-.08),(.8,-.6,-.2),(.4,-.3,-1))
        G['Claw']=(keys([(0,L0),(.17,A(L0.set(tw=-22,slean=2,look=(10,0,-8)),MAN(),HA),out),(.28,A(L0.set(tw=16,slean=16,look=(-8,-8,4)),MAN(),GIF),inn),(.42,A(L0.set(tw=22,slean=14,look=(-8,-6,6)),MAN(),GIF)),(CLAW,L0)]),CLAW,0,30)
        # --- ses doigts sortent d'abord ; elle suit, pliee en deux, puis se redresse
        G['Rise']=(keys([(0,A(L0.set(hz=.0,hlean=34,slean=60,look=(0,30,0)),MAN())),(.80,A(L0.set(hz=.02,hlean=30,slean=54,look=(0,24,0)),MAN())),(1.04,A(L0.set(hz=.12,slean=-2,look=(0,-8,-14)),MAN()),out),(RISE,L0)]),RISE,0,30)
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
