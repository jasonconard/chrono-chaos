"""Le kit du chateau : le troisieme univers de l'editeur de cartes, dans l'esprit de Froidecuisse.

    python3 design/kit/planche-chateau.py                                (la planche, et ou est chaque matiere)
    Blender -b --factory-startup -P design/kit/castle.py                 -> src/assets/kit/castle.glb
    Blender -b --factory-startup -P design/kit/castle.py -- vignettes    -> src/assets/editor/objets/castle/ aussi

Memes regles, memes reperes et memes coupes que western.py et tower.py. Il n'y a ici que les pieces dont la forme change ;
pour les autres (sol, plafond, toit pentu, barreaux…), celles du western servent, habillees par le chateau."""
import importlib.util,math,os,sys
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE)
import bpy
import western
from western import Kit,H,TALL,STOREY,W0,W1,OPEN,ROOT,bake,listed
OUT=os.path.join(ROOT,'src','assets','kit','castle.glb'); PRE='castle/'
P={}
def piece(name):
    def go(f): k=Kit(); f(k); P[name]=k; return f
    return go
T=4   # ou commence la matiere d'un mur, en haut : un joint de pierre tombe a chaque demi-metre
def level(y,top=T): return lambda x,q:(x,top-q-2*math.floor((top-y)/2+1e-6))   # les UV a plat d'une bande dont le haut est a y
def pan(k,x0,x1,y0,y1,z,slot,top=T):
    """un pan de mur face au sud, coupe tous les metres dans les deux sens"""
    cut=lambda a,b:[a]+[q for q in range(-1,5) if a+1e-6<q<b-1e-6]+[b]; X,Y=cut(x0,x1),cut(y0,y1)
    for a,b in zip(X,X[1:]):
        for c,d in zip(Y,Y[1:]): uv=level(d,top); j=2*math.floor(a/2+1e-6); k.face([(a,c,z),(b,c,z),(b,d,z),(a,d,z)],slot,[uv(x-j,y) for x,y in((a,c),(b,c),(b,d),(a,d))])
def ramp(k,x0,x1,y0,z0,y1,z1,slot,top):
    """un biseau, d'un metre en un metre : du bord bas au bord haut ; sa matiere continue celle du mur"""
    X=[x0]+[q for q in(1,) if x0+1e-6<q<x1-1e-6]+[x1]; uv=level(max(y0,y1),top)
    for a,b in zip(X,X[1:]): k.face([(a,y0,z0),(b,y0,z0),(b,y1,z1),(a,y1,z1)],slot,[uv(a,y0),uv(b,y0),uv(b,y1),uv(a,y1)])
def turned(k,f,go):
    """les faces que pose f, deplacees par go : un point -> un point"""
    q=Kit(); f(q); [k.face([go(*p) for p in pts],s,u) for pts,s,u in q.f]
def back(k,f,x1): turned(k,f,lambda x,y,z:(x1-x,y,-z))   # la meme chose, vue de l'autre cote
# ---- murs : un gros soubassement en biseau, ni cimaise ni planches ; dehors, un bandeau de pierre a l'etage
FOOT,BASE,BAND,CROWN,E=.3,.45,3.6,3.24,.035   # soubassement dedans, dehors ; bandeau ; corniche ; ce qui depasse
def skin(k,x0,x1,out,y0=0,y1=9):
    """la peau d'un mur entre deux hauteurs"""
    foot,slot=(BASE,'base') if out else (FOOT,'skirt'); z=H+E
    if y0<foot-.05: pan(k,x0,x1,0,foot-.05,z,slot,foot); ramp(k,x0,x1,foot-.05,z,foot,H,slot,foot)
    for a,b,s in((BASE,BAND,'siding'),) if out else ((FOOT,1,'low'),(1,CROWN,'high')):
        a,b=max(a,y0),min(b,y1)
        if b-a>1e-6: pan(k,x0,x1,a,b,H,s)
    if y1>4:
        if out: ramp(k,x0,x1,BAND,H,BAND,z,'band',STOREY); pan(k,x0,x1,BAND,STOREY,z,'band',STOREY)
        else: ramp(k,x0,x1,CROWN,H,CROWN+.07,z,'crown',T); pan(k,x0,x1,CROWN+.07,TALL,z,'crown')
