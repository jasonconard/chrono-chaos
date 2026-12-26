"""Le kit western : les modules d'une carte faite sur l'appareil (src/app/craft/), et quelques objets de Trou-les-Mouches.

    python3 design/kit/enseignes.py                                        (la planche de la ville, plus les enseignes du kit)
    Blender -b --factory-startup -P design/kit/western.py                  -> src/assets/kit/western.glb
    Blender -b --factory-startup -P design/kit/western.py -- vignettes     -> celles des pancartes, dans src/assets/editor/objets/ aussi

Grille de 1 m, etages de 3,8 m, murs de 35 cm centres sur les lignes. Un mur est fait de deux moities : chaque piece ne
montre que son cote (face a z = +0,175, le dos ouvert), pour que deux salles voisines aient chacune son habillage.
Les materiaux sont des emplacements (« high » : le haut du mur), pas des matieres : l'habillage de la salle les remplit
(src/app/craft/dresses.ts). Les UV sont en metres, divises par 4. Toutes les pieces sont coupees aux memes hauteurs :
deux voisines ont les memes sommets sur leur bord. Un sol et un plafond sont coupes tous les 50 cm, un mur tous les
metres : la lumiere calculee par sommet est assez fine."""
import math,os,re,struct,sys,json
import bpy
HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.join(HERE,'..','..'); sys.path[:0]=[HERE,os.path.join(ROOT,'design','town')]; OUT=os.path.join(ROOT,'src','assets','kit','western.glb')
from part import pack
from apart import apart
H=.175; TALL=3.4; STOREY=3.8; W0,W1=H+.004,2-H-.004   # demi-mur ; hauteur sous plafond ; etage ; une ouverture de 2 cases
YS=(0,.18,.55,1,1.1,1.75,2.45,2.5,2.75,2.85,3.24,3.4,3.8)   # les coupes communes
OPEN=dict(porte=(0,2.5),fenetre=(1,2.5),vitre=(.45,2.75))
class Kit:
    """des faces a plat, rangees par emplacement"""
    def __init__(s): s.f=[]
    def face(s,P,slot,uv): s.f.append((P,slot,uv))
    def quad(s,a,b,c,d,slot,rot=False,u0=0,v0=0,cut=.5):
        """a b c d dans le sens direct vu de dehors ; a-b la largeur, a-d la hauteur ; coupe en carreaux"""
        L=lambda p,q:math.dist(p,q); w,h=L(a,b),L(a,d); lines=lambda n,o,c:[0]+[k*c-o%c for k in range(1,99) if 1e-6<k*c-o%c<n-1e-6]+[n]   # (aux multiples de la coupe : une face ne passe jamais 2 m)
        m=lambda p,q,t:tuple(x+(y-x)*t for x,y in zip(p,q)); p=lambda u,v:m(m(a,b,u/w),m(d,c,u/w),1-v/h); X,Y=lines(w,u0,cut),lines(h,v0,max(cut,1))
        for x0,x1 in zip(X,X[1:]):
            for y0,y1 in zip(Y,Y[1:]):
                q=[p(x0,y1),p(x1,y1),p(x1,y0),p(x0,y0)]; fu=2*math.floor((x0+u0)/2+1e-6); fv=2*math.floor((y0+v0)/2+1e-6); U=[(x+u0-fu,y+v0-fv) for x,y in((x0,y1),(x1,y1),(x1,y0),(x0,y0))]
                s.face(q,slot,[(v,u) for u,v in U] if rot else U)
    def wall(s,x0,x1,y0,y1,z,slot,cut=.5,top=0):
        """un pan face au sud, coupe aux hauteurs communes ; « top » : ou commence la matiere, en haut"""
        X=[x0]+[k*cut for k in range(-8,24) if x0+1e-6<k*cut<x1-1e-6]+[x1]; Y=[y0]+[y for y in YS if y0+1e-6<y<y1-1e-6]+[y1]; T=(top or y1)
        for a,b in zip(X,X[1:]):
            for c,d in zip(Y,Y[1:]):
                v=T-d; k=2*math.floor(v/2+1e-6); j=2*math.floor(a/2+1e-6); s.face([(a,c,z),(b,c,z),(b,d,z),(a,d,z)],slot,[(a-j,T-c-k),(b-j,T-c-k),(b-j,v-k),(a-j,v-k)])
    def box(s,lo,hi,slot,no='',rot=False,cut=1):
        """no : faces oubliees parmi NSEWTB (nord = -z)"""
        x0,y0,z0=lo; x1,y1,z1=hi
        F=dict(S=((x0,y0,z1),(x1,y0,z1),(x1,y1,z1),(x0,y1,z1)),N=((x1,y0,z0),(x0,y0,z0),(x0,y1,z0),(x1,y1,z0)),E=((x1,y0,z1),(x1,y0,z0),(x1,y1,z0),(x1,y1,z1)),W=((x0,y0,z0),(x0,y0,z1),(x0,y1,z1),(x0,y1,z0)),T=((x0,y1,z1),(x1,y1,z1),(x1,y1,z0),(x0,y1,z0)),B=((x0,y0,z0),(x1,y0,z0),(x1,y0,z1),(x0,y0,z1)))
        for k,q in F.items():
            if k not in no: s.quad(*q,slot,rot,cut=cut)
    def strip(s,x0,x1,y0,y1,out,slot,ends=False):
        """une moulure en saillie sur le mur ; ses bouts sont caches, sauf « ends »"""
        s.box((x0,y0,H-.01),(x1,y1,H+out),slot,'N' if ends else 'NEW')
