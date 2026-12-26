"""Le kit de la villa : le quatrieme univers de l'editeur de cartes, dans l'esprit de la Villa Sepulcre et de son laboratoire.

    python3 design/kit/planche-villa.py                                  (la planche, et ou est chaque matiere)
    Blender -b --factory-startup -P design/kit/villa.py                 -> src/assets/kit/manor.glb
    Blender -b --factory-startup -P design/kit/villa.py -- vignettes    -> src/assets/editor/objets/manor/ aussi

Memes regles, memes reperes et memes coupes que western.py, tower.py et castle.py. Il n'y a ici que les pieces dont la forme change ;
pour les autres (sol, plafond, toit pentu, barreaux…), celles du western servent, habillees par la villa. Un habillage peut
avoir les siennes (Dress.form, src/app/craft/dresses.ts) : « labo/… » au laboratoire, « nu/… » la ou les murs n'ont pas de panneaux."""
import importlib.util,math,os,sys
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE)
import bpy
import tower,western
from castle import back,coping,pyramid,turned
from western import Kit,H,TALL,STOREY,W0,W1,OPEN,ROOT,EA,TH,bake,listed,ry
import pancartes
OUT=os.path.join(ROOT,'src','assets','kit','manor.glb'); PRE='manor/'
P={}
def piece(name):
    def go(f): k=Kit(); f(k); P[name]=k; return f
    return go
# ---- les outils : un pan droit, une moulure le long d'un mur, une moulure le long d'une ouverture
E=.035   # ce qui depasse d'un mur, au pied : le bord d'un plancher sous un mur avance d'autant (PROUD, place-pieces.ts)
def cuts(a,b,at=0): return [a]+[q+at for q in range(-9,9) if a+1e-6<q+at<b-1e-6]+[b]   # coupe tous les metres, a partir de « at »
def pan(k,x0,x1,y0,y1,z,slot,top):
    """un pan de mur face au sud ; sa matiere commence a « top », en haut, et se repete tous les deux metres"""
    X,Y=cuts(x0,x1),cuts(y0,y1,top%1)
    for a,b in zip(X,X[1:]):
        for c,d in zip(Y,Y[1:]): i=2*math.floor(a/2+1e-6); j=2*math.floor((top-d)/2+1e-6); k.face([(a,c,z),(b,c,z),(b,d,z),(a,d,z)],slot,[(x-i,top-y-j) for x,y in((a,c),(b,c),(b,d),(a,d))])
def rise(line,y0=0,y1=9):
    """le profil d'une moulure, de bas en haut : des points (hauteur, saillie) ; ce qu'il en reste entre deux hauteurs, et sa longueur jusque-la"""
    n=0
    for (ya,ea),(yb,eb) in zip(line,line[1:]):
        l=math.hypot(yb-ya,eb-ea); s=max(0,(y0-ya)/(yb-ya)) if yb>ya else 0; t=min(1,(y1-ya)/(yb-ya)) if yb>ya else 1
        if t-s>1e-6 and(yb>ya or y0<=ya<=y1): yield (ya+(yb-ya)*s,ea+(eb-ea)*s),(ya+(yb-ya)*t,ea+(eb-ea)*t),n+l*s,n+l*t
        n+=l
def mold(k,x0,x1,line,slot,v,y0=0,y1=9,rot=False):
    """une moulure le long d'un mur ; « v » : ou en est la matiere a son pied, elle remonte avec elle"""
    X=cuts(x0,x1)
    for (ya,ea),(yb,eb),n,m in rise(line,y0,y1):
        for a,b in zip(X,X[1:]): i=2*math.floor(a/2+1e-6); U=[(a-i,v-n),(b-i,v-n),(b-i,v-m),(a-i,v-m)]; k.face([(a,ya,H+ea),(b,ya,H+ea),(b,yb,H+eb),(a,yb,H+eb)],slot,[(q,u) for u,q in U] if rot else U)
def around(k,line,slot,v,rot=False):
    """la meme moulure, qui tourne autour d'un angle sortant"""
    def side(q):
        for (ya,ea),(yb,eb),n,m in rise(line): a,b=H+ea,H+eb; U=[(0,v-n),(a,v-n),(b,v-m),(0,v-m)]; q.face([(0,ya,a),(a,ya,a),(b,yb,b),(0,yb,b)],slot,[(c,u) for u,c in U] if rot else U)
    side(k); across(k,side)
def across(k,f): q=Kit(); f(q); [k.face([(z,y,x) for x,y,z in pts][::-1],s,u[::-1]) for pts,s,u in q.f]   # la meme chose, de l'autre cote d'un angle
def along(k,L,line,slot,deep=H):
    """un chambranle : le profil « line » (ecart a l'ouverture, saillie) suit le bord L, de bas en haut puis en redescendant ; d'abord le tableau, jusqu'au milieu du mur"""
    D=[(b[0]-a[0],b[1]-a[1]) for a,b in zip(L,L[1:])]; D=[(x/math.hypot(x,y),y/math.hypot(x,y)) for x,y in D]
    def off(i,d):
        n=[(-y,x) for x,y in D[max(0,i-1):i+1]]; m=n[0] if len(n)<2 else tuple((p+q)/(1+n[0][0]*n[1][0]+n[0][1]*n[1][1]) for p,q in zip(*n)); return L[i][0]+m[0]*d,L[i][1]+m[1]*d
    line=[(0,-deep)]+list(line); far=max(d for d,_ in line)
    for i,(dx,dy) in enumerate(D):
        v=.27
        for j,((d,e),(f,g)) in enumerate(zip(line,line[1:])):
            q=[(*off(i,d),e),(*off(i+1,d),e),(*off(i+1,f),g),(*off(i,f),g)]; l=math.hypot(f-d,g-e); u=[far+(x-L[i][0])*dx+(y-L[i][1])*dy for x,y,_ in q]
            k.face([(x,y,H+z) for x,y,z in q],slot,[(u[0],v),(u[1],v),(u[2],v+l),(u[3],v+l)]); v=.05 if j==0 else v+l