# ---- ouvertures : un arc brise dans le rectangle du western, qui arrete toujours corps et balles comme lui
MID=1; HALFW=MID-W0; BOW=((0,0),(.12,.37),(.45,.73),(1,1))   # la moitie d'un arc : de la naissance (cote du mur) a la pointe
def bow(spring,top): return [(W0+HALFW*s,spring+(top-spring)*t) for s,t in BOW]
def outer(p,w):
    """le dehors du bandeau de l'arc : chaque point s'ecarte de w, d'equerre"""
    q=[(p[0][0]-w,p[0][1])]
    for a,b,c in zip(p,p[1:],p[2:]): n=(a[1]-c[1],c[0]-a[0]); l=math.hypot(*n); q.append((b[0]+n[0]/l*w,b[1]+n[1]/l*w))
    return q+[(p[-1][0],p[-1][1]+w*1.05)]
def mirror(k,f,wall):
    """f pose la moitie gauche ; la droite en est le reflet, sauf la matiere du mur, qui continue"""
    q=Kit(); f(q); [(k.face(pts,s,u),k.face([(2-x,y,z) for x,y,z in pts][::-1],s,[(2-a,b) if s==wall else(a,b) for a,b in u[::-1]])) for pts,s,u in q.f]
def arched(k,out,y0,spring,top,pane=False,w=.1):
    """le mur autour d'une ouverture : piedroits harpes, arc, clef ; le dos du remplissage se voit d'une salle d'un autre univers"""
    s,m=('casing','siding') if out else ('trim','high'); z=H+(.055 if out else .045); L=bow(spring,top); O=outer(L,w); uv=level(top); d=.012 if pane else 0   # (devant la vitre, qui est au milieu du mur)
    skin(k,0,W0,out); skin(k,W1,2,out); skin(k,W0,W1,out,top)
    if y0: skin(k,W0,W1,out,0,y0)
    def half(q):
        for i,((a,ya),(b,yb)) in enumerate(zip(L,L[1:])):
            F=[(a,ya),(b,yb),(b,top),(a,top)] if yb<top-1e-6 else [(a,ya),(b,yb),(a,top)]
            q.face([(x,y,H) for x,y in F],m,[uv(x,y) for x,y in F]); q.face([(x,y,d) for x,y in F][::-1],m,[uv(x,y) for x,y in F][::-1])
            (c,yc),(e,ye)=O[i],O[i+1]; q.quad((a,ya,z),(b,yb,z),(e,ye,z),(c,yc,z),s); q.quad((c,yc,z),(e,ye,z),(e,ye,H),(c,yc,H),s); q.quad((b,yb,z),(a,ya,z),(a,ya,0),(b,yb,0),s)
        q.box((W0-w,y0,H-.01),(W0,spring,z),s,'NETB'); q.quad((W0,y0,z),(W0,y0,0),(W0,spring,0),(W0,spring,z),s,cut=1)
        for n in range(9):   # les pierres longues, une sur deux
            b=spring-n-.5; a=max(b-.5,y0)
            if b-a>.1: q.box((.001,a,H-.01),(W0-w,b,z),s,'NE'+('B' if a<.01 else ''))
        if pane: q.quad((W0,spring,d),(W0,spring,0),(W0,top,0),(W0,top,d),s); q.quad((MID,top,d),(W0,top,d),(W0,top,0),(MID,top,0),s)
    mirror(k,half,m)
    if pane and not y0: k.box((W0,0,0),(W1,.03,z),s,'NEWB',cut=2)   # (le sol s'arrete au nu du mur : un seuil)
    if y0: k.box((W0-.17,y0-.09 if out or y0>.6 else FOOT-.02,0),(W1+.17,y0,z+.05),s,'N',cut=2)   # (dedans, l'appui d'une grande fenetre rejoint la plinthe)
    f=[(MID-.07,top-.02),(MID+.07,top-.02),(MID+.1,top+w+.07),(MID-.1,top+w+.07)]; g=z+.02; k.face([(x,y,g) for x,y in f],s,[(x-.9,top+.2-y) for x,y in f])   # la clef
    for a,b in zip(f,f[1:]+f[:1]): k.quad((*b,g),(*a,g),(*a,H-.01),(*b,H-.01),s)