P={}
def piece(name):
    def go(f): k=Kit(); f(k); P[name]=k; return f
    return go
# ---- murs : dedans, puis facade
def skin(k,x0,x1,out,y0=0,y1=9):
    """la peau d'un mur entre deux hauteurs"""
    Z=((0,.18,'base'),(.18,3.42,'siding'),(3.42,STOREY,'band')) if out else ((0,.18,'skirt'),(.18,1,'low'),(1,1.1,'dado'),(1.1,3.24,'high'),(3.24,TALL,'crown'))
    for a,b,slot in Z:
        a,b=max(a,y0),min(b,y1)
        if b-a<1e-6: continue
        if slot in('siding','low','high'): k.wall(x0,x1,a,b,H,slot,cut=1,top={'siding':3.75,'low':1,'high':3.75}[slot])
        else: k.wall(x0,x1,a,b,H+(.035 if out else .025),slot,cut=1); z=H+(.035 if out else .025); X=[x0]+[q for q in range(3) if x0<q<x1]+[x1]
        if slot in('siding','low','high'): continue
        for u,v in zip(X,X[1:]):   # (le dessus et le dessous de la moulure)
            if b<(STOREY if out else TALL)-1e-6: k.quad((u,b,z),(v,b,z),(v,b,H),(u,b,H),slot,cut=1)
            if a>1e-6: k.quad((u,a,H),(v,a,H),(v,a,z),(u,a,z),slot,cut=1)
def frame(k,out,y0,y1,slot):
    """le tour d'une ouverture : chambranle et tableau"""
    e=.05 if out else .04; w=.12; z=H+e
    for x0,x1 in((W0-w,W0),(W1,W1+w)): k.box((x0,max(0,y0-.02),H-.01),(x1,y1+w,z),slot,('NB' if y0<.01 else 'N')+('E' if x1==W0 else 'W'))
    k.box((W0,y1,H-.01),(W1,y1+w,z),slot,'NEWB')
    if out: k.box((W0-w-.06,y1+w,H-.01),(W1+w+.06,y1+w+.07,z+.05),slot,'N')
    k.quad((W0,y0,z),(W0,y0,0),(W0,y1,0),(W0,y1,z),slot); k.quad((W1,y0,0),(W1,y0,z),(W1,y1,z),(W1,y1,0),slot); k.quad((W1,y1,z),(W0,y1,z),(W0,y1,0),(W1,y1,0),slot)
    if y0>.01: k.box((W0-w-.04,y0-.07,0),(W1+w+.04,y0,z+.06),slot,'N')
