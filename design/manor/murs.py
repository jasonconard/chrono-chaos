"""Les murs de la villa : ou l'on est, de quoi est fait chaque carreau, et ce qui habille les ouvertures, les plafonds et la facade."""
from outils import *
from outils import bx as b
import skin
U,L,T=3.8,-3.4,7.6
# nom : x0, x1, z0, z1, etage, papier, soubassement, sol, plafond
ROOMS=dict(
 hall=(-7.2,7.2,-13.2,3.8,'g+','damask','panel','checker','coffer'),fusil=(-7.2,7.2,-18.6,-13.2,'g','greenp','panel','plankd','grate'),nord=(-15.8,15.8,-21.8,-18.6,'g','mustard','panel2','runner','ceil'),
 manger=(-25.8,-7.2,-7.6,3.8,'g','damask','panel','parquet','coffer'),biblio=(7.2,23.2,-7.6,3.8,'g','greenp','panel','parquet','coffer'),derriere=(23.2,25.8,-7.6,3.8,'g','dungeon','dungeon','stonef','beam'),
 couO=(-25.8,-7.2,-10.8,-7.6,'g','stripes','panel','carpetr','ceil'),couE=(7.2,25.8,-10.8,-7.6,'g','stripes','panel','carpetr','ceil'),
 cuisine=(-25.8,-15.8,-21.8,-10.8,'g','tileav','tileav','checkr','ceil'),musique=(-15.8,-7.2,-18.6,-10.8,'g','lilac','panel2','parquet','coffer'),trophees=(7.2,15.8,-18.6,-10.8,'g','tartan','panel','plankd','coffer'),bureau=(15.8,25.8,-21.8,-10.8,'g','greenp','panel','carpetg','coffer'),
 bleue=(-25.8,-16.4,-9.6,3.8,'h','batsb','panel2','carpetb','ceil'),rouge=(-16.4,-7.2,-9.6,3.8,'h','roses','panel','carpetr','ceil'),verte=(7.2,16.4,-9.6,3.8,'h','leafy','panel2','carpetg','ceil'),maitre=(16.4,25.8,-9.6,3.8,'h','stripes','panel','parquet','coffer'),
 couOh=(-25.8,-7.2,-12.8,-9.6,'h','mustard','panel2','runner','ceil'),couEh=(7.2,25.8,-12.8,-9.6,'h','mustard','panel2','runner','ceil'),
 enfant=(-25.8,-18.8,-21.8,-12.8,'h','kids','panel2','rug3','ceil'),bains=(-16,-7.2,-21.8,-12.8,'h','tilew','tileav','tileav','ceil'),lingerie=(7.2,16,-21.8,-12.8,'h','circles','tilew','checker','ceil'),obs=(18.8,25.8,-21.8,-12.8,'h','stars','panel2','carpetb','stars'),
 servO=(-18.8,-16,-21.8,-12.6,'h','plaster','panel2','plankd','ceil'),servE=(16,18.8,-21.8,-12.6,'h','plaster','panel2','plankd','ceil'),
 horloges=(-7.2,7.2,-21.8,-13.2,'h','stripes','panel','parquet','coffer'),
 cave=(-25.8,-13.9,-19.8,-7.2,'s','dungeon','dungeon','stonef','dungeon'),tunnel=(-13.9,5.5,-11.8,-8.8,'s','dungeon','dungeon','grate','dungeon'),cuves=(5.5,15.6,-17.2,-4.6,'s','labw','labw','labf','concr'),labo=(15.6,25.8,-17.2,-4.6,'s','labw','labw','labf','concr'),montee=(23.2,25.8,-4.8,1.6,'s','dungeon','dungeon','stonef','dungeon'),galerie=(19,22,-4.8,19.8,'s','stonef','stonef','grate','dungeon'),
 serre=(-28.25,-17.15,9.55,20.45,'c','glassg','brickd','cobble','glassg'),crypte=(19,26.2,12.8,23.2,'c','stonef','stonef','stonef','limed'))