SPANS=dict(porte=(0,2,2.5),fenetre=(1,2,2.5,True),vitre=(BASE,2.2,2.75,True),arche=(0,2.05,2.85),baie=(0,2.3,3.1,True))   # pied, naissance de l'arc, pointe, vitre ; plomb et vitrail sont a la vitre (src/app/render/glass-view.ts)
for out in(False,True):
    pre='facade' if out else 'mur'
    piece(pre)(lambda k:skin(k,0,1,out))
    for name,span in SPANS.items(): piece(pre+'-'+name)(lambda k:arched(k,out,*span))
    @piece('angle'+('-facade' if out else ''))
    def _(k):   # un angle sortant (quart x > 0, z > 0) : une chaine de pierres longues et courtes ; en bas et en haut, longues des deux cotes
        s=('corner' if out else 'trim'); r=H+.045; Y=(0,.5,1,1.5,2,2.5,3,BAND if out else TALL,STOREY); n=len(Y)-1; reach=lambda i,side:-.055 if i in(0,n-2+out) or (i+side)%2 else .06
        wall=lambda a:('siding' if out else 'low' if a<1 else 'high')
        def side(q,f):
            for i,(a,b) in enumerate(zip(Y,Y[1:])):
                if not out and i==n-1: pan(q,0,H,a,b,H,'high'); continue   # (au-dessus d'un plafond : le mur d'un grand hall)
                x=reach(i,f); q.quad((x,a,r),(r,a,r),(r,b,r),(x,b,r),s,cut=2); q.quad((x,a,H-.01),(x,a,r),(x,b,r),(x,b,H-.01),s)
                if x>0: pan(q,0,x,a,b,H,wall(a))
                if i<n-2+out:
                    u=reach(i+1,f); c,d=sorted((x,u)); L=[(c,b,r),(d,b,r),(d,b,H),(c,b,H)]
                    if u!=x: q.quad(*(L if x<u else L[::-1]),s)
        side(k,0); q=Kit(); side(q,1); [k.face([(z,y,x) for x,y,z in pts][::-1],t,u[::-1]) for pts,t,u in q.f]
        y=STOREY if out else TALL; k.quad((0,y,r),(r,y,r),(r,y,0),(0,y,0),s)
@piece('bande')
def _(k):   # devant un plancher coupe : la suite du mur, le dessus de la corniche, le dessous du soubassement d'en haut
    pan(k,0,1,TALL,STOREY,H,'high'); k.quad((0,TALL,H+E),(1,TALL,H+E),(1,TALL,H),(0,TALL,H),'crown',cut=1); k.quad((0,STOREY,H),(1,STOREY,H),(1,STOREY,H+E),(0,STOREY,H+E),'skirt',cut=1)
# ---- couvertines : une pierre a deux pentes, sur un mur sans toit comme sur un muret
def coping(k,y0,y1,top,slot,o=.05):
    def side(q): r=H+o; q.quad((0,y0,r),(1,y0,r),(1,y1,r),(0,y1,r),slot,cut=1); q.quad((0,y1,r),(1,y1,r),(1,top,0),(0,top,0),slot,cut=1); q.quad((0,y0,H),(1,y0,H),(1,y0,r),(0,y0,r),slot,cut=1)
    side(k); back(k,side,1)
def pyramid(k,r,y0,y1,top,slot,no='T'):
    """un de de pierre et son toit a quatre pentes, d'aplomb sur l'origine"""
    k.box((-r,y0,-r),(r,y1,r),slot,no); C=[(-r,y1,r),(r,y1,r),(r,y1,-r),(-r,y1,-r)]
    for a,b in zip(C,C[1:]+C[:1]): k.face([a,b,(0,top,0)],slot,[(0,1),(2*r,1),(r,1-r)])