for out in(False,True):
    pre='facade' if out else 'mur'; top=STOREY if out else TALL
    piece(pre)(lambda k:skin(k,0,1,out))
    for name,(y0,y1) in OPEN.items():
        def go(k,y0=y0,y1=y1):
            skin(k,0,W0,out); skin(k,W1,2,out); skin(k,W0,W1,out,y1)
            if y0: skin(k,W0,W1,out,0,y0)
            frame(k,out,y0,y1,'casing' if out else 'trim')
        piece(pre+'-'+name)(go)
    @piece(pre+'-arche')
    def _(k):
        slot='casing' if out else 'trim'; skin(k,0,W0,out); skin(k,W1,2,out); skin(k,W0,W1,out,2.85); n=8; z=H+(.05 if out else .04); y=lambda t:2.45+.4*math.sin(math.pi*t); X=[W0+(W1-W0)*i/n for i in range(n+1)]
        for i in range(n):
            a,b=X[i],X[i+1]; ya,yb=y(i/n),y((i+1)/n); s='siding' if out else 'high'; T=3.75
            k.face([(a,ya,H),(b,yb,H),(b,2.85,H),(a,2.85,H)],s,[(a,T-ya),(b,T-yb),(b,T-2.85),(a,T-2.85)])
            k.quad((b,yb,z),(a,ya,z),(a,ya,0),(b,yb,0),slot)
            k.quad((a,ya,z),(b,yb,z),(b,yb+.11,z),(a,ya+.11,z),slot); k.quad((a,ya+.11,z),(b,yb+.11,z),(b,yb+.11,H-.01),(a,ya+.11,H-.01),slot)
        for x0,x1 in((W0-.11,W0),(W1,W1+.11)): k.box((x0,0,H-.01),(x1,2.45,z),slot,'NB'+('E' if x1==W0 else 'W')); k.box((x0-(.012 if x0>1 else .03),2.36,H-.01),(x1+(.03 if x0>1 else .012),2.48,z+.03),slot,'N')
        k.quad((W0,0,z),(W0,0,0),(W0,2.45,0),(W0,2.45,z),slot); k.quad((W1,0,0),(W1,0,z),(W1,2.45,z),(W1,2.45,0),slot)
    @piece('angle'+('-facade' if out else ''))
    def _(k):   # un angle sortant : un poteau d'angle a cheval sur les deux faces (quart x > 0, z > 0)
        r,b=.215,-.05; s='corner' if out else 'trim'; k.box((b,0,b),(r,top,r),s,'NWTB'); k.wall(b,b+.001,0,.001,0,s) if False else None
        k.quad((b,0,H-.01),(b,0,r),(b,top,r),(b,top,H-.01),s); k.quad((r,0,b),(H-.01,0,b),(H-.01,top,b),(r,top,b),s)
@piece('bande')
def _(k):   # le mur devant un plancher coupe : grand hall, tremie
    k.wall(0,1,TALL,STOREY,H,'high',cut=1)
    k.quad((0,STOREY,H),(1,STOREY,H),(1,STOREY,H+.025),(0,STOREY,H+.025),'skirt',cut=1)   # (le dessous de la plinthe de l'etage : on la voit d'en bas)
@piece('chaperon')
def _(k): k.box((0,2.98,-H-.05),(1,3.1,H+.05),'wood','EW')                    # sur un mur sans toit
@piece('parapet')
def _(k):
    for sg in(1,-1):
        q=Kit(); q.wall(0,1,0,.82,H,'siding',cut=1); [k.face(p if sg>0 else [(1-x,y,-z) for x,y,z in p],s,u) for p,s,u in q.f]
    k.box((0,.82,-H-.05),(1,.92,H+.05),'corner','EW')
