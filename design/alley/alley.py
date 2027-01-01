"""Decor de Bourbon Alley : la peau des blocs de src/app/sim/alley.ts (castle/skin.py), et tout ce qui l'habille, en une seule texture.
Coordonnees du jeu (x est, y haut, z sud, en metres). Un modele remplit le bloc « hidden » qui porte ses collisions.
node tools/alley-blocks.mjs et node tools/walkable.mjs (depuis la racine, si l'arene change), python3 atlas.py, puis
                        Blender -b --factory-startup -P alley.py           (alley.glb, a copier dans src/assets/alley ; BLEND=1 : alley.blend aussi)
                        Blender -b --factory-startup -P alley.py -- pieces (l'index des decors : voir design/decors/bibliotheque.py)
La lumiere des lampes et des neons est calculee ici, dans la couleur des sommets ; l'ombre de contact, dans leur transparence.
Le jeu reconnait les sols mouilles a leur place dans la planche (asphalt, cobble, pave, puddle, tar : la premiere ligne),
et les fausses fenetres de meme (rooms.py) : la transparence d'un sommet dit alors la piece derriere (voir pane)."""
import bpy,json,math,os,random,sys
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path[:0]=[HERE,os.path.join(HERE,'..','town'),os.path.join(HERE,'..','castle'),os.path.join(HERE,'..','planet'),os.path.join(HERE,'..','decors')]
from mathutils import Matrix,Vector as V
import part,skin,audit,pack,rooms,kit,bibliotheque
from atlas import HIGH,SIGNS,cell
from kit import made,facing
kit.HIGH=HIGH
from buildings import Kit
random.seed(30); pi=math.pi; R=random.random; D,U,T,CE=-.15,3.8,7.6,3.4; cos,sin=math.cos,math.sin
DATA=json.load(open(os.path.join(HERE,'blocks.json'))); BLOCKS=DATA['blocks']; LIGHTS=DATA['lights']
TONE=dict(warm=(1,.62,.28),red=(1,.16,.10),blue=(.18,.45,1),green=(.35,1,.5),pink=(1,.25,.62),pale=(.86,.92,1))
class Part(kit.Part):
    """retient aussi ce qui brille de soi-meme (rouge, vert, bleu), et le code des fausses fenetres"""
    def __init__(s): super().__init__(); s.code=None; s.o=[]; s.panes=[]
    def face(s,P,UV): super().face(P,UV); s.o+=[s.code]*len(P)
    def pane(s,ax,f,sg,a,b,y0,y1,room,thing,glow,bars=False):
        """une fausse fenetre : la chose est dans la planche, la piece et le cote du mur dans le code (2 bits, petits bois, 4 bits)"""
        s.code=(2*(ax=='z')+(sg<0))*64+16*bars+rooms.ROOMS.index(room); s.glow=glow; s.panes.append((ax,f,sg,a,b,y0,y1,thing)); x,y,w,h=rooms.spot(thing)
        q=((f,y0,b),(f,y0,a),(f,y1,a),(f,y1,b)) if ax=='x' else ((a,y0,f),(b,y0,f),(b,y1,f),(a,y1,f)); q=q if sg>0 else (q[1],q[0],q[3],q[2])
        s.face(q,[(u/1024,1-v/HIGH) for u,v in((x,y+h),(x+w,y+h),(x+w,y),(x,y))]); s.code=None; s.glow=(0,0,0)
g=Part(); k=Kit(g); W1=(1,1,1); thing=lambda *a,**e:kit.naming(g,*a,**e); toward=lambda n:lambda *a:facing(a[n][0],a[n][2])
def lit(v,f): g.glow=v if isinstance(v,tuple) else (v,v,v); f(); g.glow=(0,0,0)
at=lambda b:tuple(round(v,2) for v in b['min'])
SKIP=set()
def own(x,y,z):
    """le bloc dont le coin bas est la : dessine a part. Rend ses deux coins"""
    b=[b for b in BLOCKS if at(b)==(x,y,z) and not b.get('open')]; assert len(b)==1,(x,y,z,len(b)); SKIP.add(id(b[0])); return b[0]['min'],b[0]['max']
# ---- outils
def ball(c,r,mat,n=7,ky=1): g.lathe(c,[(r*sin(pi*i/5),-r*ky*cos(pi*i/5)) for i in range(6)],mat,n,caps=(0,0))
def tube(x,y,z,r,h,mat,n=8,cap=None,axis='y'): g.lathe((x,y,z),[(r,0),(r,h)],mat,n,axis,cap=cap)
SIGNED=[]   # (tout ce qui s'accroche a un mur : voir misplaced)
PAPER=dict(poster1='Affiche de cinéma',poster2='Affiche de film noir',poster3='Affiche du grand bal',wanted='Avis de recherche',ghost='Réclame peinte sur la brique',door='Porte d’immeuble',irondoor='Porte de fer',boxes='Coffres de la banque',calendar='Calendrier',exit='Panneau de sortie',news='Journal du jour',menu='Ardoise du bar')
def wall_sign(n,wall,*a,**k):
    with thing('affiche-'+n,PAPER.get(n,'Affiche « %s »'%n),'affiches et enseignes',facing(wall[0],wall[2])): hang_sign(n,wall,*a,**k)
def hang_sign(n,wall,a,b,y0,y1,out=.03,frame='dark',glow=None,e=.05):
    """image a plat sur un mur. wall : ('x' ou 'z', position, sens de la normale) ; a, b : etendue le long du mur"""
    ax,c,sg=wall; f=c+sg*out; SIGNED.append((n,ax,c,sg,a,b,y0,y1,out))
    if frame: g.box(*(((min(c,f),y0-e,a-e),(max(c,f),y1+e,b+e)) if ax=='x' else ((a-e,y0-e,min(c,f)),(b+e,y1+e,max(c,f)))),frame)
    f+=sg*.008; q=((f,y0,b),(f,y0,a),(f,y1,a),(f,y1,b)) if ax=='x' else ((a,y0,f),(b,y0,f),(b,y1,f),(a,y1,f))
    if sg<0: q=(q[1],q[0],q[3],q[2])
    if glow: g.glow=glow if isinstance(glow,tuple) else (glow,)*3
    g.sign(*q,n); g.glow=(0,0,0)
