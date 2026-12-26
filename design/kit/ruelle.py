"""Le kit de Bourbon Alley : le cinquieme univers de l'editeur de cartes, les annees trente, leurs rues de brique et leurs toits.

    python3 design/kit/planche-ruelle.py                                 (la planche, et ou est chaque matiere)
    Blender -b --factory-startup -P design/kit/ruelle.py                -> src/assets/kit/alley.glb
    Blender -b --factory-startup -P design/kit/ruelle.py -- vignettes   -> src/assets/editor/objets/alley/ aussi

Memes regles, memes reperes et memes coupes que western.py, tower.py, castle.py et villa.py. Il n'y a ici que les pieces dont la forme change ;
pour les autres (sol, plafond, barreaux…), celles du western servent, habillees par Bourbon Alley. Un habillage peut avoir
les siennes (Dress.form, src/app/craft/dresses-alley.ts) : « brut/… » au garage, a l'entrepot et a la cave, « nu/… » pour des
carreaux, « fer/… » dehors ; et une facade d'etage n'a pas de soubassement : « haut/… » (shapeOf, src/app/craft/rim-pieces.ts)."""
import importlib.util,math,os,sys
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE); sys.path.insert(0,os.path.join(HERE,'..','decors'))
import bpy
import villa,western
from castle import back,coping,pyramid,turned
from villa import E,ARC,across,along,around,cap,globe,imposte,key,mold,pan,sill
from western import Kit,H,TALL,STOREY,W0,W1,OPEN,ROOT,bake,listed
import pancartes
OUT=os.path.join(ROOT,'src','assets','kit','alley.glb'); PRE='alley/'
P={}
def piece(name):
    def go(f): k=Kit(); f(k); P[name]=k; return f
    return go
# ---- murs : dedans, plinthe, lambris, cimaise, papier (deux metres juste) et moulure ; dehors, soubassement, brique et bandeau
SKIRT=((0,E),(.13,E),(.165,0)); DADO=((.95,0),(.975,E),(1.035,E),(1.07,0)); FRIEZE=((3.07,0),(3.07,.02),(3.2,.02)); COVE=((3.2,.02),(3.31,.065),(TALL,.065)); FIELD=3.07
BASE=((0,E),(.4,E),(.44,0)); LIP=STOREY-.004; FOOT=((-.004,E),(.08,E),(.11,0)); BAND=((3.65,0),(3.68,E),(LIP,E),(LIP,0),(STOREY,0)); TOP=3.65   # (le bandeau s'arrete 4 mm plus bas : le dessus d'un escalier qui arrive la ne se confond pas avec lui)
def skin(k,x0,x1,out,y0=0,y1=9):
    """la peau d'un mur entre deux hauteurs ; « out » : dehors, et « haut » a l'etage, ou le bandeau du dessous finit en moulure"""
    part=lambda a,b,slot,top:min(b,y1)-max(a,y0)>1e-6 and pan(k,x0,x1,max(a,y0),min(b,y1),H,slot,top)
    if out: foot=FOOT if out=='haut' else BASE; mold(k,x0,x1,foot,'base',.16 if out=='haut' else .49,y0 or -1,y1); part(foot[-1][0],TOP,'siding',TOP); mold(k,x0,x1,BAND,'band',.25,y0,y1); return
    mold(k,x0,x1,SKIRT,'skirt',.23,y0,y1); part(.165,.95,'low',1.05); mold(k,x0,x1,DADO,'dado',.22,y0,y1); part(1.07,FIELD,'high',FIELD); mold(k,x0,x1,FRIEZE,'crown',.22,y0,y1); mold(k,x0,x1,COVE,'crown',.49,y0,y1)
def panel(k,x):
    """le champ d'un panneau du lambris, en relief entre ses moulures peintes"""
    e,O,I=.018,(x+.195,x+.83,.21,.875),(x+.235,x+.79,.25,.835); L=lambda a,b,c,d:[(a,c),(b,c),(b,d),(a,d)]; O,I=L(*O),L(*I); uv=lambda *P:[(u-x,1.05-y) for u,y in P]
    k.face([(*p,H+e) for p in I],'low',uv(*I))
    for i in range(4): p,q,m,n=O[i],O[(i+1)%4],I[(i+1)%4],I[i]; k.face([(*p,H),(*q,H),(*m,H+e),(*n,H+e)],'low',uv(p,q,m,n))
BOARD=((0,E),(.12,E),(.145,0))
def bare(k,x0,x1,out,y0=0,y1=9):
    """un mur nu : une plinthe, et une seule matiere jusqu'au plafond (ou deux : une bande peinte jusqu'a un metre)"""
    part=lambda a,b,slot:min(b,y1)-max(a,y0)>1e-6 and pan(k,x0,x1,max(a,y0),min(b,y1),H,slot,3)
    mold(k,x0,x1,BOARD,'skirt',.2,y0,y1); part(.145,1,'low'); part(1,TALL,'high')