SPAN=dict(g=(-.05,3.6),h=(3.6,7.4),s=(-3.6,-.05),c=(-.05,3.1)); SPAN['g+']=(-.05,7.4)
def room(x,y,z):
    for n,(x0,x1,z0,z1,e,*_) in ROOMS.items():
        lo,hi=SPAN[e]
        if x0<x<x1 and z0<z<z1 and (lo<y<hi or n in('cave','montee','galerie') and lo<y<.0): return n
    if y<-.05: return 'cave' if x<-14 else 'galerie' if z>-4.8 and x<22 else 'montee'
    return 'out'
WORN=[]   # (ce qui est use au sol : voir pieces.py)
def matter(p,axis,sign,look):
    a=list(p); a[axis]+=sign*.12; x,y,z=a; r=room(x,y,z)
    if r=='out':
        if axis==1:
            if sign<0: return 'plankd'
            if y>7: return 'slate'
            if y>3: return 'limed' if y>3.7 else 'slateg'
            return ground(p[0],p[2])
        if y<0: return 'dungeon'
        if -28.6<p[0]<-16.8 and 9<p[2]<21: return 'brickd' if y<1 else 'glassg'
        if 18.6<p[0]<26.6 and 12<p[2]<23.6: return 'limed'
        cx=abs(p[0]); front=axis==2
        if y<1: return 'limed'
        if cx<7 and front and sign>0: return 'lime'
        if front and sign>0 and 16<cx<26 and 3.6<y<4: return 'lime'
        return 'brickd' if (z<-20 or cx>26 and z<-8) and y<4 else 'brick'
    R=ROOMS[r]
    if axis==1: return (R[7] if r!='hall' or y<3 else 'carpetr') if sign>0 else R[8] if not(r=='hall' and y<3.6) else 'coffer'
    if r in('serre',): return 'brickd' if y<1 else 'glassg'
    if r=='hall' and y>3.6: return 'panel' if y<5 else 'damask'
    base=3.8 if R[4]=='h' else -3.4 if R[4]=='s' else 0
    if look=='plank' and r=='hall': return 'panel'
    return R[6] if y<base+1.2 and y<(5 if base>3 else 1 if base==0 else -2) else R[5]
def ground(x,z):
    """la cour : une allee de gravier du portail a la porte, l'herbe ailleurs"""
    d=math.hypot(x,z-14)
    if abs(x)<2 and z>4 or 4<z<7 and abs(x)<26 or 3.4<d<5.6 or z>20 and -12<x<3 and z<22 or abs(z-14.8)<1 and -17<x<-4: return 'gravel'
    if z<-22 and abs(z+24)<1 : return 'cobble'
    if x>12.5 and x<18.6 and z>11: return 'mud' if (int(x*3)+int(z*2))%5==0 else 'grass'
    return 'grass'
# ---- les ouvertures : axe de la normale, plan des deux faces, bords, bas, haut
def both(*q): out=[]; [out.extend([(ax,(a,c),u0,u1,y0,y1,s),((ax,(-c,-a),u0,u1,y0,y1,s) if ax=='x' else (ax,(a,c),-u1,-u0,y0,y1,s))]) for ax,(a,c),u0,u1,y0,y1,s in q]; return out
DOORS=both(('x',(7,7.4),-10.4,-8,0,2.6,'woodd'),('x',(7,7.4),1.3,3.3,0,2.6,'woodd'),('x',(15.6,16),-21.6,-20,0,2.6,'woodd'),('x',(25.6,26),-10.4,-8,0,2.6,'woodd'),('z',(-18.8,-18.4),11.8,14,0,2.6,'woodd'),('z',(-11,-10.6),19.8,22,0,2.6,'woodd'),('z',(-11,-10.6),10.4,12.6,0,2.6,'woodd'),('z',(-7.8,-7.4),19.6,22,0,2.6,'woodd'),('z',(3.6,4),15.6,18,0,2.6,'woodd'),
 ('x',(7,7.4),-17.6,-15.4,U,6.2,'wood'),('x',(7,7.4),-12.4,-10,U,6.2,'wood'),('z',(-13,-12.6),10.8,13,U,6.2,'wood'),('z',(-13,-12.6),21.2,23.4,U,6.2,'wood'),('z',(-9.8,-9.4),10.8,13,U,6.2,'wood'),('z',(-9.8,-9.4),19.8,22,U,6.2,'wood'),('x',(16.2,16.6),-3,-.8,U,6.2,'wood'),('z',(3.6,4),10.8,13,U,6.2,'lime'))