def mirror(k,f):
    q=Kit(); f(q); [(k.face(pts,s,u),k.face([(2-x,y,z) for x,y,z in pts][::-1],s,u[::-1])) for pts,s,u in q.f]   # f pose la moitie gauche d'une ouverture
# ---- murs : dedans, plinthe, lambris, cimaise, papier (deux metres juste) et corniche ; dehors, socle, brique et bandeau
SKIRT=((0,E),(.2,E),(.235,0)); DADO=((.95,0),(.975,E),(1.035,E),(1.07,0)); CROWN=((3.07,0),(3.07,.02),(3.2,.02),(3.32,.07),(TALL,.07)); FIELD=3.07
BASE=((0,E),(.36,E),(.4,0)); BAND=((3.65,0),(3.68,E),(STOREY,E),(STOREY,0)); BRICK=(.4,3.65)
def skin(k,x0,x1,out,y0=0,y1=9):
    """la peau d'un mur entre deux hauteurs"""
    part=lambda a,b,slot,top:min(b,y1)-max(a,y0)>1e-6 and pan(k,x0,x1,max(a,y0),min(b,y1),H,slot,top)
    if out: mold(k,x0,x1,BASE,'base',.413,y0,y1); part(*BRICK,'siding',BRICK[1]); mold(k,x0,x1,BAND,'band',.25,y0,y1); return
    mold(k,x0,x1,SKIRT,'skirt',.25,y0,y1); mold(k,x0,x1,DADO,'dado',.2,y0,y1); part(1.07,FIELD,'high',FIELD); mold(k,x0,x1,CROWN,'crown',.4,y0,y1)
    if y1>.6: part(.6,.95,'low',1.07); part(.235,.6,'low',2.07)   # un panneau de deux metres dans un seul : le haut d'abord, puis le bas (la matiere saute d'un metre juste)
    else: part(.235,.6,'low',2.07)
def panel(k,x):
    """le champ d'un panneau du lambris, en relief entre ses moulures peintes"""
    a,b,c,d,e,w=x+.13,x+.87,.36,.82,.018,.03; f=lambda y:(1.07 if y>.6 else 2.07)-y
    for y0,y1 in((c,.6),(.6,d)): k.face([(a,y0,H+e),(b,y0,H+e),(b,y1,H+e),(a,y1,H+e)],'low',[(u-x,(1.07 if y0>.59 else 2.07)-y) for u,y in((a,y0),(b,y0),(b,y1),(a,y1))])
    O,I=[(a-w,c-w),(b+w,c-w),(b+w,d+w),(a-w,d+w)],[(a,c),(b,c),(b,d),(a,d)]
    def bevel(p,q,m,n): t=1.07 if min(p[1],q[1])>.59 or min(m[1],n[1])>.59 else 2.07; k.face([(*p,H),(*q,H),(*m,H+e),(*n,H+e)],'low',[(u-x,t-y) for u,y in(p,q,m,n)])
    for i in range(4):   # (ses cotes sont coupes en deux : la matiere y saute, comme derriere)
        p,q,m,n=O[i],O[(i+1)%4],I[(i+1)%4],I[i]
        if i%2==0: bevel(p,q,m,n)
        else: r,s=(p[0],.6),(n[0],.6); bevel(p,r,s,n); bevel(r,q,m,s)
# ---- ouvertures : celles du western, au centimetre ; un chambranle moulure, une imposte vitree au-dessus des portes
INNER=((0,.025),(.045,.05),(.11,.05),(.11,0)); OUTER=((0,.05),(.12,.05),(.12,0))
def cap(k,y,slot,w,e=.07,h=.055):
    """une petite corniche au-dessus d'un chambranle"""
    a,b=W0-w,W1+w; line=((y,0),(y+.02,e),(y+h,e),(y+h,0)); mold(k,a,b,line,slot,.2)
    for x,sg in((a,-1),(b,1)): q=[(x,p,H+o) for p,o in line]; q=q if sg>0 else q[::-1]; k.face(q[::-1],slot,[(z-H+.05,y+.2-p) for _,p,z in q[::-1]])
def sill(k,y,slot,w,h,e):
    """un appui, du milieu du mur jusque devant lui"""
    k.box((W0-w,y-h,0),(W1+w,y,H+e),slot,'N',cut=2)
def key(k,y0,y1,slot,e=.075):
    """une clef de pierre, au milieu d'un linteau"""
    f=[(.93,y0),(1.07,y0),(1.1,y1),(.9,y1)]; k.face([(x,y,H+e) for x,y in f],slot,[(x-.8,y1+.05-y) for x,y in f])
    for a,b in zip(f,f[1:]+f[:1]): k.quad((*b,H+e),(*a,H+e),(*a,H),(*b,H),slot)
