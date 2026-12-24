"""Les interieurs de Bourbon Alley. Appele par alley.py, dont il reprend les outils."""
from kit import made,facing
def build(E):
    G=globals(); G.update({n:v for n,v in E.items() if n!='build'}); bank(); hotel(); laundry(); garage(); funeral(); bar()
@made('comptoir','Comptoir','mobilier',True)
def counter(lo,hi,mat='panel',top='marble',h=.08): g.box(lo,(hi[0],hi[1]-h,hi[2]),mat,'BT'); g.box((lo[0]-.03,hi[1]-h,lo[2]-.03),(hi[0]+.03,hi[1],hi[2]+.03),top)
@made('pile','Pile de lingots ou de billets','banque')
def stack(x,y,z,n,mat,s=(.2,.05,.11)): [g.box((x-s[0]/2+.01*(i%3),y+i*s[1],z-s[2]/2),(x+s[0]/2+.01*(i%3),y+(i+.94)*s[1],z+s[2]/2),mat,'B') for i in range(n)]
@made('tapis','Tapis','mobilier')
def rug(x0,z0,x1,z1,y,mat='carpet'): g.quad((x0,y+.012,z1),(x1,y+.012,z1),(x1,y+.012,z0),(x0,y+.012,z0),mat,2)
@made('moulure','Moulure de plafond','mobilier')
def cornice(x0,x1,z0,z1,y,mat='dark',h=.16,d=.09):
    for q in(((x0,y-h,z0),(x1,y,z0+d)),((x0,y-h,z1-d),(x1,y,z1)),((x0,y-h,z0+d),(x0+d,y,z1-d)),((x1-d,y-h,z0+d),(x1,y,z1-d))): g.box(*q,mat,'T')