DOORS+=[('z',(3.6,4),-1.6,1.6,0,3,'lime'),('z',(-13.4,-13),-1.2,1.2,U,6.2,'wood'),('z',(-22,-21.6),9,11.2,0,2.6,'woodd'),('x',(15.4,15.8),-16,-13.8,L,-.8,'chrome'),('x',(15.4,15.8),-9,-6.6,L,-.8,'chrome')]
CASE=[('z',(-13.4,-13),-1.2,1.2,0,2.6,'woodd'),('z',(-18.8,-18.4),-1.2,1.2,0,2.6,'woodd')]   # (celles du piege : le jeu y pose ses grilles)
PANES=[(-22,-21.6,x,x+1.8,1,2.8) for x in(-13,-9,-5,4)]+[(3.6,4,x-1.2,x+1.2,1,2.8) for x in(-22.2,-11.2,11.2,21.6)]
FAKE_S=[(x,U+.95,'z',4,1) for x in(-24,-19.6,19.6,24,-5.2,-2.6,2.6,5.2)]; FAKE_N=[(x,U+.95,'z',-22,-1) for x in(-23.8,-20.8,-13.6,-9.4,-3.6,3.6,9.4,13.6,20.8,23.8)]; FAKE_W=[(z,U+.95,'x',26,s) for z in(-19.4,-15.4,-6.4,-1.0) for s in(-1,1)]
def casing(g,ax,faces,u0,u1,y0,y1,m,w=.13,out=.035,sides=(0,1),deep=True):
    """le chambranle : il encadre l'ouverture sans rien y laisser"""
    for i in sides:
        c=faces[i]; s=-1 if i==0 else 1; q=(c-out,c) if s<0 else (c,c+out)
        for a,e,f,h in((u0-w,u0,y0,y1),(u1,u1+w,y0,y1),(u0-w-.03,u1+w+.03,y1,y1+w+.02)):
            (b(g,*q,f,h,a,e,m,'WE'[0 if s>0 else 1]+'B') if ax=='x' else b(g,a,e,f,h,*q,m,'NS'[0 if s>0 else 1]+'B'))
        q2=(c-out*1.7,c) if s<0 else (c,c+out*1.7); (b(g,*q2,y1+w+.02,y1+w+.07,u0-w-.07,u1+w+.07,m) if ax=='x' else b(g,u0-w-.07,u1+w+.07,y1+w+.02,y1+w+.07,*q2,m))
def sill(g,z0,z1,x0,x1,y0,y1,inner):
    """une vraie fenetre : son entourage dehors et dedans, sans rien devant la vitre"""
    casing(g,'z',(z0,z1),x0,x1,y0,y1,'lime' ,.14,.04,(0,) if inner>0 else (1,)); casing(g,'z',(z0,z1),x0,x1,y0,y1,'woodd',.12,.03,(1,) if inner>0 else (0,)); zz=z0 if inner>0 else z1; s=-1 if inner>0 else 1; b(g,x0-.2,x1+.2,y0-.12,y0-.0,*sorted((zz,zz+s*.13)),'lime')
def false_window(g,u,y,ax,c,s,k=0,inside=None):
    """une fenetre qui ne s'ouvre plus : dehors, une vitre a petits plombs sous une ogive"""
    t={('z',1):0,('z',-1):180,('x',1):90,('x',-1):-90}[ax,s]; x,z=(u,s*abs(c) if ax=='z' else u) if ax=='z' else (s*c,u)
    if ax=='z': z=c
    with g.move(x,y,z,t):
        n='win%d'%(k%4+1); 
        with g.on(glow=dict(win1=(1.1,.85,.5),win2=(1.1,.75,.4),win3=(.05,.07,.12),win4=(.35,.75,.25))[n]): g.sign((-.5,0,.012),(.5,0,.012),(.5,1.84,.012),(-.5,1.84,.012),n)
        arch(g,-.5,.5,-.02,1.90,.09,'lime',.13,5,True); b(g,-.72,.72,-.16,-.02,0,.17,'lime'); [b(g,s2*.55-.07,s2*.55+.07,-.32,-.16,0,.11,'limed') for s2 in(-1,1)]