@piece('parapet-angle')
def _(k): k.box((-.22,0,-.22),(.22,1.02,.22),'corner','B'); k.box((-.27,1.02,-.27),(.27,1.1,.27),'corner')
# ---- sols, plafonds, bords de plancher
@piece('sol')
def _(k): k.quad((0,0,1),(1,0,1),(1,0,0),(0,0,0),'floor',cut=.5); k.f=[g for g in k.f]
@piece('plafond')
def _(k): k.quad((0,TALL,0),(1,TALL,0),(1,TALL,1),(0,TALL,1),'ceiling')
for n in('sol','plafond'):   # (des carreaux de 50 cm dans les deux sens)
    k=Kit(); y=0 if n=='sol' else TALL; s='floor' if n=='sol' else 'ceiling'
    for i in range(2):
        for j in range(2):
            a,b,c,d=i/2,i/2+.5,j/2,j/2+.5; q=[(a,y,d),(b,y,d),(b,y,c),(a,y,c)]; u=[(p[0],p[2]) for p in q]; k.face(q if n=='sol' else q[::-1],s,u if n=='sol' else u[::-1])
    P[n]=k
@piece('poutre')
def _(k): k.box((0,TALL-.2,-.09),(1,TALL+.01,.09),'beam','TEW')
@piece('seuil')
def _(k): k.quad((0,-.003,H),(1,-.003,H),(1,-.003,0),(0,-.003,0),'wood',cut=1)                       # le bord d'un plancher, vu de dessus
@piece('rive')
def _(k): k.wall(0,1,TALL,STOREY,H,'band',cut=1); k.quad((0,TALL,0),(1,TALL,0),(1,TALL,H),(0,TALL,H),'band',cut=1)
@piece('rive-angle')
def _(k): k.box((0,TALL,0),(H,STOREY,H),'band','NW')
# ---- balustrades, poteaux, frise de porche
@piece('balustrade')
def _(k):
    k.box((0,.86,-.055),(1,.95,.055),'rail','EW'); k.box((0,.1,-.035),(1,.17,.035),'rail','EW')
    for i in range(5): x=.1+i*.2; k.box((x-.022,.17,-.022),(x+.022,.86,.022),'rail','TB')
@piece('potelet')
def _(k): k.box((-.07,0,-.07),(.07,1.04,.07),'rail','B'); k.box((-.1,1.04,-.1),(.1,1.1,.1),'rail')
@piece('poteau')
def _(k):
    k.box((-.1,0,-.1),(.1,TALL,.1),'rail','TB'); k.box((-.15,0,-.15),(.15,.3,.15),'rail','B'); k.box((-.14,2.86,-.14),(.14,2.98,.14),'rail')
@piece('frise')
def _(k):   # entre deux poteaux : une traverse et des festons
    k.box((0,3.2,-.05),(1,TALL,.05),'rail','TEW')
    for i in range(5):
        a=i*.2; q=[(a+.02,3.2),(a+.02,3.06),(a+.1,2.98),(a+.18,3.06),(a+.18,3.2)]; F=[(x,y,.02) for x,y in q]; B=[(x,y,-.02) for x,y in q][::-1]; U=[(x,3.4-y) for x,y in q]; k.face(F,'rail',U); k.face(B,'rail',U[::-1])
# ---- barreaux, du sol au plafond (coupes a 3 m quand rien n'est au-dessus), et battants de saloon
@piece('cloture-fer')
def _(k):
    for y0,y1 in((.1,.17),(1.5,1.56),(2.86,2.94)): k.box((0,y0,-.03),(1,y1,.03),'iron','EW')
    for i in range(5): x=.1+i*.2; k.box((x-.019,0,-.019),(x+.019,TALL,.019),'iron','TB',cut=2)