# ---- ouvertures : celles du western, au centimetre
INNER=((0,.025),(.045,.05),(.11,.05),(.11,0)); OUTER=((0,.05),(.12,.05),(.12,0)); BATTEN=((0,.03),(.07,.03),(.07,0))
def rim(y0,y1): h=(y0+y1)/2; return[(W0,y0),(W0,h),(W0,y1),(W1,y1),(W1,h),(W1,y0)]   # le bord d'une ouverture, coupe a mi-hauteur
def lintel(k,y,h=.25,e=.03):
    """une plate-bande de pierre, evasee, et sa clef"""
    F=[(W0-.05,y),(W1+.05,y),(W1+.15,y+h),(W0-.15,y+h)]; k.face([(*p,H+e) for p in F],'casing',[(p[0],.12+y+h-p[1]) for p in F])
    for (a,c),(b,d) in zip(F,F[1:]+F[:1]): k.quad((b,d,H+e),(a,c,H+e),(a,c,H),(b,d,H),'casing',v0=.1,cut=2)
    key(k,y,y+h+.04,'casing',.065)
def door(k,out):
    """un chambranle, une imposte de quatre carreaux, et une petite corniche"""
    y=OPEN['porte'][1]; slot,line=('casing',OUTER) if out else('trim',INNER); w,top=line[-1][0],y+.32
    skin(k,0,W0-.1,out); skin(k,W1+.1,2,out); skin(k,W0-.1,W1+.1,out,top+.05); along(k,[(W0,0),(W0,1.4),(W0,y)],line,slot); along(k,[(W1,y),(W1,1.4),(W1,0)],line,slot); along(k,[(W0,y),(W0,top),(W1,top),(W1,y)],line,slot,0); imposte(k,slot,y,top); cap(k,top+w-(.02 if out else 0),slot,w+.03)
def window(k,out,y0,y1):
    """dedans, un chambranle et une tablette ; dehors, un linteau et un appui de pierre dans la brique"""
    if out: skin(k,0,W0,out); skin(k,W1,2,out); skin(k,W0,W1,out,y1); skin(k,W0,W1,out,0,y0-.09); along(k,rim(y0,y1),((0,0),),'casing'); lintel(k,y1); sill(k,y0,'casing',.1,.09,.075); return
    skin(k,0,W0-.1,out); skin(k,W1+.1,2,out); skin(k,W0-.1,W1+.1,out,y1+.05); skin(k,W0-.1,W1+.1,out,0,y0-.05); along(k,rim(y0,y1),INNER,'trim'); cap(k,y1+.11,'trim',.14); sill(k,y0,'trim',.14,.05,.07)
def arcade(k,out,wall=skin,line=None,top=FIELD):
    """la meme arche que partout : une salle d'un autre univers, de l'autre cote, ne laisse aucun jour"""
    slot,m,top=('casing','siding',TOP) if out else('trim','high',top); line=line or(OUTER if out else INNER); w=line[-1][0]-.01
    wall(k,0,W0-w,out); wall(k,W1+w,2,out); wall(k,W0-w,W1+w,out,top); [pan(k,a,b,2.45,top,H,m,top) for a,b in((W0-w,W0),(W1,W1+w))]
    for (a,ya),(b,yb) in zip(ARC,ARC[1:]): k.face([(a,ya,H),(b,yb,H),(b,top,H),(a,top,H)],m,[(a,top-ya),(b,top-yb),(b,0),(a,0)])
    along(k,[(W0,0),(W0,1.3)]+ARC+[(W1,1.3),(W1,0)],line,slot)
# ---- la baie : une devanture de bois peint ; sa vitre et son soubassement, qui se brisent, sont a part (src/app/render/alley-glass.ts)
def coat(k,a,b,c,d,slot):
    """une face peinte : a b c d dans le sens direct ; le champ d'un panneau de la planche, sans ses moulures, pose bout a bout"""
    m=lambda p,q,t:tuple(x+(y-x)*t for x,y in zip(p,q)); P=lambda u,v:m(m(a,b,u),m(d,c,u),v); w,h=math.dist(a,b),math.dist(a,d); step=1.7 if min(w,h)<.1 else .8; n,l=(max(1,math.ceil(q/step-1e-6)) for q in(w,h)); u1,v1=(.2+min(.6,q) for q in(w/n,h/l))
    for i in range(n):
        for j in range(l): (u,v),(s,t)=(i/n,j/l),((i+1)/n,(j+1)/l); k.face([P(u,v),P(s,v),P(s,t),P(u,t)],slot,[(.2,v1),(u1,v1),(u1,.2),(.2,.2)])