def imposte(k,slot,y0,y1):
    """des carreaux sombres au-dessus d'une porte, la ou le mur est plein"""
    a,b=.02,y0+.08; k.quad((W0,y0,H+a),(W1,y0,H+a),(W1,b,H+a),(W0,b,H+a),slot,v0=.05,cut=2); k.quad((W0,y0,0),(W1,y0,0),(W1,y0,H+a),(W0,y0,H+a),slot,v0=.27,cut=2); k.quad((W0,b,H+a),(W1,b,H+a),(W1,b,H),(W0,b,H),slot,v0=.05,cut=2)
    k.face([(W0,b,H+.002),(W1,b,H+.002),(W1,y1,H+.002),(W0,y1,H+.002)],'glass',[(.1,.9),(1.75,.9),(1.75,.9-y1+b),(.1,.9-y1+b)])
    for i in(1,2,3): x=W0+(W1-W0)*i/4; k.box((x-.018,b,H),(x+.018,y1,H+.02),slot,'NTB')
def opening(k,out,name,y0,y1):
    slot='casing' if out else 'trim'; line=OUTER if out else INNER; w=line[-1][0]; over=name=='porte'; top=y1+(.32 if over else 0)   # top : le bas du linteau, imposte comprise
    skin(k,0,W0-.1,out); skin(k,W1+.1,2,out); skin(k,W0-.1,W1+.1,out,top+.05)
    if y0: skin(k,W0-.1,W1+.1,out,0,y0-(.09 if out else .05))
    if over:   # (le tableau s'arrete a l'imposte)
        along(k,[(W0,0),(W0,1.4),(W0,y1)],line,slot); along(k,[(W1,y1),(W1,1.4),(W1,0)],line,slot); along(k,[(W0,y1),(W0,top),(W1,top),(W1,y1)],line,slot,0); imposte(k,slot,y1,top)
    else: h=(y0+y1)/2; along(k,[(W0,y0),(W0,h),(W0,y1),(W1,y1),(W1,h),(W1,y0)],line,slot)
    if out:
        cap(k,top+w-.02,slot,w+.03) if over else key(k,top,top+w+.03,slot)
        if y0: sill(k,y0,slot,w+.03,.09,.075); [k.box((x-.05,y0-.2,H),(x+.05,y0-.09,H+.05),slot,'NT') for x in(W0+.05,W1-.05) if y0>.6]
    else:
        cap(k,top+w,slot,w+.03)
        if y0: sill(k,y0,slot,w+.03,.05,.07)
ARC=[(W0+(W1-W0)*i/8,2.45+.4*math.sin(math.pi*i/8)) for i in range(9)]   # celui du western : une salle d'un autre univers, de l'autre cote, ne laisse aucun jour
def arcade(k,out,wall=skin,line=None,top=FIELD,ref=FIELD):
    """« top » : ou finit la matiere que l'arche decoupe ; « ref » : la hauteur ou elle commence"""
    slot,m,top,ref=('casing','siding',BRICK[1],BRICK[1]) if out else ('trim','high',top,ref); line=line or(OUTER if out else INNER)
    w=line[-1][0]-.01; wall(k,0,W0-w,out); wall(k,W1+w,2,out); wall(k,W0-w,W1+w,out,top)
    for (a,ya),(b,yb) in zip(ARC,ARC[1:]): k.face([(a,ya,H),(b,yb,H),(b,top,H),(a,top,H)],m,[(a,ref-ya),(b,ref-yb),(b,ref-top),(a,ref-top)])
    [pan(k,a,b,2.45,top,H,m,ref) for a,b in((W0-w,W0),(W1,W1+w))]
    along(k,[(W0,0),(W0,1.3)]+ARC+[(W1,1.3),(W1,0)],line,slot)
def glasshouse(k,out,wall=skin):
    """une verriere : un cadre de fer dans l'ouverture d'une baie ; ses carreaux et son soubassement, qui se brisent, sont a la vitre (src/app/render/glass-view.ts)"""
    y=3.1; slot='casing' if out else 'trim'; line=((0,.05),(.09,.05),(.09,0)); wall(k,0,W0-.08,out); wall(k,W1+.08,2,out); wall(k,W0-.08,W1+.08,out,y+.08)
    along(k,[(W0,0),(W0,1.55),(W0,y),(W1,y),(W1,1.55),(W1,0)],line,slot); k.quad((W0,.03,H),(W1,.03,H),(W1,.03,0),(W0,.03,0),slot,v0=.05,cut=2); k.quad((W0,0,H),(W1,0,H),(W1,.03,H),(W0,.03,H),slot,v0=.05,cut=2)
    w,d=.07,.05   # (la largeur et la profondeur du cadre d'une baie du western : dos a dos, aucun ne montre son envers)
    F=[(W0,.03,W0+w,y),(W1-w,.03,W1,y),(W0+w,y-w,W1-w,y),(W0+w,.03,W1-w,.03+w/2)]
    for a,b,c,e in F:   # de face, puis de dos : le voisin peut etre un arc, qui en laisse voir plus
        up=[(b,1.6),(1.6,e)] if e-b>1 else [(b,e)]
        for p,q in up: L=[(a,p),(c,p),(c,q),(a,q)]; u=[(.1+q-h,.1+x-a) if e-b>1 else(x-a+.1,.1+q-h) for x,h in L]; k.face([(x,h,d) for x,h in L],'iron',u); k.face([(x,h,0) for x,h in L][::-1],'iron',u[::-1])
    for x,z in((W0+w,1),(W1-w,-1)): [k.quad(*((x,p,d*(z>0)),(x,p,d*(z<0)),(x,q,d*(z<0)),(x,q,d*(z>0))),'iron',u0=.1) for p,q in((.03,1.6),(1.6,y))]
    k.quad((W0+w,y-w,0),(W1-w,y-w,0),(W1-w,y-w,d),(W0+w,y-w,d),'iron',v0=.1,cut=2); k.quad((W0+w,.03+w/2,d),(W1-w,.03+w/2,d),(W1-w,.03+w/2,0),(W0+w,.03+w/2,0),'iron',v0=.1,cut=2)