def panel(ax,c,sg,a,b,y0,y1,mat,out=.02):
    f=c+sg*out; q=((f,y0,b),(f,y0,a),(f,y1,a),(f,y1,b)) if ax=='x' else ((a,y0,f),(b,y0,f),(b,y1,f),(a,y1,f)); g.quad(*(q if sg>0 else (q[1],q[0],q[3],q[2])),mat)
def bx(ax,n0,n1,p,q,y0,y1,mat,no=''):
    n0,n1=min(n0,n1),max(n0,n1); g.box(*(((n0,y0,p),(n1,y1,q)) if ax=='x' else ((p,y0,n0),(q,y1,n1))),mat,no)
@made('encadrement','Encadrement de passage','facades')
def frame(ax,c,a,b,h,y=0,sides=(-1,1),mat='dark',deep=.4,w=.13,out=.06):
    """encadrement d'un passage ; c : milieu du mur"""
    for sg in sides:
        n0,n1=c+sg*(deep/2-.02),c+sg*(deep/2+out); bx(ax,n0,n1,a-w,a,y,y+h,mat,'B'); bx(ax,n0,n1,b,b+w,y,y+h,mat,'B'); bx(ax,n0,n1,a-w-.04,b+w+.04,y+h,y+h+w+.03,mat)
@made('fenetre-vitree','Appuis d’une vraie fenêtre','facades')
def sill(ax,c,a,b,y0,y1,mat='limestone',deep=.4,sides=(-1,1)):
    for sg in sides:
        n0,n1=c+sg*(deep/2-.02),c+sg*(deep/2+.09); bx(ax,n0,n1,a-.12,b+.12,y0-.11,y0,mat); bx(ax,n0,c+sg*(deep/2+.05),a-.12,b+.12,y1,y1+.16,mat)
def prism(P,z0,z1,mat,edge=None):
    """polygone convexe (x, y), dans le sens direct vu du sud, epais de z0 a z1"""
    k.flat(P,z1,mat); k.plane(P[::-1],lambda u,v:(u,v,z0),mat)
    for a,b in zip(P,P[1:]+P[:1]): g.quad((*a,z1),(*a,z0),(*b,z0),(*b,z1),edge or mat)
def blob(x,z,r,mat,y=.006,n=11,seed=0,ky=.7):
    q=random.Random(seed+int(x*7+z*13)); X,Y=cell(mat); a0=q.random()*6; rr=[r*(.72+.4*q.random()) for _ in range(n)]; P=[(x+rr[i]*cos(a0+2*pi*i/n),y,z-rr[i]*ky*sin(a0+2*pi*i/n)) for i in range(n)]; m=31/max(1,max(rr))
    g.face(P,[((X+32+(p[0]-x)*m)/1024,1-(Y+32+(p[2]-z)*m)/HIGH) for p in P])
@made('table-bois','Table en bois','mobilier',True)
def table(x0,z0,x1,z1,h,mat='wood',leg='dark',y=0): g.box((x0,y+h-.08,z0),(x1,y+h,z1),mat); [g.box((a,y,b),(a+.09,y+h-.08,b+.09),leg,'TB') for a in(x0+.06,x1-.15) for b in(z0+.06,z1-.15)]
# ---- la peau : dans quelle piece est ce point de l'air
ROOMS=[('hall',-15,0,-14.2,-7.2,0,7.3),('vault',-15,-6.2,-20,-14.2,0,3.6),('service',-6.2,0,-20,-14.2,0,3.6),('gallery',-15,0,-20,-14,3.6,7.3),('porch',-31.7,-29.7,-17,-5,0,2.9),
    ('lobby',-14,0,5.2,12.3,0,3.6),('salon',-14,-6,12.3,19,0,3.6),('kitchen',-6,0,12.3,19,0,3.6),('stair',-14,-11.8,6.8,12.1,2,7.3),('hallway',-14,0,11.9,14.1,3.6,7.3),('r11',-11.8,-6,5.2,11.9,3.6,7.3),('r12',-6,0,5.2,11.9,3.6,7.3),('r13',-14,-7,14.1,19,3.6,7.3),('r14',-7,0,14.1,19,3.6,7.3),
    ('laundry',-32,-18,5.2,16,0,3.6),('pit',10.3,12.2,-17.7,-8.9,-1.6,-.02),('garage',8,23,-20,-7.2,0,7.3),
    ('funeral',8,16.2,5.2,10.8,0,3.6),('stock',16.2,24,5.2,10.8,0,3.6),('bar',8,24,10.8,19,0,3.6)]
def room(x,y,z):
    for n,x0,x1,z0,z1,y0,y1 in ROOMS:
        e=.25
        if x0+e<x<x1-e and z0+(e if z0 in(-20,-17,-15) else .02)<z<z1-(e if z1 in(19,16,12.3) else .02) and y0<=y<y1: return n
    return 'out'