def block(k,lo,hi,slot,no=''):
    """une boite peinte ; « no » comme Kit.box"""
    (a,b,c),(x,y,z)=lo,hi; F=dict(S=((a,b,z),(x,b,z),(x,y,z),(a,y,z)),E=((x,b,z),(x,b,c),(x,y,c),(x,y,z)),W=((a,b,c),(a,b,z),(a,y,z),(a,y,c)),T=((a,y,z),(x,y,z),(x,y,c),(a,y,c)),B=((a,b,c),(x,b,c),(x,b,z),(a,b,z)))
    [coat(k,*q,slot) for n,q in F.items() if n not in no]
def sash(k,slot):
    """le cadre pris dans l'ouverture : celui de la villa, aux mesures du western"""
    q=Kit(); villa.glasshouse(q,False,lambda *a:None); [k.face(p,slot,u) for p,s,u in q.f if s=='iron']
def shop(k,out):
    y,s=OPEN_BAY,'leaf'; skin(k,0,2,out,y+.32)
    for a in(0,W1):   # deux pilastres, leur socle et leur chapiteau
        b=a+W0; block(k,(a,0,H),(b,.5,H+.068),s,'B'); block(k,(a,.5,H),(b,3.01,H+.045),s,'TB'); block(k,(a+.05,.62,H+.045),(b-.05,2.89,H+.057),s); block(k,(a,3.01,H),(b,y,H+.072),s)   # (le chapiteau au-dessus de 3 m, ou la vue de haut coupe les murs)
    block(k,(0,y,H),(2,y+.26,H+.055),s,'T'); L=((y+.26,.055),(y+.285,.08),(y+.32,.08),(y+.32,0))   # le bandeau d'enseigne, sans un mot, et sa corniche
    for (ya,a),(yb,b) in zip(L,L[1:]): coat(k,(0,ya,H+a),(2,ya,H+a),(2,yb,H+b),(0,yb,H+b),s)
    for x,sg in((0,-1),(2,1)): F=[(q,p) for p,q in L]+[(0,y+.26)]; F=[(x,q,H+p) for p,q in F]; k.face(F if sg<0 else F[::-1],s,[(.3+p[2]-H,.3+y+.32-p[1]) for p in(F if sg<0 else F[::-1])])
    coat(k,(W0,0,H),(W0,0,0),(W0,y,0),(W0,y,H),s); coat(k,(W1,0,0),(W1,0,H),(W1,y,H),(W1,y,0),s); coat(k,(W0,y,0),(W1,y,0),(W1,y,H),(W0,y,H),s)
    k.quad((W0,.03,H),(W1,.03,H),(W1,.03,0),(W0,.03,0),'casing',v0=.05,cut=2); k.quad((W0,0,H),(W1,0,H),(W1,.03,H),(W0,.03,H),'casing',v0=.05,cut=2); sash(k,s)
OPEN_BAY=3.1
def bay(k,wall=skin): q=Kit(); villa.glasshouse(q,False,wall); [k.face(p,'trim' if s=='iron' else s,u) for p,s,u in q.f]
for pre,out in(('mur',False),('facade',True),('haut/facade','haut')):
    @piece(pre)
    def _(k): skin(k,0,1,out); out or panel(k,0)
    piece(pre+'-porte')(lambda k:door(k,out)); piece(pre+'-arche')(lambda k:arcade(k,out)); piece(pre+'-baie')(lambda k:shop(k,out) if out else bay(k))
    for name in('fenetre','vitre'): piece(pre+'-'+name)(lambda k:window(k,out,*OPEN[name]))
piece('nu/mur')(lambda k:skin(k,0,1,False))
piece('brut/mur')(lambda k:bare(k,0,1,False)); piece('brut/mur-arche')(lambda k:arcade(k,False,bare,BATTEN,3)); piece('brut/mur-baie')(lambda k:bay(k,bare))
for name,(y0,y1) in OPEN.items():
    @piece('brut/mur-'+name)
    def _(k):
        bare(k,0,W0-.06,False); bare(k,W1+.06,2,False); bare(k,W0-.06,W1+.06,False,y1); along(k,rim(y0,y1),BATTEN,'trim')
        if y0: bare(k,W0-.06,W1+.06,False,0,y0-.05); sill(k,y0,'trim',.08,.05,.05)
# ---- angles sortants (quart x > 0, z > 0), et le mur devant un plancher coupe
@piece('angle')
def _(k):   # un montant de bois, et les moulures qui tournent autour
    r,b=H+.02,-.02
    for line,s,v in((SKIRT,'skirt',.23),(DADO,'dado',.22),(FRIEZE,'crown',.22),(COVE,'crown',.49),(((TALL,.065),(TALL,0),(STOREY,0)),'crown',.5)): around(k,line,s,v)
    def side(q):
        for y0,y1 in((.13,.965),(1.05,2.1),(2.1,3.07)): q.quad((b,y0,r),(r,y0,r),(r,y1,r),(b,y1,r),'trim',True,u0=.032,cut=2); q.quad((b,y0,H-.01),(b,y0,r),(b,y1,r),(b,y1,H-.01),'trim',True,u0=.032,cut=2)
    side(k); across(k,side)