for out in(False,True):
    pre='facade' if out else 'mur'
    @piece(pre)
    def _(k): skin(k,0,1,out); out or panel(k,0)
    for name,(y0,y1) in OPEN.items(): piece(pre+'-'+name)(lambda k:opening(k,out,name,y0,y1))
    piece(pre+'-arche')(lambda k:arcade(k,out)); piece(pre+'-baie')(lambda k:glasshouse(k,out))
piece('nu/mur')(lambda k:skin(k,0,1,False))   # sans panneaux : pour des carreaux, des planches ou des pierres (Dress.form, src/app/craft/dresses.ts)
@piece('angle')
def _(k):   # un angle sortant (quart x > 0, z > 0) : un montant de bois, et les moulures qui tournent autour
    r,b=H+.02,-.05
    for line,s,v in((SKIRT,'skirt',.25),(DADO,'dado',.2),(CROWN,'crown',.4),(((TALL,.07),(TALL,0),(STOREY,0)),'crown',.5)): around(k,line,s,v)
    def side(q):
        for y0,y1 in((.2,.965),(1.05,2.1),(2.1,3.07)): q.quad((b,y0,r),(r,y0,r),(r,y1,r),(b,y1,r),'trim',True,u0=.02,cut=2); q.quad((b,y0,H-.01),(b,y0,r),(b,y1,r),(b,y1,H-.01),'trim',True,u0=.02,cut=2)
    side(k); across(k,side)
@piece('angle-facade')
def _(k):   # une chaine de pierres, longues d'un cote et courtes de l'autre ; au pied et en haut, longues des deux
    r=H+.045; n=7; Y=[0]+[.4+3.25*i/n for i in range(n+1)]+[STOREY]; reach=lambda i,side:-.055 if i in(0,n+1) or(i+side)%2 else .06
    def side(q,f):
        for i,(a,b) in enumerate(zip(Y,Y[1:])):
            x=reach(i,f); q.quad((x,a,r),(r,a,r),(r,b,r),(x,b,r),'corner',u0=.05,cut=2); q.quad((x,a,H-.01),(x,a,r),(x,b,r),(x,b,H-.01),'corner',u0=.05)
            if x>0: pan(q,0,x,a,b,H,'siding',BRICK[1])
            if i<=n:
                u=reach(i+1,f); c,d=sorted((x,u)); L=[(c,b,r),(d,b,r),(d,b,H),(c,b,H)]
                if u!=x: q.quad(*(L if x<u else L[::-1]),'corner',v0=.05)
    side(k,0); across(k,lambda q:side(q,1)); k.quad((0,STOREY,r),(r,STOREY,r),(r,STOREY,0),(0,STOREY,0),'corner',v0=.05)
@piece('bande')
def _(k):   # devant un plancher coupe : le mur continue en bois, entre la corniche et la plinthe d'en haut
    mold(k,0,1,((TALL,.07),(TALL,0),(STOREY,0),(STOREY,E)),'crown',.52)
# ---- le laboratoire : les murs nus et les cadres de metal de la tour, et deux tuyaux qui courent sous le plafond
LAB=((0,.03),(.1,.03),(.13,0)); PIPES=(((3.09,0),(3.105,.062),(3.165,.062),(3.18,0)),((3.23,0),(3.24,.04),(3.28,.04),(3.29,0)))
def bare(k,x0,x1,out,y0=0,y1=9):
    part=lambda a,b,slot,top:min(b,y1)-max(a,y0)>1e-6 and pan(k,x0,x1,max(a,y0),min(b,y1),H,slot,top)
    mold(k,x0,x1,LAB,'skirt',.2,y0,y1); part(.13,1,'low',1.5); part(1,TALL,'high',3.5); [mold(k,x0,x1,line,'rail',.3,rot=True) for line in PIPES]
    for x in range(2):   # les colliers
        if x0<x+.5<x1: k.box((x+.475,3.07,H),(x+.525,3.31,H+.075),'iron','N')
TIN=((0,.022),(.055,.022),(.055,0))   # un cadre de tole, fin
def plate(k,y0,y1):
    h=(y0+y1)/2; along(k,[(W0,y0),(W0,h),(W0,y1),(W1,y1),(W1,h),(W1,y0)],TIN,'trim')
    if y0: sill(k,y0,'trim',.055,.05,.03)
piece('labo/mur')(lambda k:bare(k,0,1,False))
for name,(y0,y1) in OPEN.items():
    @piece('labo/mur-'+name)
    def _(k):
        bare(k,0,W0-.05,False); bare(k,W1+.05,2,False); bare(k,W0-.05,W1+.05,False,y1); plate(k,y0,y1)
        if y0: bare(k,W0-.05,W1+.05,False,0,y0-.05)
piece('labo/mur-arche')(lambda k:arcade(k,False,bare,TIN,3,3.5)); piece('labo/mur-baie')(lambda k:glasshouse(k,False,bare))
@piece('labo/angle')
def _(k):
    around(k,LAB,'skirt',.2); [around(k,line,'rail',.3,True) for line in PIPES]
    def side(q): [pan(q,0,H,a,b,H,s,t) for a,b,s,t in((.13,1,'low',1.5),(1,TALL,'high',3.5),(TALL,STOREY,'high',5.5))]
    side(k); across(k,side)