@piece('chaperon')
def _(k): coping(k,2.93,3.02,3.12,'wood')
@piece('chaperon-angle')
def _(k): pyramid(k,H+.08,2.92,3.05,3.2,'wood')
@piece('parapet')
def _(k): side=lambda q:pan(q,0,1,0,.78,H,'siding',1); side(k); back(k,side,1); coping(k,.76,.84,.92,'corner')
@piece('parapet-angle')
def _(k): k.box((-.21,0,-.21),(.21,.86,.21),'corner','TB'); pyramid(k,.26,.86,.96,1.12,'corner')
# ---- poutres epaisses aux aretes abattues, garde-corps de bois et de fer, piliers de pierre
@piece('poutre')
def _(k):
    a,c,y=.15,.05,TALL-.28; L=[(a,TALL+.01),(a,y+c),(a-c,y),(c-a,y),(-a,y+c),(-a,TALL+.01)]
    for (z0,y0),(z1,y1) in zip(L,L[1:]): k.quad((0,y1,z1),(1,y1,z1),(1,y0,z0),(0,y0,z0),'beam',cut=1)
def bar(k,x,y0,y1,z=0,r=.014): k.box((x-r,y0,z-r),(x+r,y1,z+r),'iron','TB',cut=2)
@piece('balustrade')
def _(k):
    k.box((0,.85,-.06),(1,.95,.06),'rail','EW'); k.box((0,.1,-.045),(1,.18,.045),'rail','EW'); k.box((0,.64,-.02),(1,.67,.02),'iron','EW'); [bar(k,.125+i*.25,.18,.85) for i in range(4)]
@piece('potelet')
def _(k): k.box((-.08,0,-.08),(.08,1.02,.08),'rail','TB',cut=2); pyramid(k,.1,1.02,1.08,1.17,'rail')
@piece('poteau')
def _(k):
    k.box((-.17,0,-.17),(.17,.32,.17),'corner','B'); k.box((-.17,3.2,-.17),(.17,TALL,.17),'corner','T'); r=.128; O=[(r*math.cos(math.pi*(2*i+1)/8)/math.cos(math.pi/8),r*math.sin(math.pi*(2*i+1)/8)/math.cos(math.pi/8)) for i in range(8)]
    for (a,b),(c,d) in zip(O,O[1:]+O[:1]): [k.quad((c,y0,d),(a,y0,b),(a,y1,b),(c,y1,d),'corner',u0=.1,v0=v,cut=2) for y0,y1,v in((.32,1.7,1.5),(1.7,3.2,0))]
@piece('frise')
def _(k):   # entre deux piliers : un linteau de pierre, et deux petits arcs par metre
    k.box((0,3.2,-.09),(1,TALL,.09),'band','TEW')
    for i in range(2):
        a=i*.5; L=[(a,3.2),(a,2.98),(a+.05,2.98),(a+.1,3.09),(a+.25,3.17),(a+.4,3.09),(a+.45,2.98),(a+.5,2.98),(a+.5,3.2)]
        for sg in(1,-1):
            for q in((0,1,2),(0,2,3),(0,3,4),(0,4,8),(8,4,5),(8,5,6),(8,6,7)): F=[(L[j][0],L[j][1],.07*sg) for j in q]; U=[(x,3.4-y) for x,y,_ in F]; k.face(F if sg>0 else F[::-1],'band',U if sg>0 else U[::-1])
        for (x0,ya),(x1,yb) in zip(L[1:7],L[2:8]): k.quad((x0,ya,-.07),(x1,yb,-.07),(x1,yb,.07),(x0,ya,.07),'band')