@piece('brut/angle')
def _(k):
    around(k,BOARD,'skirt',.2); side=lambda q:[pan(q,0,H,a,b,H,s,3) for a,b,s in((.145,1,'low'),(1,STOREY,'high'))]; side(k); across(k,side)
@piece('angle-facade')
def _(k):   # une chaine de pierres, longues d'un cote et courtes de l'autre ; au pied et en haut, longues des deux
    r=H+.045; n=7; Y=[0]+[.44+3.21*i/n for i in range(n+1)]+[STOREY]; reach=lambda i,side:-.055 if i in(0,n+1) or(i+side)%2 else -.002 if i==n-1 else .06   # (n-1 : a hauteur de la couvertine d'un mur bas, qui finit dedans)
    def side(q,f):
        for i,(a,b) in enumerate(zip(Y,Y[1:])):
            x=reach(i,f); q.quad((x,a,r),(r,a,r),(r,b,r),(x,b,r),'corner',u0=.05,v0=.02,cut=2); q.quad((x,a,H-.01),(x,a,r),(x,b,r),(x,b,H-.01),'corner',u0=.05,v0=.02,cut=2)
            if x>0: pan(q,0,x,a,b,H,'siding',TOP)
            if i<=n:
                u=reach(i+1,f); c,d=sorted((x,u)); L=[(c,b,r),(d,b,r),(d,b,H),(c,b,H)]
                if u!=x: q.quad(*(L if x<u else L[::-1]),'corner',v0=.05)
    side(k,0); across(k,lambda q:side(q,1)); k.quad((0,STOREY,r),(r,STOREY,r),(r,STOREY,0),(0,STOREY,0),'corner',v0=.05)
piece('bande')(lambda k:mold(k,0,1,((TALL,.065),(TALL,0),(STOREY,0),(STOREY,E)),'crown',.52))
@piece('brut/bande')
def _(k): pan(k,0,1,TALL,STOREY,H,'high',3); mold(k,0,1,((STOREY,0),(STOREY,E)),'skirt',.2)
# ---- la corniche sous un toit plat, posee a part (src/app/craft/cornices.ts) ; de la ligne du mur jusqu'a 17 cm devant lui
CROWN=((3.43,0),(3.5,.05),(3.6,.05),(3.6,.14),(3.685,.14),(3.77,.17),(STOREY+.003,.04))
def dentil(k,x0,x1,no='NT',z=H+.05): k.box((x0,3.503,z),(x1,3.6,H+.11),'corner',no)
@piece('corniche-toit')
def _(k):
    mold(k,0,1,CROWN[:4],'corner',.45); mold(k,0,1,CROWN[3:],'corner',.44); y=CROWN[-1][0]; k.quad((0,y,H+.04),(1,y,H+.04),(1,STOREY,0),(0,STOREY,0),'corner',v0=.05,cut=2); [dentil(k,.2*i+.045,.2*i+.155) for i in range(5)]
@piece('corniche-toit-angle')
def _(k):
    around(k,CROWN[:4],'corner',.45); around(k,CROWN[3:],'corner',.44); y,r=CROWN[-1][0],H+.04; side=lambda q:q.face([(0,STOREY,0),(0,y,r),(r,y,r)],'corner',[(.05,.27),(.05,.05),(.27,.05)]); side(k); across(k,side); d=H+.11
    k.box((.045-.02,3.503,H+.05),(.13,3.6,d),'corner','NT'); across(k,lambda q:q.box((.045-.02,3.503,H+.05),(.13,3.6,d),'corner','NT'))
    def side(q): q.quad((.19,3.503,d),(d,3.503,d),(d,3.6,d),(.19,3.6,d),'corner',u0=.05,v0=.05); q.quad((.19,3.503,H+.05),(.19,3.503,d),(.19,3.6,d),(.19,3.6,H+.05),'corner',u0=.05,v0=.05)
    side(k); across(k,side); k.quad((.19,3.503,.19),(d,3.503,.19),(d,3.503,d),(.19,3.503,d),'corner',u0=.05,v0=.05)