def dead_window(g,x,y,z,turn,m,w=1.1,h=1.75,k=0):
    """la meme, vue de la chambre : la nuit derriere les carreaux, et des rideaux qui bougent quand meme"""
    with g.move(x,y,z,turn):
        with g.on(glow=(.02,.03,.055)): g.quad((-w/2,0,.015),(w/2,0,.015),(w/2,h,.015),(-w/2,h,.015),'glassw')
        b(g,-w/2-.10,-w/2,-.02,h+.08,0,.06,'woodd','N'); b(g,w/2,w/2+.10,-.02,h+.08,0,.06,'woodd','N'); b(g,-w/2,w/2,h,h+.08,0,.06,'woodd','N'); b(g,-w/2-.16,w/2+.16,-.08,-.0,0,.12,'woodd','N'); [b(g,q-.02,q+.02,0,h,.015,.05,'woodd','NTB') for q in(-w/6,w/6)]; [b(g,-w/2,w/2,q-.02,q+.02,.015,.05,'woodd','N') for q in(h*.33,h*.66)]
        g.bar((-w/2-.35,h+.20,.13),(w/2+.35,h+.20,.13),.02,'brass',5); [g.ball((s*(w/2+.36),h+.20,.13),.04,'brass',6,4) for s in(-1,1)]; [curtain(g,s*(w/2+.33),-.75,h+.19,.12,w*.50,m,-s,.10,4,.10) for s in(-1,1)]
def cornice(g,n,m='woodd'):
    """la corniche et la plinthe d'une piece, coupees aux portes"""
    x0,x1,z0,z1,e=ROOMS[n][:5]; top={'g':3.4,'h':7.2,'g+':7.2}[e]; k=.2; x0,x1,z0,z1=x0+k,x1-k,z0+k,z1-k
    if n=='nord': x0,x1=-15.6,15.6
    for q in((x0,x1,z0,z0+.09),(x0,x1,z1-.09,z1),(x0,x0+.09,z0+.09,z1-.09),(x1-.09,x1,z0+.09,z1-.09)): b(g,*q[:2],top-.13,top,*q[2:],m,'T')