# ---- le battant : trois planches sous l'arc de sa porte, deux pentures, une poignee ; memes gonds que celui du western
@piece('battant')
def _(k):   # accroche en x = 0, ferme le long de x
    w,z,y0,ym=.8,.03,.02,.55; L=[(x-W0,y-.04) for x,y in bow(2,2.5)]; (a,ya),(b,yb)=L[-2:]; L=L[:-1]+[(w,ya+(yb-ya)*(w-a)/(b-a))]
    def side(q):
        for (a,ya),(b,yb) in zip(L,L[1:]):
            for F,v in(([(a,y0),(b,y0),(b,ym),(a,ym)],0),([(a,ym),(b,ym),(b,yb),(a,ya)],ym)): q.face([(x,y,z) for x,y in F],'leaf',[(y-v,x) for x,y in F])   # (les planches sont debout)
        g=z+.008
        for y in(.42,1.62): q.quad((.02,y,g),(.5,y,g),(.5,y+.09,g),(.02,y+.09,g),'iron'); q.face([(.5,y-.03,g),(.64,y+.045,g),(.5,y+.12,g)],'iron',[(0,.15),(.14,.07),(0,0)])
        q.quad((w-.15,1,g),(w-.07,1,g),(w-.07,1.18,g),(w-.15,1.18,g),'iron'); q.quad((w-.14,.94,g+.012),(w-.08,.94,g+.012),(w-.08,1.12,g+.012),(w-.14,1.12,g+.012),'iron')
    side(k); q=Kit(); side(q); [k.face([(x,y,-z) for x,y,z in pts][::-1],s,u[::-1]) for pts,s,u in q.f]   # (les gonds restent en x = 0)
    for (a,ya),(b,yb) in zip(L,L[1:]): k.quad((a,ya,z),(b,yb,z),(b,yb,-z),(a,ya,-z),'leaf')
    k.quad((0,y0,-z),(0,y0,z),(0,L[0][1],z),(0,L[0][1],-z),'leaf',cut=2.1); k.quad((w,y0,z),(w,y0,-z),(w,L[-1][1],-z),(w,L[-1][1],z),'leaf',cut=1)