@piece('corniche-toit-bout')
def _(k): F=[(0,y,H+e) for y,e in CROWN]+[(0,CROWN[-1][0],H)]; k.face(F,'corner',[(.1+z-H,4-y) for _,y,z in F])
# ---- couvertines, parapet de brique, fers
piece('chaperon')(lambda k:coping(k,2.93,3.02,3.12,'corner',.04)); piece('chaperon-angle')(lambda k:pyramid(k,H+.08,2.92,3.05,3.2,'corner'))
@piece('parapet')
def _(k): side=lambda q:pan(q,0,1,0,.8,H,'siding',.8); side(k); back(k,side,1); coping(k,.78,.85,.92,'corner')
@piece('parapet-angle')
def _(k): k.box((-.235,0,-.235),(.235,.88,.235),'siding','TB'); pyramid(k,.285,.88,.97,1.06,'corner')
def rod(k,x,y0,y1,z=0,r=.011,slot='rail'): k.box((x-r,y0,z-r),(x+r,y1,z+r),slot,'TB',cut=2)
@piece('balustrade')
def _(k):
    for a,b,r in((.89,.95,.028),(.74,.765,.012),(.1,.13,.014)): k.box((0,a,-r),(1,b,r),'rail','EW')
    [rod(k,.1+.2*i,.13,.89) for i in range(5)]
def post(k,high=.98,r=.032): k.box((-r-.03,0,-r-.03),(r+.03,.05,r+.03),'rail','B'); rod(k,0,.05,high+.015,0,r); globe(k,high-.02,.06,'rail')
piece('potelet')(post)
@piece('poteau')
def _(k):   # une colonne de fonte
    k.box((-.13,0,-.13),(.13,.14,.13),'rail','B'); k.box((-.13,3.24,-.13),(.13,TALL,.13),'rail','T'); L=((.14,.12),(.3,.078),(1.7,.075),(3.05,.07),(3.24,.13)); n=8; P=lambda i,r:(r*math.cos(2*math.pi*i/n),-r*math.sin(2*math.pi*i/n))
    for (ya,a),(yb,b) in zip(L,L[1:]):
        for i in range(n): (x,z),(u,w),(p,q),(s,t)=P(i,a),P(i+1,a),P(i+1,b),P(i,b); k.face([(x,ya,z),(u,ya,w),(p,yb,q),(s,yb,t)],'rail',[(.05,.1+yb-ya),(.12,.1+yb-ya),(.12,.1),(.05,.1)])
@piece('frise')
def _(k): k.box((0,3.2,-.05),(1,TALL,.05),'rail','TEW',cut=2); k.box((0,2.98,-.014),(1,3.01,.014),'rail','EW'); [rod(k,.125+.25*i,3.01,3.2) for i in range(4)]
# ---- le battant : un panneau en bas, une vitre en haut ; memes gonds que celui du western
@piece('battant')
def _(k):   # accroche en x = 0, ferme le long de x
    w,z,d,y0,y1=.8,.028,.012,.02,2.46; A,B=.13,w-.13; b=.035; HOLES=((.26,.86,'leaf'),(1.12,2.3,'glass'))
    def strip(q,a,c,e,f,tall):   # (le cadre d'un panneau peint : une bande de 9 cm, dans un sens ou dans l'autre)
        n=(f-e if tall else c-a); n=min(.92,n); U=[(.035,.04+n),(.125,.04+n),(.125,.04),(.035,.04)] if tall else [(.04,.125),(.04+n,.125),(.04+n,.035),(.04,.035)]; q.face([(a,e,z),(c,e,z),(c,f,z),(a,f,z)],'leaf',U)
    def side(q):
        for a,c in((0,A),(B,w)): [strip(q,a,c,e,f,True) for e,f in((y0,.86),(.86,1.7),(1.7,y1))]
        for e,f in((y0,.26),(.86,1.12),(2.3,y1)): strip(q,A,B,e,f,False)
        for e,f,slot in HOLES:
            O=[(A,e),(B,e),(B,f),(A,f)]; I=[(A+b,e+b),(B-b,e+b),(B-b,f-b),(A+b,f-b)]
            if slot=='glass': q.face([(*p,d) for p in I],'glass',[(.3+x,2.6-y) for x,y in I]); m=w/2; q.box((m-.012,e+b,d),(m+.012,f-b,d+.01),'leaf','NTB',cut=2)
            else: coat(q,*[(*p,d) for p in I],'leaf')
            for i,(u,v) in enumerate((((.04,.96),(.815,.84)),((.815,.84),(.04,.96)),((.04,.96),(.185,.16)),((.185,.16),(.04,.96)))):   # les biseaux : sombres en haut et a gauche, clairs en bas et a droite, comme sur la planche
                j=(i+1)%4; flat=i%2==0; U=[(u[0],v[1]),(u[1],v[1]),(u[1],v[0]),(u[0],v[0])] if flat else[(u[1],v[1]),(u[1],v[0]),(u[0],v[0]),(u[0],v[1])]; q.face([(*O[i],z),(*O[j],z),(*I[j],d),(*I[i],d)],'leaf',U)
        q.quad((B+.03,.93,z+.004),(w-.03,.93,z+.004),(w-.03,1.2,z+.004),(B+.03,1.2,z+.004),'iron',u0=.1); L=[(B+.035,1.03),(B+.095,1.03),(B+.095,1.09),(B+.035,1.09)]; C=(B+.065,1.06,z+.055)
        for i in range(4): q.face([(*L[i],z+.004),(*L[(i+1)%4],z+.004),C],'iron',[(.1,.2),(.16,.2),(.13,.14)])
    side(k); q=Kit(); side(q); [k.face([(x,y,-c) for x,y,c in pts][::-1],s,u[::-1]) for pts,s,u in q.f]   # (les gonds restent en x = 0)
    for x,sg in((0,1),(w,-1)): coat(k,*[(x,p,c) for p,c in((y0,-z*sg),(y0,z*sg),(y1,z*sg),(y1,-z*sg))],'leaf')
    coat(k,(0,y1,z),(w,y1,z),(w,y1,-z),(0,y1,-z),'leaf')