# les batiments ou l'on entre : x0, x1, z0, z1
OPEN=dict(banque=(-15,0,-20,-5),epicerie=(-32,-19,-17,-5),hotel=(-14,0,5,19),blanchisserie=(-32,-18,5,16),garage=(8,23,-20,-7),bar=(8,24,5,19))
def veiled(ax,c,m): return ax=='x' and abs(c-8.4)<.05 and 11.05<m<18.55   # (la toile de fond de la scene du bar cache tout ce mur)
def building(x,z): return next((n for n,(x0,x1,z0,z1) in OPEN.items() if x0<=x<=x1 and z0<=z<=z1),None)
FLOOR=dict(hall='marblef',vault='concrete',service='checker',gallery='parquet',porch='cobble',lobby='checker',salon='parquet',kitchen='tilew',stair='plank',hallway='plank',r11='plank',r12='parquet',r13='plank',r14='parquet',laundry='tilew',pit='concrete',garage='oil',funeral='parquet',stock='concrete',bar='parquet')
WALL=dict(hall=('marble','limestone'),vault=('steel','concrete'),service=('panel','plaster'),gallery=('panel','plaster'),porch=('brick2','brick2'),lobby=('panel','damask'),salon=('panel','stripes'),kitchen=('tilesg','plaster'),stair=('stripes','stripes'),hallway=('stripes','stripes'),r11=('flowers','flowers'),r12=('mould','mould'),r13=('damask','damask'),r14=('stripes','stripes'),laundry=('tilesg','plaster'),pit=('concrete','concrete'),garage=('brick3','brickp'),funeral=('panel','damask'),stock=('brick2','brick2'),bar=('panel','damask'))
def outer(b,y):
    """le mur dehors : b, un point dans le mur"""
    x,_,z=b
    if x<-32 or x>32 or abs(z)>23: return ('brick','brick2','brick3','brick')[int((x+40)//11+(z>0)*2+(y>12))%4]
    if -15<=x<=0 and z<-4: return 'stone' if y<1 else 'limestone'
    if x<-18.9 and z<0: return 'brick2'
    if -14<=x<=0: return 'stone' if y<1 else 'brick'
    if x<=-18 and z>0: return 'brick3' if y<1 else 'brickp'
    if x>=26.9 and z<0: return 'stone' if y<1 else 'brick3'
    if x>=28: return 'brick2'
    if z<0: return 'brick3'
    return 'stone' if y<1 else 'brick'
def matter(p,axis,sign,look):
    """la matiere d'un carreau ; la peinture des briques ne s'ecaille qu'en bas et pres des coins"""
    m=coat(p,axis,sign,look)
    if m!='brickp': return m
    x,y,z=p; a,ends=(z,(-20,-7,5,16)) if axis==0 else (x,(8,23,-32,-18)); q=int(a//1)*7919+int(y//1)*104729+axis*31+int(p[axis])*13
    near=min(abs(a-e) for e in ends)<1.3
    return 'brickc' if (y<2 and q%5<2) or (near and y<3 and q%3==0) or (near and y>5 and q%5==0) else m
def coat(p,axis,sign,look):
    a=list(p); a[axis]+=sign*.12; b=list(p); b[axis]-=sign*.12; x,y,z=p; r=room(*a)
    if axis==1 and sign>0:
        if r!='out': return FLOOR[r]
        if y<-.1: return 'asphalt'
        if y<.05: return 'pave' if abs(z)<5 or 0<x<8 or z<0 and abs(z)<7.1 and x>-15 else 'cobble'
        if look=='plank': return 'plank' if -18.5<x<-13.9 and (abs(z+15.4)<1 or abs(z-12.9)<1) and y in(U,T) or y>5 and look=='plank' and abs(z-12.9)<1 else 'iron'
        if abs(y-U)<.02 or abs(y-T)<.02 or y>8.9: return 'tar'
        return 'stone'
    if axis==1:
        if r!='out': return {'hall':'cream','gallery':'cream','vault':'concrete','garage':'beam','stock':'beam','bar':'dark','porch':'beam','funeral':'black','laundry':'cream'}.get(r,'cream')
        return 'iron' if look=='plank' else 'concrete'
    if y<0 and r=='out': return 'stone'
    if r=='pit': return 'concrete'
    if r!='out': base=U if y>3.6 else 0; return WALL[r][1 if y-base>1 else 0]
    if look=='plank': return 'iron' if abs(x)<27 and y>3 else 'plank'
    if y>9.4 or U<y<U+.9 and b[2]>4 and b[0]>8: return 'brick'
    return outer(b,y)
skin.matter=matter
# ---- les meubles et le decor, un modele par bloc
def crate(b,i):
    """rend le nom de ce qu'il a dessine"""
    (x0,y0,z0),(x1,y1,z1)=b['min'],b['max']; w,l,h=x1-x0,z1-z0,y1-y0; cx,cz=(x0+x1)/2,(z0+z1)/2; inside=room(cx,y0+.5,cz)
    if abs(w-l)>.7 and h<1.15 and inside=='out' and y0<1:   # benne a ordures
        g.box((x0+.03,y0+.12,z0+.03),(x1-.03,y1-.14,z1-.03),'green'); long=w>l; [g.box((a-.06,y0,c-.06),(a+.06,y0+.14,c+.06),'rubber','T') for a in(x0+.14,x1-.14) for c in(z0+.14,z1-.14)]
        g.box((x0,y1-.16,z0),(x1,y1-.1,z1),'iron'); lo,hi=((x0+.02,y1-.1,z0+.02),(cx-.02,y1,z1-.02)) if long else ((x0+.02,y1-.1,z0+.02),(x1-.02,y1,cz-.02)); g.box(lo,hi,'tin'); lo,hi=((cx+.02,y1-.1,z0+.08),(x1-.06,y1-.02,z1-.08)) if long else ((x0+.08,y1-.1,cz+.02),(x1-.08,y1-.02,z1-.06)); g.box(lo,hi,'grime')
        for q in(.25,.5,.75): p=x0+w*q if long else z0+l*q; [g.box(*(((p-.03,y0+.12,c-.02),(p+.03,y1-.16,c+.02)) if long else ((c-.02,y0+.12,p-.03),(c+.02,y1-.16,p+.03))),'green') for c in((z0+.02,z1-.02) if long else (x0+.02,x1-.02))]
        return 'benne','Benne à ordures',0 if long else 90
    kind=i%4
    if inside=='stock' and kind==2: kind=1
    if inside=='laundry':   # panier a linge
        g.box((x0+.03,y0,z0+.03),(x1-.03,y1-.12,z1-.03),'sack'); g.box((x0,y1-.18,z0),(x1,y1-.1,z1),'rope'); [ball((x0+w*a,y1-.12,z0+l*c),.26,m,6,.45) for a,c,m in((.3,.3,'white'),(.65,.35,'pink'),(.4,.7,'cream'),(.7,.7,'blue'))]; return 'panier-linge','Panier de linge',0
    if kind==1 or inside=='stock' and h>1.5:   # tonneaux
        r=min(w,l)/4.1; n=max(1,round(h/1.15)); hh=h/n
        nx,nz=max(1,round(w/(2.05*r))),max(1,round(l/(2.05*r)))
        for t in range(n):
            for a in range(nx):
                for c in range(nz):
                    x,z,y=x0+w*(a+.5)/nx,z0+l*(c+.5)/nz,y0+t*hh; g.lathe((x,y,z),[(r*.8,0),(r*.98,hh*.3),(r,hh*.5),(r*.98,hh*.7),(r*.8,hh*.99)],'barrel',8,cap='wood',caps=(0,1)); [g.lathe((x,y+hh*q,z),[(r*.995,0),(r*.995,.05)],'iron',8,caps=(0,0)) for q in(.2,.74)]
        return 'tonneaux','Tonneaux de « vinaigre »',0
    if kind==2 and inside=='out' and y0<1 and h<1.3:   # deux poubelles et un sac
        r=min(w,l)*.245
        for a,c,t in((x0+r*1.05,z0+r*1.05,0),(x1-r*1.05,z0+r*1.2,1),(x0+r*1.3,z1-r*1.1,2)): g.lathe((a,y0,c),[(r*.86,0),(r,h*.8)],'tin',9,caps=(0,1),cap='grime'); (g.lathe((a,y0+h*.8,c),[(r*1.1,0),(r*1.05,.05),(.05,.13)],'tin',9),g.box((a-.08,y0+h*.8+.12,c-.02),(a+.08,y0+h*.8+.17,c+.02),'iron')) if t<2 else g.lathe((a,y0+h*.75,c),[(r*.9,0),(r*.8,.2),(.05,.3)],'coal',7)
        ball((x1-w*.25,y0+.3,z1-l*.25),min(w,l)*.26,'black',7,1.15); g.lathe((x1-w*.25,y0+.55,z1-l*.25),[(.09,0),(.04,.1),(.1,.2)],'black',5); return 'poubelles','Deux poubelles et un sac',0
    n=max(1,round(h/1.1)); 
    for t in range(n):
        a0=(x0+.05*t,y0+h*t/n,z0+.04*t); a1=(x1-.07*t,y0+h*(t+1)/n,z1-.05*t); e=.04; q=.11; g.box((a0[0]+e,a0[1],a0[2]+e),(a1[0]-e,a1[1]-e,a1[2]-e),'crate','B')
        for x in(a0[0],a1[0]-q):
            for z in(a0[2],a1[2]-q): g.box((x,a0[1],z),(x+q,a1[1],z+q),'wood','B',rot=True)
        for y in(a0[1],a1[1]-q):
            for z in(a0[2],a1[2]-q): g.box((a0[0]+q,y,z),(a1[0]-q,y+q,z+q),'wood','EW')
            for x in(a0[0],a1[0]-q): g.box((x,y,a0[2]+q),(x+q,y+q,a1[2]-q),'wood','NS')
        if a1[0]-a0[0]>.8 and t==0: m=(a0[0]+a1[0])/2; y=(a0[1]+a1[1])/2; [g.sign(*q_,'vinegar') for q_ in(((m-.3,y-.16,a1[2]-e+.006),(m+.3,y-.16,a1[2]-e+.006),(m+.3,y+.16,a1[2]-e+.006),(m-.3,y+.16,a1[2]-e+.006)),((m+.3,y-.16,a0[2]+e-.006),(m-.3,y-.16,a0[2]+e-.006),(m-.3,y+.16,a0[2]+e-.006),(m+.3,y+.16,a0[2]+e-.006)))]
    return 'caisses','Caisses de « vinaigre »',0
TIRES=(21.4,0,-19.6); i=0
def tire(x,y,z,r=.36,w=.2,axis='y'): g.lathe((x,y,z) if axis=='y' else (x-w/2,y,z) if axis=='x' else (x,y,z-w/2),[(r*.55,0),(r*.92,0),(r,w*.25),(r,w*.75),(r*.92,w),(r*.55,w)],'rubber',10,axis,caps=(1,1),cap='steel')
for b in BLOCKS:
    if b['look']!='crate': continue
    SKIP.add(id(b))
    if at(b)==TIRES:
        x0,y0,z0=TIRES
        with thing('pneus','Piles de pneus','garage',solid=True): [tire(x0+.4+.42*(a%2)*1.0,y0+.2*t,z0+.4+.42*c,.36,.2) for a,c,n in((0,0,7),(1,1,5)) for t in range(n)]
        continue
    with thing(None,None,'rue',solid=True) as e: e[0],e[1],e[4]=crate(b,i)
    i+=1
# ---- les voitures : le jeu les pose lui-meme (design/vehicles, src/app/sim/cars.ts). Ces deux modeles restent pour l'editeur de cartes
def ghost(draw,*a):
    """dessine puis efface, sauf pour l'editeur : le tirage au sort, et donc le reste de la rue, ne bougent pas"""
    n={k:len(v) for k,v in vars(g).items() if isinstance(v,list)}; draw(*a)
    if 'pieces' not in sys.argv: [v.__delitem__(slice(n[k],None)) for k,v in vars(g).items() if k in n]
PAINT=iter([('black','cream'),('red','black'),('blue','black'),('green','cream'),('cream','brown'),('purple','black'),('black','red'),('brown','cream'),('blue','cream'),('red','cream'),('green','black')]); cars=0
def wheel(x,y,z,r=.36,w=.2):
    sg=1 if z>0 else -1; g.lathe((x,y,z-w/2),[(r*.6,0),(r*.92,0),(r,w*.25),(r,w*.75),(r*.92,w),(r*.6,w)],'rubber',12,'z',caps=(1,1),cap='cream'); g.lathe((x,y,z+(w/2 if sg>0 else -w/2-.05)),[(r*.3,0),(r*.22,.05)] if sg>0 else [(r*.22,0),(r*.3,.05)],'chrome',7,'z')
@made('berline','Berline des années trente','rue',True,lambda *a:a[3])
def auto(x,y,z,turn,paint,top,n,legs=True):
    """une berline des annees 30, l'avant vers x+ ; y : le sol"""
    g.at(x,y,z,turn)
    prism([(-2.0,.42),(.72,.42),(.72,1.12),(.55,1.18),(.18,1.72),(.02,1.8),(-1.2,1.8),(-1.5,1.7),(-1.72,1.2),(-2.02,.95)],-.7,.7,paint)   # caisse
    g.box((-1.42,1.795,-.62),(.05,1.83,.62),top); prism([(.72,.5),(2.02,.5),(2.02,1.02),(1.9,1.08),(.72,1.16)],-.4,.4,paint); [g.box((1.0+i*.14,.72,sg*.405-.012),(1.07+i*.14,.98,sg*.405+.012),top) for i in range(6) for sg in(-1,1)]
    g.box((.72,1.155,-.02),(1.95,1.185,.02),'chrome')
    g.sign((2.03,.45,.38),(2.03,.45,-.38),(2.03,1.02,-.38),(2.03,1.02,.38),'grille'); g.box((1.98,1.02,-.4),(2.05,1.08,.4),'chrome')
    for sg in(-1,1):
        for cx,a0,a1 in((1.38,-.15,1.02),(-1.38,-.02,1.12)):   # ailes
            m=6; P=[(cx+.52*cos(pi*(a0+(a1-a0)*i/m)),.36+.5*sin(pi*(a0+(a1-a0)*i/m))) for i in range(m+1)]; z0,z1=sorted((sg*.4,sg*.9))
            for a,b in zip(P,P[1:]): g.quad((*a,z1),(*a,z0),(*b,z0),(*b,z1),top); g.quad((b[0],b[1]-.05,z1),(b[0],b[1]-.05,z0),(a[0],a[1]-.05,z0),(a[0],a[1]-.05,z1),'black'); c=sg*.9; q=((a[0],a[1]-.05,c),(a[0],a[1],c),(b[0],b[1],c),(b[0],b[1]-.05,c)); g.quad(*(q if sg>0 else q[::-1]),top)
        z0,z1=sorted((sg*.68,sg*.9)); g.box((-.92,.3,z0),(.92,.36,z1),'rubber')
        for x0,x1 in((-1.36,-.7),(-.6,.08)): prism([(x0,1.2),(x1+(.24 if x1>0 else 0),1.2),(x1-.02,1.62),(x0+.08,1.62)],sg*.705-.006,sg*.705+.006,'glass')
        g.box((-.66,.45,sg*.705-.01),(-.63,1.72,sg*.705+.01),top); g.box((-.55,1.05,sg*.72-.02),(-.4,1.09,sg*.72+.02),'chrome')
        if legs: wheel(1.38,.36,sg*.78); wheel(-1.38,.36,sg*.78)
        g.lathe((1.78,.98,sg*.55),[(.03,-.18),(.13,-.02),(.14,.08)],'chrome',8,'x',caps=(1,0)); lit((.22,.2,.15),lambda:g.lathe((1.85,.98,sg*.55),[(.12,0),(.02,.03)],'bulb',8,'x')); g.box((-2.12,.7,sg*.6-.05),(-2.0,.8,sg*.6+.05),'red')
    q=[(.735,1.2,.6),(.735,1.2,-.6),(.24,1.68,-.6),(.24,1.68,.6)]; g.quad(*q,'glass'); g.quad((-1.74,1.24,-.42),(-1.74,1.24,.42),(-1.56,1.6,.42),(-1.56,1.6,-.42),'glass')
    for x in(2.12,-2.16): g.bar((x,.42,-.82),(x,.42,.82),.035,'chrome'); [g.box((min(x,x-.12*(1 if x>0 else -1)),.38,s_*.4-.03),(max(x,x-.12*(1 if x>0 else -1)),.46,s_*.4+.03),'iron') for s_ in(-1,1)]
    g.sign((2.16,.33,.16),(2.16,.33,-.16),(2.16,.45,-.16),(2.16,.45,.16),n); g.sign((-2.2,.5,-.16),(-2.2,.5,.16),(-2.2,.62,.16),(-2.2,.62,-.16),n); tire(-2.02,.86,0,.3,.16,'x'); g.home()
for b in BLOCKS:
    if b.get('open') and abs(b['min'][1]-D)<.01 and abs(b['max'][1]-.95)<.01:
        lo,hi=b['min'],b['max']; long='x' if hi[0]-lo[0]>3 else 'z'; cx,cz=(lo[0]+hi[0])/2,(lo[2]+hi[2])/2
        cab=[c for c in BLOCKS if abs(c['min'][1]-.95)<.01 and abs(c['max'][1]-1.65)<.01 and lo[0]-.1<(c['min'][0]+c['max'][0])/2<hi[0]+.1 and lo[2]-.1<(c['min'][2]+c['max'][2])/2<hi[2]+.1][0]; body=[c for c in BLOCKS if not c.get('open') and c['max']==hi and abs(c['min'][1]-.2)<.01][0]; SKIP|={id(cab),id(body)}
        off=(cab['min'][0]+cab['max'][0])/2-cx if long=='x' else (cab['min'][2]+cab['max'][2])/2-cz; turn=(0 if off<0 else 180) if long=='x' else (-90 if off<0 else 90)
        p,t=next(PAINT); ghost(auto,cx,0 if -20<cz<-7 and cx>8.5 else D,cz,turn,p,t,f'plate{cars%3+1}')
        cars+=1
print(cars,'voitures')
# le camion de lait, en travers de la rue
own(-13.1,.35,-1.1); own(-9.2,.35,-1.1)
@made('camion','Camion de livraison','rue',True,lambda *a:a[3])
def truck(x,y,z,turn,L,side,cab,box,name=None,k_=1):
    g.at(x,y,z,turn,k_); h=L/2; g.box((-h,.5,-.7),(h,.66,.7),'iron'); g.box((-h,.66,-1.02),(h-1.75,2.55,1.02),box); g.box((-h-.03,2.5,-1.06),(h-1.72,2.6,1.06),side)
    prism([(h-1.72,.6),(h-.95,.6),(h-.95,1.35),(h-1.12,1.95),(h-1.72,2.0)],-.9,.9,cab); prism([(h-.95,.6),(h-.02,.6),(h-.02,1.2),(h-.95,1.32)],-.5,.5,cab); g.sign((h,.55,.42),(h,.55,-.42),(h,1.18,-.42),(h,1.18,.42),'grille'); g.quad((h-.93,1.38,.75),(h-.93,1.38,-.75),(h-1.08,1.88,-.75),(h-1.08,1.88,.75),'glass')
    for sg in(-1,1):
        [wheel(a,.4,sg*.86,.4,.24) for a in(h-.7,-h+.95)]; prism([(h-1.65,1.38),(h-1.05,1.38),(h-1.15,1.85),(h-1.65,1.85)],sg*.905-.006,sg*.905+.006,'glass'); g.box((h-1.2,.82,min(sg*.5,sg*1.0)),(h-.15,.88,max(sg*.5,sg*1.0)),side); g.lathe((h-.2,1.05,sg*.66),[(.04,-.16),(.13,0),(.13,.08)],'chrome',8,'x'); g.lathe((h-.12,1.05,sg*.66),[(.11,0),(.01,.02)],'bulb',8,'x')
        if name: q=((-h+.3,1.0,sg*1.03),(h-2.05,1.0,sg*1.03),(h-2.05,1.0+(L-2.35)*.375,sg*1.03),(-h+.3,1.0+(L-2.35)*.375,sg*1.03)); g.sign(*(q if sg>0 else (q[1],q[0],q[3],q[2])),name)
    g.quad((-h-.01,.75,-.9),(-h-.01,.75,.9),(-h-.01,2.4,.9),(-h-.01,2.4,-.9),'dark'); g.box((-h-.04,.75,-.02),(-h-.01,2.4,.02),'steel'); g.bar((h+.04,.5,-.9),(h+.04,.5,.9),.04,'chrome'); g.home()
ghost(truck,-10.5,D,-.1,0,5.3,'blue','blue','white','milk')
with thing('bidons','Bidons de lait','rue',solid=True): [g.lathe((x,D,z),[(.12,0),(.13,.2),(.07,.27),(.07,.31),(.09,.33)],'steel',8) for x,z in((-13.55,-.6),(-13.5,.1),(-13.9,.35))]
g.at(-14.15,D+.17,-.5,20); g.T=g.T@Matrix.Rotation(pi/2,4,'Z'); g.lathe((0,0,0),[(.17,0),(.18,.4),(.1,.5),(.13,.6)],'steel',8); g.home(); blob(-15.1,-.9,.8,'white',D+.012,seed=4)
# ---- balustrades, escaliers de fer
opens=[b for b in BLOCKS if b.get('open')]
for b in opens:
    lo,hi=b['min'],b['max']; w,h,l=(hi[n]-lo[n] for n in range(3))
    if b.get('rise') or abs(h-.85)>.01 or min(w,l)>.11: continue
    brass=room((lo[0]+hi[0])/2,lo[1]+.4,(lo[2]+hi[2])/2)=='gallery'; m='gold' if brass else 'iron'; long=w>l; c=(lo[2]+hi[2])/2 if long else (lo[0]+hi[0])/2; a,b_=(lo[0],hi[0]) if long else (lo[2],hi[2]); y=lo[1]
    P=lambda u,v:(u,v,c) if long else (c,v,u); n=max(2,round((b_-a)/.22))
    with thing('garde-corps-laiton' if brass else 'garde-corps','Garde-corps de laiton' if brass else 'Garde-corps de fer','escaliers',0 if long else 90,True): [g.bar(P(a+.04+(b_-a-.08)*i/n,y),P(a+.04+(b_-a-.08)*i/n,y+.8),.012 if i%6 else .026,m) for i in range(n+1)]; g.bar(P(a,y+.82),P(b_,y+.82),.03,'dark' if brass else m); g.bar(P(a,y+.1),P(b_,y+.1),.016,m)
for b in opens:
    if not b.get('rise'): continue
    (x0,y0,z0),(x1,y1,z1)=b['min'],b['max']; ax=b['rise'][0]; up=b['rise'][1]=='+'; L=(x1-x0) if ax=='x' else (z1-z0); n=round((y1-y0)/.24); w0,w1=(z0,z1) if ax=='x' else (x0,x1)
    P=lambda t,y,w:((x0+t if up else x1-t),y,w) if ax=='x' else (w,y,(z0+t if up else z1-t))
    e=thing('escalier-fer','Escalier de secours','escaliers',{'z+':180,'z-':0,'x+':-90,'x-':90}[b['rise']],True); e.__enter__()
    for i in range(n): a,c=P(L*(i+.02)/n,0,w0+.05),P(L*(i+1.1)/n,0,w1-.05); y=y0+(y1-y0)*(i+.62)/n; g.box((min(a[0],c[0]),y-.04,min(a[2],c[2])),(max(a[0],c[0]),y,max(a[2],c[2])),'iron')
    for w in(w0+.03,w1-.03): g.bar(P(0,y0-.0,w),P(L,y1-.1,w),.045,'rust')
    for w,q in((w0,w0-.05),(w1,w1+.05)):
        side=[o for o in opens if not o.get('rise') and abs((o['max'][1]-o['min'][1])-(.85+(y1-y0)/6))<.02 and (abs((o['min'][2]+o['max'][2])/2-q)<.02 and x0-.01<=o['min'][0]<x1 if ax=='x' else abs((o['min'][0]+o['max'][0])/2-q)<.02 and z0-.01<=o['min'][2]<z1) and y0-.01<=o['min'][1]<y1]
        if len(side)>=5: m=12; g.bar(P(0,y0+.85,q),P(L,y1+.85,q),.03,'iron'); g.bar(P(0,y0+.45,q),P(L,y1+.45,q),.016,'iron'); [g.bar(P(L*i/m,y0+(y1-y0)*i/m-.05,q),P(L*i/m,y0+(y1-y0)*i/m+.86,q),.016,'iron') for i in range(m+1)]
    if y0<1:   # jambes de force sous le palier du haut
        for w in(w0+.05,w1-.05): g.bar(P(L*.62,D if 0 else 0,w),P(L*.62,y0+(y1-y0)*.62-.1,w),.035,'rust')
    e.__exit__(None,None,None)
# escaliers pleins
for b in BLOCKS:
    if b.get('rise') and not b.get('open'):
        lo=b['min']; m={'plank':('plank','dark')}.get(b['look'],('concrete','concrete') if lo[1]<0 else ('marble','limestone')); e=thing('escalier-'+m[0],{'plank':'Escalier de bois','concrete':'Escalier de la fosse','marble':'Escalier de marbre'}[m[0]],'escaliers',{'z+':180,'z-':0,'x+':-90,'x-':90}[b['rise']],True); e.__enter__(); skin.stairs(g,b,*m); e.__exit__(None,None,None)
import inside,streets,things
E=globals()
streets.build(E); inside.build(E); things.build(E); MOVERS=things.movers(Part)
bibliotheque.write('alley',HERE); print('jamais posees :',sorted(i for i in set(kit.REG)-set(kit.PLACED)))
if 'pieces' in sys.argv: bibliotheque.export('alley',HERE); sys.exit()
g.glow=(0,0,0); skin.cover(g,BLOCKS,lambda b:id(b) in SKIP or b.get('open'),((-33,33),(-2,99),(-24,24)))
def misplaced(p):
    """les images cachees (corniche, poteau, fenetre voisine...), accrochees l'une sur l'autre ou devant le vide. On tire vers chacune, tout droit puis comme un passant la regarde"""
    T_=BVHTree.FromPolygons([tuple(v) for v in p.v],[list(f) for f in p.f]); bad=[]; solid=[b for b in BLOCKS if not b.get('open') and not b.get('edge')]
    for i,(n,ax,c,sg,a,b,y0,y1,out) in enumerate(SIGNED):
        at=lambda u,y,o:V((c+sg*o,y,u) if ax=='x' else (u,y,c+sg*o)); near=[(a+(b-a)*(j+.5)/16,y0+(y1-y0)*(h+.5)/10) for j in range(16) for h in range(10)]
        hid=max(sum(T_.ray_cast(at(u,y,out+.011),at(u,y+max(-.7,min(0,k*(1.6-y)/4)),1)-at(u,y,0),.6)[0] is not None for u,y in near)/160 for k in(0,y0<U-.1))
        if hid>(.2 if n=='dedans' else .05) and n not in BEHIND: bad.append((n,ax,c,a,y0,'cachee a %d %%'%(100*hid)))
        void=sum(not any(all(q['min'][k]-.01<=o[k]<=q['max'][k]+.01 for k in range(3)) for q in solid) for u,y in near[::7] for o in(at(u,y,-.06),))
        if void and n not in LOOSE: bad.append((n,ax,c,a,y0,'devant le vide'))
        bad+=[(n,ax,c,a,y0,'sur '+m) for m,ay,e,sh,q,r,w0,w1,_ in SIGNED[:i] if ay==ax and sh==sg and abs(c-e)<.12 and min(b,r)-max(a,q)>.02 and min(y1,w1)-max(y0,w0)>.02]
    for n,ax,c,sg,a,b,y0,y1,_ in SIGNED:   # (les cadres que le jeu accroche : sim/alley.ts)
        for q in DATA['frames']:
            u,o=(2,0) if ax=='x' else (0,2); p,s=(q['x'],q['y'],q['z']),q['size']
            if abs(p[o]-c)<.15 and s[o]<.1 and min(b,p[u]+s[u]/2)-max(a,p[u]-s[u]/2)>.02 and min(y1,p[1]+s[1]/2)-max(y0,p[1]-s[1]/2)>.02: bad.append((n,ax,c,a,y0,'sous un cadre'))
    print('images mal placees :',len(bad)); [print('   ',*(round(v,2) if isinstance(v,float) else v for v in q)) for q in bad]; return bad
from mathutils.bvhtree import BVHTree
BEHIND=('kiosk','boxes'); LOOSE=('guichet','kiosk2','wait','vinegar','closed','trio')   # (au fond du kiosque, derriere les etageres ; sur une vitre, une poutre, une grille, un rideau)
def tardis(p):
    """les fausses pieces sur un batiment ou l'on entre, et les fenetres vues d'un seul cote du mur"""
    bad=[(n,'aucun batiment ouvert ici') for n,x0,x1,z0,z1,_,_ in ROOMS if not building((x0+x1)/2,(z0+z1)/2)]
    for ax,f,sg,a,b,y0,y1,thing in p.panes:
        m=(a+b)/2; at=lambda o:(f-sg*o,m) if ax=='x' else (m,f-sg*o); n=building(*at(.2)); mine=(n,ax,f,a,y0,thing)
        if not n: continue
        if thing not in rooms.CLOSED: bad.append((*mine,'fausse piece'))
        x,z=at(.7)
        if room(x,(y0+y1)/2,z)!='out' and not veiled(ax,f-sg*.414,m) and not any(q[0]==ax and q[2]==-sg and abs(q[1]-(f-sg*.428))<.03 and abs(q[3]-a)<.01 and abs(q[5]-y0)<.01 and q[7]==thing for q in p.panes): bad.append((*mine,'rien de l\'autre cote du mur'))
    print('fenetres illogiques :',len(bad)); [print('   ',*(round(v,2) if isinstance(v,float) else v for v in q)) for q in bad]; return bad
wrong=misplaced(g)+tardis(g); assert not wrong
if '--audit' in sys.argv: sys.exit()
import far
land=Part(); far.build(land); train=Part(); far.train(train)
# ---- lumiere : le ciel cache, puis chaque lampe que rien ne masque
from mathutils.bvhtree import BVHTree
from collections import defaultdict
shut=set()   # les faces collees a une autre : personne ne les voit
def light(p):
    T_=BVHTree.FromPolygons([tuple(v) for v in p.v],[list(f) for f in p.f]); D_=[]; REACH=13
    for i in range(16): z=math.sqrt((i+.5)/16); t=i*2.39996; q=math.sqrt(1-z*z); D_.append((q*cos(t),q*sin(t),z))
    grid=defaultdict(list)
    for l in LIGHTS:
        s=V(l['at'])
        for a in range(int((s.x-REACH)//4),int((s.x+REACH)//4)+1):
            for c in range(int((s.z-REACH)//4),int((s.z+REACH)//4)+1): grid[a,c].append((s,l['size'],TONE[l['tone']],bool(l.get('out'))))
    ao=[1.0]*len(p.v); hot=[(0,0,0)]*len(p.v); memo={}; shut.clear()
    for f in p.f:
        if p.o[f[0]] is not None and any(p.g[f[0]]): continue
        P=[p.v[i] for i in f]; n=V((0,0,0))
        for a,b in zip(P,P[1:]+P[:1]): n+=a.cross(b)
        if n.length<1e-12: continue
        n.normalize(); c=sum(P,V((0,0,0)))/len(P); x=n.orthogonal().normalized(); y=n.cross(x); kn=tuple(round(v,1) for v in n)
        for i,a in zip(f,P):
            k_=(round(a.x,2),round(a.y,2),round(a.z,2),kn)
            if k_ not in memo:
                d=c-a; o=a+d*min(.12,.05/max(d.length,1e-6))+n*.03; hit=0; deep=0; w=[0,0,0]
                for q in D_:
                    h=T_.ray_cast(o,x*q[0]+y*q[1]+n*q[2],12)
                    deep=max(deep,99 if h[0] is None else h[3])
                    if h[0] is not None: hit+=1-.8*(h[3]/12)**.5
                for s,size,tone,out in grid.get((int(o.x//4),int(o.z//4)),()):
                    e=s-o; m=e.length
                    if m>REACH or m<.02: continue
                    e/=m; v=n.dot(e)*.8+.2
                    if v<=0: continue
                    if m>.5 and T_.ray_cast(o,e,m-.42)[0] is not None: continue
                    u=size*v*1.35/(1+(m/2.5)**2)*(1-(m/REACH)**2); w=[a_+u*b_ for a_,b_ in zip(w,tone)]
                memo[k_]=(max(.5,1-.72*(hit/16)**.85),tuple(w),deep)
            ao[i],hot[i]=memo[k_][:2]
        # (les coins sont souvent sous un cadre : le milieu du carreau doit etre bouche aussi)
        if all(memo[(round(a.x,2),round(a.y,2),round(a.z,2),kn)][2]<.1 for a in P) and all((T_.ray_cast(o+n*.004,x*q[0]+y*q[1]+n*q[2],12)[3] or 99)<.1 for o in(c,*(c.lerp(a,.5) for a in P)) for q in D_): shut.add(f)
    print('faces enfermees, retirees',len(shut))
    return ao,hot
if not os.environ.get('QUICK'):
    audit.settle(g); audit.ghosts(g,json.load(open(os.path.join(HERE,'walk.json')))); audit.phantoms(g,BLOCKS)
def zones(p,ao,hot):
    """six morceaux : le jeu ne dessine que ceux qu'on voit"""
    out=[Part() for _ in range(6)]; A=[[] for _ in out]; H=[[] for _ in out]; n0=0
    for f in p.f:
        P=[p.v[i] for i in f]; n=len(P)
        if f in shut: n0+=n; continue
        m=sum(P,V((0,0,0)))/n; q=(m.x>-14)+(m.x>8)+3*(m.z>0); o=out[q]; s=len(o.v); o.v+=P; o.f.append(tuple(range(s,s+n))); o.uv+=p.uv[n0:n0+n]; o.g+=p.g[n0:n0+n]; o.o+=p.o[n0:n0+n]; A[q]+=[ao[i] for i in f]; H[q]+=[hot[i] for i in f]; n0+=n
    return [(f'decor{i}',o,A[i],H[i]) for i,o in enumerate(out)]
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
img=bpy.data.images.load(os.path.join(HERE,'atlas.png')); img.pack(); mt=bpy.data.materials.new('alley'); mt.use_nodes=True; nt=mt.node_tree; bs=nt.nodes['Principled BSDF']; tx=nt.nodes.new('ShaderNodeTexImage'); tx.image=img; tx.interpolation='Closest'; nt.links.new(tx.outputs[0],bs.inputs['Base Color'])
O=[]; ones=lambda p:([1.0]*len(p.v),[(0,0,0)]*len(p.v))
for n_,p,ao,hot in(*zones(g,*light(g)),('far',land,*ones(land)),('train',train,*ones(train)),*[(n,q,*ones(q)) for n,q in MOVERS]):
    me=bpy.data.meshes.new(n_); me.from_pydata([(v.x,-v.z,v.y) for v in p.v],[],p.f); uv=me.uv_layers.new(name='UVMap'); uv.data.foreach_set('uv',[c for q in p.uv for c in q])
    # (la lumiere, au plus 2,5, rangee entre 0 et 1 ; racine carree : les zones sombres gardent leurs nuances)
    col=me.color_attributes.new('Col','BYTE_COLOR','CORNER'); col.data.foreach_set('color',[v for h,e,s_,c in zip(hot,p.g,ao,p.o) for v in(*(math.sqrt(min(2.5,a+b)/2.5) for a,b in zip(h,e)),s_ if c is None else c/255)]); me.color_attributes.active_color=col
    me.materials.append(mt); me.update(); o=bpy.data.objects.new(n_,me); sc.collection.objects.link(o); O.append(o); print(n_,'triangles',sum(len(f)-2 for f in p.f),'sommets',len(p.v))
bpy.ops.object.select_all(action='SELECT'); f=os.path.join(HERE,'alley.glb'); bpy.ops.export_scene.gltf(filepath=f,export_format='GLB',use_selection=True,export_image_format='AUTO',export_animations=False,export_vertex_color='ACTIVE'); pack.pack(f); print('GLB',os.path.getsize(f)//1024,'Ko')
if os.environ.get('BLEND'): bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE,'alley.blend'))