@piece('poteau-fer')
def _(k): k.box((-.05,0,-.05),(.05,TALL,.05),'iron','TB',cut=2); k.box((-.09,0,-.09),(.09,.06,.09),'iron','B')
@piece('battant')
def _(k):   # accroche en x = 0, ferme le long de x ; le jeu le fait tourner (src/app/render/craft-doors.ts)
    w,b,y0,y1,z=.8,.1,.46,1.26,.024; top=lambda x:1.44+.24*(.5+.5*math.cos(math.pi*x/w)); X=[w*i/8 for i in range(9)]
    k.box((0,y0,-z),(b,y1,z),'leaf','T',rot=True); k.box((w-b,y0,-z),(w,y1,z),'leaf','T',rot=True)
    for a,c in((y0,y0+.13),(.86,.94)): k.box((b,a,-z+.004),(w-b,c,z-.004),'leaf','EW')
    for p,q in zip(X,X[1:]):   # le haut, en vague : plus haut du cote des gonds
        F=[(p,y1,z),(q,y1,z),(q,top(q),z),(p,top(p),z)]; U=[(x,1.8-y) for x,y,_ in F]; k.face(F,'leaf',U); k.face([(x,y,-z) for x,y,_ in F][::-1],'leaf',U[::-1])
        k.quad((p,top(p),z),(q,top(q),z),(q,top(q),-z),(p,top(p),-z),'leaf')
    k.quad((b,y1,-z),(w-b,y1,-z),(w-b,y1,z),(b,y1,z),'leaf',cut=1); k.quad((0,y1,-z),(0,y1,z),(0,top(0),z),(0,top(0),-z),'leaf'); k.quad((w,y1,z),(w,y1,-z),(w,top(w),-z),(w,top(w),z),'leaf')
    for a,c,n in((y0+.13,.86,3),(.94,y1,4)):   # les lattes, penchees
        h=(c-a)/n
        for i in range(n): y=a+i*h; q=[(b,y,.014),(w-b,y,.014),(w-b,y+h+.012,-.014),(b,y+h+.012,-.014)]; k.quad(*q,'leaf',cut=1); k.quad(q[1],q[0],q[3],q[2],'leaf',cut=1)
    for y in(y0+.1,1.3): k.box((-.02,y,-z-.008),(.16,y+.05,z+.008),'iron','')