# ---- le toit
def roof(g):
    """des combles a la Mansart, deux tours, un pignon gothique ; tout au-dessus de 7,6 m : on n'y monte pas"""
    b(g,-26.5,26.5,7.25,7.62,-22.5,4.5,'lime','') ; k=26
    for x in range(-25,26,2): [b(g,x-.10,x+.10,7.02,7.25,z,z+.42,'limed','T') for z in(4.0,-22.42)]
    for z in range(-20,4,2): [b(g,*x,7.02,7.25,z-.10,z+.10,'limed','T') for x in((26,26.42),(-26.42,-26))]
    def hip(x0,x1,z0,z1,y,h,e,m='slate',flat='slateg',crest=True):
        a=[(x0,y,z1),(x1,y,z1),(x1,y,z0),(x0,y,z0)]; c=[(x0+e,y+h,z1-e),(x1-e,y+h,z1-e),(x1-e,y+h,z0+e),(x0+e,y+h,z0+e)]; [g.quad(a[i],a[(i+1)%4],c[(i+1)%4],c[i],m) for i in range(4)]; g.quad(*c,flat); 
        for i in range(4): p,q=V(c[i]),V(c[(i+1)%4]); n=max(1,int((q-p).length/.8)); g.bar(p+V((0,.12,0)),q+V((0,.12,0)),.03,'iron',4); crest and [g.spike(p.lerp(q,(j+.5)/n),p.lerp(q,(j+.5)/n)+V((0,.42,0)),.035,'iron',4) for j in range(n)]
    hip(-25.9,-7,-21.9,3.9,7.62,3.0,1.7); hip(7,25.9,-21.9,3.9,7.62,3.0,1.7); hip(-7,7,-21.9,2.2,7.62,2.4,1.5,crest=False)
    # le pignon du hall
    g.fan([(-7.3,7.62,4.28),(7.3,7.62,4.28),(0,13.6,4.28)],'lime',m=9) if 0 else [g.quad((-7.3+7.3*i/8,7.62+5.98*i/8,4.28),(7.3-7.3*i/8,7.62+5.98*i/8,4.28),(7.3-7.3*(i+1)/8,7.62+5.98*(i+1)/8,4.28),(-7.3+7.3*(i+1)/8,7.62+5.98*(i+1)/8,4.28),'lime') for i in range(8)]
    for s in(-1,1): P=[(s*7.75,7.45,4.55),(0,13.9,4.55),(0,13.9,-6),(s*7.75,7.45,-6)]; g.slab([V(p) for p in P][::-s],.22,'slate'); [g.spike((s*(7.3-7.3*t),7.95+5.98*t,4.5),(s*(7.3-7.3*t),8.45+5.98*t,4.5),.10,'lime',4) for t in(.12,.3,.48,.66,.84)]
    g.lathe((0,13.8,4.4),[(.16,0),(.10,.3),(.2,.45),(.04,.7),(.02,2.2)],'iron',6); b(g,-.5,.5,15.1,15.18,4.36,4.44,'iron'); g.slab([(-.1,15.3,4.4),(-.85,15.55,4.4),(-.1,15.75,4.4)],.03,'iron')   # la girouette
    with g.on(glow=(.9,.62,.55)): g.sign((-1.65,8.35,4.31),(1.65,8.35,4.31),(1.65,11.65,4.31),(-1.65,11.65,4.31),'rosace')
    g.lathe((0,10,4.30),[(1.62,0),(1.62,.16),(1.86,.16),(1.90,0)],'lime',20,'z',caps=(0,0))
    # les deux tours des ailes, plantees sur le toit
    for s,m in((-1,'slate'),(1,'copper')):
        c=(s*21.6,7.6,.6); g.lathe(c,[(2.3,0),(2.3,3.6)],'brick',8,caps=(0,0)); g.lathe((c[0],11.1,c[2]),[(2.3,0),(2.75,.25),(2.75,.45),(2.3,.45)],'lime',8,caps=(0,0)); g.lathe((c[0],11.5,c[2]),[(2.85,0),(1.6,2.1),(.75,4.2),(.05,6.4)],m,8,caps=(1,0)); g.lathe((c[0],17.8,c[2]),[(.12,0),(.02,1.3)],'iron',5); g.ball((c[0],18.1,c[2]),.16,'brass',7,5)
        for i,(a) in enumerate((22.5,67.5,-22.5,112.5,-67.5)):
            t=math.radians(a); r=2.3*cos(pi/8)+.01
            with g.move(c[0]+r*sin(t),8.75,c[2]+r*cos(t),a): 
                with g.on(glow=(1.1,.8,.45) if (i+s)%3 else (.35,.75,.25)): g.sign((-.42,0,.0),(.42,0,.0),(.42,1.54,.0),(-.42,1.54,.0),'win1' if (i+s)%3 else 'win4')
                arch(g,-.42,.42,0,1.6,.08,'lime',.10,4)
    # les lucarnes, des bouches qui baillent
    for x in(-13.2,-10.0,10.0,13.2,16.6,-16.6):
        z=3.35; b(g,x-.62,x+.62,7.75,9.2,z-1.4,z,'slate','SB'); 
        with g.on(glow=(1.1,.8,.45) if int(abs(x))%3 else (.05,.07,.12)): g.sign((x-.42,7.95,z-.02),(x+.42,7.95,z-.02),(x+.42,9.3,z-.02),(x-.42,9.3,z-.02),'win1' if int(abs(x))%3 else 'win3')
        arch(g,x-.42,x+.42,7.9,9.3,z+.05,'lime',.12,4); [g.slab([V((x+s*.85,9.05,z+.2)),V((x,10.0,z+.2)),V((x,10.0,z-1.6)),V((x+s*.85,9.05,z-1.6))][::-s],.10,'slate') for s in(-1,1)]; g.fan([(x-.75,9.05,z+.0),(x+.75,9.05,z+.0),(x,9.9,z+.0)],'lime')
    for x,z,h in((-23.6,-8,13.4),(-7.2,-16,12.6),(7.4,-3,12.8),(23.4,-15,13.0),(-12,-19.6,12.2)): 
        b(g,x-.55,x+.55,7.7,h,z-.8,z+.8,'brickd','B'); b(g,x-.68,x+.68,h-.35,h-.1,z-.93,z+.93,'lime'); [g.lathe((x,h-.1,z+q),[(.20,0),(.16,.45),(.22,.55)],'terra',8,caps=(0,1),cap='black') for q in(-.45,.0,.45)]
    # une antenne de television, tordue : on est en 1960
    g.bar((9.6,10.6,-6),(9.75,14.2,-6),.035,'chrome',5); [g.bar((9.72-w,13+i*.3,-6),(9.72+w,13.1+i*.3,-6),.018,'chrome',3) for i,w in enumerate((.9,.75,.6,.45))]