# ---- escaliers : 2 x 6 m, montent vers le nord (-z), d'un etage ; pleins, comme ce qui arrete les corps et les balles
N=western.N; UP=STOREY/6; NOSE=lambda z:(6-z)*UP+STOREY/N   # la pente qui passe par le nez des marches
def flight(k,riser,lip,l):
    """les marches (leur nez se ferme en biais dessous) et le dos"""
    r,t,o=STOREY/N,6/N,.025
    for i in range(N):
        z=6-i*t; y=i*r; h=y+r
        for a in(0,1): b=a+1; k.quad((a,y,z),(b,y,z),(b,h-l,z),(a,h-l,z),riser,v0=.05,cut=2); k.quad((a,h-l,z),(b,h-l,z),(b,h,z+o),(a,h,z+o),lip,v0=.05,cut=2); k.quad((a,h,z+o),(b,h,z+o),(b,h,z-t),(a,h,z-t),'step',v0=.02,cut=2)
    pan(q:=Kit(),0,2,0,STOREY-.01,0,'low',2); [k.face([(2-x,y,0) for x,y,_ in pts],s,u) for pts,s,u in q.f]   # le dos, sous le palier
def flanks(k,lo,hi,e,d,more=None):
    """les flancs, et un limon qui cache le bout des marches : « lo », « hi » autour de leur nez, de « e » dehors a « d » dedans"""
    def side(k):   # vu du dehors, le bas de la pente a gauche : u avance avec la montee
        for m in range(6):
            a,b=m*UP+.02,(m+1)*UP+.02; c=m+(2-a)/(b-a)
            for L in([(m,0),(m+1,0),(m+1,b),(m,a)],) if b<=2 else([(m,0),(m+1,0),(m+1,2),(c,2),(m,a)],[(c,2),(m+1,2),(m+1,b)]) if a<2 else([(m,0),(m+1,0),(m+1,2),(m,2)],[(m,2),(m+1,2),(m+1,b),(m,a)]): high=max(y for _,y in L)>2.001; k.face([(u,y,0) for u,y in L],'low',[(u-m//2*2,(4 if high else 2)-y) for u,y in L])
        f=lambda u,h:max(0,NOSE(max(.3,6-u))+h); S=[-.03,1.5,3,4.5,5.7,6.01]   # (il part juste devant le premier nez, et finit a plat au bord du palier)
        for a,b in zip(S,S[1:]):
            n=math.hypot(b-a,(b-a)*UP); V=lambda h,v:[(0,v),(n,v),(n,v-h),(0,v-h)]; g=hi-lo
            k.face([(a,f(a,lo),e),(b,f(b,lo),e),(b,f(b,hi),e),(a,f(a,hi),e)],'wood',V(g*.84,.5)); k.face([(a,f(a,hi),e),(b,f(b,hi),e),(b,f(b,hi),d),(a,f(a,hi),d)],'wood',V(e-d,.2))
            k.face([(b,f(b,lo),d),(a,f(a,lo),d),(a,f(a,hi),d),(b,f(b,hi),d)],'wood',V(g*.84,.5)); k.face([(a,f(a,lo),0),(b,f(b,lo),0),(b,f(b,lo),e),(a,f(a,lo),e)],'wood',V(e,.1))
        for o,sg in((S[0],1),(S[-1],-1)): L=[(o,f(o,lo)*(sg<0),d),(o,f(o,lo)*(sg<0),e),(o,f(o,hi),e),(o,f(o,hi),d)]; U=[(.05,.24),(.18,.24),(.18,.03),(.05,.03)]; k.face(L[::sg],'wood',U[::sg])
        if more: more(k)
    turned(k,side,lambda u,y,e:(2+e,y,6-u)); q=Kit(); side(q); [k.face([(-e,y,6-u) for u,y,e in pts][::-1],s,c[::-1]) for pts,s,c in q.f]
@piece('escalier')
def _(k): flight(k,'trim','step',.05); flanks(k,-.2,.09,.03,-.1)
@piece('fer/escalier')
def _(k):   # des marches de caillebotis, noir dessous ; un grillage tendu sur des montants de fer
    def posts(k):
        for u in(2,4,5.97): h=NOSE(6-u)-.1; k.box((u-.03,0,0),(u+.03,min(h,STOREY-.02),.02),'rail','NTB',cut=2)
        k.box((.6,0,0),(6,.05,.02),'rail','NEB',cut=2)
    flight(k,'trim','rail',.045); flanks(k,-.2,.045,.03,-.035,posts)
def bar(k,x,h,w,g,slot,S=(5.9,4.5,3,1.5,0)):
    """une barre qui suit la pente, a « h » au-dessus des marches"""
    y=lambda z,h:NOSE(z)-STOREY/N+h; B=((-w,h-g),(w,h-g),(w,h),(-w,h))
    for z1,z2 in zip(S,S[1:]):
        n=math.hypot(z1-z2,(z1-z2)*UP)
        for i in range(4): (a,h),(b,g)=B[i],B[(i+1)%4]; l=math.hypot(a-b,h-g); k.face([(x+a,y(z1,h),z1),(x+b,y(z1,g),z1),(x+b,y(z2,g),z2),(x+a,y(z2,h),z2)][::-1],slot,[(0,.05),(0,.05+l),(n,.05+l),(n,.05)][::-1])
    k.face([(x+a,y(0,h),0) for a,h in B][::-1],slot,[(.1,.2),(.2,.2),(.2,.12),(.1,.12)][::-1])
for n,x in(('rampe-o',.05),('rampe-e',1.95)):
    slope=lambda z:NOSE(z)-STOREY/N
    @piece(n)
    def _(k):   # une main courante de bois sur des barreaux de fer, et le poteau de depart
        bar(k,x,.92,.045,.075,'wood')
        for i in range(17): z=5.66-i/3; rod(k,x,slope(z)+.2,slope(z)+.86,z,.014)
        q=Kit(); r=.055; q.box((-r,0,-r),(r,1.06,r),'wood','TB',cut=2); q.box((-r-.015,1.06,-r-.015),(r+.015,1.1,r+.015),'wood'); pyramid(q,r-.01,1.1,1.13,1.17,'wood'); [k.face([(a+x,b,c+5.9) for a,b,c in pts],s,u) for pts,s,u in q.f]
    @piece('fer/'+n)
    def _(k):   # deux barres, un montant toutes les trois marches
        bar(k,x,.92,.02,.04,'rail'); bar(k,x,.5,.012,.024,'rail'); [rod(k,x,slope(z),slope(z)+.89,z,.014) for z in(5.05,4.15,3.25,2.35,1.45,.55)]
        q=Kit(); post(q,1.0,.03); [k.face([(a+x,b,c+5.9) for a,b,c in pts],s,u) for pts,s,u in q.f]
# ---- un toit a deux pentes, choisi a la main : celui de la villa, sans ses modillons ; rives et faitage de fer, dessous de bois
def recast(n,k,**to): q=Kit(); [q.face(p,to.get(s,s),u) for p,s,u in k.f]; P[n]=q
recast('toit-bas',villa.copper('toit-bas'),eave='iron')
for n in('toit-cote-o','toit-cote-e','toit-coin-o','toit-coin-e'): recast(n,villa.P[n],eave='iron')
@piece('faitage')
def _(k):   # il touche la pente, et se ferme la ou une rive le coupe (place-pieces.ts)
    r,y,lo=.2,western.EA+western.TH+.06,western.ry(-.2)+western.TH-.01
    for q in([(0,lo,r),(1,lo,r),(1,y,0),(0,y,0)],[(1,lo,-r),(0,lo,-r),(0,y,0),(1,y,0)]): k.quad(*q,'iron')
    for x,L in((.581,(-r,r)),(.419,(r,-r))): k.face([(x,lo,L[0]),(x,lo,L[1]),(x,y,0)],'iron',[(.1,.3),(.5,.3),(.3,.15)])
# ---- le cadre d'une enseigne et la chaine d'un lustre
recast('panneau',western.P['panneau'],corner='rail'); recast('chaine',western.P['chaine'],eave='iron')
# ---- les objets : ceux de la ruelle, et les deux pancartes
def sheet():
    s=importlib.util.spec_from_file_location('planche_ruelle',os.path.join(HERE,'planche-ruelle.py')); a=importlib.util.module_from_spec(s); s.loader.exec_module(a); return a
OWN=list(pancartes.SIGNS['alley'].items())
ALL=listed('alley-pieces.mjs'); L=[n for n in ALL if n not in dict(OWN)]
WHOLE={'chat':('chat-ruelle',[('tete-chat',(0,.35,.05)),('queue-chat',(0,.05,-.15))]),'pigeon':('pigeon',[('tete-pigeon',(0,.12,.1))])}   # la carte officielle anime leur tete a part
HUNG=['suspension','lustre']; REDONE=list(WHOLE)+['applique']+HUNG
TAKEN=[n for n in L if n not in WHOLE]+[n for a,b in WHOLE.values() for n in(a,*[c for c,_ in b])]
def shorter():
    """la planche du kit est plus courte : chaque image a change de place"""
    a=sheet(); lost=set()
    for o in bpy.data.objects:
        if o.type!='MESH' or not o.name.startswith(PRE) or o.name.removeprefix(PRE) in P or not o.data.uv_layers: continue   # (les pieces ne montrent pas la planche)
        me=o.data; uv=me.uv_layers[0].data
        for f in me.polygons:
            Q=[(uv[i].uv[0]*1024,(1-uv[i].uv[1])*2560) for i in f.loop_indices]; cx,cy=(sum(q[k] for q in Q)/len(Q) for k in(0,1)); to=a.moved(cx,cy)
            if to is None: lost.add(o.name); to=(cx,cy%1280)
            for i,(x,y) in zip(f.loop_indices,Q): uv[i].uv=((x+to[0]-cx)/1024,1-(y+to[1]-cy)/a.HIGH)
    print('IMAGES PERDUES',sorted(lost))
def joined():
    for n,(body,parts) in WHOLE.items():
        o=bpy.data.objects[PRE+body]
        for q,(x,y,z) in parts: p=bpy.data.objects[PRE+q]; p.data.transform(__import__('mathutils').Matrix.Translation((x,-z,y)))
        bpy.ops.object.select_all(action='DESELECT'); [bpy.data.objects[PRE+q].select_set(True) for q in(body,*[c for c,_ in parts])]; bpy.context.view_layer.objects.active=o; bpy.ops.object.join(); o.name=PRE+n
def hung():
    """sur la carte officielle, les plafonds sont plus hauts : le fil de l'abat-jour et la chaine du lustre raccourcissent, pour 3,40 m"""
    from mathutils import Matrix
    for v in bpy.data.objects[PRE+'suspension'].data.vertices: v.co.z=min(v.co.z,.95)-.95
    for v in bpy.data.objects[PRE+'lustre'].data.vertices: v.co.z+=.75 if v.co.z<-.8 else 0
def bulbs(sc):
    """les ampoules, que la carte officielle allume a part"""
    a=sheet(); X,Y=a.cell('bulb'); mt=next(m for m in bpy.data.materials if m.name=='planche')
    for n,(x,y,z),r in(('applique',(0,.03,0),.1),('suspension',(0,-.93,0),.11)):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=6,ring_count=4,radius=r,location=(x,-z,y)); b=bpy.context.active_object; bpy.ops.object.transform_apply(); me=b.data; o=bpy.data.objects[PRE+n]
        me.uv_layers[0].name=o.data.uv_layers[0].name
        for u in me.uv_layers[0].data: u.uv=((X+32)/1024,1-(Y+32)/a.HIGH)
        c=me.color_attributes.new(o.data.color_attributes[0].name,'BYTE_COLOR','CORNER'); c.data.foreach_set('color',[1.0]*4*len(me.loops)); me.materials.append(mt)
        bpy.ops.object.select_all(action='DESELECT'); b.select_set(True); o.select_set(True); bpy.context.view_layer.objects.active=o; bpy.ops.object.join()
def lifted():
    """sur la carte officielle, ces deux-la sont poses un peu au-dessus du sol : ici, c'est l'objet qui l'est"""
    for n in('tapis','flaque'):
        for v in bpy.data.objects[PRE+n].data.vertices: v.co.z+=.012
def more(sc): shorter(); joined(); hung(); lifted(); bulbs(sc); [pancartes.made(sc,PRE+n,f,sheet()) for n,f in OWN]
def pictures(sc):
    """celles de docs/images/decors/alley, en 128 px ; et la meme vue pour ce qui est fait ici"""
    import vignettes
    out=os.path.join(ROOT,'src','assets','editor','objets','alley'); docs=os.path.join(ROOT,'docs','images','decors','alley'); os.makedirs(out,exist_ok=True); [os.remove(os.path.join(out,f)) for f in os.listdir(out)]
    for n in L:
        if n not in REDONE: vignettes.small(os.path.join(docs,n+'.webp'),os.path.join(out,n+'.webp'))
    vignettes.shoot(sc,[(n,-.4 if n in HUNG else .52) for n in[n for n,_ in OWN]+REDONE],os.path.join(ROOT,'src','assets','kit','alley.webp'),out,PRE)
if __name__=='__main__':
    bake(P,TAKEN,'alley',OUT,PRE,more)
    if 'vignettes' in sys.argv: pictures(bpy.context.scene)