# ---- escalier : 2 x 6 m, monte vers le nord (-z), d'un etage
N=20
@piece('escalier')
def _(k):
    r,t=STOREY/N,6/N
    for i in range(N):
        z=6-i*t; y=i*r; X=(0,.5,1,1.5,2)
        for a,b in zip(X,X[1:]):
            k.quad((a,y,z),(b,y,z),(b,y+r-.04,z),(a,y+r-.04,z),'low'); k.quad((a,y+r-.04,z+.03),(b,y+r-.04,z+.03),(b,y+r,z+.03),(a,y+r,z+.03),'step'); k.quad((a,y+r,z+.03),(b,y+r,z+.03),(b,y+r,z-t),(a,y+r,z-t),'step'); k.quad((a,y+r-.04,z),(b,y+r-.04,z),(b,y+r-.04,z+.03),(a,y+r-.04,z+.03),'step')
    k.quad((2,0,0),(0,0,0),(0,STOREY-.01,0),(2,STOREY-.01,0),'low')   # le dos, sous le palier
    for x,sg in((0,-1),(2,1)):   # les flancs, en bandes d'un metre
        for m in range(6):
            z1=6-m; y1=m*STOREY/6; y2=y1+STOREY/6; q=[(x,0,z1),(x,0,z1-1),(x,y2,z1-1),(x,y1,z1)] if m else [(x,0,z1),(x,0,z1-1),(x,y2,z1-1)]
            U=[(p[2]%2 if p[2]%2 or p is q[0] else 0,2-min(2,p[1]/2)) for p in q]; U=[(abs(p[2]-6)-2*(m//2),(3.8-p[1])/1.95) for p in q]; k.face(q if sg>0 else q[::-1],'low',U if sg>0 else U[::-1])
            a=(x,y1+.02,z1); b=(x,y2+.02,z1-1); o=sg*.035; A=[(a[0]+o,a[1]-.16,a[2]),(b[0]+o,b[1]-.16,b[2]),(b[0]+o,b[1]+.12,b[2]),(a[0]+o,a[1]+.12,a[2])]; k.quad(*(A if sg>0 else [A[1],A[0],A[3],A[2]]),'rail'); T=[A[3],A[2],(x-o*2,b[1]+.12,b[2]),(x-o*2,a[1]+.12,a[2])]; k.quad(*(T if sg>0 else T[::-1]),'rail')
for n,x in(('rampe-o',.06),('rampe-e',1.94)):
    @piece(n)
    def _(k):
        for m in range(6):
            z1,z2=6-m,5-m; y1,y2=m*STOREY/6,(m+1)*STOREY/6; r=.05
            for lo,hi,w in((.82,.92,r),): 
                a=[(x-w,y1+lo,z1),(x+w,y1+lo,z1),(x+w,y1+hi,z1),(x-w,y1+hi,z1)]; b=[(p[0],p[1]+STOREY/6,z2) for p in a]
                for i,j in((0,1),(1,2),(2,3),(3,0)): k.quad(a[j],a[i],b[i],b[j],'rail')
            for i in range(4): z=z1-.125-i*.25; y=y1+(z1-z)*STOREY/6; k.box((x-.022,y+.02,z-.022),(x+.022,y+.84,z+.022),'rail','TB')
# ---- toit pentu : 0,6 m par metre, a partir de 22 cm au-dessus du plafond ; z = 0 au bord de la salle, monte vers -z
SL,EA,TH,OV=.6,.22,.13,.4; ry=lambda r:EA+SL*r
@piece('toit')
def _(k):
    k.quad((0,ry(0)+TH,0),(1,ry(0)+TH,0),(1,ry(.5)+TH,-.5),(0,ry(.5)+TH,-.5),'roof',cut=1)
@piece('toit-bas')
def _(k):
    y=ry(-OV); k.quad((0,y+TH,OV),(1,y+TH,OV),(1,ry(0)+TH,0),(0,ry(0)+TH,0),'roof',cut=1); k.box((0,y-.05,OV-.02),(1,y+TH+.01,OV+.02),'corner','EW'); k.quad((0,ry(-H),H),(1,ry(-H),H),(1,y,OV),(0,y,OV),'eave',cut=1); k.quad((0,0,H),(1,0,H),(1,ry(-H),H),(0,ry(-H),H),'corner',cut=1)
for n,x0,x1,e in(('toit-cote-o',-OV,0,-OV),('toit-cote-e',0,OV,OV)):   # le debord d'un pignon, 50 cm de pente
    @piece(n)
    def _(k):
        y0,y1=ry(0),ry(.5); k.quad((x0,y0+TH,0),(x1,y0+TH,0),(x1,y1+TH,-.5),(x0,y1+TH,-.5),'roof',cut=1); k.quad((x0,y1,-.5),(x1,y1,-.5),(x1,y0,0),(x0,y0,0),'eave',cut=1)
        for f,sg in((e+.02,1),(e-.02,-1)): q=[(f,y0-.06,0),(f,y1-.06,-.5),(f,y1+TH+.01,-.5),(f,y0+TH+.01,0)]; k.quad(*(q if sg>0 else [q[1],q[0],q[3],q[2]]),'corner',cut=1)
        k.quad((e-.02,y0+TH+.01,0),(e+.02,y0+TH+.01,0),(e+.02,y1+TH+.01,-.5),(e-.02,y1+TH+.01,-.5),'corner',cut=1); k.quad((e-.02,y1-.06,-.5),(e+.02,y1-.06,-.5),(e+.02,y0-.06,0),(e-.02,y0-.06,0),'corner',cut=1)
for n,x0,x1,e in(('toit-coin-o',-OV,0,-OV),('toit-coin-e',0,OV,OV)):
    @piece(n)
    def _(k):
        y0,y1=ry(-OV),ry(0); k.quad((x0,y0+TH,OV),(x1,y0+TH,OV),(x1,y1+TH,0),(x0,y1+TH,0),'roof',cut=1); k.quad((x0,y1,0),(x1,y1,0),(x1,y0,OV),(x0,y0,OV),'eave',cut=1); k.box((x0-(.02 if e<0 else 0),y0-.05,OV-.02),(x1+(.02 if e>0 else 0),y0+TH+.01,OV+.02),'corner','')
        for f,sg in((e+.02,1),(e-.02,-1)): q=[(f,y0-.06,OV),(f,y1-.06,0),(f,y1+TH+.01,0),(f,y0+TH+.01,OV)]; k.quad(*(q if sg>0 else [q[1],q[0],q[3],q[2]]),'corner',cut=1)
        k.quad((e-.02,y0+TH+.01,OV),(e+.02,y0+TH+.01,OV),(e+.02,y1+TH+.01,0),(e-.02,y1+TH+.01,0),'corner',cut=1)
        r=.215; f=r if e>0 else -r; g=[(f,0,0),(f,0,r),(f,ry(-r),r),(f,ry(0),0)]; k.quad(*(g if e<0 else [g[1],g[0],g[3],g[2]]),'corner'); a,b=sorted((0,f)); k.quad((a,0,r),(b,0,r),(b,ry(-r),r),(a,ry(-r),r),'corner')   # le haut du poteau d'angle, jusqu'au toit
@piece('faitage')
def _(k):
    for sg in(1,-1):
        q=[(0,EA+TH-.07,.2*sg),(1,EA+TH-.07,.2*sg),(1,EA+TH+.06,0),(0,EA+TH+.06,0)]; k.quad(*(q if sg>0 else [q[1],q[0],q[3],q[2]]),'corner')
# ---- le fronton d'une facade de western, les volets, la cloture, une enseigne
@piece('fronton')
def _(k):
    k.wall(0,1,0,1.2,H,'siding',cut=1,top=1.2); q=Kit(); q.wall(0,1,0,1.2,.05,'siding',cut=1,top=1.2); [k.face([(1-x,y,z-.05-.02) for x,y,z in p],s,u) for p,s,u in q.f]
@piece('fronton-bout')
def _(k): k.quad((0,0,-.02),(0,0,H),(0,1.2,H),(0,1.2,-.02),'corner'); k.box((-.02,0,H-.01),(.14,1.2,H+.04),'corner','NB')
@piece('corniche')
def _(k):
    k.box((0,-.02,-.1),(1,.1,H+.1),'corner','EW'); k.box((0,.1,-.16),(1,.2,H+.2),'corner','EW')
    for i in range(4): x=.125+i*.25; k.box((x-.05,-.16,H-.01),(x+.05,-.02,H+.12),'corner','NT')
@piece('corniche-bout')
def _(k): k.box((-.08,-.18,-.14),(.08,.24,H+.24),'corner')
@piece('volets')
def _(k):
    for x in(-.52,1.92): k.box((x+.02,1.0,H-.01),(x+.58,2.52,H+.05),'shutter','N'); [k.box((x,y,H+.04),(x+.6,y+.1,H+.08),'casing','N') for y in(1.1,2.32)]
@piece('cloture')
def _(k):
    k.box((-.07,0,-.07),(.07,1.2,.07),'wood','B',cut=2)
    for y in(.45,.95): k.box((0,y,-.03),(1,y+.13,.03),'wood','EW')
@piece('panneau')
def _(k):   # de -0,5 a 0,5 ; « sign » : toute l'image
    k.box((-.5,-.5,0),(.5,.5,.06),'corner','S'); k.face([(-.5,-.5,.06),(.5,-.5,.06),(.5,.5,.06),(-.5,.5,.06)],'sign',[(0,1),(1,1),(1,0),(0,0)])
@piece('chaine')
def _(k): k.box((-.018,0,-.018),(.018,1,.018),'eave','TB')                    # d'un metre, etiree jusqu'au plafond
@piece('chaperon-angle')
def _(k): k.box((-.27,2.94,-.27),(.27,3.16,.27),'wood')

def bake(P,L,lib,out,pre='',more=None):
    """ecrit le .glb : les pieces P, puis les objets L de design/decors/<lib>.glb ; « pre » : devant tous les noms ; « more » : les retouches avant d'ecrire"""
    bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; M={}
    for name,k in P.items():
        V=[];F=[];U=[];S=[]; slots=sorted({s for _,s,_ in k.f})
        for pts,slot,uv in k.f:
            V+=[(x,-z,y) for x,y,z in pts]; F.append(tuple(range(len(V)-len(pts),len(V)))); U+=[c for u,v in uv for c in(u/4,1-v/4)]; S.append(slots.index(slot)); assert all(-1e-3<=c<=4 for q in uv for c in q),(name,slot,uv)
        me=bpy.data.meshes.new(pre+name); me.from_pydata(V,[],F); me.uv_layers.new(name='UVMap').data.foreach_set('uv',U); [me.materials.append(M.setdefault(s,bpy.data.materials.get(s) or bpy.data.materials.new(s))) for s in slots]; me.polygons.foreach_set('material_index',S); me.update(); sc.collection.objects.link(bpy.data.objects.new(pre+name,me))
    # les objets choisis de la bibliotheque ; la planche est a part (enseignes.py, planche-tour.py)
    own=set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=os.path.join(ROOT,'design','decors',lib+'.glb'))
    for o in set(bpy.data.objects)-own:
        if o.name not in L: bpy.data.objects.remove(o)
        elif pre: o.name=pre+o.name
    if more: more(sc)
    print('ECARTES',apart([o for o in sc.objects if o.type=='MESH' and o.name.removeprefix(pre) not in P]))
    print('ABSENTS',[n for n in L if pre+n not in bpy.data.objects])
    os.makedirs(os.path.dirname(out),exist_ok=True); bpy.ops.object.select_all(action='SELECT'); bpy.ops.export_scene.gltf(filepath=out,export_format='GLB',use_selection=True,export_image_format='NONE',export_animations=False,export_vertex_color='ACTIVE',export_yup=True); pack(out)
    print('KIT',len(P),'pieces',sum(len(k.f) for k in P.values()),'faces,',len(L),'objets,',os.path.getsize(out)//1024,'Ko')
def listed(name):
    """les objets d'une liste de design/kit/, lue par Node aussi"""
    return re.findall(r'"([a-z-]+)"',re.sub(r'//.*|/\*[\s\S]*?\*/','',open(os.path.join(HERE,name)).read()))
if __name__=='__main__':
    sys.modules['western']=sys.modules['__main__']; import atlas,pancartes; OWN=pancartes.SIGNS['western']
    bake(P,[n for n in listed('pieces.mjs') if n not in OWN],'town',OUT,more=lambda sc:[pancartes.made(sc,n,f,atlas) for n,f in OWN.items()])
    if 'vignettes' in sys.argv: import vignettes; vignettes.shoot(bpy.context.scene,[(n,.52) for n in OWN],os.path.join(ROOT,'design','town','atlas.png'),os.path.join(ROOT,'src','assets','editor','objets'))