@piece('gargouille','Gargouille','manoir')
def gargoyle(g,n=0):
    """elle sort du mur vers le sud, et tire la langue"""
    m='limed'; g.chain([(0,0,-.05),(0,.05,.35),(0,.20,.75)],[.26,.22,.17],m,7); g.ball((0,.34,.92),.21,m,8,6); g.chain([(0,.28,1.02),(0,.24,1.22)],[.12,.09],m,6); [g.spike((s*.12,.48,.88),(s*.30,.82,.78),.07,m,4) for s in(-1,1)]; [g.fan(p,m) for s in(-1,1) for p in([(s*.15,.15,.3),(s*.85,.75,.0),(s*.62,.12,.1)],[(s*.62,.12,.1),(s*.85,.75,.0),(s*.15,.15,.3)])]; [g.chain([(s*.16,.02,.6),(s*.2,-.18,.78),(s*.2,-.16,.92)],.06,m,5) for s in(-1,1)]
    with g.on(kind='thin'): g.chain([(0,.20,1.2),(0,.10,1.32),(0,-.06,1.34)],[.05,.05,.03],'moss' if n%2 else 'velr',5)
    with g.on(fire=.8): [g.ball((s*.09,.40,1.09),.035,'lampo',5,3) for s in(-1,1)]
@piece('lierre','Lierre','manoir')
def ivy(g,w=2,h=3,n=0):
    """contre un mur (z = 0) : des feuilles, pas une bache"""
    q=random.Random(n+int(w*10)+int(h*7)); [g.chain([(x,0,.02),(x+.2*(q.random()-.5),h*.4,.03),(x+.6*(q.random()-.5),h*(.6+.35*q.random()),.02)],[.04,.03,.01],'bark',4) for x in [-w/2+w*(i+.5)/max(1,round(w)) for i in range(max(1,round(w)))]]
    for i in range(int(w*h*9)):
        y=h*q.random()**1.35; x=(q.random()-.5)*w*(1-.45*(y/h)**2); r=.10+.11*q.random(); a=q.random()*6; z=.03+.09*q.random(); P=[(x+r*cos(a+t),y+r*sin(a+t),z+.05*sin(t*2+a)) for t in(0,1.35,2.5,3.7,5.0)]; g.fan(P,('ivy','ivy','leaf')[int(q.random()*2.2)],m=20)
def balcony(g,s):
    """le balcon d'une aile : la dalle et le muret font les collisions, voici ce qu'on en voit"""
    x0,x1=(8,16) if s>0 else (-16,-8); b(g,x0-.06,x1+.06,3.5,3.812,4,6.46,'lime',''); [b(g,x-.14,x+.14,2.7,3.5,4,4.35,'limed') or g.quad((x-.14,2.72,4.35),(x+.14,2.72,4.35),(x+.14,3.5,6.0),(x-.14,3.5,6.0),'limed') or [g.fan([(x+q*.14,2.72,4.35),(x+q*.14,3.5,6.0),(x+q*.14,3.5,4.35)][::q],'limed') for q in(-1,1)] for x in(x0+.4,(x0+x1)/2,x1-.4)]
    b(g,x0-.03,x1+.03,4.53,4.65,6.08,6.42,'lime'); b(g,x0,x1,3.8,3.92,6.1,6.4,'lime'); n=22; [g.lathe((x0+(x1-x0)*(i+.5)/n,3.92,6.25),[(.06,0),(.10,.14),(.05,.36),(.07,.61)],'limed',6,caps=(0,0)) for i in range(n)]; [b(g,x-.16,x+.16,3.8,4.72,6.08,6.42,'lime') for x in(x0+.16,(x0+x1)/2,x1-.16)]