def bank():
    cornice(-14.6,-.4,-14,-7.4,7.2,'gold',.2,.14); rug(-8.4,-8.8,-6.6,-7.4,0); rug(-8.6,-10.9,-6.4,-8.8,0) if 0 else None
    lo,hi=own(-13,0,-11.5); counter(lo,hi); [g.box((x-.04,.08,-10.99),(x+.04,.98,-10.95),'gold') for x in(-12.9,-11.2,-9.5,-7.7,-5.9,-4.2,-2.5)]
    for a,b in((-13,-9.6),(-5.8,-2.4)): n=round((b-a)/.16); [g.bar((a+.03+(b-a-.06)*i/n,1.1,-11.25),(a+.03+(b-a-.06)*i/n,2.06,-11.25),.013,'gold') for i in range(n+1)]; g.box((a,2.02,-11.29),(b,2.1,-11.21),'gold'); g.box((a,1.5,-11.275),(b,1.54,-11.225),'gold')
    wall_sign('closed',('z',-11.21,1),-12.0,-10.7,1.62,2.02,.02,None); wall_sign('closed',('z',-11.21,1),-4.9,-3.6,1.62,2.02,.02,None)
    for x in(-9.4,-6.9): lo,hi=own(x,0,-9.4); counter(lo,hi,'panel','green',.06); g.box((x+.5,1.1,-9.2),(x+.8,1.115,-9.0),'paper'); g.bar((x+.95,1.1,-9.15),(x+1.02,1.35,-9.1),.012,'black')
    # la porte ronde, ouverte contre le mur
    frame('z',-14.2,-12.3,-10.5,2.5,mat='steel',w=.2,out=.1,sides=(1,)); 
    for sx,x in((1,-12.3),(-1,-10.5)): [g.box((min(x,x+sx*w),y,-14.36),(max(x,x+sx*w),y+.12,-14.04),'steel') for w,y in((.12,2.38),(.24,2.44))]
    with thing('porte-coffre','Porte ronde du coffre','banque'): g.lathe((-9.15,1.3,-13.98),[(1.2,0),(1.2,.05),(1.1,.09),(1.1,.13)],'steel',20,'z'); g.sign((-10.15,.3,-13.845),(-8.15,.3,-13.845),(-8.15,2.3,-13.845),(-10.15,2.3,-13.845),'vault') if 0 else g.face([(-9.15+1.05*cos(2*pi*i/20),1.3+1.05*sin(2*pi*i/20),-13.845) for i in range(20)],[((SIGNS['vault'][0]+48+46*cos(2*pi*i/20))/1024,1-(SIGNS['vault'][1]+48-46*sin(2*pi*i/20))/HIGH) for i in range(20)]); [g.box((-10.5,y,-14.0),(-10.2,y+.2,-13.88),'iron') for y in(.6,1.8)]
    for w,a,b in((('z',-19.6,1),-13.5,-6.5),(('x',-14.6,1),-16.9 if 0 else -17.0,-14.5),(('x',-6.4,-1),-19.5,-14.5)):
        n=max(1,round((b-a)/2.0)); s=(b-a)/n; [wall_sign('boxes',w,a+i*s+.02,a+(i+1)*s-.02,y,y+1.05,.05,None) for i in range(n) for y in(.15,1.22,2.29)]
    with thing('etagere-lingots','Étagère de lingots','banque',solid=True): lo,hi=own(-14.6,0,-19.6); g.box(lo,(hi[0],.06,hi[2]),'steel'); [g.box((lo[0],y,lo[2]),(hi[0],y+.05,hi[2]),'steel') for y in(.6,1.2,1.95)]; [g.box((a,0,c),(a+.05,2,c+.05),'steel') for a in(lo[0],hi[0]-.05) for c in(lo[2],hi[2]-.05)]; [stack(-14.35+i*.26,y,-19.28,n,'goldbar') for y,n in((.06,7),(.65,6),(1.25,4)) for i in range(3)]
    with thing('chariot-lingots','Chariot de lingots','banque',solid=True): lo,hi=own(-9.6,0,-18.2); g.box((lo[0],.72,lo[2]),(hi[0],.8,hi[2]),'steel'); [g.box((a,0,c),(a+.08,.72,c+.08),'iron') for a in(-9.55,-8.13) for c in(-18.15,-17.13)]; [stack(-9.4+i*.26,.8,-17.9+.24*j,4 if (i+j)%3 else 3,'goldbar') for i in range(6) for j in range(2)]; [stack(-9.35+i*.3,.8,-17.25,3+i%2,'money',(.26,.05,.16)) for i in range(5)]; lit((.12,.09,.02),lambda:g.box((-9.5,.1,-18.1),(-8.1,.6,-17.1),'goldbar','T'))
    own(-7.47,0,-15.07); own(-7.17,0,-19.17)
    for x,z,n in((-7.3,-14.9,5),(-13.9,-15.6,0),(-7.0,-19.0,4)): n and [g.lathe((x+.22*(i%2),.0+.0,z+.2*(i//2)),[(.12,0),(.17,.12),(.13,.3),(.04,.36),(.08,.42)],'sack',7) for i in range(n)]
    # le bureau du directeur, en galerie
    with thing('bureau-directeur','Bureau du directeur','banque',solid=True): lo,hi=own(-7.6,U,-18.4); g.box((lo[0],U,lo[2]),(hi[0],hi[1]-.07,hi[2]),'panel','T'); g.box((lo[0]-.04,hi[1]-.07,lo[2]-.04),(hi[0]+.04,hi[1],hi[2]+.04),'green'); g.box((-7.3,hi[1],-18.0),(-6.95,hi[1]+.02,-17.75),'paper'); g.box((-6.75,hi[1],-18.25),(-6.45,hi[1]+.1,-18.05),'black'); stack(-6.95,hi[1],-18.2,6,'money',(.2,.03,.1))
    wall_sign('portrait',('z',-19.6,1),-7.4,-6.0,U+1.35,U+3.1,.05,'gold'); wall_sign('safe',('x',-9.2,-1),-18.4,-17.2,U+.2,U+1.4,.3,'iron') if 0 else None; rug(-8.4,-16.0,-3.2,-14.3,U); wall_sign('safe',('z',-19.6,1),-10.6,-9.5,U,U+1.1,.06,'iron')
    wall_sign('calendar',('x',-.4,-1),-16.72,-15.92,U+1.2,U+2.24,.02,None); g.box((-8.5 if 0 else -14.6,CE,-14.1),(-.4,U+.03,-13.96),'gold','T') if 0 else None; wall_sign('exit',('z',-14.4,-1),-4.1,-2.9,2.75,3.1,.03,None,(.6,.9,.6))
    wall_sign('rules',('x',-6,1),-17.6,-16.6,1.2,2.45,.03)
@made('lit','Lit de fer','hotel',True)
def bed(b,mat,n,y=3.8):
    lo,hi=b; x0,z0,x1,z1=lo[0],lo[2],hi[0],hi[2]; long=x1-x0>=z1-z0; g.box((x0,y+.3,z0),(x1,y+.36,z1),'iron'); g.box((x0+.04,y+.36,z0+.04),(x1-.04,y+.54,z1-.04),'cream','B'); 
    if long: g.box((x0+.55,y+.4,z0),(x1,y+.58,z1),mat,'B'); g.box((x0+.08,y+.52,z0+.2),(x0+.5,y+.66,z1-.2),'white')
    else: g.box((x0,y+.4,z0+.55),(x1,y+.58,z1),mat,'B'); g.box((x0+.2,y+.52,z0+.08),(x1-.2,y+.66,z0+.5),'white')
    ends=((x0,x0+.05,1.05),(x1-.05,x1,.75)) if long else ((z0,z0+.05,1.05),(z1-.05,z1,.75))
    for a,c,h in ends:
        P=(lambda u,v:(a+.025,v,u)) if long else (lambda u,v:(u,v,a+.025)); p,q=(z0,z1) if long else (x0,x1); [g.bar(P(p+.03+(q-p-.06)*i/6,y),P(p+.03+(q-p-.06)*i/6,y+(h if h<1 else .62 if 0 else h)),.016 if i%6 else .026,'gold' if n%2 else 'iron') for i in range(7)]; g.bar(P(p,y+h),P(q,y+h),.024,'gold' if n%2 else 'iron')
def hotel():
    # la reception
    lo,hi=own(-4.8,0,8.6); counter(lo,hi,'panel','dark'); g.lathe((-4.5,1.1,10.4),[(.09,0),(.08,.04),(.02,.08)],'gold',7); g.box((-4.7,1.1,9.4),(-4.35,1.13,9.85),'paper'); wall_sign('numbers',('x',-.4,-1),8.6 if 0 else 10.0,10.0+.9 if 0 else 11.0-.1,2.2 if 0 else 1.5,1.9,.03) if 0 else None
    with thing('casier-cles','Casier à clés','hotel',-90): g.box((-.62,.9,6.0),(-.4,2.3,7.7),'dark'); [g.box((-.66,1.0+j*.42,6.05+i*.41),(-.6,1.36+j*.42,6.4+i*.41),'wood') or g.box((-.68,1.14+j*.42,6.2+i*.41),(-.655,1.26+j*.42,6.25+i*.41),'gold') for i in range(4) for j in range(3)]; wall_sign('rules',('z',12.1,-1),-6.6 if 0 else -6.4,-5.3,1.15,2.55,.03)
    with thing('canape','Canapé de velours','hotel',180,solid=True): lo,hi=own(-11.4,0,9.2); x0,z0,x1,z1=lo[0],lo[2],hi[0],hi[2]; g.box((x0,.08,z0+.06),(x1,.45,z1),'velvet','B'); g.box((x0,.45,z1-.2),(x1,.85,z1),'velvet','B'); [g.box((a,.45,z0+.06),(a+.18,.68,z1-.2),'velvet','B') for a in(x0,x1-.18)]; g.lathe((-10.4,.45,9.55),[(.12,0),(.1,.3),(.1,.36)],'gold',7) if 0 else None
    # (le vase de la tablette)
    g.box((x0+.75,.85-.02,z1-.28 if 0 else 9.4),(x1-.75,.87,9.85),'dark') ; rug(-9,5.6,-5,11.6,0); rug(-9.0,12.3,-7.9,18.0,0) if 0 else None
    cornice(-12,-.4,5.4,12.1,CE); wall_sign('hush',('x',-12+0,1) if 0 else ('z',12.1,-1),-11.4,-9.9,1.6,2.1,.03); wall_sign('exit',('z',12.5,1),-3.1,-1.9,2.7,3.05,.03,None,(.6,.9,.6))
    # le salon
    with thing('buffet-tsf','Buffet et poste de radio','hotel',180,solid=True): lo,hi=own(-12.4,0,17.6); g.box(lo,(hi[0],hi[1]-.05,hi[2]),'panel','B'); g.box((lo[0]-.03,.8,lo[2]-.03),(hi[0]+.03,.85,hi[2]),'dark'); g.box((-11.9,.85,17.9),(-11.1,1.35,18.4),'wood'); g.lathe((-11.5,1.12,17.88),[(.17,-.02),(.17,.02)],'cloth',10,'z'); [g.lathe((x,.97,17.86),[(.03,0),(.03,.04)],'gold',6,'z') for x in(-11.75,-11.25)]
    with thing('table-cartes','Table de jeu','hotel',solid=True): own(-9.6,.7,15); g.lathe((-9,0,15.6),[(.3,0),(.06,.08),(.06,.7)],'dark',12,caps=(1,0)); g.box((-9.6,.7,15),(-8.4,.85,16.2),'wood','T'); g.box((-9.6,.7,15),(-8.4,.848,16.2),'wood','NSEWB'); g.quad((-9.53,.852,16.13),(-8.47,.852,16.13),(-8.47,.852,15.07),(-9.53,.852,15.07),'green'); [g.quad((-9.2+dx,.857,15.7+dz),(-9.08+dx,.857,15.7+dz),(-9.08+dx,.857,15.52+dz),(-9.2+dx,.857,15.52+dz),'white') for dx,dz in((0,0),(.05,-.02),(.3,.2),(-.2,-.1))]; rug(-10.6,14.2,-7.4,17.2,0,'damask'); wall_sign('poster2',('z',18.6,-1),-9.4,-8.2,1.1,2.9,.03); wall_sign('tools',('z',18.6,-1),-14,-13,0,1,.01,None) if 0 else None
    # la cuisine
    with thing('cuisiniere','Cuisinière à charbon','hotel',180,solid=True): lo,hi=own(-5.8,0,17.7); g.box(lo,(hi[0],.94,hi[2]),'black','B'); g.box((lo[0]-.02,.94,lo[2]-.02),(hi[0]+.02,1.0,hi[2]),'iron'); lit((1.0,.45,.12),lambda:g.box((-5.45,.25,17.68),(-4.95,.4,17.7),'ember')); g.lathe((-5.5,1.0,18.1),[(.2,0),(.22,.26),(.2,.28)],'tin',9,cap='orange'); g.lathe((-4.9,1.0,18.2),[(.14,0),(.15,.12)],'copper',8,cap='water'); g.lathe((-5.2,1.0,18.45),[(.1,0),(.1,2.4)],'tin',7)
    table(-3.6,15.2,-2.2,16.4,.9,'wood','cream'); g.lathe((-3.2,.9,16.0),[(.14,0),(.17,.03)],'white',9); g.lathe((-3.2,.93,16.0),[(.1,0),(.06,.05)],'orange',7); g.box((-2.7,.9,15.9),(-2.4,1.05,16.2),'orange'); g.box((-1.3,2.0 if 0 else 1.5,18.3),(-.45,1.54,18.6),'wood') ; [g.lathe((-1.2+i*.2,1.54,18.45),[(.07,0),(.07,.18)],m,6) for i,m in enumerate(('tin','red','cream','green'))]
    # ---- les chambres
    bed(own(-11.4,round(U+.3,2),6),'red',0); bed(own(-2.4,round(U+.3,2),5.6),'blue',1); bed(own(-13.4,round(U+.3,2),16.6),'velvet',1); bed(own(-6.6,round(U+.3,2),14.5),'green',0)
    with thing('armoire','Armoire','hotel',180,solid=True): lo,hi=own(-11.6,U,10.6); g.box(lo,hi,'dark','B'); [g.box((-11.55+i*.6,U+.1,10.58),(-11.02+i*.6,U+1.9,10.6),'wood') for i in(0,1)]; [ball((-11.05+a,U+1,10.56),.03,'gold',5) for a in(-.05,.08)]
    for q,m in((own(-1.6,U,10.7),'wood'),(own(-9.2,U,17.8),'dark')):
        lo,hi=q
        with thing('commode','Commode','hotel',180,True): g.box(lo,(hi[0],hi[1]-.04,hi[2]),m,'B'); g.box((lo[0]-.03,hi[1]-.04,lo[2]-.03),(hi[0]+.03,hi[1],hi[2]),'dark'); [g.box((lo[0]+.06,U+.12+i*.31,lo[2]-.02),(hi[0]-.06,U+.38+i*.31,lo[2]),m) or ball(((lo[0]+hi[0])/2,U+.25+i*.31,lo[2]-.03),.03,'gold',5) for i in range(3)]
    for x,z0,z1 in((-6,7.6,9.3),):   # le mur du 12 : platre arrache, briques
        for z,y,s in((7.5,.2,.2),(7.46,.7,.26),(7.52,1.3,.2),(7.45,1.8,.24),(9.38,.3,.24),(9.4,1.0,.2),(9.36,1.6,.26),(7.9,2.24,.26),(8.5,2.28,.3),(9.05,2.22,.24)): g.box((x-.24,U+y-s/2,z-s/2),(x+.24,U+y+s/2,z+s/2),'brick' if s>.22 else 'plaster')
        for a,z in((-.5,7.9),(.6,8.9),(.45,7.5),(-.6,9.2)): g.box((x+a-.1,U,z-.07),(x+a+.1,U+.1,z+.07),'brick','B')
    for n,(wall,a) in enumerate(((('z',12.1,1),-8.4+.3),(('z',12.1,1),-5.4+.3),(('z',13.9,-1),-9.4+.3),(('z',13.9,-1),-3+.3))):   # numeros
        x,y,w,h=SIGNS['numbers']; ax,c,sg=wall; f=c+sg*.02; x0,x1=a+.3,a+.7; q=[(x0,U+2.5,f),(x1,U+2.5,f),(x1,U+2.8,f),(x0,U+2.8,f)]; q=q if sg>0 else [q[1],q[0],q[3],q[2]]; u0,u1=x+4+n*24,x+4+n*24+22; g.face(q,[(u/1024,1-v/HIGH) for u,v in((u0,y+h-3),(u1,y+h-3),(u1,y+3),(u0,y+3))])
    for z,a,b in((11.9,-8.4,-6.8),(11.9,-5.4,-3.8),(14.1,-9.4,-7.8),(14.1,-3,-1.4)): frame('z',z,a,b,2.4,U)
    rug(-13.4,12.4,-.6,13.6,U); rug(-9.6,6.2,-7,9.4,U,'purple'); rug(-4.8,6.4,-2.8,9.8,U,'green'); rug(-11.2,14.8,-8.6,17.4,U,'velvet'); rug(-4.6,15,-2,17.8,U,'blue')
    for x0,x1,z0,z1 in((-11.6,-6.2,5.4,11.7),(-5.8,-.4,5.4,11.7),(-13.6,-7.2,14.3,18.6),(-6.8,-.4,14.3,18.6)): g.box((x0,U,z0),(x1,U+.12,z0+.03),'dark','B'); g.box((x0,U,z1-.03),(x1,U+.12,z1),'dark','B')
    k.railing((-11.95,7.0),(-11.95,12.0),U,'dark',None,.75,.3) if 0 else None; wall_sign('wanted',('x',-.4,-1),14.8,15.5,U+1.0,U+1.95,.02,None); wall_sign('poster1',('z',18.6,-1),-6.7,-5.7,U+1.0,U+2.5,.03,'gold'); wall_sign('hush',('x',-13.6,1),14.42,15.54,U+1.6,U+2.0,.03)
def laundry():
    lo,hi=own(-31.6,0,7.2)
    for i in range(4): z=7.2+i*1.1; g.box((-31.6,0,z+.02),(-30.52,1.26,z+1.08),'white','B'); wall_sign('porthole',('x',-30.52,1),z+.18,z+.92,.32,1.06,.03,None); g.box((-31.6,1.26,z),(-30.5,1.3,z+1.1),'steel'); g.box((-30.52,1.1,z+.2),(-30.49,1.2,z+.5),'black')
    lo,hi=own(-28.4,0,9.8)
    for i in range(4):
        x=-28.4+i*1.05; g.box((x+.02,0,9.82),(x+1.03,1.26,10.88),'white','B'); g.box((x,1.26,9.8),(x+1.05,1.3,10.9),'steel'); wall_sign('porthole',('z',9.82,-1),x+.15,x+.9,.3,1.05,.03,None); wall_sign('porthole',('z',10.88,1),x+.15,x+.9,.3,1.05,.03,None)
    lo,hi=own(-22.6,0,7.4); counter(lo,hi,'tilesg','wood'); g.box((-22.5,1.1,8.8),(-22.05,1.5,9.25),'copper'); g.box((-22.02,1.2,8.88),(-21.98,1.4,9.18),'gold'); wall_sign('laund2',('x',-21.9,1),7.7,9.5 if 0 else 9.3,.35,.85,.02,None)
    table(-31.4,13.4,-29.2,14.5,.9,'cloth','wood'); g.box((-31.2,.9,13.7),(-30.6,.96,14.2),'money'); prism([(-30.2,.91),(-29.85,.91),(-29.95,1.05),(-30.15,1.05)],13.9,14.05,'iron')
    # les billets qui sechent
    from streets import line
    for z,y in((8.4,2.75),(12.0,2.8),(13.4,2.7)): line((-31.55,y,z),(-18.45,y+.1,z+.3),.12,[(.05+i*.045,.34,.17,'money') for i in range(20)])
    cornice(-31.6,-18.4,5.4,15.6,CE,'green'); wall_sign('calendar',('z',15.6,-1),-24.9,-24.0 if 0 else -24.1,1.3,2.35,.02,None); wall_sign('laund2',('z',15.6,-1),-23.2,-21.2,1.75,2.4 if 0 else 2.37,.03)
    g.lathe((-29.9 if 0 else -31.2,CE-.35,6.2),[(.12,0),(.12,9.4)],'tin',8,'z'); g.lathe((-31.2,1.3,8.8),[(.1,0),(.1,1.8)],'tin',7)
def garage():
    lo,hi=own(10.1,.45,-15.4); truck(11.25,.45-.0+.0,-13.3,90,4.2,'black','red','brown',None,.9) if 0 else truck(11.25,0,-13.3,-90,4.6,'black','brown','red')
    for x in(10.1,12.1): g.box((x+.02,0,-15.6),(x+.28 if x<11 else x+.3,.05,-11.0),'iron','B')
    for x in(10.36,12.14): g.box((x-.04,-.02,-17.6),(x+.04,.03,-9.0),'gold','B') ; 
    [g.box((10.42,PIT+.5,z),(10.5,PIT+.9,z+.5),'red') for z in(-14.8,) for PIT in(-1.5,)]; g.lathe((11.8,-1.5,-12.0),[(.2,0),(.22,.18)],'tin',8,cap='black'); lit((1.4,.9,.5),lambda:ball((10.56,-.45,-15.0),.07,'bulb',6))
    with thing('etabli','Établi du garage','garage',solid=True): lo,hi=own(17,0,-19.6); g.box((lo[0],.95,lo[2]),(hi[0],1.05,hi[2]),'wood'); [g.box((x,0,z),(x+.12,.95,z+.12),'dark','TB') for x in(17.05,18.8,20.6) for z in(-19.5,-18.97)]; g.box((17.1,.3,-19.5),(20.7,.36,-18.95),'dark'); g.box((18.2,1.05,-19.1),(18.55,1.3,-18.85),'blue'); g.bar((18.15,1.18,-18.9),(18.6,1.18,-18.9),.03,'steel'); [g.box((17.6+i*.7,.36,-19.4),(18.1+i*.7,.62,-19.0),m) for i,m in enumerate(('red','green','tin','crate'))]; wall_sign('tools',('z',-19.6,1),17.1,20.7,1.35,3.15,.03)
    with thing('bureau-garage','Bureau de la mezzanine','garage',solid=True): lo,hi=own(18.6,U,-18.2); g.box(lo,(hi[0],hi[1]-.05,hi[2]),'dark','B'); g.box((lo[0]-.03,hi[1]-.05,lo[2]-.03),(hi[0]+.03,hi[1],hi[2]+.03),'wood'); g.box((18.8,U+.9,-18.0),(19.3,U+1.2,-17.75),'wood'); g.lathe((19.05,U+1.05,-17.74),[(.09,-.01),(.09,.01)],'cloth',8,'z'); g.box((19.4,U+.9,-17.9),(19.7,U+.915,-17.5),'paper')
    wall_sign('calendar',('z',-19.6,1),16.35,17.55,U+1.1,U+2.66,.02,None); wall_sign('cake',('z',-19.6,1),12.2,13.3,1.3,2.4,.02,None); wall_sign('slow',('x',8.4,1),-16.6,-15.4,.7,1.9,.02,None); wall_sign('rules',('x',22.6,-1),-14.6 if 0 else -9.0 if 0 else -11.8,-10.7,1.3 if 0 else 2.2 if 0 else 1.2,2.6 if 0 else 2.5,.03) if 0 else None
    g.box((13.5,CE-.02,-15.44),(22.6,U+.02,-15.32),'iron','T') ; [g.box((8.4,6.7,z-.14),(22.6,7.2,z+.14),'beam','T') for z in(-17.4,-13.4,-9.6)]; [g.bar((x,6.75,-13.4),(x,4.3,-13.4),.02,'iron') for x in(17.0,)]; g.lathe((17.0,4.05,-13.4),[(.06,0),(.12,.12),(.06,.3)],'gold',7)   # palan
    for lo in((13.6,-15.8),(18.4,-15.8)): own(lo[0],0,lo[1]); g.box((lo[0],0,lo[1]),(lo[0]+.4,CE,lo[1]+.4),'iron','TB',rot=True); g.box((lo[0]-.05,0,lo[1]-.05),(lo[0]+.45,.4,lo[1]+.45),'gold','B')
    for x,z,r in((15.6,-9.4,.7),(17.4,-14.2,.9),(19.8,-11.4,.6),(11.2,-8.4,.6)): blob(x,z,r,'black',.006,seed=3)
    [g.lathe((x,0,z),[(.27,0),(.28,.04),(.27,.42),(.28,.84),(.27,.88)],m,9) for x,z,m in()]; g.bar((16.0,.02,-9.0),(16.6,.02,-8.8),.02,'steel')
@made('cercueil','Cercueil d’exposition','pompes funebres',True)
def coffin(x,y,z,L,w,h,mat,axis,lid=True,inner=None):
    """six pans ; axis : la longueur, le long de x ou de z"""
    P=[(-L/2,-w*.32),(-L*.2,-w/2),(L/2,-w*.3),(L/2,w*.3),(-L*.2,w/2),(-L/2,w*.32)]; q=(lambda a,b,c:(x+a,y+c,z+b)) if axis=='x' else (lambda a,b,c:(x-b,y+c,z+a)); X,Y=cell(inner or mat)
    for a,b in zip(P,P[1:]+P[:1]): g.quad(q(*b,0),q(*a,0),q(*a,h),q(*b,h),mat)
    f=lambda s,hh,m:g.face([q(a*s,b*s,hh) for a,b in P][::-1],[((cell(m)[0]+32+a*14)/1024,1-(cell(m)[1]+32+b*30)/HIGH) for a,b in P][::-1])
    if inner: f(1,h,mat); f(.86,h+.006,inner); g.box(*[tuple(c) for c in sorted_box(q(-L*.42,-w*.2,h),q(-L*.27,w*.2,h+.08))],'white')
    else:
        for a,b in zip(P,P[1:]+P[:1]): g.quad(q(*b,h),q(*a,h),q(a[0]*.8,a[1]*.7,h+.12),q(b[0]*.8,b[1]*.7,h+.12),mat)
        g.face([q(a*.8,b*.7,h+.12) for a,b in P][::-1],[((cell(mat)[0]+32+a*12)/1024,1-(cell(mat)[1]+32+b*22)/HIGH) for a,b in P][::-1]); g.box(*sorted_box(q(-L*.3,-.02,h+.12),q(L*.2,.02,h+.14)),'gold'); g.box(*sorted_box(q(-L*.18,-.1,h+.12),q(-L*.14,.1,h+.14)),'gold')
    [g.bar(q(a,s*w*.47,h*.55),q(a+.25,s*w*.45,h*.55),.018,'gold') for a in(-L*.1,L*.2) for s in(-1,1)]
def sorted_box(p,q): return tuple(map(min,p,q)),tuple(map(max,p,q))
def funeral():
    lo,hi=own(9.2,0,6.2); [g.box((9.3,0,z),(9.9,.3,z+.1),'black') for z in(6.4,7.6)]; coffin(9.6,.3,7.1,1.8,.74,.43,'dark','z')
    lo,hi=own(13.4,0,6.8); g.box((13.5,0,6.86),(15.1,.35,7.54),'velvet'); coffin(14.3,.35,7.2,1.78,.74,.38,'wood','x') ; 
    lo,hi=own(10.4,0,9.4); counter(lo,hi,'panel','black'); g.box((11.2,1.1,9.5),(11.6,1.13,9.8),'paper'); g.lathe((11.9,1.1,9.65),[(.08,0),(.07,.04),(.02,.07)],'gold',7)
    # le cercueil a double fond : la porte du bar
    x0,x1,z,h=13.6,15.2,10.6,2.3
    for zz,sg in((10.6,-1),(11.0,1)):
        for a,b,c,d in((13.42,13.6,0,2.3),(15.2,15.38,0,2.3)): bx('z',zz,zz+sg*.16,a,b,c,d,'dark','B')
        bx('z',zz,zz+sg*.16,13.42,15.38,2.3,2.48,'dark')
        for s,a in((1,13.6),(-1,15.2)): q=[(a,2.3),(a+s*.34,2.3),(a,1.75)]; q=q if s<0 else [q[0],q[2],q[1]]; prism(q,min(zz,zz+sg*.1),max(zz,zz+sg*.1),'dark')
    [g.quad(*q,'satin') for q in(((13.603,0,10.98),(13.603,0,10.62),(13.603,2.28,10.62),(13.603,2.28,10.98)),((15.197,0,10.62),(15.197,0,10.98),(15.197,2.28,10.98),(15.197,2.28,10.62)))]
    g.box((12.5,0,10.46),(13.36,2.2,10.58),'wood','B'); g.box((12.9,.5,10.44),(12.96,1.9,10.46),'gold'); g.box((12.75,1.5,10.44),(13.11,1.56,10.46),'gold')   # le couvercle, contre le mur
    wall_sign('family',('z',10.6,-1),13.5,15.3,2.6,2.94,.03,'gold',(.5,.45,.35)); wall_sign('nodoor',('z',11,1),13.5,15.3,2.6,2.94,.03,'dark',(.3,.3,.28))
    rug(11.1,5.5,12.7,9.0,0,'purple'); rug(13.6,8.2,15.2,10.5,0,'purple') ; cornice(8.4,16,5.4,10.6,CE,'gold',.12)
    for x,y in((9.4,1.9),(10.2,2.1)):   # couronnes
        for i in range(8): a=i*pi/4; ball((x+.24*cos(a),y+.24*sin(a),10.5),.09,('leaf','flowers','leaf','red')[i%4],5)
    [g.box((8.42,y,x),(8.62,y+.04,x+1.6),'dark') for y in(1.2,1.7) for x in(6.4,)]; [g.lathe((8.52,1.24,6.6+i*.35),[(.07,0),(.09,.12),(.05,.2),(.07,.24)],['copper','steel','gold','black'][i%4],7) for i in range(5)]
    [g.box((16-.02 if 0 else 15.8,1.0,8.0+i*.0),(16,2.2,8.0),'dark') for i in()]; wall_sign('poster3',('x',16,-1),8.2,9.1,1.0,2.35,.03,'gold')
    frame('z',10.8,21.4,23.2,2.6,mat='wood'); wall_sign('elixir',('x',16.4,1),8.5,9.2,1.3,2.18,.02,None); wall_sign('cake',('z',10.6,-1),18.4,19.4,1.4,2.4,.02,None); [g.box((16.4,3.1,z-.1),(23.6,3.4,z+.1),'beam','T') for z in(6.6,8.0,9.4)]
def bar():
    # la scene
    with thing('scene','Scène du bar','bar',90,solid=True): lo,hi=own(8.4,0,11.4); g.box(lo,(hi[0],.35,hi[2]),'parquet','B',S='panel',N='panel',E='panel'); g.box((11.5,.3,11.36),(11.66,.37,17.44),'gold'); lit((1.6,1.1,.5),lambda:[ball((11.5,.4,11.8+i*.65),.05,'bulb',5) for i in range(9)])
    panel('x',8.4,1,11.05,18.55,.36,3.3,'velvet',.06); [g.box((8.4,3.05,11.0),(8.62,3.4,18.6),'red')]; [panel('z',c,s,8.45,9.2,.36,3.1,'velvet',.05) for c,s in((11,1),(18.6,-1))]; wall_sign('trio',('x',8.62,1),12.5,16.5,2.35 if 0 else 2.25,3.5-.2 if 0 else 3.3,.05,'gold',(1.3,1.0,.8))
    with thing('piano','Piano droit','bar',90,solid=True): lo,hi=own(8.5,.35,15); x0,z0,x1,z1=8.5,15,9.9,17; g.box((x0,.35,z0),(9.1,1.45,z1),'dark','B'); g.box((9.1,.35,z0+.05),(9.6,.98,z1-.05),'dark','B'); g.box((9.1,.98,z0),(9.62,1.05,z1),'dark'); g.sign((9.6,1.056,z1-.1),(9.6,1.056,z0+.1),(9.3,1.056,z0+.1),(9.3,1.056,z1-.1),'keys'); g.box((9.1,1.1,15.7),(9.14,1.4,16.3),'paper'); g.box((9.64,.35,15.6),(9.9,.8,16.4),'velvet')
    g.at(8.78,.35,12.3,15); e=thing('contrebasse','Contrebasse','bar',solid=True); e.__enter__(); g.lathe((0,.1,0),[(.05,0),(.3,.08),(.33,.35),(.2,.62),(.26,.85),(.12,1.1)],'orange',10); g.bar((0,1.1,0),(0,1.85,0),.035,'dark'); g.lathe((0,1.85,0),[(.05,0),(.06,.12),(.02,.16)],'dark',6); [g.bar((.33,.45,a),(.05,1.8,a*.5),.006,'white') for a in(-.03,.03)]; e.__exit__(None,None,None); g.home()   # contrebasse
    with thing('batterie','Batterie','bar',90,solid=True): g.lathe((8.9,.35,13.9),[(.38,0),(.38,.42)],'red',12,'x',cap='cloth') if 0 else g.lathe((8.64,.78,13.9),[(.4,0),(.4,.34)],'red',14,'x',cap='cream'); [g.lathe((8.84,.35,13.9+a),[(.04,0),(.04,.62),(.17,.63),(.17,.85)],'chrome',9,cap='cream') for a in(-.62,.62)]; g.bar((8.9,.35,14.75),(8.9,1.5,14.75),.015,'chrome'); g.lathe((8.9,1.5,14.75),[(.26,0),(.03,.05)],'gold',10)
    [own(*q) for q in((8.48,.42,12),(8.54,.95,12.06),(8.64,.38,13.5),(8.67,.98,13.11),(8.67,.98,14.35))]   # (leurs blocs : rien d'autre a dessiner)
    with thing('micro','Micro sur pied','bar',solid=True): g.lathe((11.25,.35,13.2),[(.16,0),(.14,.03),(.016,.05),(.016,1.25)],'chrome',7); g.lathe((11.25,1.6,13.2),[(.05,0),(.065,.06),(.05,.16)],'steel',7)
    # les tables : une nappe, deux tabourets glisses dessous
    for x,z in((13,12.6),(13.2,15.4),(16.6,12),(20,12.4)):
        cx,cz=x+.6,z+.6; own(x,.72,z)
        with thing('table-nappe','Table à nappe et tabourets','bar',solid=True): g.lathe((cx,0,cz),[(.26,0),(.06,.06),(.06,.78)],'dark',10); g.box((x,.7,z),(x+1.2,.852,z+1.2),'white'); [g.box(*q,'cream','TB') for q in(((x-.012,.58,z-.012),(x+1.212,.846,z)),((x-.012,.58,z+1.2),(x+1.212,.846,z+1.212)),((x-.012,.58,z),(x,.846,z+1.2)),((x+1.2,.58,z),(x+1.212,.846,z+1.2)))]; [g.lathe((cx+.38*s,0,cz+.38*s),[(.15,0),(.05,.05),(.05,.42),(.18,.44),(.18,.5)],'velvet',8) for s in(-1,1)]; [g.lathe((cx-.2*s,.858,cz+.25*s),[(.035,0),(.045,.09)],'glass',6) for s in(-1,1)]
    # le comptoir et le mur de bouteilles
    with thing('comptoir-bar','Comptoir du bar','bar',180,solid=True): lo,hi=own(16,0,15.7); g.box(lo,(hi[0],1.03,hi[2]),'panel','BT'); g.box((15.94,1.03,15.62),(21.86,1.1,16.36),'dark'); g.bar((16.1,.18,15.6),(21.7,.18,15.6),.03,'gold'); [g.box((x-.03,0,15.58),(x+.03,.2,15.7),'gold') for x in(16.4,18,19.6,21.3)]; [g.lathe((x,1.1,16.1),[(.035,0),(.045,.1)],'glass',6) for x in(17.6,17.75,19.5,20.3)]; g.lathe((19.9,1.1,15.95),[(.13,0),(.14,.04)],'chrome',8,cap='cork'); g.lathe((20.7,1.1,16.1),[(.05,0),(.05,.35),(.09,.38),(.02,.46)],'gold',7)
    with thing('mur-bouteilles','Meuble à bouteilles','bar',180,solid=True): lo,hi=own(16.6,0,18.1); g.box((lo[0],0,18.1),(hi[0],1.02,hi[2]),'panel','B'); g.box((lo[0]-.04,1.02,17.88),(hi[0]+.04,1.08,hi[2]),'dark'); g.box((lo[0],1.08,18.22),(hi[0],2.6,18.6),'dark'); panel('z',18.22,-1,16.8,21.2,1.12,2.45,'glass',.01); [g.box((16.62,y-.04,17.9),(21.38,y,18.24),'wood') for y in(1.2,1.7,2.2)]; [g.box((x,1.08,17.9),(x+.08,2.6,18.24),'dark') for x in(16.6,21.32)]; g.box((16.52,2.6,17.92),(21.48,2.72,18.6),'gold'); lit((1.0,.65,.25),lambda:g.box((16.8,2.56,17.96),(21.2,2.6,18.0),'bulb')); g.box((16.62,1.08,17.9),(21.38,1.2,18.2),'dark') 
    wall_sign('menu',('z',11,1),18.2,20.6,1.4 if 0 else 1.35,2.95,.04,'wood'); wall_sign('hush',('z',11,1),15.8,17.8,1.75,2.35 if 0 else 2.38,.04); wall_sign('artists',('z',18.6,-1),12.1,14.1,2.75,3.1,.04,'gold',(1.0,.8,.5)); wall_sign('poster1',('x',23.6,-1),14.4,15.4,1.0,2.5,.04,'gold'); wall_sign('poster2',('x',23.6,-1),16.2,17.2,1.0,2.5,.04,'gold'); wall_sign('exit',('x',23.6,-1),12.0,13.1,2.75,3.08,.03,None,(.6,.9,.6)); wall_sign('elixir',('z',18.6,-1),14.8,15.6,1.4,2.4,.03,'gold')
    rug(12.6,14.2,16,15.2,0) if 0 else None; rug(13.7,11.2,15.1,12.4,0,'carpet'); cornice(8.62,23.6,11,18.6,CE,'gold',.14); [g.box((x-.12,3.16,11),(x+.12,3.4,18.6),'dark','T') for x in(12.4,15.8,19.2,22.4)]
    g.box((22.6,0,17.2),(23.6,.0+.01,18.6),'dark') if 0 else None