# ---- escalier de pierre : 2 x 6 m, monte vers le nord (-z), d'un etage ; ses cotes sont pleins
N=western.N
@piece('escalier')
def _(k):
    r,t,o,l=STOREY/N,6/N,.02,.055
    for i in range(N):
        z=6-i*t; y=i*r; m=y+r-l
        for a in(0,1):
            b=a+1; k.quad((a,y,z),(b,y,z),(b,m,z),(a,m,z),'base',cut=1); k.quad((a,m,z+o),(b,m,z+o),(b,y+r,z+o),(a,y+r,z+o),'step',cut=1); k.quad((a,m,z),(b,m,z),(b,m,z+o),(a,m,z+o),'step',cut=1); k.quad((a,y+r,z+o),(b,y+r,z+o),(b,y+r,z-t),(a,y+r,z-t),'step',cut=1)
        for x,sg in((0,-1),(2,1)):   # le cote de chaque marche
            q=[(x,y,z),(x,y+r,z-t),(x,y+r,z)]; u=[(abs(p[2]-z)+.1,y+r-p[1]) for p in q]; k.face(q if sg>0 else q[::-1],'base',u if sg>0 else u[::-1])
            q=[(x,m,z+o),(x,m,z),(x,y+r,z),(x,y+r,z+o)]; k.quad(*(q if sg>0 else [q[1],q[0],q[3],q[2]]),'step')
    k.quad((2,0,0),(0,0,0),(0,STOREY-.01,0),(2,STOREY-.01,0),'base',cut=1)   # le dos, sous le palier
    for x,sg in((0,-1),(2,1)):   # les flancs, en bandes d'un metre
        for m in range(6):
            a,b=m*STOREY/6,(m+1)*STOREY/6; c=m+(2-a)/(b-a)   # (la matiere recommence a 2 m : la bande qui y passe est coupee)
            for L in([(m,0),(m+1,0),(m+1,b),(m,a)][:4 if m else 3],) if b<2 else ([(m,0),(m+1,0),(m+1,2),(c,2),(m,a)],[(c,2),(m+1,2),(m+1,b)]) if a<2 else ([(m,0),(m+1,0),(m+1,2),(m,2)],[(m,2),(m+1,2),(m+1,b),(m,a)]):
                q=[(x,y,6-u) for u,y in L]; U=[(u-m//2*2,4-y-(2 if max(y for _,y in L)<2.01 else 0)) for u,y in L]; k.face(q if sg>0 else q[::-1],'base',U if sg>0 else U[::-1])
for n,x in(('rampe-o',.06),('rampe-e',1.94)):
    @piece(n)
    def _(k):   # une main courante de bois, des barreaux de fer
        up=STOREY/6
        for m in range(6):
            z1,z2=6-m,5-m; y1=m*up; w=.055; a=[(x-w,y1+.83,z1),(x+w,y1+.83,z1),(x+w,y1+.92,z1),(x-w,y1+.92,z1)]; b=[(p[0],p[1]+up,z2) for p in a]
            for i,j in((0,1),(1,2),(2,3),(3,0)): k.quad(a[j],a[i],b[i],b[j],'rail')
            if m==0: k.quad(*a,'rail')
            if m==5: k.quad(b[1],b[0],b[3],b[2],'rail')
            for i in range(4): z=z1-.125-i*.25; y=y1+(z1-z)*up; k.box((x-.014,y,z-.014),(x+.014,y+.85,z+.014),'iron','TB')
# ---- le toit : celui du western, aux rives et au faitage de plomb ; un corbeau de pierre par metre sous l'egout
def lead(n):
    """les rives, qui depassent du mur, changent d'emplacement ; ce qui prolonge le mur reste de pierre"""
    k=Kit(); [k.face(pts,'iron' if s=='corner' and(n=='faitage' or max(max(abs(p[2])-H if 'cote' not in n else 0,abs(p[0])-H if 'bas' not in n else 0) for p in pts)>.1) else s,u) for pts,s,u in western.P[n].f]; return k
for n in('toit-bas','toit-cote-o','toit-cote-e','toit-coin-o','toit-coin-e','faitage'): P[n]=lead(n)
def _(k):
    from western import ry
    z=.35; x0,x1=.43,.57; L=[(H,-.23),(H+.07,-.23),(z,-.08),(z,ry(-z)),(H,ry(-H))]; F=[(a-H,.4-b) for a,b in L]
    for (a,b),(c,d) in zip(L[1:4],L[2:4]): k.quad((x0,b,a),(x1,b,a),(x1,d,c),(x0,d,c),'corner')
    k.quad((x0,-.23,H),(x1,-.23,H),(x1,-.23,H+.07),(x0,-.23,H+.07),'corner'); k.face([(x1,b,a) for a,b in L][::-1],'corner',F[::-1]); k.face([(x0,b,a) for a,b in L],'corner',F)
_(P['toit-bas'])
# ---- le cadre d'une enseigne et la chaine d'un lustre
def swap(n,a,b): k=Kit(); [k.face(p,b if s==a else s,u) for p,s,u in western.P[n].f]; P[n]=k
swap('panneau','corner','rail'); swap('chaine','eave','iron')
# ---- les objets : ce que la bibliotheque n'a pas
def sheet():
    s=importlib.util.spec_from_file_location('castle_atlas',os.path.join(ROOT,'design','castle','atlas.py')); a=importlib.util.module_from_spec(s); s.loader.exec_module(a); return a
OWN=[]
def own(n):
    """un objet fait ici : des boites, chacune d'une matiere, ou d'une image pour sa face sud"""
    def go(f): OWN.append((n,f)); return f
    return go
@own('tenture')
def _(box,image):
    """la chasse au poulet, sur sa tringle ; son bas est a l'origine"""
    box((-.72,1.86,.02),(.72,1.9,.06),'iron','N'); [box((s*.72-.03,1.84,.01),(s*.72+.03,1.92,.08),'gold','N') for s in(-1,1)]; box((-.64,0,.025),(.64,1.86,.035),'red','N'); image(-.62,.06,.62,1.72,.037,'tap1')
@own('banniere')
def _(box,image):
    """aux armes de la maison, une pointe d'or en bas"""
    box((-.4,1.5,.02),(.4,1.54,.06),'dark','N'); box((-.33,.1,.025),(.33,1.5,.035),'red','N'); image(-.32,.12,.32,1.48,.037,'ban1'); [box((s*.4-.025,1.48,.01),(s*.4+.025,1.56,.07),'gold','N') for s in(-1,1)]; box((-.33,.04,.022),(.33,.1,.04),'gold','N')
@own('portrait')
def _(box,image):
    """un ancetre, tous rates ; l'image a deja son cadre d'or"""
    box((-.36,-.45,0),(.36,.45,.04),'dark','N'); image(-.34,-.425,.34,.425,.042,'por1')
@own('rosace')
def _(box,image):
    box((-.62,-.62,0),(.62,.62,.05),'limestone','N'); image(-.58,-.58,.58,.58,.052,'rose')
@own('lustre')
def _(box,image):
    """une roue de fer carree, quatre bras, huit cires ; son dessus est au plafond"""
    box((-.02,-.62,-.02),(.02,0,.02),'iron','T'); [box((-.62,-.66,s*.6-.03),(.62,-.6,s*.6+.03),'iron') for s in(-1,1)]; [box((s*.6-.03,-.66,-.57),(s*.6+.03,-.6,.57),'iron','NS') for s in(-1,1)]; box((-.57,-.655,-.025),(.57,-.61,.025),'iron','EW'); box((-.025,-.65,-.57),(.025,-.615,.57),'iron','NS')
    for x,z in((-.6,-.6),(0,-.6),(.6,-.6),(-.6,0),(.6,0),(-.6,.6),(0,.6),(.6,.6)): box((x-.06,-.6,z-.06),(x+.06,-.58,z+.06),'iron','B'); box((x-.03,-.58,z-.03),(x+.03,-.44,z+.03),'wax','B'); box((x-.014,-.44,z-.014),(x+.014,-.37,z+.014),'fire','B')
import pancartes
OWN+=pancartes.SIGNS['castle'].items()
AS={'chandelle':'bougie','chaine-pendue':'chaine'}   # le western a deja sa bougie ; et « chaine » est une piece, celle d'un lustre
ALL=listed('castle-pieces.mjs'); L=[AS.get(n,n) for n in ALL if n not in dict(OWN)]
def more(sc):
    import bmesh; me=bpy.data.objects[PRE+'treuil'].data; b=bmesh.new(); b.from_mesh(me); bmesh.ops.delete(b,geom=[f for f in b.faces if max(v.co.z for v in f.verts)>1 or min(v.co.y for v in f.verts)<-.6],context='FACES'); b.to_mesh(me); b.free()   # (sa corde montait vers la herse)
    for v in bpy.data.objects[PRE+'pilori'].data.vertices:   # (il etait pose sur une estrade : ses poteaux descendent au sol)
        if abs(v.co.z-.6)<.01 and .2<abs(v.co.x)<.45 and abs(v.co.y)<.07: v.co.z=0
    for v in bpy.data.objects[PRE+'squelette'].data.vertices:   # (il pendait les jambes, assis au bord : ses tibias s'allongent au sol)
        if v.co.z<.03 and v.co.y<-.31: v.co.y,v.co.z=-.3-(.04-v.co.z),max(0,-v.co.y-.32)
    [pancartes.made(sc,PRE+n,f,sheet()) for n,f in OWN]
    for new,old in AS.items(): (bpy.data.objects.get(PRE+old+'.001') or bpy.data.objects[PRE+old]).name=PRE+new
def pictures(sc):
    """celles de docs/images/decors/castle, en 128 px ; et la meme vue pour les objets faits ici"""
    import vignettes
    out=os.path.join(ROOT,'src','assets','editor','objets','castle'); docs=os.path.join(ROOT,'docs','images','decors','castle'); os.makedirs(out,exist_ok=True); [os.remove(os.path.join(out,f)) for f in os.listdir(out)]
    for n in L: vignettes.small(os.path.join(docs,n+'.webp'),os.path.join(out,{v:k for k,v in AS.items()}.get(n,n)+'.webp'))
    vignettes.shoot(sc,[(n,-.62 if n=='lustre' else .52) for n in[n for n,_ in OWN]+['squelette','treuil','pilori']],os.path.join(ROOT,'design','castle','atlas.png'),out,PRE)
if __name__=='__main__':
    bake(P,L,'castle',OUT,PRE,more)
    if 'vignettes' in sys.argv: pictures(bpy.context.scene)