def front(g):
    """la facade sur la cour : la pierre gothique, et l'auvent de 1960 que l'oncle a fait ajouter"""
    for s in(-1,1): b(g,s*7-.35,s*7+.35,0,7.3,4,4.32,'lime','NB'); b(g,s*7-.45,s*7+.45,0,.9,4,4.42,'limed','NB'); g.lathe((s*7,7.3,4.2),[(.34,0),(.38,.2),(.05,2.0)],'lime',4) if 0 else g.spike((s*7,7.6,4.2),(s*7,9.6,4.2),.34,'lime',4)
    for s in(-1,1): [b(g,s*25.85-.3,s*25.85+.3,y,y+.42,3.95,4.10,'lime','N') for y in [i*.84+.1 for i in range(9)]]; [b(g,s*26.08-.09,s*26.08+.09,y,y+.42,3.4,4.0,'lime') for y in [i*.84+.1 for i in range(9)]]
    [b(g,x0,x1,3.36,3.52,4,4.09,'lime','N') for x0,x1 in((-25.5,-16.1),(16.1,25.5),(-6.6,-3.2),(3.2,6.6))]
    # l'auvent : une aile de beton orange et ses deux poteaux en V
    g.slab([(-3.1,3.42,4.05),(3.1,3.42,4.05),(3.5,3.74,6.6),(-3.5,3.74,6.6)][::-1],.0,'concr') if 0 else None; P=[(-3.1,3.52,4.02),(-3.5,3.80,6.5),(3.5,3.80,6.5),(3.1,3.52,4.02)]; g.slab([V(p) for p in P],.16,'panelo'); [g.bar((s*2.75,0,6.0),(s*2.75+q,3.62,6.0),.045,'chrome',6) for s in(-1,1) for q in(-.22,.22)]
    with g.on(glow=(1.8,.62,.45)): g.sign((-2.5,3.96,6.0),(2.5,3.96,6.0),(2.5,5.12,6.0),(-2.5,5.12,6.0),'neon')
    b(g,-2.56,2.56,3.90,5.18,5.92,5.985,'black',''); [g.bar((x,3.74,5.95),(x,3.95,5.95),.03,'iron') for x in(-2,2)]; lamp(g,0,4.4,6.9,1.3,PINK); lamp(g,0,3.2,5.2,1.0,WARM)
    with g.on(glow=(1.8,1.3,.8)): [g.ball((x,3.40,5.1),.13,'lamp',8,5) for x in(-1.6,0,1.6)]
    # les tours d'escalier carrees du hall, percees de vitraux
    for s in(-1,1):
        x=s*4.4
        with g.on(glow=(.75,.55,.45)): g.sign((x-.55,1.0,4.012),(x+.55,1.0,4.012),(x+.55,3.2,4.012),(x-.55,3.2,4.012),'stain1' if s<0 else 'stain2')
        arch(g,x-.55,x+.55,.96,3.26,4.10,'lime',.14,6); b(g,x-.78,x+.78,.82,.96,4,4.18,'lime')
    # des panneaux de couleur, sous les fenetres des ailes
    [b(g,x-1.2,x+1.2,.14,.86,4,4.06,m,'N') for x,m in((-22.2,'panelt'),(-11.2,'panelo'),(11.2,'panelo'),(21.6,'panelt'))]
    [put(g,'gargouille',x,7.0,4.1,0,n=i) for i,x in enumerate((-25.4,-16.2,-7.7,7.7,16.2,25.4))]; [put(g,'gargouille',x,7.0,-22.1,180,n=i) for i,x in enumerate((-25.4,-7,7,25.4))]
    b(g,-1.9,1.9,.0,.012,4.05,6.6,'marble','B')