P['labo/battant']=tower.P['battant']   # une porte de fer a hublot
# ---- couvertines, et le parapet : une balustrade de pierre aveugle, car il arrete les balles
@piece('chaperon')
def _(k): coping(k,2.93,3.02,3.12,'corner')
@piece('chaperon-angle')
def _(k): pyramid(k,H+.08,2.92,3.05,3.2,'corner')
def turnery(k,x,z,line,slot,half=False,lean=0,v=.05):
    """un balustre tourne : quatre facettes, posees sur l'angle ; « half » : les deux de devant ; « lean » : son pied suit une pente"""
    C=((0,1),(1,0),(0,-1),(-1,0)); at=lambda i,r,y:(x+C[i%4][0]*r,y-C[i%4][1]*r*lean,z+C[i%4][1]*r)
    for i in((3,0) if half else range(4)):
        for n,((ya,a),(yb,b)) in enumerate(zip(line,line[1:])): l=lambda y:0 if y>line[0][0]+1e-6 else 1; q=[(*at(i,a,ya),),(*at(i+1,a,ya),),(*at(i+1,b,yb),),(*at(i,b,yb),)]; q=[(p,(yy if l(yc) else yc),r) for (p,yy,r),yc in zip(q,(ya,ya,yb,yb))]; k.face(q,slot,[(v+ya-line[0][0],.1),(v+ya-line[0][0],.1+a*1.4),(v+yb-line[0][0],.1+b*1.4),(v+yb-line[0][0],.1)])
def globe(k,y,r,slot):
    """une boule a facettes, d'aplomb sur l'origine"""
    R=((y,0),(y+r*.5,r*.9),(y+r*1.4,r*.9),(y+r*1.9,0)); n=6; P=lambda i,q:(q*math.cos(2*math.pi*i/n),q*math.sin(-2*math.pi*i/n))
    for (ya,a),(yb,b) in zip(R,R[1:]):
        for i in range(n): L=[(P(i,a),ya),(P(i+1,a),ya),(P(i+1,b),yb),(P(i,b),yb)]; L=[p for j,p in enumerate(L) if not(a==0 and j==1 or b==0 and j==3)]; k.face([(x,h,z) for (x,z),h in L],slot,[(.1+.1*(j in(1,2)),.05+(yb-h)) for j,(_,h) in enumerate(L)])
@piece('parapet')
def _(k):
    d=H-.06
    def side(q):
        pan(q,0,1,.16,.76,d,'siding',.76); q.quad((0,0,H),(1,0,H),(1,.13,H),(0,.13,H),'corner',v0=.05,cut=2); q.quad((0,.13,H),(1,.13,H),(1,.16,d),(0,.16,d),'corner',v0=.05,cut=2)
        for i in range(3): turnery(q,(i+.5)/3,d,((.14,.04),(.32,.06),(.77,.026)),'corner',True)
        q.quad((0,.76,d),(1,.76,d),(1,.76,H+.04),(0,.76,H+.04),'corner',v0=.05,cut=2); q.quad((0,.76,H+.04),(1,.76,H+.04),(1,.86,H+.04),(0,.86,H+.04),'corner',v0=.05,cut=2); q.quad((0,.86,H+.04),(1,.86,H+.04),(1,.92,0),(0,.92,0),'corner',v0=.05,cut=2)
    side(k); back(k,side,1)
@piece('parapet-angle')
def _(k): k.box((-.21,0,-.21),(.21,.88,.21),'corner','TB'); pyramid(k,.26,.88,.96,1.04,'corner'); globe(k,1.0,.12,'corner')
# ---- bois tourne : garde-corps, poteau de depart, poteaux et frise d'un porche
SPIN=((.15,.02),(.3,.036),(.5,.015),(.86,.024))
@piece('balustrade')
def _(k):
    k.box((0,.86,-.06),(1,.95,.06),'rail','EW'); k.box((0,.08,-.045),(1,.16,.045),'rail','EW'); [turnery(k,(i+.5)/3,0,SPIN,'rail') for i in range(3)]
def newel(k,high=1.02,r=.075):
    k.box((-r,0,-r),(r,high,r),'rail','TB',cut=2); pyramid(k,r+.02,high,high+.05,high+.09,'rail'); globe(k,high+.06,r,'rail')
piece('potelet')(newel)
@piece('poteau')
def _(k):
    k.box((-.14,0,-.14),(.14,.5,.14),'rail','B'); k.box((-.14,2.95,-.14),(.14,3.05,.14),'rail'); k.box((-.1,3.05,-.1),(.1,TALL,.1),'rail','TB')
    L=((.5,.1),(.62,.075),(1.8,.095),(2.85,.075),(2.95,.1)); n=8; P=lambda i,r:(r*math.cos(math.pi*(2*i+1)/n)/math.cos(math.pi/n),r*math.sin(-math.pi*(2*i+1)/n)/math.cos(math.pi/n))
    for (ya,a),(yb,b) in zip(L,L[1:]):
        for i in range(n): (x,z),(u,w),(p,q),(s,t)=P(i,a),P(i+1,a),P(i+1,b),P(i,b); k.face([(x,ya,z),(u,ya,w),(p,yb,q),(s,yb,t)],'rail',[(.05,.1),(.05,.17),(.05+yb-ya,.17),(.05+yb-ya,.1)])
@piece('frise')
def _(k):   # entre deux poteaux : une traverse, et une dentelle de bois decoupe
    k.box((0,3.2,-.05),(1,TALL,.05),'rail','TEW',cut=2)
    for i in range(4):
        a=i*.25; L=[(a,3.2),(a,3.1),(a+.07,3.05),(a+.125,2.94),(a+.18,3.05),(a+.25,3.1),(a+.25,3.2)]; U=[(x,3.4-y) for x,y in L]; k.face([(x,y,.001) for x,y in L],'rail',U); k.face([(x,y,-.001) for x,y in L][::-1],'rail',U[::-1])
