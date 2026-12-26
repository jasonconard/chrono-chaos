"""Les neuf batiments de la ville, chacun avec son architecture. Appele par town.py.
Memes mesures que src/app/sim/town.ts : les blocs « model » y portent les collisions, ici on ne fait que dessiner.
Une facade se modelise toujours comme si elle regardait le sud (+z) : x vers la droite, y vers le haut, z vers l'exterieur, mur a z = 0."""
import math,os,sys
from mathutils import Matrix,Vector as V
import atlas
from atlas import SIGNS,cell
sys.path.append(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','planet'))   # (kit.py ; la planche reste celle de la carte)
from kit import piece,put
pi=math.pi; THICK=.35; SIZE=1024; HIGH=getattr(atlas,'HIGH',SIZE)
def clip(P,k,lo,hi):
    """polygone convexe 2D reduit a lo <= P[k] <= hi"""
    for sg,lim in((1,lo),(-1,-hi)):
        out=[]
        for a,b in zip(P,P[1:]+P[:1]):
            da,db=sg*a[k]-lim,sg*b[k]-lim
            if da>=0: out.append(a)
            if da*db<0: t=da/(da-db); out.append((a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t))
        P=out
        if len(P)<3: return []
    return P
def area(P): return abs(sum(a[0]*b[1]-b[0]*a[1] for a,b in zip(P,P[1:]+P[:1])))/2
@piece('lit','Lit','commun',True)
def _(g,w=1.1,d=2.0,cover='blue'):
    """la tete au sud"""
    x0,x1,z0,z1,y,h,head=-w/2,w/2,-d/2,d/2,0,d/2,1; g.box((x0,y+.12,z0),(x1,y+.36,z1),'wood'); [g.box((x-.05,y,z-.05),(x+.05,y+.5,z+.05),'dark','B') for x in(x0+.05,x1-.05) for z in(z0+.05,z1-.05)]
    g.box((x0+.04,y+.36,z0+.05),(x1-.04,y+.58,z1-.05),'canvas'); a,b=(z0+.03,z1-.62) if head>0 else (z0+.62,z1-.03); g.box((x0-.01,y+.30,a),(x1+.01,y+.63,b),cover); c,d=(h-.52,h-.12) if head>0 else (h+.12,h+.52); g.box((x0+.18,y+.58,c),(x1-.18,y+.72,d),'white'); c,d=sorted((h,h-head*.07)); g.box((x0,y+.1,c),(x1,y+1.15,d),'dark'); g.box((x0-.03,y+1.15,c-.02),(x1+.03,y+1.22,d+.02),'wood')
@piece('lustre-roue','Lustre en roue de chariot','commun')
def _(g,l=.65): x=y=z=0; top=l; g.bar((x,top,z),(x,y+.08,z),.015,'rope'); g.lathe((x,y,z),[(.55,0),(.55,.08)],'dark',10); [g.lathe((x+.5*math.cos(t*pi/3),y+.08,z+.5*math.sin(t*pi/3)),[(.04,0),(.04,.12),(0,.2,'fire')],'white',5) for t in range(6)]
@piece('table-jeu','Table de jeu','saloon',True)
def _(g):
    with g.frame(-10.2,UP_,-9.4): UP=UP_; g.lathe((-10.2,UP,-9.4),[(.34,0),(.28,.06),(.08,.12),(.08,.8)],'dark',8); g.lathe((-10.2,UP+.8,-9.4),[(.68,0),(.70,.05),(.68,.10)],'wood',14,cap='green'); [g.box((-10.2+a,UP+.9,-9.4+c),(-10.09+a,UP+.91,-9.24+c),'white') for a,c in((-.4,-.1),(-.27,-.14),(.2,.2),(.05,-.4),(.18,-.42))]; [g.lathe((-10.2+a,UP+.9,-9.4+c),[(.05,0),(.05,h)],m,7) for a,c,h,m in((0,0,.09,'gold'),(.12,.03,.05,'red'),(-.05,.13,.06,'blue'),(.42,-.1,.04,'gold'))]
@piece('commode','Commode et son miroir','saloon',True)
def _(g):
    with g.frame(-12.95,UP_,-8.9): UP=UP_; g.box((-13.25,UP,-9.6),(-12.65,UP+1.05,-8.2),'wood','B'); g.box((-13.25,UP+1.05,-9.65),(-12.6,UP+1.12,-8.15),'dark'); [(g.box((-12.65,UP+y,a),(-12.62,UP+y+.26,a+.6),'dark'),g.box((-12.62,UP+y+.1,a+.25),(-12.59,UP+y+.15,a+.36),'gold')) for y in(.12,.43,.74) for a in(-9.53,-8.87)]; g.box((-13.24,UP+1.25,-9.35),(-13.19,UP+2.3,-8.45),'gold'); g.box((-13.19,UP+1.32,-9.28),(-13.17,UP+2.23,-8.52),'glass')
@piece('canape','Canapé','hôtel',True)
def _(g):
    with g.frame(21.35,.2,7.4): g.box((20.5,.3,7.02),(22.2,.62,7.8),'purple'); g.box((20.5,.62,7.02),(22.2,1.12,7.22),'purple'); [g.box((x,.3,7.02),(x+.18,.86,7.84),'purple') for x in(20.44,22.08)]; g.box((20.42,1.12,7.0),(22.28,1.18,7.26),'gold'); [g.lathe((x,.2,z),[(.03,0),(.05,.1)],'gold',5) for x in(20.6,22.1) for z in(7.12,7.7)]
@piece('armoire','Armoire','hôtel',True)
def _(g):
    with g.frame(15.23,UP_,10.85): UP=UP_; g.box((14.96,UP,10.3),(15.5,UP+1.95,11.4),'wood','B',rot=True); g.box((14.95,UP+1.95,10.24),(15.56,UP+2.05,11.46),'dark'); [g.box((15.5,UP+.12,a),(15.53,UP+1.85,a+.48),'dark',rot=True) for a in(10.34,10.88)]; [g.box((15.53,UP+.95,a),(15.56,UP+1.07,a+.03),'gold') for a in(10.77,10.90)]
UP_=3.8
class Kit:
    def __init__(s,g): s.g=g
    # ---- cadres
    def front(s,b,side):
        """b : (x0,x1,z0,z1). Rend (largeur, fonction coordonnee du monde -> x de la facade)"""
        x0,x1,z0,z1=b; o,d,n,L,u={'S':((x0,0,z1),(1,0,0),(0,0,1),x1-x0,lambda w:w-x0),'N':((x1,0,z0),(-1,0,0),(0,0,-1),x1-x0,lambda w:x1-w),'E':((x1,0,z1),(0,0,-1),(1,0,0),z1-z0,lambda w:z1-w),'W':((x0,0,z0),(0,0,1),(-1,0,0),z1-z0,lambda w:w-z0)}[side]
        s.g.T=Matrix(((d[0],0,n[0],o[0]),(d[1],1,n[1],o[1]),(d[2],0,n[2],o[2]),(0,0,0,1))); return L,u
    def home(s): s.g.T=Matrix(); s.g.tint='ffffff'
    def ink(s,c): s.g.tint=c or 'ffffff'; return s
    # ---- surfaces a texture continue
    def plane(s,P,at,mat,rot=False):
        """P : polygone convexe 2D, coupe en carreaux de 2 m ; at(u,v) : le point 3D"""
        X,Y=cell(mat); U=[p[0] for p in P]; W=[p[1] for p in P]; e=.35
        for i in range(math.floor(min(U)/2+1e-6),math.ceil(max(U)/2-1e-6)):
            for j in range(math.floor(min(W)/2+1e-6),math.ceil(max(W)/2-1e-6)):
                q=clip(clip(P,0,i*2,i*2+2),1,j*2,j*2+2) if len(P)>2 else []
                if len(q)<3 or area(q)<1e-5: continue
                uv=[((a-i*2)*32,(b-j*2)*32) for a,b in q]; uv=[(b,a) for a,b in uv] if rot else uv
                s.g.face([at(a,b) for a,b in q],[((X+min(64-e,max(e,a)))/SIZE,1-(Y+min(64-e,max(e,64-b)))/HIGH) for a,b in uv])
    def flat(s,P,z,mat,back=False,rot=False):
        """face verticale a la distance z du mur ; back : vue de l'interieur"""
        s.plane(P[::-1] if back else P,lambda u,v:(u,v,z),mat,rot)
    def rect(s,x0,x1,y0,y1,z,mat,back=False,rot=False):
        if x1-x0>1e-4 and y1-y0>1e-4: s.flat([(x0,y0),(x1,y0),(x1,y1),(x0,y1)],z,mat,back,rot)
    def floor(s,x0,x1,z0,z1,y,mat,down=False,rot=False):
        P=[(x0,-z1),(x1,-z1),(x1,-z0),(x0,-z0)]; s.plane(P[::-1] if down else P,lambda u,v:(u,y,-v),mat,rot)
    def ramp(s,a,b,c,d,mat,rot=False):
        """pan de toit plat quelconque : a-b en bas, de gauche a droite vu de dehors, d-c en haut"""
        a,b,c,d=map(V,(a,b,c,d)); x=(b-a).normalized(); n=x.cross(d-a).normalized(); y=n.cross(x); f=lambda p:((p-a).dot(x),(p-a).dot(y)); s.plane([f(p) for p in(a,b,c,d)],lambda u,v:a+x*u+y*v,mat,rot)
    def slab(s,a,b,c,d,mat,t=.12,edge='dirtwood',under='dirtwood'):
        """pan de toit epais"""
        a,b,c,d=map(V,(a,b,c,d)); n=(b-a).cross(d-a).normalized()*t; s.ramp(a+n,b+n,c+n,d+n,mat); s.ramp(b,a,d,c,under)
        for p,q in((a,b),(b,c),(c,d),(d,a)):
            if (q-p).length>.02: s.g.quad(p,q,q+n,p+n,edge)
    # ---- murs perces
    def wall(s,x0,x1,y0,y1,holes,ext,inn,inset=(THICK,THICK),yin=None):
        """holes : (gauche, droite, bas ou None, haut) ; ext, inn : bandes (haut, matiere, teinte)"""
        H=sorted(holes); yin=yin or y1
        def cols(a,b):
            e=a
            for h in H:
                if h[0]>e: yield e,h[0],[(y0,99)]
                yield h[0],h[1],([(y0,h[2])] if h[2] is not None else [])+[(h[3],99)]; e=h[1]
            if b>e: yield e,b,[(y0,99)]
        for A,B,bands,z,back,top in((x0,x1,ext,0,False,y1),(x0+inset[0],x1-inset[1],inn,-THICK,True,yin)):
            for a,b,spans in cols(A,B):
                for lo,hi in spans:
                    y=y0
                    for yt,mat,tint in bands: s.ink(tint).rect(a,b,max(lo,y),min(hi,yt,top),z,mat,back); y=yt
        s.ink(None)
    def casing(s,h,mat='trim',tint=None,w=.14,out=.07,head='flat',sill=True,deep=THICK,base=.2):
        """encadrement d'une ouverture, sur toute l'epaisseur du mur"""
        a,b,lo,hi=h; g=s.g; s.ink(tint); lo_=base if lo is None else lo; z=(-deep-.05,out)
        for x in(a-w,b): g.box((x,lo_ if lo is None else lo-.02,z[0]),(x+w,hi,z[1]),mat,'B',rot=True)
        g.box((a-w-.05,hi,z[0]-.01),(b+w+.05,hi+w,z[1]+.03),mat)
        if lo is not None and sill: g.box((a-w-.07,lo-.10,z[0]-.05),(b+w+.07,lo,z[1]+.08),mat)
        m=(a+b)/2; y=hi+w
        if head=='peak': s.prism([(a-w-.12,y),(b+w+.12,y),(m,y+.34)],0,out+.06,mat)
        if head=='hood': g.box((a-w-.12,y,-.02),(b+w+.12,y+.08,out+.14),mat); g.box((a-w-.02,y+.08,-.02),(b+w+.02,y+.15,out+.07),mat)
        if head=='key': g.box((m-.10,hi-.03,0),(m+.10,y+.10,out+.09),mat)
        s.ink(None)
    def prism(s,P,z0,z1,mat,edge=None):
        """polygone convexe epais, devant et cotes"""
        s.flat(P,z1,mat)
        for a,b in zip(P,P[1:]+P[:1]): s.g.quad((*a,z1),(*a,z0),(*b,z0),(*b,z1),edge or mat)
    def arch(s,x,y,r0,r1,z0,z1,mat,n=8,a0=0,a1=180,ky=1):
        """arc en relief"""
        p=lambda r,k:(x+r*math.cos(math.radians(a0+(a1-a0)*k/n)),y+r*ky*math.sin(math.radians(a0+(a1-a0)*k/n)))
        for k in range(n): s.prism([p(r0,k),p(r1,k),p(r1,k+1),p(r0,k+1)],z0,z1,mat)
    def disc(s,x,y,r,z,mat,n=12,half=False,ky=1): s.flat([(x+r*math.cos((pi if half else 2*pi)*k/n),y+r*ky*math.sin((pi if half else 2*pi)*k/n)) for k in range(n+(1 if half else 0))],z,mat)
    def window(s,x,y,w,h,style='flat',glass='glass',mat='trim',tint=None,bars=(2,2),shutter=None,curtain=False,z=0,sill=True):
        """fausse fenetre d'etage : x, y du coin bas gauche"""
        g=s.g; f=.10; m=x+w/2; s.ink(None).rect(x,x+w,y,y+h,z+.015,glass)
        if curtain:
            for sg in(1,-1): a=x if sg>0 else x+w; q=[(a,y),(a+sg*w*.16,y),(a+sg*w*.42,y+h),(a,y+h)]; s.flat(q if sg>0 else q[::-1],z+.02,'curtain')
        s.ink(tint)
        for a,b,c,d in((x-f,x,y-f,y+h+f),(x+w,x+w+f,y-f,y+h+f),(x,x+w,y+h,y+h+f)): g.box((a,c,z),(b,d,z+.07),mat,'N',rot=d-c>b-a)
        for i in range(1,bars[0]): a=x+w*i/bars[0]; g.box((a-.02,y,z+.015),(a+.02,y+h,z+.05),mat,'NTB')
        for i in range(1,bars[1]): b=y+h*i/bars[1]; g.box((x,b-.025,z+.015),(x+w,b+.025,z+.055),mat,'NEW')
        if sill: g.box((x-f-.06,y-f,z),(x+w+f+.06,y,z+.14),mat,'N')
        Y=y+h+f
        if style=='peak': s.prism([(x-f-.10,Y),(x+w+f+.10,Y),(m,Y+w*.34)],z,z+.14,mat); s.ink(None)
        elif style=='hood': g.box((x-f-.08,Y,z),(x+w+f+.08,Y+.09,z+.18),mat,'N'); g.box((x-f,Y+.09,z),(x+w+f,Y+.16,z+.10),mat,'N')
        elif style=='arch': s.disc(m,y+h,w/2,z+.02,glass,8,True); s.arch(m,y+h,w/2,w/2+f+.03,z,z+.10,mat,8); g.box((m-.07,y+h+w/2-.02,z),(m+.07,y+h+w/2+.2,z+.14),mat,'N')
        if shutter:
            s.ink(shutter)
            for a in(x-f-w*.42,x+w+f): g.box((a+.02,y-.04,z),(a+w*.42-.02,y+h+.04,z+.05),'batten','N')
        s.ink(None)
    def drapes(s,q,mat='curtain'):
        """rideaux ouverts, du cote de la piece, vus aussi de la rue"""
        a,b,lo,hi=q; w=b-a; z=-THICK-.07
        for sg in(1,-1):
            e=a-.06 if sg>0 else b+.06; P=[(e,lo-.12),(e+sg*w*.16,lo-.12),(e+sg*w*.30,hi+.02),(e,hi+.02)]; P=P if sg>0 else P[::-1]; s.flat(P,z,mat,True); s.flat(P,z+.012,mat)
        s.ink(None); s.g.box((a-.16,hi+.02,z-.05),(b+.16,hi+.08,z+.02),'gold')
    def shutters(s,q,tint,y=.04):
        a,b,lo,hi=q; w=(b-a)*.42; s.ink(tint)
        for x in(a-.16-w,b+.16): s.g.box((x,lo-y,0),(x+w,hi+y,.05),'batten','N')
        s.ink(None)
    # ---- ornements
    def railing(s,a,b,y,mat='trim',tint=None,h=.85,gap=.24):
        """balustrade droite entre deux points (x, z), un poteau a chaque bout"""
        (x0,z0),(x1,z1)=a,b; g=s.g; T=g.T
        if abs(z1-z0)<1e-6: g.T=Matrix.Translation((x0,0,z0)); L=x1-x0
        else: g.T=Matrix.Translation((x0,0,z0))@Matrix.Rotation(-pi/2,4,'Y'); L=z1-z0
        s.rail(.05,L-.05,y,0,mat,tint,h,gap); s.ink(tint); [g.box((c-.06,y,-.06),(c+.06,y+h+.10,.06),mat,'B',rot=True) for c in(0,L)]; s.ink(None); g.T=T
    def steps(s,foot,head,z0,z1,y0,y1,tread,side,n=14,rails=(),tint=None):
        """escalier plein le long de x, les marches suivent la rampe de collision ; rails : z des mains courantes"""
        g=s.g; d=(head-foot)/n; up=(y1-y0)/n; hid='W' if d<0 else 'E'
        for i in range(n):
            a,b=sorted((foot+d*i,foot+d*(i+1))); y=y0+up*(i+.62); g.box((a,y0,z0),(b,y-.06,z1),side,'BT'+(hid if i<n-1 else '')); e=.04; g.box((a-(e if d>0 else 0),y-.06,z0-e),(b+(e if d<0 else 0),y,z1+e),tread,'B'+hid)
        s.ink(tint)
        for z in rails:
            m=max(2,round(abs(head-foot)/1.2)); P=[V((foot+(head-foot)*i/m,y0+(y1-y0)*i/m,z)) for i in range(m+1)]
            for q in P: g.bar(q,q+V((0,.95,0)),.035,'trim' if tint else 'dirtwood')
            for h in(.5,.95): g.bar(P[0]+V((0,h,0)),P[-1]+V((0,h,0)),.03,'trim' if tint else 'dirtwood')
        s.ink(None)
    def block(s,b,bands,y0):
        """cloison : bandes (haut, matiere, teinte) sur les quatre faces"""
        for sd in'NSEW':
            L,_=s.front(b,sd); y=y0
            for yt,m,t in bands: s.ink(t).rect(0,L,y,yt,0,m); y=yt
        s.home()
    def bed(s,x0,x1,z0,z1,y,cover,head):
        """lit le long de z ; head : 1 la tete au sud, -1 au nord"""
        put(s.g,'lit',(x0+x1)/2,y,(z0+z1)/2,0 if head>0 else 180,w=x1-x0,d=z1-z0,cover=cover)
    def chandelier(s,x,y,z,top): put(s.g,'lustre-roue',x,y,z,l=top-y)
    def cornice(s,x0,x1,y,mat='trim',tint=None,k=1.0,step=0,brk=None,ends=.0,dent=0):
        """corniche a trois ressauts ; step : ecart des consoles, dent : denticules"""
        g=s.g; s.ink(tint); e=ends
        for a,b,o in((0,.10,.07),(.10,.20,.15),(.20,.34,.27)): g.box((x0-o*k*e,y+a*k,-.02),(x1+o*k*e,y+b*k,o*k),mat,'N')
        if dent:
            n=int((x1-x0)/dent)
            for i in range(n): a=x0+(i+.25)*(x1-x0)/n; g.box((a,y-.09*k,0),(a+dent*.5,y+.01,.09*k),mat,'NT')
        if step:
            s.ink(brk or tint); n=max(1,round((x1-x0)/step))
            for i in range(n+1):
                a=min(x1-.10,max(x0,x0+(x1-x0)*i/n-.05)); g.box((a,y-.10*k,0),(a+.10,y+.20*k,.22*k),mat,'NT'); g.box((a,y-.30*k,0),(a+.10,y-.10*k,.11*k),mat,'N')
        s.ink(None)
    def rail(s,x0,x1,y,z,mat='trim',tint=None,h=.85,gap=.24,fat=.035):
        g=s.g; s.ink(tint); g.box((x0,y+h-.08,z-.05),(x1,y+h,z+.05),mat); g.box((x0,y+.08,z-.03),(x1,y+.14,z+.03),mat); n=max(1,round((x1-x0)/gap))
        for i in range(1,n): a=x0+(x1-x0)*i/n; g.lathe((a,y+.14,z),[(fat*.55,0),(fat,.14),(fat*.5,.30),(fat*.8,h-.30),(fat*.5,h-.22)],mat,4,caps=(0,0))
        s.ink(None)
    def column(s,x,z,y0,y1,mat='trim',tint=None,r=.075,n=8,turned=True):
        g=s.g; s.ink(tint); g.box((x-r*1.5,y0,z-r*1.5),(x+r*1.5,y0+.22,z+r*1.5),mat,'B'); H=y1-y0
        prof=[(r,.22),(r,.5),(r*1.35,.56),(r*.8,.64),(r*1.1,H*.55),(r*.75,H-.55),(r*1.3,H-.48),(r*.9,H-.40),(r,H-.16)] if turned else [(r*1.15,.22),(r,.34),(r*.86,H-.30),(r*1.2,H-.24),(r*1.35,H-.14)]
        g.lathe((x,y0,z),prof,mat,n,caps=(0,0)); g.box((x-r*1.7,y1-.16,z-r*1.7),(x+r*1.7,y1,z+r*1.7),mat); s.ink(None)
    def spandrel(s,x,y,z,mat='trim',tint=None,l=.5):
        """equerres ajourees de part et d'autre d'un poteau"""
        s.ink(tint)
        for sg in(1,-1):
            c=[(x+sg*(l-l*math.cos(t*pi/2/4)),y-l+l*math.sin(t*pi/2/4)) for t in range(5)]
            for p,q in zip(c,c[1:]): s.g.bar((*p,z),(*q,z),.028,mat)
            s.g.bar((x,y-l*.45,z),(x+sg*l*.45,y,z),.018,mat)
        s.ink(None)
    def quoins(s,x,y0,y1,mat,tint=None,h=.32,a=.42,b=.26,sg=1,out=.05):
        """chaine d'angle, a partir du coin x vers sg"""
        s.ink(tint); y=y0; i=0
        while y<y1-.05: w=(a,b)[i%2]; s.g.box((min(x,x+sg*w),y+.015,-.01),(max(x,x+sg*w),min(y1,y+h)-.015,out),mat,'N'); y+=h; i+=1
        s.ink(None)
    def corner(s,L,y0,y1,mat='trim',tint=None,w=.16,out=.05):
        s.ink(tint); [s.g.box((a-(out if a<1 else 0),y0,-.01),(a+w+(0 if a<1 else out),y1,out),mat,'N',rot=True) for a in(0,L-w)]; s.ink(None)
    def plinth(s,L,y0,y1,holes,mat,tint=None,out=.06):
        s.ink(tint); e=-out
        for h in sorted(h for h in holes if h[2] is None or h[2]<y1): s.g.box((e,y0,-.01),(h[0]-.14,y1,out),mat,'NB'); e=h[1]+.14
        s.g.box((e,y0,-.01),(L+out,y1,out),mat,'NB'); s.ink(None)
    def sign(s,n,x0,x1,y0,y1,z=0,mat='dark',tint=None,d=.10):
        s.ink(tint); s.g.box((x0-.09,y0-.09,z),(x1+.09,y1+.09,z+d),mat,'N'); s.ink(None); q=z+d+.012; s.g.sign((x0,y0,q),(x1,y0,q),(x1,y1,q),(x0,y1,q),n)
    def ceiling(s,x0,x1,z0,z1,y,mat,beam='dark',gap=1.4,along='x',size=(.10,.16),tint=None):
        s.ink(tint).floor(x0,x1,z0,z1,y,mat,True); s.ink(None); a,b=(z0,z1) if along=='x' else (x0,x1); n=max(2,round((b-a)/gap))
        for i in range(1,n):
            c=a+(b-a)*i/n; w,h=size; s.g.box(*(((x0,y-h,c-w),(x1,y,c+w)) if along=='x' else ((c-w,y-h,z0),(c+w,y,z1))),beam,'TEW' if along=='x' else 'TNS',rot=along!='x')
    def roof(s,prof,z0,z1,mat,end,tint=None,etint=None,over=.35,t=.12,edge='dirtwood',base=None):
        """toit suivant un profil (x, y) de gauche a droite, faitage le long de z ; end : matiere des pignons"""
        for (a,ya),(b,yb) in zip(prof,prof[1:]):
            p=(a,ya,z1+over),(a,ya,z0-over),(b,yb,z0-over),(b,yb,z1+over); s.ink(tint)
            s.slab(*(p if yb>=ya else (p[2],p[3],p[0],p[1])),mat,t,edge) if abs(yb-ya)>1e-6 or 1 else None
        s.ink(etint); base=prof[0][1] if base is None else base; Q=[p for p in prof if p[1]>=base-1e-6]
        ys=sorted({base,*(p[1] for p in prof if p[1]>base)})
        def at(y,left):
            pts=prof if left else prof[::-1]
            for p,q in zip(pts,pts[1:]):
                if p[1]<=y<=q[1]+1e-6: return p[0]+(q[0]-p[0])*(0 if q[1]==p[1] else (y-p[1])/(q[1]-p[1]))
            return pts[0][0]
        for lo,hi in zip(ys,ys[1:]):
            P=[(at(lo,1),lo),(at(lo,0),lo),(at(hi,0),hi),(at(hi,1),hi)]; P=P if abs(P[2][0]-P[3][0])>1e-4 else P[:3]; s.flat(P,z1,end); s.flat(P,z0,end,True)
        s.ink(None)
    def chimney(s,x,z,y0,y1,w=.38,mat='brick',cap='limestone'):
        g=s.g; g.box((x-w,y0,z-w),(x+w,y1,z+w),mat,'B'); g.box((x-w-.07,y1-.30,z-w-.07),(x+w+.07,y1-.18,z+w+.07),mat); g.box((x-w-.1,y1,z-w-.1),(x+w+.1,y1+.12,z+w+.1),cap); [g.lathe((x+a,y1+.12,z),[(.11,0),(.09,.30)],'rust',6,cap='black') for a in(-w*.45,w*.45)]
    def pipe(s,x,z,y0,y1,r=.09): g=s.g; g.lathe((x,y0,z),[(r*1.8,0),(r,.12),(r,y1-y0)],'iron',7); g.lathe((x,y1+.06,z),[(r*2.2,0),(.01,.18)],'rust',7)
# les fenetres vitrees : memes mesures que GLASS dans src/app/sim/town.ts
GLASS={'saloonSides':[(-12.6,-11.6,4.85,6.3),(-8.3,-7.3,4.85,6.3)],'saloonEast':[(-8.3,-7.3,4.85,6.3)],'saloonPlank':[(-12.6,-11.6,4.85,6.3)],'saloonBack':[(-12.4,-11.4,4.85,6.2),(-9.5,-8.5,4.85,6.2),(-3.8,-2.8,4.85,6.2)],'saloonFront':[(-13.18,-12.38,4.8,6),(-2.82,-2.02,4.8,6)],
    'bankSide':[(-12.5,-11.6,1.4,3),(-10.45,-9.55,1.4,3),(-8.4,-7.5,1.4,3)],'bankBack':[(7.6,8.5,1.4,2.9)],'hotelSides':[(7.93,8.87,5,6.5),(11.73,12.67,5,6.5)],'hotelBack':[(18.2,19.15,5,6.5),(20.9,21.85,5,6.5)],'hotelLow':[(7.75,8.65,1.4,2.8)]}
def glazed(u,name): return [H(u,*q) for q in GLASS[name]]
def H(u,a,b,lo,hi): a,b=sorted((u(a),u(b))); return (a,b,lo,hi)
def upstairs(k,L,h,ext,inn,y1,yin,tint,head):
    """le mur d'un etage perce de vraies ouvertures, avec le seuil des portes"""
    k.wall(0,L,3.6,y1,h,ext,inn,yin=yin)
    for q in h: k.casing(q,'trim',tint,head=head,base=3.8); k.g.box((q[0],3.4,-THICK-.01),(q[1],3.806,.02),'wood') if q[2] is None else None
def build(g,plank=True):
    """plank : la planche des voleurs entre le saloon et la banque ; sans elle (design/kit/houses.py), sa porte est une fenetre"""
    k=Kit(g); PANE=lambda u,a,b:H(u,a,b,1.15,2.35); DOOR=lambda u,a,b,t=2.8:H(u,a,b,None,t); UP=3.8; DOOR2=lambda u,a,b:H(u,a,b,None,6.1); PANE2=lambda u,a,b:H(u,a,b,4.8,6.0)
    # =============== EPICERIE : adobe, poutres rondes apparentes, auvent de toile ; une boutique qu'on traverse, sous un toit-terrasse
    b=(-24,-17,-15,-7); TOP,SKY=3.2,2.95; VE='5f8f6a'; g.tint='ffffff'; holes={'E':lambda u:[DOOR(u,-12.9,-11.1),PANE(u,-10.2,-8.1)],'N':lambda u:[DOOR(u,-22.9,-21.1),PANE(u,-19.9,-18.5)]}
    for sd in'SENW':
        L,u=k.front(b,sd); h=holes.get(sd,lambda u:[])(u); k.wall(0,L,.2,TOP,h,[(TOP,'adobe',None)],[(1.05,'batten','7d9c76'),(1.13,'dark',None),(SKY,'plaster','f3e0bd')],yin=SKY); k.plinth(L,0,.38,h,'field',None,.07); [k.casing(q,'trim',VE) for q in h]
    L,u=k.front(b,'E')
    for i in range(9): g.lathe((.5+i*.875,3.06,-.05),[(.085,0),(.085,.42)],'log',6,'z',caps=(0,1),cap='wood')
    k.home(); k.floor(-24,-17,-15,-7,TOP,'dirtwood'); k.floor(-23.65,-17.35,-14.65,-7.35,SKY,'wood',True); [g.lathe((-23.65,SKY-.04,-7.5-i*.875),[(.085,0),(.085,6.3)],'dark',6,'x',caps=(0,0)) for i in range(9)]
    # auvent raye au-dessus de la vitrine
    L,u=k.front(b,'E'); x0,x1=u(-7.75),u(-10.55); n=8
    for i in range(n):
        a,c=x0+(x1-x0)*i/n,x0+(x1-x0)*(i+1)/n; k.ink('c8483a' if i%2 else 'fff6e2'); k.ramp((a,2.44,1.15),(c,2.44,1.15),(c,2.92,.0),(a,2.92,.0),'canvas'); k.ramp((c,2.42,1.15),(a,2.42,1.15),(a,2.90,0),(c,2.90,0),'canvas'); k.flat([(a,2.24),(c,2.24),(c,2.44),(a,2.44)],1.15,'canvas'); k.flat([(a,2.24),(c,2.24),(c,2.44),(a,2.44)],1.14,'canvas',True)
    k.ink(None); [g.bar((x,2.0,.03),(x,2.44,1.13),.022,'iron') for x in(x0+.05,x1-.05)]
    # parapets arrondis, enseigne plantee sur le toit
    for a,c in((-22,-20.2),(-18.8,-17)):
        L,u=k.front(b,'S'); a,c=u(a),u(c); g.box((a,TOP,-.4),(c,TOP+.78,0),'adobe','B'); P=[(a,TOP+.78),(c,TOP+.78),(c-.12,TOP+.94),(c-.4,TOP+1.02),(a+.4,TOP+1.02),(a+.12,TOP+.94)]; k.prism(P,-.4,0,'adobe'); k.flat(P,-.4,'adobe',True)
    L,u=k.front(b,'E'); k.sign('store',u(-8.6),u(-12.5),TOP+.72,TOP+1.62,-.22,'dark'); g.box((u(-8.6)-.09,TOP+.63,-.26),(u(-12.5)+.09,TOP+1.71,-.22),'dirtwood'); [g.box((x,TOP,-.40),(x+.12,TOP+1.5,-.26),'dirtwood',rot=True) for x in(u(-8.9),u(-12.2))]; k.home()
    k.pipe(-23.4,-14.3,TOP,TOP+1.2); [g.box((-24,TOP,z),(-23.75,TOP+.35,z+.9),'adobe') for z in(-14.6,-12.2,-9.8)]
    # =============== SALOON : deux etages, balcon tourne, fronton a volutes
    b=(-13.6,-1.6,-14,-6); R,C,GO='c4513f','ffe9c4','e8b452'; holes={'S':lambda u:[PANE(u,-12.4,-10.2),DOOR(u,-8.8,-6.4),PANE(u,-5,-2.8)],'N':lambda u:[DOOR(u,-5.4,-3)],'W':lambda u:[DOOR(u,-10,-7.8)],'E':lambda u:[DOOR(u,-10.6,-8.4)]}; up={'S':lambda u:[PANE2(u,-11.7,-10.3),DOOR2(u,-8.6,-6.6),PANE2(u,-4.9,-3.5)]+glazed(u,'saloonFront'),'N':lambda u:[DOOR2(u,-6.9,-5.1)]+glazed(u,'saloonBack'),'E':lambda u:([DOOR2(u,-13,-11.2)] if plank else glazed(u,'saloonPlank'))+glazed(u,'saloonEast'),'W':lambda u:glazed(u,'saloonSides')}
    for sd in'SNEW':
        L,u=k.front(b,sd); h=holes[sd](u); k.wall(0,L,.2,3.6,h,[(1.05,'batten','8c2f28'),(3.6,'clap',R)],[(1.12,'dark',None),(3.6,'paperr',None)]); upstairs(k,L,up.get(sd,lambda u:[])(u),[(7.2,'clap',R)],[(4.75,'batten','7a4a34'),(4.83,'dark',None),(6.8,'plaster','f0cf8e')],7.2,6.8,C,'flat' if sd=='S' else 'hood')
        [k.casing(q,'trim',C,head='peak' if q[2] is None and sd=='S' else 'hood') for q in h]; k.corner(L,.2,7.2,'trim',C); k.ink(C); e=0
        for q in sorted(h)+[(L,L,0,0)]: g.box((e+(.14 if e else 0),1.05,0),(q[0]-(.14 if q[0]<L else 0),1.15,.05),'trim','N'); e=q[1]
        k.ink(None); [k.cornice(a,c,3.62,'trim',C,.8,0,ends=1) for a,c in({'W':((0,L),),'E':((0,u(-11.2)-.24),(u(-13)+.24,L)) if plank else ((0,L),)}.get(sd,()))]   # (coupee ou passe la planche)
        [k.drapes(q) for q in up[sd](u) if q[2] is not None]
        if sd in'EW': [k.shutters(q,'5d7a5c') for q in up[sd](u) if q[2] is not None]; k.cornice(0,L,6.86,'trim',C,1,1.2,GO,1)
        if sd=='N': k.cornice(0,L,6.86,'trim',C,.9,0,ends=1)
    # facade de l'etage : cinq baies cintrees, la porte du balcon au milieu
    L,u=k.front(b,'S')
    for q,ky in(((.42,1.22,6.12),.52),((10.78,11.58,6.12),.52),((1.9,3.3,6.12),.52),((5,7,6.22),.42),((8.7,10.1,6.12),.52)): m,rr=(q[0]+q[1])/2,(q[1]-q[0])/2; k.disc(m,q[2],rr,.03,'lit',10,True,ky); k.ink(C); k.arch(m,q[2],rr,rr+.15,0,.12,'trim',10,ky=ky); [g.bar((m,q[2],.05),(m+rr*math.cos(t),q[2]+rr*ky*math.sin(t),.05),.018,'trim') for t in(pi/4,pi/2,3*pi/4)]; k.ink(None)
    k.cornice(0,L,6.75,'trim',C,1.15,1.0,GO,1,.22)
    # fronton : paliers et couronnement cintre
    for lo,hi,y0,y1 in((.0,12,7.15,7.62),(1.6,10.4,7.62,8.05)): k.ink(R); g.box((lo,y0,-.32),(hi,y1,.02),'clap','B'); k.ink(C); g.box((lo-.08,y1-.02,-.38),(hi+.08,y1+.10,.12),'trim')
    P=[(6+2.6*math.cos(t*pi/10),8.10+1.35*math.sin(t*pi/10)) for t in range(11)]; k.ink(R); k.flat(P,.02,'clap'); k.flat(P,-.32,'clap',True); k.ink(C); k.arch(6,8.10,2.5,2.78,-.38,.14,'trim',10,ky=.52); k.ink(None)
    for x in(.14,11.86,1.75,10.25): y=7.72 if x<1 or x>11 else 8.15; k.ink(GO); g.lathe((x,y,-.14),[(.14,0),(.07,.10),(.16,.26),(.10,.42),(.02,.62)],'trim',7); k.ink(None)
    k.sign('saloon',1.9,10.1,7.2,8.46,.05,'gold'); g.lathe((6,9.0,.03),[(.20,0),(.20,.05)],'gold',8,'z'); [g.bar((6+sg*.2,9.05,.06),(6+sg*.62,8.95,.06),.03,'bone') or g.bar((6+sg*.62,8.95,.06),(6+sg*.74,9.2,.06),.025,'bone') for sg in(1,-1)]
    # le balcon
    k.ink(C); g.box((0,3.32,1.82),(12,3.5,1.98),'trim'); g.box((-.05,3.46,1.9),(12.05,3.79,2.06),'trim'); k.ink(None)
    for x in(.16,3.0,4.55,7.45,9.0,11.84): k.column(x,1.84,.2,3.34,'trim',C,.085); k.spandrel(x,3.3,1.84,'trim',C,.45)
    X=(.1,2.45,4.8,7.2,9.55,11.9)
    for a,c in zip(X,X[1:]): k.rail(a+.07,c-.07,3.8,1.95,'trim',C)
    for x in X: k.ink(C); g.box((x-.08,3.8,1.87),(x+.08,4.75,2.03),'trim','B',rot=True); g.lathe((x,4.75,1.95),[(.05,0),(.10,.09),(.03,.2)],'gold',6); k.ink(None)
    for sd in'EW': L,u=k.front((-13.6,-1.6,-6,-4),sd); k.rail(.05,1.9,3.8,-.05,'trim',C)
    k.home(); k.slab((-13.75,7.05,-14.3),(-13.75,7.05,-6.2),(-7.6,7.55,-6.2),(-7.6,7.55,-14.3),'tin',.06) if 0 else None
    k.slab((-1.5,6.95,-14.25),(-13.7,6.95,-14.25),(-13.7,7.5,-6.32),(-1.5,7.5,-6.32),'tin',.06); [k.ink('c4513f') or k.flat(p,0,'clap') for _ in(0,) for p in()]
    for sd in'EW': L,u=k.front(b,sd); q=[(u(-14),6.95),(u(-6.32),6.95),(u(-6.32),7.5)] if sd=='W' else [(u(-6.32),6.95),(u(-14),6.95),(u(-6.32),7.5)]; k.ink(R); k.flat(q,-.02,'clap'); k.ink(None)
    k.home(); k.ceiling(-13.25,-1.95,-12.15,-6.35,3.39,'wood','dark',1.45,'z'); k.floor(-7.6,-1.95,-13.65,-12.15,3.39,'wood',True); k.floor(-13.25,-11,-13.65,-12.15,3.39,'wood',True); k.ceiling(-13.25,-1.95,-13.65,-6.35,6.8,'white','dark',1.9,'z',(.08,.14)); k.pipe(-12.4,-13,7,8.6)
    # la petite scene, sous la fenetre du sud : rebord rouge, rampe de lampes, rideau ouvert (son estrade est un bloc de la ville ; le saloon de l'editeur ne l'a pas)
    if plank:
        g.box((-13.25,.43,-7.8),(-11.0,.565,-7.72),'red','W'); g.box((-11.08,.43,-7.72),(-11.0,.565,-6.35),'red','NS')
        [(g.lathe((x,.565,z),[(.055,0),(.07,.05)],'gold',7,caps=(0,0)),g.lathe((x,.565,z),[(.045,0),(.05,.05),(.01,.13)],'fire',5,caps=(0,0))) for x,z in((-12.8,-7.76),(-12.1,-7.76),(-11.4,-7.76),(-11.04,-7.2),(-11.04,-6.7))]
        [g.box((-13.25,.55,a),(-13.17,2.8,a+.2),'curtain','WTB') for a in(-7.65,-6.55)]; g.box((-13.25,2.72,-7.65),(-13.12,3.08,-6.35),'curtain','WS'); g.box((-13.25,3.08,-7.65),(-13.09,3.15,-6.35),'gold','WS'); put(g,'banjo',-13.1,.55,-6.72,90,1,-9)
    # lustre a roue
    k.chandelier(-7.6,2.75,-9.2,3.4); k.chandelier(-9.2,5.9,-9.2,6.8)
    # escalier de la salle, meuble du bar devant
    k.steps(-6.2,-11,-13.65,-12.15,.2,UP,'wood','dark',14,(-12.2,)); k.railing((-11,-12.1),(-7.55,-12.1),UP,'dark'); k.railing((-7.55,-13.62),(-7.55,-12.1),UP,'dark')
    put(g,'meuble-bar',-9.9,.2,-11.98)
    # l'etage : salle de jeu et chambre
    k.block((-5.9,-5.55,-9.2,-6.35),[(4.75,'batten','7a4a34'),(4.83,'dark',None),(6.8,'plaster','f0cf8e')],UP); k.ink(C); g.box((-5.95,UP,-9.26),(-5.5,6.8,-9.18),'trim','BT',rot=True); k.ink(None)
    k.floor(-11.9,-8.5,-10.8,-7.9,UP+.008,'dark'); k.floor(-11.75,-8.65,-10.65,-8.05,UP+.014,'paperr'); k.floor(-5,-3.3,-9.4,-7.7,UP+.01,'curtain')
    put(g,'table-jeu',-10.2,UP,-9.4)
    k.bed(-3.1,-1.95,-9.6,-7.5,UP,'curtain',1)
    put(g,'commode',-12.95,UP,-8.9)
    k.home()
    # escalier de la ruelle
    k.steps(-11.8,-7,-15.5,-14.02,0,UP,'wood','dirtwood',15,(-15.45,)); g.box((-7,3.4,-15.5),(-5,UP,-14),'wood'); g.box((-7.02,3.36,-15.56),(-4.94,3.6,-15.48),'dirtwood'); [g.box((x-.07,0,-15.5),(x+.07,3.4,-15.36),'dirtwood','BT',rot=True) for x in(-6.9,-5.07)]; g.bar((-6.9,2.5,-15.43),(-6.1,3.4,-15.43),.05,'dirtwood'); g.bar((-5.07,2.5,-15.43),(-5.9,3.4,-15.43),.05,'dirtwood')
    k.railing((-7,-15.45),(-5.05,-15.45),UP,'dirtwood'); k.railing((-5.05,-15.45),(-5.05,-14.06),UP,'dirtwood')
    # =============== BANQUE : brique, pierre de taille, fronton grec et dome de cuivre
    b=(1.8,9.8,-14,-6); W='fff7e6'; holes={'S':lambda u:[PANE(u,2.6,3.8),DOOR(u,4.8,7),PANE(u,7.8,9)],'N':lambda u:[DOOR(u,2.8,5)]+glazed(u,'bankBack'),'W':lambda u:glazed(u,'bankSide'),'E':lambda u:[DOOR(u,-9.4,-7.2)]}
    for sd in'SNEW':
        L,u=k.front(b,sd); h=holes[sd](u); k.wall(0,L,.2,4.4,h,[(.75,'limestone',None),(4.4,'brick',None)],[(1.12,'dark',None),(4,'paperg',None)],yin=4)
        [k.casing(q,'limestone',None,.18,.08,'key') for q in h]; k.plinth(L,.2,.78,h,'limestone'); [k.quoins(x,.8,4.05,'limestone',None,sg=sg) for x,sg in((0,1),(L,-1))]
        k.cornice(0,L,4.06,'limestone',None,1.15,0,ends=1,dent=.24)
        for a,c in{'S':(),'W':((0,1),(2.8,L))}.get(sd,((0,L),)): g.box((a,4.46,-.35),(c,5.05,0),'brick','B'); g.box((a-(.05 if a<.1 else 0),5.05,-.4),(c+(.05 if c==L else 0),5.17,.06),'limestone')
        if sd=='W':   # la breche ou arrive la planche
            g.box((1,4.4,-.35),(2.8,4.495,0),'brick','B'); [g.box((a,4.49,b),(a+w,4.49+h,b+d),'brick','B') for a,b,w,h,d in((1,-.34,.09,.42,.33),(1.02,-.3,.07,.5,.14),(2.72,-.33,.08,.26,.31),(1.2,-.8,.2,.09,.1),(2.6,-.62,.1,.09,.2),(2.9,-.95,.2,.09,.1))]
    L,u=k.front(b,'S'); [k.column(x,.16,.2,4.06,'limestone',None,.20,10,False) for x in(.42,2.62,5.38,7.58)]
    for x in(2.62,5.38): g.lathe((x,3.86,.36),[(.10,0),(.10,.06)],'limestone',7,'z')
    g.box((-.05,4.46,-.35),(L+.05,5.36,.12),'limestone','B'); g.box((0,5.36,-.35),(L,5.72,-.02),'limestone','SB'); k.cornice(0,L,5.36,'limestone',None,1,0,ends=1,dent=.24); k.prism([(-.2,5.70),(L+.2,5.70),(L/2,7.05)],-.35,.10,'limestone'); k.flat([(-.2,5.70),(L+.2,5.70),(L/2,7.05)],-.35,'limestone',True)
    for a,c in(((-.32,5.68),(L/2,7.10)),((L/2,7.10),(L+.32,5.68))): d=V((c[0]-a[0],c[1]-a[1])).normalized(); n=V((-d.y,d.x))*.16; k.prism([a,c,(c[0]+n.x,c[1]+n.y),(a[0]+n.x,a[1]+n.y)],-.4,.30,'limestone')
    k.sign('bank',2.0,6.0,4.5,5.3,.12,'gold'); g.lathe((L/2,6.22,.10),[(.34,0),(.34,.05),(.26,.05),(.26,.09)],'gold',14,'z'); [g.box((L/2-w,6.22-h_,.17),(L/2+w,6.22+h_,.21),'dark') for w,h_ in((.05,.2),(.13,.05))]
    [g.lathe((x,5.75,-.1),[(.16,0),(.08,.12),(.2,.34),(.13,.5),(.03,.62)],'limestone',7) for x in(-.05,L+.05)]
    k.home(); k.floor(1.8,9.8,-14,-6.3,4.5,'tin'); c=(5.8,0,-10); g.lathe(c,[(2.0,4.4),(2.0,4.9)],'limestone',12,caps=(0,1)); g.lathe(c,[(1.72,4.9),(1.72,6.3)],'brick',12,caps=(0,0)); g.lathe(c,[(1.95,6.3),(2.0,6.42),(1.9,6.5)],'limestone',12)
    for i in range(12):
        t=2*pi*(i+.5)/12; T=g.T; g.T=Matrix.Translation(c)@Matrix.Rotation(t+pi/2 if 0 else t,4,'Y')@Matrix.Translation((0,0,1.665)); k.window(-.2,5.15,.4,.7,'arch','lit' if i%3 else 'glass','limestone',None,(1,1)); g.T=T
        t=2*pi*i/12; g.box((c[0]+1.74*math.sin(t)-.09,4.9,c[2]+1.74*math.cos(t)-.09),(c[0]+1.74*math.sin(t)+.09,6.3,c[2]+1.74*math.cos(t)+.09),'limestone','TB')
    g.lathe(c,[(1.86*math.cos(a*pi/2/6),6.5+1.75*math.sin(a*pi/2/6)) for a in range(6)]+[(.32,8.22)],'copper',14,caps=(0,1)); [g.bar((c[0]+1.88*math.cos(a*pi/12)*math.cos(t),6.5+1.77*math.sin(a*pi/12),c[2]+1.88*math.cos(a*pi/12)*math.sin(t)),(c[0]+1.88*math.cos((a+1)*pi/12)*math.cos(t),6.5+1.77*math.sin((a+1)*pi/12),c[2]+1.88*math.cos((a+1)*pi/12)*math.sin(t)),.035,'copper',3) for t in(i*pi/3.5 for i in range(7)) for a in range(5)]
    g.lathe(c,[(.34,8.2),(.34,8.75),(.42,8.8),(.05,9.2)],'copper',8,caps=(0,1)); g.lathe(c,[(.03,9.2),(.10,9.35),(.02,9.7)],'gold',6); k.ceiling(2.15,9.45,-13.65,-6.35,4,'white','dark',1.8,'x',(.12,.2))
    # la planche des voleurs, du saloon au toit de la banque : planches depareillees, un volet vert en rustine, et des pieces d'or perdues en route
    if plank:
        k.home(); LAY=Matrix.Translation((-1.6,3.8,-12.1))@Matrix.Rotation(math.atan2(.7,3.05),4,'Z')
        for i,(a,c,top,turn,m) in enumerate(((.03,3.05,.034,.4,'wood'),(-.02,3.0,.022,-.5,'dirtwood'),(.05,3.08,.038,.3,'red'),(0,2.98,.026,-.3,'wood'),(.02,3.06,.032,.6,'dark'))):
            z=-.64+i*.32; g.T=LAY@Matrix.Translation(((a+c)/2,0,z))@Matrix.Rotation(math.radians(turn),4,'Y'); h=(c-a)/2; g.box((-h,top-.05,-.15),(h,top,.15),m); [g.box((x-.02,top,q-.02),(x+.02,top+.008,q+.02),'iron','B') for x in(-h+.3,h-.3) for q in(-.08,.08)]
        g.T=LAY; [g.box((x,-.08,-.79),(x+.13,-.022,.79),'dark') for x in(.45,1.5,2.5)]; [g.box((x,-.1,-.82),(x+.07,.052,.82),'rope') for x in(.2,.3,2.72)]
        g.T=LAY@Matrix.Translation((1.9,0,-.2))@Matrix.Rotation(math.radians(9),4,'Y'); k.ink('5d7a5c'); g.box((-.7,.03,-.21),(.7,.062,.21),'batten',rot=True); k.ink(None); g.T=LAY
        [g.lathe((x,.036,z),[(.05,0),(.05,.014)],'gold',7) for x,z in((.7,.35),(1.05,.5),(2.45,.42),(2.6,-.62))]; k.home()
        g.box((-1.93,3.80,-12.86),(-1.55,3.85,-11.34),'dirtwood',rot=True); [g.box((1.39,4.505,a),(b,4.55,c),m) for a,b,c,m in((-12.93,2.42,-12.42,'wood'),(-12.4,2.3,-11.82,'dirtwood'),(-11.8,2.48,-11.27,'wood'))]
        [g.bar((1.83,3.42,z),(.78,4.24,z),.045,'dark') for z in(-12.7,-11.5)]; [g.lathe((x,4.51,z),[(.05,0),(.05,.014)],'gold',7) for x,z in((2.7,-12.7),(2.85,-12.95),(3.1,-12.8))]
    # =============== EGLISE : clins blancs, vitraux en ogive, clocher ajoure, contreforts
    b=(13.2,19.4,-14,-5.6); holes={'S':lambda u:[DOOR(u,15.2,17.4)],'N':lambda u:[],'W':lambda u:[DOOR(u,-13,-10.9),PANE(u,-8.6,-7.2)],'E':lambda u:[DOOR(u,-13,-10.9),PANE(u,-8.6,-7.2)]}; T_='dfe6ea'
    def ogive(x,y,w,hh,z,mat):   # deux arcs qui se croisent
        r=w; pts=[(x+w/2-r+r*math.cos(t),y+r*math.sin(t)*hh) for t in(i*pi/3/5 for i in range(6))]; return pts+[(2*x-p[0],p[1]) for p in pts[-2::-1]]
    def pointed(x,y,w,h,z=0,mat='stained',tint='ffffff',hh=1.0):
        k.ink(None).rect(x-w/2,x+w/2,y,y+h,z+.015,mat) if h else None; P=ogive(x,y+h,w,hh,0,0); k.flat(P,z+.015,mat); k.ink(tint); q=ogive(x,y+h,w+.24,hh,0,0)
        for i in range(len(P)-1): k.prism([P[i],q[i],q[i+1],P[i+1]],z,z+.09,'trim')
        if h: [g.box((a,y,z),(a+.12,y+h,z+.09),'trim','N',rot=True) for a in(x-w/2-.12,x+w/2)]; g.box((x-w/2-.2,y-.12,z),(x+w/2+.2,y,z+.16),'trim','N')
        k.ink(None)
    for sd in'SNEW':
        L,u=k.front(b,sd); h=holes[sd](u); k.wall(0,L,.2,5,h,[(.62,'field',None),(5,'clap',None)],[(1.12,'wood',None),(4.6,'plaster','e8eef0')],yin=4.6); [k.casing(q,'trim',T_) for q in h]; k.corner(L,.2,5,'trim',T_); k.plinth(L,0,.62,h,'field')
        for q in h: pointed((q[0]+q[1])/2,q[3]+.16,q[1]-q[0]-.1,0,.0,'stained',T_,.62)
        if sd in'EW':
            for w in(-9.75,-6.4) if 1 else (): x=u(w); k.ink(None); g.box((x-.16,0,0),(x+.16,2.6,.26),'field','NB'); k.ramp((x-.16,2.6,.26),(x+.16,2.6,.26),(x+.16,3.1,0),(x-.16,3.1,0),'slate')
            k.ink(T_); g.box((0,4.72,0),(L,4.95,.08),'trim','N'); k.ink(None)
        if sd=='N': [pointed(x,1.6,.7,1.3,0,'stained',T_) for x in(1.3,4.9)]; k.ink(None); k.disc(3.1,3.55,.62,.02,'stained',14); k.ink(T_); k.arch(3.1,3.55,.62,.78,0,.10,'trim',14,0,360); k.ink(None)
    # toit raide a aretier, faitage de fer
    k.home(); k.roof([(12.75,4.72),(16.3,8.3),(19.85,4.72)],-14,-5.6,'slate','scales',None,'dfeaf0',.35,.12,'dirtwood',5.0); 
    for i in range(12): z=-14+i*.55; g.bar((16.3,8.38,z),(16.3,8.72,z),.02,'iron'); g.bar((16.3,8.5,z),(16.3,8.72,z+.27),.012,'iron')
    # clocher carre : baie de la cloche ouverte, fleche octogonale
    t=(15,17.6,-7.8,-5.45)
    for sd in'SNEW':
        L,u=k.front(t,sd); m=L/2; k.ink(None).rect(0,L,5,7.6,0,'clap'); k.corner(L,5,9.9,'trim',T_,.18,.06); k.cornice(0,L,7.5,'trim',T_,.7,0,ends=1)
        k.rect(0,.34,7.7,9.9,0,'clap'); k.rect(L-.34,L,7.7,9.9,0,'clap'); k.rect(.34,L-.34,7.7,8.05,0,'clap'); k.rect(.34,L-.34,9.35,9.9,0,'clap'); [k.rect(a,c,7.7,9.9,-.2,'clap',True) for a,c in((.2,.34),(L-.34,L-.2))]; k.ink(T_); [g.box((a,8.05,-.22),(a+.1,9.35,.07),'trim','B',rot=True) for a in(.30,L-.40)]; g.box((.3,9.3,-.22),(L-.3,9.42,.08),'trim'); g.box((.28,7.95,-.24),(L-.28,8.05,.12),'trim'); k.ink(None); k.rail(.42,L-.42,8.05,-.08,'trim',T_,.42,.2,.03); k.cornice(0,L,9.7,'trim',T_,1,.65,'c9d2d8',1)
        if sd in'NEW': k.disc(m,6.4,.42,.02,'stained',10); k.ink(T_); k.arch(m,6.4,.42,.56,0,.09,'trim',10,0,360); k.ink(None)
        else: g.sign((m-.55,5.75,.09),(m+.55,5.75,.09),(m+.55,6.85,.09),(m-.55,6.85,.09),'clock'); k.ink(T_); [g.box(p,q,'trim','N') for p,q in(((m-.67,5.63,0),(m+.67,5.75,.13)),((m-.67,6.85,0),(m+.67,6.97,.13)),((m-.67,5.75,0),(m-.55,6.85,.13)),((m+.55,5.75,0),(m+.67,6.85,.13)))]; k.prism([(m-.8,6.97),(m+.8,6.97),(m,7.4)],0,.16,'trim'); k.ink(None)
    k.home(); c=(16.3,0,-6.625); k.floor(15.05,17.55,-7.75,-5.5,7.95,'dirtwood'); k.floor(15.05,17.55,-7.75,-5.5,9.7,'dark',True); g.lathe((c[0],8.42,c[2]),[(.46,0),(.40,.10),(.30,.42),(.22,.62),(.05,.70)],'gold',10); g.lathe((c[0],8.32,c[2]),[(.06,0),(.06,.14)],'iron',6); g.bar((15.1,9.1,c[2]),(17.5,9.1,c[2]),.05,'dark')
    g.lathe(c,[(1.95,10.02),(1.05,10.75),(.55,12.6),(.04,14.6)],'slate',8,caps=(1,1),cap='dirtwood'); g.lathe(c,[(.04,14.5),(.12,14.62),(.03,14.8)],'gold',6); g.box((16.25,14.7,c[2]-.05),(16.35,15.7,c[2]+.05),'gold'); g.box((16.0,15.25,c[2]-.05),(16.6,15.35,c[2]+.05),'gold')
    k.ceiling(13.55,19.05,-13.65,-5.95,4.6,'white','wood',1.5,'x',(.10,.22),'dfe6ea')
    # portail : porche pointu en charpente
    L,u=k.front(b,'S'); m=u(16.3); k.slab((m-1.75,3.25,.0),(m-1.75,3.25,1.0),(m,4.45,1.0),(m,4.45,0),'slate',.09) if 0 else None
    k.slab((m-1.7,3.3,1.0),(m-1.7,3.3,0),(m,4.5,0),(m,4.5,1.0),'slate',.09); k.slab((m+1.7,3.3,0),(m+1.7,3.3,1.0),(m,4.5,1.0),(m,4.5,0),'slate',.09); [g.bar((m+sg*1.45,2.6,.04),(m+sg*1.45,3.4,.9),.045,'dirtwood') for sg in(1,-1)]; k.home()
    # =============== BARBIER : ecailles vert d'eau, facade cintree, auvent rouge et blanc
    b=(25,32,-13,-6); A,Q='7fc4b2','fff4e0'; holes={'S':lambda u:[PANE(u,25.8,27.2),DOOR(u,28,30.2)],'N':lambda u:[DOOR(u,28.6,30.8)],'W':lambda u:[DOOR(u,-10.4,-8.2)],'E':lambda u:[]}
    for sd in'SNWE':
        L,u=k.front(b,sd); h=holes[sd](u); k.wall(0,L,.2,3.7,h,[(1.0,'batten','3f7f78'),(3.7,'scales',A)],[(1.6,'tile',None),(3.2,'plaster','f4e2c0')],yin=3.2); [k.casing(q,'trim',Q,head='hood') for q in h]; k.corner(L,.2,3.7,'trim',Q)
        if sd!='E': k.cornice(0,L,3.36,'trim',Q,.9,.9 if sd=='S' else 0,'c8483a',1)
    L,u=k.front(b,'S'); k.ink(A); g.box((0,3.7,-.35),(L,4.75,0),'scales','B'); R0=2.35; P=[(3.5+R0*math.cos(t*pi/12),4.75+R0*.62*math.sin(t*pi/12)) for t in range(13)]; k.flat(P,0,'scales'); k.flat(P,-.35,'scales',True); k.ink(Q); k.arch(3.5,4.75,R0-.08,R0+.18,-.4,.14,'trim',12,ky=.62); [g.box((a,4.68,-.4),(c,4.84,.14),'trim') for a,c in((-.05,3.5-R0),(3.5+R0,L+.05))]; k.ink(None)
    [g.lathe((x,4.84,-.12),[(.13,0),(.16,.12),(.05,.24),(.17,.42),(.02,.66)],'gold',7) for x in(.2,6.8)]; k.ink('c8483a'); k.arch(3.5,4.98,1.42,1.62,.0,.07,'trim',12,ky=.62); k.ink(None); [g.bar((3.5+1.3*math.cos(t)*.35,5.0+.12,.06),(3.5+1.35*math.cos(t),4.98+.82*math.sin(t),.06),.022,'gold') for t in(pi*i/6 for i in range(1,6))]; k.sign('barber',.55,6.45,3.82,4.78,.03,'gold')
    n=16; x0,x1=.45,5.6
    for i in range(n):
        a,c=x0+(x1-x0)*i/n,x0+(x1-x0)*(i+1)/n; k.ink('c8382c' if i%2 else 'fffaf0'); k.ramp((a,2.72,1.25),(c,2.72,1.25),(c,3.22,.05),(a,3.22,.05),'canvas'); k.ramp((c,2.70,1.25),(a,2.70,1.25),(a,3.20,.05),(c,3.20,.05),'canvas'); P=[(a,2.72),(a,2.54),((a+c)/2,2.46),(c,2.54),(c,2.72)]; k.flat(P,1.25,'canvas'); k.flat(P,1.24,'canvas',True)
    k.ink(None); [g.bar((x,2.45,.05),(x,2.72,1.22),.022,'iron') for x in(x0+.06,x1-.06)]
    k.home(); k.slab((32,3.45,-13.2),(24.8,3.45,-13.2),(24.8,3.72,-6.3),(32,3.72,-6.3),'tin',.06); k.ceiling(25.35,32,-12.65,-6.35,3.2,'white','white',1.5,'z',(.05,.1)); k.pipe(26,-12.2,3.5,4.8); 
    # =============== SHERIF : prison de moellons, creneaux, porche de rondins, etoile
    b=(-7.4,.6,6.6,13.6); holes={'N':lambda u:[PANE(u,-6.4,-4.8),DOOR(u,-4,-1.8),PANE(u,-1,0)],'S':lambda u:[DOOR(u,-2.4,-.2)],'W':lambda u:[DOOR(u,9,11.2)],'E':lambda u:[PANE(u,8.4,10)]}
    for sd in'NSEW':
        L,u=k.front(b,sd); h=holes[sd](u); k.wall(0,L,.2,3.8,h,[(3.8,'field',None)],[(3.4,'plaster','e6d8bc')],yin=3.4); k.plinth(L,.0,.42,h,'limestone','b8b0a4',.09)
        for q in h:
            k.casing(q,'dirtwood',None,.18,.06,'none',True); g.box((q[0]-.42,q[3]+.02,-.02),(q[1]+.42,q[3]+.26,.12),'log','N')
            if q[2] is not None: k.ink('41607a'); [g.box((a,q[2]-.05,.02),(a+.46,q[3]+.02,.09),'batten','N') for a in(q[0]-.68,q[1]+.22)] if q[1]-q[0]>1.2 else None; k.ink(None)
        k.ink('cfc6b8'); g.box((-.06,3.72,-.41),(L+.06,3.9,.08),'limestone') if sd!='N' else None; k.ink(None)
        if sd!='N':
            for i in range(int(L/1.3)): x=.25+i*(L-1.2)/(int(L/1.3)-1); g.box((x,3.9,-.35),(x+.7,4.3,0),'field','B')
        if sd=='E': [g.bar((3.6+i*.16,1.15,-.17),(3.6+i*.16,2.35,-.17),.02,'iron',4) for i in range(1,10)]; g.bar((3.6,1.75,-.17),(5.2,1.75,-.17),.02,'iron',4); k.window(1.2,1.5,.8,.9,'flat','black','limestone','b8b0a4',(1,1)); [g.bar((1.28+i*.16,1.5,.05),(1.28+i*.16,2.4,.05),.018,'iron',4) for i in range(5)]
    L,u=k.front(b,'N')
    for a,c,y in((0,L,5.0),(1.5,L-1.5,5.45),(2.7,L-2.7,5.9)): g.box((a,3.8 if y==5 else y-.45,-.35),(c,y,0),'field','B'); k.ink('cfc6b8'); g.box((a-.06,y,-.42),(c+.06,y+.12,.07),'limestone'); k.ink(None)
    k.sign('sheriff',1.75,6.25,3.98,4.94,0,'dirtwood')
    S5=[((.62 if i%2==0 else .26)*math.sin(i*pi/5)+4,(.62 if i%2==0 else .26)*math.cos(i*pi/5)+5.62) for i in range(10)]
    for i in range(0,10,2): p=[S5[i],S5[(i-1)%10],(4,5.62),S5[(i+1)%10]]; k.prism(p,.0,.12,'gold')
    [g.lathe((4+.66*math.sin(i*2*pi/5),5.62+.66*math.cos(i*2*pi/5),.02),[(.075,0),(.075,.12)],'gold',6,'z') for i in range(5)]
    # porche : rondins, toit de planches en pente
    k.slab((-.15,3.08,1.75),(L+.15,3.08,1.75),(L+.15,3.52,0),(-.15,3.52,0),'dirtwood',.07); [g.lathe((x,3.02,.0),[(.07,0),(.07,1.85)],'log',6,'z',cap='wood') for x in(i*L/8+.05 for i in range(9)) if x<L]; g.lathe((-.1,2.92,1.55),[(.10,0),(.10,L+.2)],'log',7,'x',cap='wood')
    for x in(.15,2.6,5.4,7.85): g.lathe((x,.2,1.5),[(.12,0),(.10,.3),(.09,2.65)],'log',7); g.bar((x,2.35,1.5),(x+(.45 if x<4 else -.45),2.86,1.55),.045,'dirtwood')
    for a,c in((.27,2.48),(5.52,7.73)): [g.bar((a,y,1.5),(c,y,1.5),.045,'log',5) for y in(.62,1.0)]
    k.home(); k.floor(-7.4,.6,6.95,13.6,3.82,'dirtwood'); k.ceiling(-7.05,.25,6.95,13.25,3.4,'dirtwood','log',1.2,'z',(.10,.17))
    # =============== GRANGE : planches rouges, toit brise, lanterneau et girouette
    b=(-20.6,-10.8,7,14.35); RR,WW='b8432f','fff3dc'; BIG=lambda u,a,c:H(u,a,c,None,3.2); holes={'N':lambda u:[BIG(u,-17.4,-13.8)],'S':lambda u:[DOOR(u,-19.4,-16.8)],'W':lambda u:[PANE(u,9.4,11.4)],'E':lambda u:[DOOR(u,8.6,11)]}
    for sd in'NSEW':
        L,u=k.front(b,sd); h=holes[sd](u); k.wall(0,L,0,4.8,h,[(4.8,'batten',RR)],[(4.4,'dirtwood',None)],yin=4.4); k.plinth(L,0,.40,h,'field'); [k.casing((q[0],q[1],0 if q[2] is None else q[2],q[3]),'trim',WW,.16,.07,'flat',q[2] is not None) for q in h]; k.corner(L,0,4.8,'trim',WW,.2)
        k.ink(WW)
        if sd in'EW': g.box((0,4.5,0),(L,4.72,.07),'trim','N')
        else: g.box((0,4.62,0),(L,4.86,.08),'trim','N')
        k.ink(None)
        if sd=='E': k.window(.3,3.35,.9,.8,'flat','glass','trim',WW,(2,2)); 
        if sd=='W': k.ink(WW); [g.bar((x,.5,.05),(x+2.0,4.3,.05),.05,'trim') for x in(.4,)]; k.ink(None)
        if sd in'NS':
            m=L/2; a=(m-1.0,5.15); k.ink('8f2f24'); g.box((m-1.0,5.15,-.01),(m+1.0,6.85,.05),'batten','N'); k.ink(WW); [g.box(p,q,'trim','N') for p,q in(((m-1.14,5.0,0),(m+1.14,5.15,.12)),((m-1.14,6.85,0),(m+1.14,7.0,.12)),((m-1.14,5.15,0),(m-1.0,6.85,.12)),((m+1.0,5.15,0),(m+1.14,6.85,.12)),((m-.06,5.15,0),(m+.06,6.85,.09)))]; [g.bar((m+p,5.2,.07),(m+q,6.8,.07),.045,'trim') for p,q in((-.95,-.05),(-.05,-.95),(.05,.95),(.95,.05))]; k.ink(None)
            k.disc(m,7.75,.34,.02,'black',10); k.ink(WW); k.arch(m,7.75,.34,.46,0,.09,'trim',10,0,360); k.ink(None)
    k.home(); k.roof([(-21.15,4.62),(-19.0,7.35),(-15.7,8.75),(-12.4,7.35),(-10.25,4.62)],7,14.35,'shingle','batten',None,RR,.5,.13,'trim',4.8)
    c=(-15.7,0,10.7); k.ink(WW); g.box((c[0]-.75,8.35,c[2]-.75),(c[0]+.75,9.9,c[2]+.75),'clap','B'); k.ink('7c2a20')
    for sd in'NSEW': k.front((c[0]-.75,c[0]+.75,c[2]-.75,c[2]+.75),sd); k.ink('5a241c'); [g.box((.25,9.0+i*.15,0),(1.25,9.08+i*.15,.06),'trim','N') for i in range(5)]
    k.home(); g.lathe(c,[(1.25,9.88),(.55,10.4),(.05,11.1)],'shingle',4,caps=(1,1),cap='dark') ; g.bar((c[0],11,c[2]),(c[0],12.1,c[2]),.025,'iron'); g.bar((c[0]-.6,11.75,c[2]),(c[0]+.6,11.75,c[2]),.02,'iron'); g.bar((c[0],11.5,c[2]-.4),(c[0],11.5,c[2]+.4),.015,'iron')
    # le coq : morceaux convexes, vus des deux cotes
    for P,m in(([(-.32,12.0),(-.12,11.82),(.16,11.82),(.30,12.0),(.10,12.14),(-.2,12.14)],'gold'),([(.08,12.10),(.30,11.98),(.36,12.34),(.22,12.38)],'gold'),([(.36,12.24),(.50,12.24),(.36,12.32)],'rust'),([(.20,12.37),(.36,12.34),(.38,12.46),(.28,12.42),(.20,12.48)],'red'),([(-.32,12.0),(-.2,12.14),(-.42,12.44),(-.60,12.36)],'gold'),([(-.32,12.0),(-.60,12.36),(-.66,12.14)],'rust')):
        Q=[(c[0]+x,y) for x,y in P]; k.flat(Q,c[2]+.02,m); k.flat(Q,c[2]-.02,m,True)
    k.ceiling(-20.25,-11.15,7.35,14,4.4,'dirtwood','dark',1.6,'z',(.11,.22)); 
    for x in(-18.2,-13.2): g.box((x-.11,0,10.55),(x+.11,4.2,10.77),'dark','TB',rot=True) if 0 else None
    # =============== FORGE : rondins, tole rouillee en appentis, grosse cheminee de brique
    b=(4.2,11.4,7,12.95)
    for sd in'SEW':
        L,u=k.front(b,sd); h=[DOOR(u,8.6,10.8)] if sd=='S' else [PANE(u,9,11)] if sd=='W' else []
        a,c=(0,L) if sd=='S' else (u(7.6),L) if sd=='W' else (0,u(7.6)); k.wall(a,c,0,3.6,h,[(3.6,'log',None)],[(3.2,'dirtwood',None)],inset=(THICK,THICK) if sd=='S' else ((0,THICK) if sd=='W' else (THICK,0)),yin=3.2); [k.casing((q[0],q[1],0 if q[2] is None else q[2],q[3]),'dirtwood',None,.18,.07,'flat',q[2] is not None) for q in h]
        # bouts de rondins croises aux angles
        for x in((.12,L-.12) if sd=='S' else ((L-.12,) if sd=='W' else (.12,))): [g.lathe((x,y,-.02),[(.10,0),(.10,.22)],'log',6,'z',caps=(0,1),cap='wood') for y in(.25+i*.5 for i in range(7))]
        if sd!='S': e=u(7.6); s_=1 if sd=='W' else -1; k.front((4.2,11.4,7.6,12.95),'N'); 
    for x0,x1 in((4.2,4.55),(11.05,11.4)): k.home(); g.box((x0,0,7.58),(x1,3.6,7.6),'dirtwood','SEWTB',rot=True)
    k.home(); k.slab((4.0,3.62,13.35),(11.6,3.62,13.35),(11.6,4.85,6.55),(4.0,4.85,6.55),'tin',.07)
    for sd in'EW': L,u=k.front(b,sd); Y=lambda z:3.62+(13.35-z)/6.8*1.23; q=[(u(7),3.2),(u(12.95),3.2),(u(12.95),Y(12.95)),(u(7),Y(7))]; q=q if sd=='W' else [q[1],q[0],q[3],q[2]]; k.flat(q,0,'dirtwood',rot=True)
    L,u=k.front(b,'N'); k.rect(0,L,3.2,4.72,0,'dirtwood',rot=True); g.box((-.05,3.12,-.2),(L+.05,3.36,.08),'dark'); k.sign('forge',2.0,5.2,3.44,4.34,.02,'iron')
    for x in(.2,3.6,7.0): g.box((x-.12,0,-.24),(x+.12,3.14,0),'dark','B',rot=True); g.box((x-.17,0,-.29),(x+.17,.28,.05),'field','B'); [g.bar((x,2.45,-.12),(x+sg*.65,3.12,-.12),.06,'dark') for sg in(1,-1) if 0<x+sg*.65<L]
    k.home(); k.ceiling(4.55,11.05,7.2,12.6,3.2,'dirtwood','dark',1.5,'z',(.09,.16)); k.chimney(6,11.9,3.4,6.6,.52); 
    [g.bar((5.6+i*.9,3.05,7.35),(5.6+i*.9,2.55,7.35),.012,'iron') for i in range(3)]; [g.lathe((5.6+i*.9,2.45,7.35),[(.0,-.02),(.12,-.02),(.12,.02)],'rust',7,'z') for i in range(3)]
    # =============== HOTEL : maison victorienne, tourelle, combles a la Mansart
    b=(14.6,22.8,6.6,13.6); M,N,O='a486c0','fdf0dc','6f4f8a'; holes={'N':lambda u:[PANE(u,15.6,17.2),DOOR(u,17.8,20),PANE(u,20.6,22)],'S':lambda u:[],'W':lambda u:[DOOR(u,10.2,12.4)]+glazed(u,'hotelLow'),'E':lambda u:[DOOR(u,9.6,11.8)]+glazed(u,'hotelLow')}; up={'N':lambda u:[PANE2(u,15.3,16.5),DOOR2(u,17.1,18.9),PANE2(u,19.8,21)],'S':lambda u:[DOOR2(u,15.2,17)]+glazed(u,'hotelBack'),'E':lambda u:glazed(u,'hotelSides'),'W':lambda u:glazed(u,'hotelSides')}
    for sd in'NSEW':
        L,u=k.front(b,sd); h=holes[sd](u); k.wall(0,L,.2,3.6,h,[(1.0,'batten',O),(3.6,'clap',M)],[(1.12,'white',None),(3.6,'paperp',None)]); upstairs(k,L,up.get(sd,lambda u:[])(u),[(3.95,'clap',M),(7.6,'scales','bda4d2')],[(4.75,'white',None),(6.9,'paperg','e6f2e0')],7.6,6.9,N,'peak'); [k.casing(q,'trim',N,head='peak' if q[2] is None else 'hood') for q in h]; k.corner(L,.2,7.6,'trim',N); k.cornice(0,L,3.62,'trim',N,.7,0,ends=1) if sd in'EW' else None; k.cornice(0,L,7.3,'trim',N,1.05,.8,'e0a83e',1)
        [k.drapes(q) for q in up[sd](u) if q[2] is not None]; low=glazed(u,'hotelLow') if sd in'EW' else []; [k.drapes(q) for q in low]
        if sd!='N': [k.shutters(q,O) for q in up[sd](u)+low if q[2] is not None]
    # combles : quatre pans raides, terrasse, lucarnes, faitage
    k.home(); lo=(14.35,23.05,6.35,13.85); hi=(15.4,22.0,7.4,12.8); y0,y1=7.62,9.5; pl=lambda q,y:[(q[0],y,q[3]),(q[1],y,q[3]),(q[1],y,q[2]),(q[0],y,q[2])]; a,c=pl(lo,y0),pl(hi,y1); k.ink('b9a8d8')
    for i in range(4): j=(i+1)%4; k.ramp(a[i],a[j],c[j],c[i],'slate')
    k.ink(None); k.floor(hi[0],hi[1],hi[2],hi[3],y1,'tin'); k.floor(lo[0],lo[1],lo[2],lo[3],y0,'dirtwood',True)
    for sd in'NSEW': L,u=k.front(hi,sd); k.ink(N); g.box((-.08,y1-.05,-.1),(L+.08,y1+.12,.1),'trim'); k.ink(None); n=int(L/.4); [g.bar((i*L/n,y1+.1,0),(i*L/n,y1+.5,0),.018,'iron',3) for i in range(n+1)]; g.bar((0,y1+.38,0),(L,y1+.38,0),.018,'iron',3)
    for sd,xs in(('N',(3.1,5.6)),('S',(2.2,6.0)),('W',(3.5,)),('E',(3.5,))):
        L,u=k.front((14.6,22.8,6.6,13.6),sd)
        for x in xs:
            k.ink(M); g.box((x-.6,7.7,-1.0),(x+.6,8.95,-.02),'clap','NB'); k.ink(None); k.window(x-.36,7.95,.72,.85,'flat','lit' if sd=='N' else 'glass','trim',N,(2,2)); k.ink('b9a8d8'); k.slab((x-.78,8.82,.18),(x-.78,8.82,-1.1),(x,9.5,-1.1),(x,9.5,.18),'slate',.07,'trim'); k.slab((x+.78,8.82,-1.1),(x+.78,8.82,.18),(x,9.5,.18),(x,9.5,-1.1),'slate',.07,'trim'); k.ink(N); k.flat([(x-.66,8.9),(x+.66,8.9),(x,9.5)],.0,'trim'); k.ink(None)
    k.home(); k.chimney(16.3,12.2,8.6,11.0,.34); k.ceiling(14.95,22.45,6.95,11.75,3.39,'white','dark',1.7,'z',(.08,.15)); k.floor(14.95,17.6,11.75,13.25,3.39,'white',True); k.floor(21,22.45,11.75,13.25,3.39,'white',True); k.ceiling(14.95,22.45,6.95,13.25,6.9,'white','white',1.5,'z',(.06,.10))
    # la tourelle, au-dessus de la veranda
    c=(22.5,0,6.55); r=1.22; n=10; F=2*r*math.tan(pi/n)
    inside=lambda t:c[2]+r*math.cos(t)>6.7 and c[0]+r*math.sin(t)<22.8   # les pans qui tomberaient dans les pieces
    k.ink(M)
    for i in range(n):
        if inside(2*pi*i/n): continue
        q=lambda R,y,j:(c[0]+R*math.sin(2*pi*(i+j)/n),y,c[2]+R*math.cos(2*pi*(i+j)/n))
        for (a,ya),(d,yd) in(((.25,2.75),(.95,3.15)),((.95,3.15),(r*1.03,3.4))): g.quad(q(a,ya,-.5),q(a,ya,.5),q(d,yd,.5),q(d,yd,-.5),'clap')
    k.ink(None)
    for i in range(n):
        if inside(2*pi*i/n): continue
        g.T=Matrix.Translation(c)@Matrix.Rotation(2*pi*i/n,4,'Y')@Matrix.Translation((-F/2,0,r*math.cos(pi/n)*1.03)); w=F*1.0
        k.ink('8a68a8').rect(0,w,3.4,4.3,0,'batten'); k.ink('bda4d2').rect(0,w,4.3,8.6,0,'scales'); k.window(w/2-.24,4.75,.48,1.35,'arch','lit' if i%2 else 'glass','trim',N,(1,2)); k.window(w/2-.22,7.0,.44,.9,'flat','glass','trim',N,(1,2)); k.ink(N); g.box((-.03,4.24,-.02),(w+.03,4.4,.10),'trim'); g.box((-.03,6.6,-.02),(w+.03,6.76,.10),'trim'); g.box((-.05,8.35,-.02),(w+.05,8.6,.16),'trim'); g.box((-.05,3.4,-.02),(.05,8.6,.06),'trim',rot=True); k.ink(None)
    k.home(); k.ink('b9a8d8'); g.lathe(c,[(1.62,8.58),(1.15,9.3),(.62,10.7),(.05,12.4)],'slate',n,caps=(1,1),cap='dirtwood'); k.ink(None); g.lathe(c,[(.05,12.3),(.13,12.45),(.05,12.6),(.10,12.75),(.01,13.2)],'gold',6)
    # veranda : dentelle de bois
    L,u=k.front((14.6,22.8,4.8,6.6),'N'); X=(.2,2.5,5.0,6.9,8.0)
    for x in X: k.column(x,-.14,.2,3.4,'trim',N,.07); k.spandrel(x,3.32,-.14,'trim',N,.5)
    k.ink(N); g.box((0,3.3,-.2),(L,3.5,-.06),'trim'); g.box((-.05,3.46,-.1),(L+.05,3.79,.06),'trim'); k.ink(None)
    for a,d in zip(X,X[1:]):
        nb=max(2,round((d-a)/.2)); k.ink(N); [g.bar((a+(d-a)*i/nb,3.06,-.13),(a+(d-a)*i/nb,3.3,-.13),.014,'trim',3) for i in range(1,nb)]; g.bar((a,3.06,-.13),(d,3.06,-.13),.022,'trim'); k.ink(None)
        if not(X[1]<=a<X[3]): k.rail(a+.08,d-.08,.2,-.14,'trim',N,.78,.2)
    k.sign('hotel',2.2,6.9,2.80,3.65,.05,'gold')
    k.home(); [k.railing((a,4.85),(c,4.85),UP,'trim',N) for a,c in((14.65,16.9),(16.9,19.1),(19.1,21.3))]; k.railing((14.65,4.85),(14.65,6.6),UP,'trim',N); k.railing((21.35,4.85),(21.35,5.5),UP,'trim',N)
    # escalier du fond, canape
    k.steps(16.2,21,11.75,13.25,.2,UP,'wood','batten',14,(11.8,),N); k.railing((17.55,11.7),(21,11.7),UP,'trim',N); k.railing((17.55,11.7),(17.55,13.22),UP,'trim',N)
    put(g,'canape',21.35,.2,7.4)
    # l'etage : deux chambres et le palier
    k.block((19.1,19.45,6.95,9.4),[(4.75,'white',None),(6.9,'paperg','e6f2e0')],UP); k.ink(N); g.box((19.05,UP,9.36),(19.5,6.9,9.46),'trim','BT',rot=True); k.ink(None)
    k.bed(14.97,16,7.9,9.9,UP,'purple',-1); k.bed(21.4,22.43,7.6,9.6,UP,'blue',-1); k.floor(16.4,18.6,7.6,9.5,UP+.01,'paperp'); k.floor(19.8,21.2,7.7,9.3,UP+.01,'paperp')
    put(g,'armoire',15.23,UP,10.85)
    g.bar((17.6,6.9,8.6),(17.6,6.35,8.6),.012,'gold'); g.lathe((17.6,6.08,8.6),[(.05,0),(.20,.08),(.10,.27)],'fire',8,cap='gold'); g.bar((20.6,6.9,8.6),(20.6,6.35,8.6),.012,'gold'); g.lathe((20.6,6.08,8.6),[(.05,0),(.20,.08),(.10,.27)],'fire',8,cap='gold')
    k.home()
    # escalier de la ruelle
    k.steps(22,17.2,13.62,15.1,0,UP,'wood','batten',15,(15.05,),N); g.box((15,3.4,13.6),(17.2,UP,15.1),'wood'); k.ink(N); g.box((14.96,3.36,15.08),(17.24,3.6,15.16),'trim'); [g.box((x-.07,0,14.96),(x+.07,3.4,15.1),'trim','BT',rot=True) for x in(15.08,17.1)]; k.ink(None); [k.spandrel(x,3.36,15.03,'trim',N,.5) for x in(16.1,)] if 0 else None
    k.railing((15.05,15.05),(17.2,15.05),UP,'trim',N); k.railing((15.05,13.64),(15.05,15.05),UP,'trim',N)