# ---- le battant : trois panneaux, une plaque et un bouton ; memes gonds que celui du western
@piece('battant')
def _(k):   # accroche en x = 0, ferme le long de x
    w,z,d,y0,y1=.8,.028,.014,.02,2.46; X=(0,.13,w-.13,w); R=((.24,.86),(1.0,1.42),(1.56,2.3)); b=.035
    def f(q,A,e=z):   # (la matiere entre ses moulures peintes et ses joints : de 0,13 a 0,49 m)
        x,y=min(p[0] for p in A),min(p[1] for p in A); n=min(1,.35/(max(p[0] for p in A)-x)); q.face([(*p,e) for p in A],'leaf',[(.135+(p[0]-x)*n,1.72-(p[1]-y)) for p in A])
    def side(q):
        for a,c in((X[0],X[1]),(X[2],X[3])): [f(q,[(a,p),(c,p),(c,r),(a,r)]) for p,r in((y0,1.21),(1.21,y1))]
        for p,r in zip((y0,)+tuple(t for _,t in R),tuple(s for s,_ in R)+(y1,)): f(q,[(X[1],p),(X[2],p),(X[2],r),(X[1],r)])
        for p,r in R:
            O=[(X[1],p),(X[2],p),(X[2],r),(X[1],r)]; I=[(X[1]+b,p+b),(X[2]-b,p+b),(X[2]-b,r-b),(X[1]+b,r-b)]; f(q,I,d)
            for i in range(4):   # (les biseaux : dans le joint sombre d'une planche en haut et a gauche, dans l'arete claire qui le suit en bas et a droite)
                j=(i+1)%4; u=.004 if i>1 else .035; l=math.dist(O[i],O[j]); q.face([(*O[i],z),(*O[j],z),(*I[j],d),(*I[i],d)],'leaf',[(u,.4+l),(u,.4),(u+.02,.4+b),(u+.02,.4+l-b)])
        q.quad((w-.1,.98,z+.004),(w-.03,.98,z+.004),(w-.03,1.22,z+.004),(w-.1,1.22,z+.004),'iron',u0=.1)
        for A in([(w-.095,1.08),(w-.035,1.08),(w-.035,1.14),(w-.095,1.14)],): C=(w-.065,1.11,z+.055); [q.face([(*A[i],z+.004),(*A[(i+1)%4],z+.004),C],'iron',[(.1,.2),(.16,.2),(.13,.14)]) for i in range(4)]
    side(k); q=Kit(); side(q); [k.face([(x,y,-c) for x,y,c in pts][::-1],s,u[::-1]) for pts,s,u in q.f]   # (les gonds restent en x = 0)
    for x,sg in((0,-1),(w,1)): [k.face([(x,p,sg*z),(x,p,-sg*z),(x,r,-sg*z),(x,r,sg*z)],'leaf',[(.4,1.7),(.456,1.7),(.456,1.7-r+p),(.4,1.7-r+p)]) for p,r in((y0,1.21),(1.21,y1))]
    k.quad((0,y1,z),(w,y1,z),(w,y1,-z),(0,y1,-z),'leaf',v0=.4,cut=2)
# ---- escalier : 2 x 6 m, monte vers le nord (-z), d'un etage ; un limon sculpte cache le bout des marches
N=western.N; UP=STOREY/6; NOSE=lambda z:(6-z)*UP+STOREY/N   # la pente qui passe par le nez des marches
@piece('escalier')
def _(k):
    r,t,o,l=STOREY/N,6/N,.025,.05
    for i in range(N):
        z=6-i*t; y=i*r
        for a in(0,1): b=a+1; k.quad((a,y,z),(b,y,z),(b,y+r-l,z),(a,y+r-l,z),'trim',v0=.05,cut=2); k.quad((a,y+r-l,z),(b,y+r-l,z),(b,y+r,z+o),(a,y+r,z+o),'step',v0=.03,cut=2); k.quad((a,y+r,z+o),(b,y+r,z+o),(b,y+r,z-t),(a,y+r,z-t),'step',v0=.02,cut=2)
    pan(q:=Kit(),0,2,0,STOREY-.01,0,'low',2); [k.face([(2-x,y,0) for x,y,_ in pts],s,u) for pts,s,u in q.f]   # le dos, sous le palier
    def side(k):   # vu du dehors, le bas de la pente a gauche : u avance avec la montee
        for m in range(6):   # le flanc, un panneau par metre, entier au pied
            a,b=m*UP+.02,(m+1)*UP+.02; c=m+(2-a)/(b-a)
            for L in([(m,0),(m+1,0),(m+1,b),(m,a)],) if b<=2 else ([(m,0),(m+1,0),(m+1,2),(c,2),(m,a)],[(c,2),(m+1,2),(m+1,b)]) if a<2 else ([(m,0),(m+1,0),(m+1,2),(m,2)],[(m,2),(m+1,2),(m+1,b),(m,a)]): hi=max(y for _,y in L)>2.001; k.face([(u,y,0) for u,y in L],'low',[(u-m//2*2,(4 if hi else 2)-y) for u,y in L])
        lo,hi,e,d=-.2,.09,.03,-.1; f=lambda u,h:NOSE(max(.3,6-u))+h; S=[-.01,1.5,3,4.5,5.7,6.01]   # (il finit a plat, au bord du palier)
        for a,b in zip(S,S[1:]):
            n=math.hypot(b-a,(b-a)*UP); V=lambda h,v:[(0+(.0),v),(n,v),(n,v-h),(0,v-h)]
            low=[(a,max(0,f(a,lo)),e),(b,f(b,lo),e)]
            k.face([*low,(b,f(b,hi),e),(a,f(a,hi),e)],'wood',V(.21,.24)); k.face([(a,f(a,hi),e),(b,f(b,hi),e),(b,f(b,hi),d),(a,f(a,hi),d)],'wood',V(.13,.2))
            k.face([(b,f(b,-.2),d),(a,f(a,-.2),d),(a,f(a,hi),d),(b,f(b,hi),d)],'wood',V(.21,.24)); k.face([(a,max(0,f(a,lo)),0),(b,f(b,lo),0),(b,f(b,lo),e),(a,max(0,f(a,lo)),e)],'wood',V(.03,.1))
        o,p=S[0],S[-1]; k.face([(o,0,d),(o,0,e),(o,f(o,hi),e),(o,f(o,hi),d)],'wood',[(.05,.4),(.18,.4),(.18,.12),(.05,.12)]); k.face([(p,f(p,lo),e),(p,f(p,lo),d),(p,f(p,hi),d),(p,f(p,hi),e)],'wood',[(.05,.4),(.18,.4),(.18,.12),(.05,.12)])
        for i in range(12):   # des pointes de diamant, une toutes les deux marches
            u=.35+i*.48; c=(u,f(u,-.045),e+.028); s=[(u-.15,f(u-.15,-.045)),(u,f(u,-.045)-.075),(u+.15,f(u+.15,-.045)),(u,f(u,-.045)+.075)]
            for (x,y),(p,q) in zip(s,s[1:]+s[:1]): k.face([(x,y,e),(p,q,e),c],'wood',[(.4,.2),(.55,.2),(.47,.12)])
    turned(k,side,lambda u,y,e:(2+e,y,6-u)); q=Kit(); side(q); [k.face([(-e,y,6-u) for u,y,e in pts][::-1],s,c[::-1]) for pts,s,c in q.f]
for n,x in(('rampe-o',.05),('rampe-e',1.95)):
    @piece(n)
    def _(k):   # une main courante, un balustre par marche ou presque, et le poteau de depart
        S=[5.9,4.5,3,1.5,0]; y=lambda z,h:NOSE(z)-STOREY/N+h; w=.05; B=((-w,.84),(w,.84),(w,.92),(-w,.92))
        for z1,z2 in zip(S,S[1:]):
            n=math.hypot(z1-z2,(z1-z2)*UP)
            for i in range(4): (a,h),(b,g)=B[i],B[(i+1)%4]; l=math.hypot(a-b,h-g); k.face([(x+a,y(z1,h),z1),(x+b,y(z1,g),z1),(x+b,y(z2,g),z2),(x+a,y(z2,h),z2)][::-1],'rail',[(0,.05),(0,.05+l),(n,.05+l),(n,.05)][::-1])
        k.face([(x+a,y(0,h),0) for a,h in B][::-1],'rail',[(.1,.2),(.2,.2),(.2,.12),(.1,.12)][::-1])
        for i in range(18): z=5.72-i/3; h=y(z,0); turnery(k,x,z,((min(h+.22,STOREY+.07),.02),(h+.4,.034),(h+.85,.015)),'rail') if z>0 else None
        q=Kit(); newel(q,1.12,.06); [k.face([(a+x,b,c+5.9) for a,b,c in pts],s,u) for pts,s,u in q.f]
# ---- le toit : celui du western ; gouttieres, rives et faitage de cuivre, des modillons sous l'egout
def copper(n):
    """les rives, qui depassent du mur, sont de cuivre ; ce qui prolonge le mur reste de pierre, et le dessous est de bois"""
    k=Kit(); [k.face(pts,'wood' if s=='eave' else 'eave' if s=='corner' and max(max(abs(p[2])-H if 'cote' not in n else 0,abs(p[0])-H if 'bas' not in n else 0) for p in pts)>.1 else s,u) for pts,s,u in western.P[n].f]; return k
for n in('toit-bas','toit-cote-o','toit-cote-e','toit-coin-o','toit-coin-e'): P[n]=copper(n)
for n,e in(('toit-cote-o',-western.OV),('toit-cote-e',western.OV)):   # le bas d'un debord, ouvert la ou une terrasse arrete le toit
    a,b=sorted((0,e-math.copysign(.02,e))); y=ry(0); P[n].quad((a,y,0),(b,y,0),(b,y+TH,0),(a,y+TH,0),'wood'); P[n].quad((e-.02,y-.06,0),(e+.02,y-.06,0),(e+.02,y+TH+.01,0),(e-.02,y+TH+.01,0),'eave')
for n,e in(('toit-coin-o',-western.OV),('toit-coin-e',western.OV)):   # le dessous de la rive, jusqu'au coin
    a,b=ry(-western.OV)-.06,ry(0)-.06; P[n].quad((e-.02,b,0),(e+.02,b,0),(e+.02,a,western.OV),(e-.02,a,western.OV),'eave'); P[n].quad((e-.02,a,western.OV),(e+.02,a,western.OV),(e+.02,a+.03,western.OV),(e-.02,a+.03,western.OV),'eave')
    r,sg=.215,1 if e>0 else -1   # et les deux retours du poteau d'angle, qui depasse du mur
    for q in([(sg*r,0,0),(sg*H,0,0),(sg*H,ry(0),0),(sg*r,ry(0),0)],[(0,0,H),(0,0,r),(0,ry(-r),r),(0,ry(-H),H)]): P[n].quad(*(q if e>0 else [q[1],q[0],q[3],q[2]]),'corner',u0=.05)
def _(k):
    for m in(.25,.75):
        x0,x1=m-.045,m+.045; L=[(H,-.15),(H+.05,-.15),(.33,-.06),(.33,ry(-.33)),(H,ry(-H))]; F=[(a-H+.05,.3-b) for a,b in L]
        for (a,b),(c,d) in zip(L[:3],L[1:3]): k.quad((x0,b,a),(x1,b,a),(x1,d,c),(x0,d,c),'wood',v0=.05)
        k.quad((x0,-.06,.33),(x1,-.06,.33),(x1,ry(-.33),.33),(x0,ry(-.33),.33),'wood',v0=.05); k.face([(x1,b,a) for a,b in L][::-1],'wood',F[::-1]); k.face([(x0,b,a) for a,b in L],'wood',F)
_(P['toit-bas'])
@piece('faitage')
def _(k):   # une crete de petites pointes, comme sur le toit de la villa ; elle touche l'ardoise, et se ferme ou une rive la coupe (place-pieces.ts)
    r,y,lo=.2,EA+TH+.06,ry(-.2)+TH-.01
    for q in([(0,lo,r),(1,lo,r),(1,y,0),(0,y,0)],[(1,lo,-r),(0,lo,-r),(0,y,0),(1,y,0)]): k.quad(*q,'eave')
    for x,L in((.581,(-r,r)),(.419,(r,-r))): k.face([(x,lo,L[0]),(x,lo,L[1]),(x,y,0)],'eave',[(.1,.3),(.5,.3),(.3,.15)])
    y-=.045
    for x in(.125,.375,.625,.875):
        r=.035; C=[(x-r,y,r),(x+r,y,r),(x+r,y,-r),(x-r,y,-r)]; [k.face([a,b,(x,y+.155,0)],'eave',[(.1,.3),(.17,.3),(.135,.17)]) for a,b in zip(C,C[1:]+C[:1])]
# ---- le cadre d'une enseigne et la chaine d'un lustre
def swap(n,a,b): k=Kit(); [k.face(p,b if s==a else s,u) for p,s,u in western.P[n].f]; P[n]=k
swap('panneau','corner','rail'); swap('chaine','eave','iron')
# ---- les objets : ceux de la villa, et les deux pancartes
def sheet():
    s=importlib.util.spec_from_file_location('manor_atlas',os.path.join(ROOT,'design','manor','atlas.py')); a=importlib.util.module_from_spec(s); s.loader.exec_module(a); return a
OWN=list(pancartes.SIGNS['manor'].items())
ALL=listed('manor-pieces.mjs'); L=[n for n in ALL if n not in dict(OWN)]
def islands(b):
    """les morceaux d'un maillage, chacun fait de sommets relies"""
    import bmesh; bmesh.ops.remove_doubles(b,verts=b.verts,dist=1e-5); seen=set(); out=[]
    for v in b.verts:
        if v in seen: continue
        part={v}; todo=[v]
        while todo: [(part.add(w),todo.append(w)) for e in todo.pop().link_edges for w in e.verts if w not in part]
        seen|=part; out.append(part)
    return out
def heap():
    """des livres tombes les uns sur les autres : chacun un rien plus haut que le precedent, ou leurs couvertures scintillent"""
    import bmesh; me=bpy.data.objects[PRE+'livres-tas'].data; b=bmesh.new(); b.from_mesh(me); at=lambda p:tuple(round(c,4) for c in p); up={at(v.co):.0012*i for i,part in enumerate(islands(b)) for v in part}; b.free()
    for v in me.vertices: v.co.z+=up[at(v.co)]
def hedge():
    """la haie de la carte fait 8 m : ici, ses deux metres du milieu, a mettre bout a bout"""
    import bmesh; me=bpy.data.objects[PRE+'haie'].data; b=bmesh.new(); b.from_mesh(me); out=[]
    for part in islands(b):
        X=[w.co.x for w in part]
        if max(X)-min(X)<.6 and not -.95<(max(X)+min(X))/2<.95: out+=part
    bmesh.ops.delete(b,geom=out,context='VERTS')
    for v in b.verts: v.co.x=max(-1,min(1,v.co.x))
    bmesh.ops.dissolve_degenerate(b,edges=b.edges,dist=1e-4); bmesh.ops.delete(b,geom=[f for f in b.faces if f.calc_area()<1e-6],context='FACES'); b.to_mesh(me); b.free()
def more(sc): hedge(); heap(); [pancartes.made(sc,PRE+n,f,sheet()) for n,f in OWN]
def pictures(sc):
    """celles de docs/images/decors/manor, en 128 px ; et la meme vue pour les pancartes"""
    import vignettes
    out=os.path.join(ROOT,'src','assets','editor','objets','manor'); docs=os.path.join(ROOT,'docs','images','decors','manor'); os.makedirs(out,exist_ok=True); [os.remove(os.path.join(out,f)) for f in os.listdir(out)]
    for n in L: vignettes.small(os.path.join(docs,n+'.webp'),os.path.join(out,n+'.webp'))
    vignettes.shoot(sc,[(n,.52) for n in[n for n,_ in OWN]+['haie']],os.path.join(ROOT,'design','manor','atlas.png'),out,PRE)
if __name__=='__main__':
    bake(P,L,'manor',OUT,PRE,more)
    if 'vignettes' in sys.argv: pictures(bpy.context.scene)
