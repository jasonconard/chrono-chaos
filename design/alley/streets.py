"""Les rues, les facades, les toits et les cours de Bourbon Alley. Appele par alley.py, dont il reprend les outils."""
from kit import made,facing
def build(E):
    G=globals(); G.update({n:v for n,v in E.items() if n!='build'}); facades(); furniture(); roofs(); backyards()
TRIM=('cream','dark','white','green','brown'); LIT=((1.15,.84,.5),(1.12,.9,.62),(1.15,.78,.42),(1.02,.88,.68)); DARK=(.09,.115,.2); seen=[]; Q=__import__('random').Random(5)
CLOSED=dict(banque='baisse2 lames baisse volets2',epicerie='planches volets baisse',hotel='rouge ocre voile vert prune',blanchisserie='voile blanc baisse vert lames2',garage='lames2 journaux blanc planches volets3',bar='prune volets2 bleu rouge')   # (la ou l'on entre : fermees)
def behind(at,on,shut=None):
    """ce qu'on voit : la piece et la chose les moins vues autour de la ; une fenetre fermee sur un batiment ou l'on entre"""
    far=lambda k,n:min((math.dist(at,p) for p,*v in seen if v[k]==n),default=60)+Q.random()*(9 if k else 5)
    if shut: return rooms.ROOMS[0],max(CLOSED[shut].split(),key=lambda n:far(1,n))
    room_=max((n for n in rooms.ROOMS if n!='cabine'),key=lambda n:far(0,n)); thing=max((n for n in rooms.NEAR+rooms.DEEP*on),key=lambda n:far(1,n)); return room_,thing
@made('fausse-fenetre','Fausse fenêtre éclairée','facades',False,lambda on,w,*a:facing(w[0],w[2]))
def window(on,wall,a,y,w=1.05,h=None,see=(None,None)):
    """une fausse fenetre : un vrai cadre, et derriere la vitre une piece que le jeu met en profondeur (render/alley-rooms.ts). see : la piece, la chose
    Un batiment ou l'on entre n'a que des fenetres fermees, et on les retrouve de l'autre cote du mur (alley.py, tardis)"""
    h=(h or w*80/48)-.15; ax,c,sg=wall; m=a+w/2; at=(c,y,m) if ax=='x' else (m,y,c); shut=building(*((c-sg*.2,m) if ax=='x' else (m,c-sg*.2))); room_,thing=(p or q for p,q in zip(see,behind(at,on,shut))); seen.append((at,room_,thing)); back='WENS'[2*(ax=='z')+(sg<0)]
    trim=TRIM[int(abs(c)*7+(ax=='x')+(sg>0)*2)%5]; SIGNED.append(('fenetre',ax,c,sg,a,a+w,y-.1,y+h+.14,.15)); p,q=a+.1,a+w-.1
    g.pane(ax,c+sg*.014,sg,p,q,y,y+h,room_,thing,tuple(v*(.72 if shut else 1) for v in LIT[Q.randrange(4)]) if on else DARK); [bx(ax,c,c+sg*.1,u,v,y,y+h,'limestone',back+'TB') for u,v in((a,p),(q,a+w))]
    bx(ax,c,c+sg*.055,m-.02,m+.02,y,y+h,trim,back+'TB'); bx(ax,c,c+sg*.045,p,q,y+h*.52,y+h*.52+.04,trim,back)
    n=c-sg*.4; into=(n-sg*.3,y+h/2,m) if ax=='x' else (m,y+h/2,n-sg*.3)
    if shut and room(*into)!='out' and not veiled(ax,n,m):   # dedans : la meme, eclairee par les lampes de la piece
        SIGNED.append(('dedans',ax,n,-sg,a,a+w,y-.1,y+h+.1,.1)); g.pane(ax,n-sg*.028,-sg,p,q,y,y+h,room_,thing,(0,0,0)); front='WENS'[2*(ax=='z')+(sg>0)]
        [bx(ax,n,n-sg*.07,*e,trim,front) for e in((a,p,y-.1,y+h+.1),(q,a+w,y-.1,y+h+.1),(p,q,y-.1,y),(p,q,y+h,y+h+.1))]; bx(ax,n,n-sg*.05,m-.02,m+.02,y,y+h,trim,front+'TB'); bx(ax,n,n-sg*.045,p,q,y+h*.52,y+h*.52+.04,trim,front)
    bx(ax,c,c+sg*.14,a-.08,a+w+.08,y-.1,y,'limestone',back); bx(ax,c,c+sg*.12,a-.05,a+w+.05,y+h,y+h+.14,'limestone',back)
def rows(wall,a,b,ys,gap=2.3,w=1.05,on=.5,skip=(),see=(None,None)):
    """des rangees de fenetres d'etage, certaines allumees"""
    n=max(1,int((b-a)/gap)); s=(b-a)/n
    for y in ys:
        for i in range(n):
            c=a+s*(i+.5)
            if any(p<c<q and u<y+1<v for p,q,u,v in skip): continue
            window(R()<on,wall,c-w/2,y,w,see=see)
@made('corniche','Corniche','facades')
def ledge(ax,c,sg,a,b,y,mat='limestone',d=.16,h=.2): bx(ax,c-sg*.02,c+sg*d,a,b,y,y+h,mat); bx(ax,c-sg*.02,c+sg*d*.6,a,b,y-h*.7,y,mat)
@made('gouttiere','Descente de gouttière','facades')
def drain(x,z,y0,y1,dx,dz): g.bar((x+dx*.09,y0,z+dz*.09),(x+dx*.09,y1,z+dz*.09),.055,'rust',5); [g.box((x+dx*.09-.08,y,z+dz*.09-.08),(x+dx*.09+.08,y+.06,z+dz*.09+.08),'iron') for y in(y0+.6,(y0+y1)/2,y1-.4)]
@made('cadre-neon','Cadre de néon','affiches et enseignes')
def neonframe(ax,c,sg,a,b,y0,y1,mat,v,o=.12):
    P=lambda u,y:(c+sg*o,y,u) if ax=='x' else (u,y,c+sg*o); lit(v,lambda:[g.bar(P(*p),P(*q),.025,mat) for p,q in(((a,y0),(b,y0)),((b,y0),(b,y1)),((b,y1),(a,y1)),((a,y1),(a,y0)))])
@made('store','Store rayé','facades',False,lambda ax,c,sg,*a:facing(ax,sg))
def awning(ax,c,sg,a,b,y,d,mats,drop=.45):
    n=max(2,round((b-a)/.5)); s=(b-a)/n; P=lambda u,h,o:(c+sg*o,h,u) if ax=='x' else (u,h,c+sg*o)
    for i in range(n):
        m=mats[i%2]; q=(P(a+i*s,y-drop,d),P(a+(i+1)*s,y-drop,d),P(a+(i+1)*s,y,0),P(a+i*s,y,0)); r=(P(a+i*s,y-drop-.2,d),P(a+(i+1)*s,y-drop-.2,d),P(a+(i+1)*s,y-drop,d),P(a+i*s,y-drop,d))
        for t in(q,r): t=t if (sg>0)==(ax=='z') else (t[1],t[0],t[3],t[2]); g.quad(*t,m); g.quad(t[1],t[0],t[3],t[2],m)
WHITE=(1.5,1.5,1.5)
def facades():
    # ---- la banque
    for x in(-13.6,-10.6,-4.4,-1.4):
        own(round(x-.4,2),0,-6.1)
        with thing('colonne','Colonne de la banque','banque',solid=True): g.box((x-.42,0,-6.12),(x+.42,.3,-5.28),'limestone','B'); g.lathe((x,.3,-5.7),[(.42,0),(.42,.1),(.35,.18),(.31,4.35),(.36,4.42),(.42,4.6)],'limestone',12); g.box((x-.44,4.88,-6.14),(x+.44,5.2,-5.26),'limestone','T')
    with thing('fronton','Fronton de la banque','banque'): prism([(-15.2,T),(.2,T),(.2,T+.15),(-7.5,T+1.9),(-15.2,T+.15)],-7,-5,'limestone'); prism([(-13.2,T+.25),(-1.8,T+.25),(-7.5,T+1.5)],-4.99,-4.97,'stone'); lit((.5,.42,.2),lambda:g.lathe((-7.5,T+.75,-4.95),[(.42,0),(.42,.06),(.3,.08)],'gold',14,'z')); wall_sign('clock',('z',-4.89,1),-7.85,-7.15,T+.4,T+1.1,.03,None,(.4,.4,.35)) if 0 else None
    wall_sign('bank',('z',-5,1),-12.3,-2.7,5.75,6.95,.03,None,(.16,.14,.1)); ledge('z',-5,1,-15.2,.2,7.35); ledge('z',-5,1,-15.1,.1,5.2,d=.1,h=.12); wall_sign('bank2',('z',-7,1),-10.2,-4.8,3.62,4.24,.03,None)
    frame('z',-7.2,-8.7,-6.3,3,mat='gold',w=.12); [sill('z',-7.2,a,b,1,3) for a,b in((-12.6,-10.6),(-4.4,-2.4))]; sill('x',-.2,-12.8,-11,1.1,2.5); sill('x',-.2,-18.6,-17,U+1,U+2.4); frame('x',-.2,-18,-16.2,2.6); frame('z',-19.8,-4.2,-2.4,2.6)
    frame('x',-14.8,-16.2,-14.6,2.4,U); ledge('x',0,1,-20,-5,T-.2); ledge('x',-15,-1,-20,-5,T-.2); ledge('z',-20,-1,-15,0,T-.2); rows(('x',0,1),-10.6,-7.4,(4.9,),2.6,.95,.2); rows(('x',0,1),-16.6,-11,(4.9,),2.6,.95,.4); rows(('x',-15,-1),-13.6,-7,(4.9,1.4),2.6,.95,.3); [window(on,('z',-20,-1),a,4.8,.95) for on,a in((True,-13.5),(False,-8.95),(True,-1.85))]
    # (le trou des dynamiteurs : briques arrachees, suie)
    for a,y,s in((-18.9,.3,.2),(-18.95,.9,.25),(-18.86,1.5,.22),(-17.0,.4,.24),(-16.98,1.1,.2),(-17.05,1.75,.24),(-18.5,2.2,.26),(-17.9,2.26,.3),(-17.4,2.18,.22)): g.box((-15.06,y-s/2,a-s/2),(-14.55,y+s/2,a+s/2),'grime' if s>.23 else 'stone')
    for x,z,s in((-15.5,-19.2,.24),(-15.8,-18.95,.16),(-15.35,-16.7,.2),(-14.2,-18.95,.0),(-15.9,-16.55,.13)): s and (g.at(x,0,z,R()*90),g.box((-s,0,-s*.7),(s,s*.8,s*.7),'limestone','B'),g.home())
    wall_sign('thanks',('x',-15,-1),-16.75,-15.1,1.1,1.62,.03)
    # ---- l'epicerie et son porche
    S=('z',-5,1); wall_sign('deli',S,-28.8,-20.4,2.86,4.34,.06,'dark',(.2,.16,.1)); [wall_sign('delifront',S,a,a+3.2,.75,2.67,.04,'green',(.32,.26,.16)) for a in(-29.3+.15,-23.4)]; wall_sign('door',S,-25.55 if 0 else -23.6+.0,-23.5,0,.1,.03,None) if 0 else None
    bx('z',-5,-4.9,-29.4,-19.6,0,.7,'panel'); [ledge('z',-5,1,p,q,U-.05,d=.12) for p,q in((-32,-28.88),(-20.32,-19))]; frame('z',-5.2,-31.6,-29.8,2.8,sides=(1,),mat='limestone'); frame('z',-16.8,-31.6,-29.8,2.8,sides=(-1,),mat='limestone'); wall_sign('cross',('x',-29.8,-1),-14.2,-13,1.5,2.1,.03)
    for z in(-15,-12,-9,-6.6): g.box((-31.6,2.62,z-.1),(-29.8,2.8,z+.1),'beam','T')
    rows(('x',-19,1),-13.5,-5.4,(1.3,),2.7,1.0,.4); wall_sign('irondoor',('x',-19,1),-16.3,-15.2,0,2.2,.05,'iron'); wall_sign('irondoor',('z',-17,-1),-22.4 if 0 else -20.8,-19.7,0,2.2,.05,'iron')
    # ---- l'hotel
    S=('z',5,-1); wall_sign('hotelb',S,-9.3,-4.7,2.81,3.51,.08,'gold',(.75,.6,.4)); frame('z',5.2,-8,-6,2.6); [sill('z',5.2,a,b,1,2.4) for a,b in((-11.4,-9.6),(-4.4,-2.6))]; [sill('z',5.2,a,b,U+1,U+2.4) for a,b in((-9.4,-7.8),(-4.6,-3))]; sill('x',-.2,8,9.8,1,2.4); [sill('x',-.2,a,b,U+1,U+2.4) for a,b in((7.8,9.4),(16,17.6))]; sill('z',18.8,-11.4,-9.8,U+1,U+2.4)
    window(True,S,-13.0,U+1); window(True,S,-6.7,U+1); sill('z',5.2,-12.8,-11.8,1,2.4); [awning('z',5,-1,a,b,2.85,.8,('red','cream')) for a,b in((-11.6,-9.8+.3),(-4.5,-2.5))]
    ledge('z',5,-1,-14,0,U-.1,d=.12); ledge('x',0,1,5,19,U-.1,d=.12); [ledge('z',5,-1,-14,.2,T-.1,h=.26,d=.22),ledge('x',0,1,4.8,19,T-.1,h=.26,d=.22),ledge('z',19,1,-14,0,T-.1)]
    rows(('x',0,1),10.4,15.6,(U+1,),2.5,.95,.5); window(True,('x',0,1),6.0,U+1,.95); wall_sign('poster2',('x',0,1),11.6,12.75,.9,2.62,.02,None); window(True,('x',0,1),17.2,1.1,.95); frame('x',-.2,14,15.8,2.6); frame('x',-13.8,12.6,14.2,2.6); frame('z',18.8,-4,-2.2,2.6); frame('x',-13.8,12.1,13.8,2.4,U); rows(('z',19,1),-9.4,-.6,(U+1,),2.6,.95,.4); window(True,('z',19,1),-12.8,1.1,.95); window(False,('z',19,1),-7.8,1.1,.95)
    window(True,('x',-14,-1),15.75,U+1,.95); window(True,('x',-14,-1),17.4,U+1,.95); window(False,('x',-14,-1),9.2,1.2,.95); window(True,('x',-14,-1),6.6,1.2,.95); wall_sign('vac',('x',-14,-1),10.2,12.0,2.35,2.69,.06,'iron',WHITE)
    # l'enseigne verticale, deux faces, au coin de la rue
    with thing('enseigne-hotel','Enseigne verticale de l’hôtel','affiches et enseignes'): x,z0,z1,y0,y1=-1.6,3.75,4.9,4.35,8.55; g.box((x-.12,y0,z0),(x+.12,y1,z1),'iron'); g.glow=WHITE; g.sign((x+.13,y0+.06,z1-.05),(x+.13,y0+.06,z0+.05),(x+.13,y1-.06,z0+.05),(x+.13,y1-.06,z1-.05),'hotelv'); g.sign((x-.13,y0+.06,z0+.05),(x-.13,y0+.06,z1-.05),(x-.13,y1-.06,z1-.05),(x-.13,y1-.06,z0+.05),'hotelv'); g.glow=(0,0,0); [g.box((x-.05,y,z1),(x+.05,y+.1,5.02),'iron') for y in(y0+.3,y1-1.6)]
    lit((1.6,.4,.3),lambda:[g.bar((x+a,y0-.02,z0-.02),(x+a,y1+.02,z0-.02),.03,'neonr') for a in(-.1,.1)])
    # ---- la blanchisserie
    S=('z',5,-1); wall_sign('laundry',S,-30.4,-22.8,2.72,4.3,.08,'cream',(.35,.4,.3)); frame('z',5.2,-21.6,-19.8,2.6,mat='green'); [sill('z',5.2,a,b,.9,2.5,'cream') for a,b in((-30.6,-28.2),(-26.6,-24.2))]; sill('x',-18.2,7.6,9.4,1,2.4); frame('x',-18.2,12.4,14.2,2.6); frame('z',15.8,-27.4,-25.6,2.6); neonframe('z',5,-1,-22.0,-19.4,2.86,3.5,'neong',(.5,1.6,.8)); wall_sign('laund2',S,-21.9,-19.5,2.92,3.44,.06,None,(.5,.6,.5))
    rows(S,-31.6,-18.4,(5.2,),2.2,1.05,.5); rows(('x',-18,1),5.4,15.8,(5.0,),2.6,.95,.45,((11.8,14,0,99),)); sill('x',-18.2,10.4,11.4,1,2.4); wall_sign('irondoor',('z',16,1),-24.9 if 0 else -24.8,-23.75,U,U+2.1,.05,'iron'); rows(('z',16,1),-22.8,-18.6,(5.1,),2.1,.95,.5); window(True,('z',16,1),-20.05,1.0,.9); window(False,('z',16,1),-29.9,1.2,.95)
    ledge('z',5,-1,-32,-18,T-.1,h=.26,d=.2); ledge('x',-18,1,5,16,T-.1,d=.14); ledge('z',16,1,-30.1,-18,T-.1,d=.14); wall_sign('poster3',('x',-18,1),14.55,15.75,.7,2.5,.02,None)
    # ---- le garage
    S=('z',-7,1); wall_sign('garage',S,10.4,18.0,3.95,5.375,.1,'iron',WHITE); wall_sign('garage2',S,11.8,16.6,3.42,3.81,.04,None,(.3,.28,.2)); neonframe('z',-7,1,10.2,18.2,3.8+.05,5.48,'neonb',(.4,.9,1.7),.14); frame('z',-7.2,9.5,13,3.2,mat='iron',w=.16); frame('z',-7.2,15,18.5,3.2,mat='iron',w=.16); sill('z',-7.2,20,21.8,1.1,2.5); sill('x',8.2,-13.6,-11.8,1.1,2.5); frame('x',22.8,-9.7,-7.9,2.6,mat='iron'); frame('x',8.2,-18.6,-16.8,2.6,mat='iron'); frame('z',-19.8,14.6,16.4,2.6,mat='iron'); frame('x',22.8,-18.6,-16.9,2.4,U,mat='iron')
    [g.lathe((a,3.0,-7.28),[(.2,0),(.2,b-a)],'tin',9,'x') for a,b in((9.55,12.95),(15.05,18.45))]; rows(S,8.4,22.8,(5.7,),2.4,.9,.3); ledge('z',-7,1,8,23.1,T-.1,h=.26,d=.2); ledge('x',8,-1,-20,-7,T-.1,d=.14); ledge('x',23,1,-20,-7,T-.1,d=.14)
    rows(('x',8,-1),-19.6,-7.4,(4.8,),2.5,1.1,.3); sill('x',8.2,-10.6,-9.6,1.1,2.5); rows(('x',23,1),-15.8,-7.4,(4.9,),2.6,1.0,.35); rows(('z',-20,-1),8.4,22.6,(4.8,),2.5,1.0,.35); wall_sign('slow',('z',-7,1),13.2,14.8 if 0 else 14.0+.8,.3,1.1 if 0 else 1.9,.02,None); wall_sign('poster2',('x',8,-1),-9.2 if 0 else -15.6,-14.4,.8,2.6,.02,None); wall_sign('ghost',('x',23,1),-15.8,-10.9,.7 if 0 else 1.0,3.94,.02,None) if 0 else None
    # ---- les pompes funebres, la vinaigrerie
    S=('z',5,-1); wall_sign('funeral',S,8.5,15.9,2.82,4.4,.08,'gold',(.3,.26,.18)); frame('z',5.2,11,12.8,2.6,mat='black'); [sill('z',5.2,a,b,.9,2.5,'black') for a,b in((8.8,10.6),(13.4,15.4))]; wall_sign('wait',S,13.55,15.25,1.75,2.28,-.32 if 0 else .08,'iron',WHITE); frame('x',8.2,8.4,10.2,2.6,mat='black')
    [own(round(x-.24,2),0,4.48) for x in(8.45,15.85)]
    [g.lathe((x,0,4.72),[(.2,0),(.26,.42),(.22,.45)],'stone',8,cap='leaf') or g.lathe((x,.44,4.72),[(.24,0),(.02,1.1)],'leaf',7,caps=(0,0)) for x in(10.8 if 0 else 8.45,15.85)]
    frame('z',5.2,19,20.8,2.6,mat='wood'); wall_sign('stockdoor',S,16.6,18.75,.02,2.2,.05,'iron'); g.box((16.2,2.75,4.72),(23.8,3.3,5.0),'dark','S'); wall_sign('vinegar',('z',4.72,-1),18.6,19.6,2.78,3.26,.01,None); wall_sign('vinegar',('z',4.72,-1),20.4,21.4,2.78,3.26,.01,None); window(False,S,21.6,.9,1.0); wall_sign('poster1',S,22.95,23.85,.9,2.25,.02,None)
    [ledge('z',5,-1,p,q,U-.1,h=.22,d=.16) for p,q in((8,8.42),(15.98,24))]; ledge('x',8,-1,5,19,U-.1,d=.14); ledge('x',24,1,5,11.8,U-.1,d=.14); ledge('z',19,1,8,14.4,U-.1,d=.14); rows(('x',8,-1),10.8,18.8,(1.3,),2.7,1.0,1,see=(None,'rouge')); window(True,('x',8,-1),5.5,1.3,.8)
    frame('x',23.8,11.7,13.4,2.6,mat='iron'); frame('z',18.8,12.2,14,2.6,mat='iron'); wall_sign('artists',('z',19,1),12.1,14.1,2.88,3.25,.05,'gold',(1.0,.8,.5)); rows(('z',19,1),8.2,12,(1.4,),1.9,.9,.5); neonframe('x',24,1,11.3 if 0 else 11.45,13.65,2.86,3.3 if 0 else 3.35,'neonp',(1.7,.5,1.1)); wall_sign('arrow',('x',24,1),11.7,13.3 if 0 else 13.0,2.9,3.32 if 0 else 3.3,.05,None,(1.2,.7,.9)); wall_sign('poster3',('x',24,1),9.4,10.6,.8,2.6,.02,None); window(True,('x',24,1),6.4,1.3,1.0); wall_sign('nodoor',('z',19,1),14.3 if 0 else 21.6,23.6,1.5,1.87,.03,None)
    # ---- le cinema
    with thing('marquise','Marquise du cinéma','facades'): lo,hi=own(27,3.2,-5); g.box((lo[0],3.2,lo[2]),(hi[0],3.9,hi[2]),'cream','N'); wall_sign('marquee',('z',-3.4,1),27.2,29.5,3.25,3.85+.05,.03,'red',(1.1,1.0,.8)); wall_sign('marquee',('z',-3.4,1),29.6,31.9,3.25,3.9,.03,'red',(1.1,1.0,.8)); wall_sign('marquee',('x',27,-1),-4.95,-3.45,3.3,3.78,.03,'red',(1.1,1.0,.8))
    with thing('ampoules-marquise','Ampoules de la marquise','affiches et enseignes'): lit((1.8,1.5,.8),lambda:[ball((27.25+i*.42,3.16,-3.6),.05,'bulb',5) for i in range(12)]+[ball((27.2,3.16,-4.8+i*.4),.05,'bulb',5) for i in range(3)]); wall_sign('bijou',('z',-5,1),27.7,31.3,4.4,5.9,.12,'iron',WHITE); neonframe('z',-5,1,27.5,31.5,4.25,6.05,'neonp',(1.7,.5,1.1),.16)
    x,z0,z1,y0,y1=27.0,-4.3,-4.98,4.2,8.6; g.box((26.6,4.2,-4.98),(26.95,8.9,-4.7),'iron') if 0 else None
    wall_sign('poster1',('z',-5,1),27.35,28.75,.6,2.7,.05,'gold',(.25,.2,.15)); wall_sign('poster2',('z',-5,1),30.3,31.7,.6,2.7,.05,'gold',(.25,.2,.15)); wall_sign('door',('z',-5,1),28.95,29.5+.0,0,2.3,.03,'gold'); wall_sign('door',('z',-5,1),29.55,30.1,0,2.3,.03,'gold'); rows(('z',-5,1),27.2,31.9,(6.7,),2.2,1.05,.5,see=('cabine',None)); ledge('z',-5,1,27,32,8.8,h=.26,d=.2)
    rows(('x',27,-1),-22.6,-5.4,(1.3,4.2,6.6),2.5,1.0,.42,((-18,-14,0,3),)); wall_sign('irondoor',('x',27,-1),-16.6,-15.4,0,2.3,.05,'iron'); ledge('x',27,-1,-23,-5,3.6,d=.12); ledge('x',27,-1,-23,-5,8.8)
    # ---- l'immeuble d'en face
    rows(('x',28,-1),5.4,22.6,(4.4,6.7),2.4,1.0,.42); rows(('x',28,-1),5.4,9.4,(1.3,),2.2,1.0,.5); wall_sign('ghost',('x',28,-1),10.2,14.9,.5,3.3,.02,None); wall_sign('door',('x',28,-1),19.2,20.4,0,2.3,.05,'limestone'); wall_sign('wanted',('x',28,-1),18.0,18.8,1.0,2.05,.02,None); ledge('x',28,-1,5,23,8.8); rows(('z',5,-1),28.2,31.8,(1.2,4.4,6.7),1.8,1.0,.5); ledge('z',5,-1,28,32,8.8)
    # ---- les murs qui ferment le quartier
    busy={-23:[(p,q,0,3) for p,q in((-22.8,-20.6),(-3.4,-.6),(15.1,17.9),(-6.2,-3.8),(17.2,20))],23:[(p,q,0,3) for p,q in((-14.4,-11.6),(-31,-28.2),(-9.6,-6.8),(-25.9,-23.3),(13.3,15.9),(15.9,22.3),(10.3,13.6))]}
    for a,b in((-31.8,-.2),(8.2,31.8)):
        for c,sg in((-23,1),(23,-1)):
            A,B=(a,b) if a<0 else (a,27 if c<0 else 28); lows=()
            rows(('z',c,sg),A,B,(4.3,6.7),2.55,1.05,.45); rows(('z',c,sg),A,B,(1.3,),5.1,1.0,.5,busy[c]); ledge('z',c,sg,A,B,8.8,h=.24,d=.18); ledge('z',c,sg,A,B,3.6,d=.1,h=.14)
    for c,sg in((-32,1),):
        rows(('x',c,sg),-22.8,-17.2,(1.4,4.3,6.7),2.6,1.0,.45); rows(('x',c,sg),-16.4,-5.4,(5.0,7.0),2.6,1.0,.45); rows(('x',c,sg),16.4,22.8,(1.4,4.3,6.7),2.2,1.0,.45); ledge('x',c,sg,-23,-5,8.8); ledge('x',c,sg,16.2,23,8.8)
    for x,z in((-21.7,-23),(-2,-23),(16.5,-23),(-13,23),(-29.6,23)): wall_sign('door',('z',z,1 if z<0 else -1),x-.6,x+.6,.17,2.45,.05,'limestone'); g.box((x-.8,0,min(z,z+(.35 if z<0 else -.35))),(x+.8,.16,max(z,z+(.35 if z<0 else -.35))),'limestone')
    for x,z,n in((-5,-23,'wanted'),(18.6,-23,'poster2'),(-8.2,23,'poster1'),(3.2 if 0 else -24.6,23,'wanted'),(14.6,23,'wanted')): w=1.24 if n=='wanted' else 1.19; wall_sign(n,('z',z,1 if z<0 else -1),x-w/2,x+w/2,.9,.9+w*SIGNS[n][3]/SIGNS[n][2],.02,None)
    wall_sign('ghost',('z',23,-1),16.8,21.4,.6,3.36,.02,None); wall_sign('hush',('z',23,-1),10.9 if 0 else 11.0,13.0,1.4,2.05,.03)
    for x,z,y1,dx,dz in((-14.9 if 0 else -15,-7.4,7.3,-1,0),(-14,18.7,7.4,-1,0),(-18,5.3,7.4,1,0),(0,18.8,7.4,1,0),(8,-19.7,7.4,-1,0),(23,-7.3,7.4,1,0),(24,5.4,3.6,1,0),(8,18.7,3.6,-1,0),(27,-22.6,8.7,-1,0),(28,22.6,8.7,-1,0),(-19,-5.4,3.7,1,0),(-9.6,-23,8.7,0,1),(22.6,23,8.7,0,-1)): drain(x,z,0,y1,dx,dz)
@made('reverbere','Réverbère','rue',True)
def lamp(x,z):
    lo,hi=own(round(x-.18,2),0,round(z-.18,2)); g.lathe((x,0,z),[(.2,0),(.2,.12),(.13,.22),(.11,.8),(.07,.9),(.055,3.7),(.1,3.78),(.06,3.9)],'iron',8); g.lathe((x,3.9,z),[(.08,0),(.2,.1),(.2,.12)],'iron',6); lit((2.2,1.7,1.0),lambda:g.lathe((x,4.02,z),[(.17,0),(.23,.42)],'bulb',6,caps=(0,0))); g.lathe((x,4.44,z),[(.28,0),(.2,.1),(.05,.22),(.02,.34)],'iron',6)
def named_blob(x,z,r,y):
    with thing('flaque','Flaque','rue'): blob(x,z,r,'puddle',y,seed=int(r*10))
def furniture():
    for x,z in DATA['posts']: lamp(x,z)
    # l'horloge du carrefour
    lo,hi=own(3,D,-1); clock=thing('horloge','Horloge du carrefour','rue',solid=True); clock.__enter__(); g.box((3,D,-1),(5,.12,1),'stone','B'); g.box((3.1,.12,-.9),(4.9,.8,.9),'limestone','B'); g.box((3.0,.8,-1),(5,.95,1),'stone'); [g.box((4-.5,.25,s*.9-.02),(4+.5,.7,s*.9+.02),'stone') for s in(-1,1)]
    lo,hi=own(3.65,.95,-.35); g.lathe((4,.95,0),[(.35,0),(.34,.2),(.2,.32),(.17,1.9),(.24,2.0),(.3,2.1)],'iron',8); g.box((3.62,3.05,-.38),(4.38,3.95,.38),'iron'); [wall_sign('clock',w,a,b,3.1,3.9,.01,None,(1.0,.9,.62)) for w,a,b in((('z',.38,1),3.63,4.37),(('z',-.38,-1),3.63,4.37),(('x',4.38,1),-.37,.37),(('x',3.62,-1),-.37,.37))]; g.lathe((4,3.95,0),[(.5,0),(.42,.08),(.12,.3),(.03,.55)],'copper',8)
    for a in range(4): t=a*pi/2+pi/4; g.lathe((4+.82*cos(t),.95,.82*sin(t)),[(.06,0),(.05,.0),(.09,.1),(.02,.2)],'iron',6)
    clock.__exit__(None,None,None)
    # le kiosque
    with thing('kiosque','Kiosque à journaux','rue',solid=True): lo,hi=own(-26,0,-5); x0,z0,x1,z1=-26,-5,-23.8,-3.7; g.box((x0,0,z0),(x1,.9,z1),'green','B'); g.box((x0,.9,z0),(x0+.1,2.2,z1),'green'); g.box((x1-.1,.9,z0),(x1,2.2,z1),'green'); g.box((x0+.1,.9,z0),(x1-.1,2.2,z0+.1),'green'); g.box((x0-.06,.86,z1-.5),(x1+.06,.94,z1+.04),'wood'); g.box((x0+.1,.95,z1-.75),(x1-.1,2.2,z1-.7),'dark'); wall_sign('kiosk',('z',z1-.7,1),x0+.2,x1-.2,.97,2.17,.02,None,(.55,.5,.4)); g.box((x0-.12,2.2,z0),(x1+.12,2.32,z1+.2),'green'); g.box((x0-.05,2.32,z0),(x1+.05,2.5,z1+.1),'cream'); wall_sign('kiosk2',('z',z1+.1,1),x0+.2,x1-.2,2.35,2.67,.08,'cream',(.6,.55,.45)); [wall_sign('news',('z',z1+.04,1),x0+.1+i*.52,x0+.52+i*.52,.32,.84,.02,None) for i in range(4)]; [g.box((x0+.2+i*.5,.94,z1-.42),(x0+.55+i*.5,1.0+.05*(i%3),z1-.08),'paper') for i in range(4)]
    # la cabine
    with thing('cabine','Cabine téléphonique','rue',180,solid=True): lo,hi=own(27.4,0,3.9); x0,z0,x1,z1=27.4,3.9,28.4,4.9; [g.box((x,0,z),(x+.1,2.2,z+.1),'red') for x in(x0,x1-.1) for z in(z0,z1-.1)]; g.box((x0,2.2,z0),(x1,2.4,z1),'red'); g.box((x0,0,z0),(x1,.5,z1),'red','T'); [wall_sign('phone',w,a,b,2.2,2.4,.02,None,(.8,.75,.6)) for w,a,b in((('z',z0,-1),27.5,28.3),(('x',x0,-1),4.0,4.8),(('x',x1,1),4.0,4.8))]; g.box((x0+.05,.5,z0+.05),(x1-.05,2.2,z1-.05),'glass','TB'); lit((.5,.42,.25),lambda:g.box((x0+.3,2.0,z0+.02),(x1-.3,2.08,z0+.045),'bulb')); [g.box((x0+.04,y,z0+.02),(x1-.04,y+.05,z0+.06),'red') for y in(1.05,1.6)]; [g.box((x0+.02,y,z0+.04),(x0+.06,y+.05,z1-.04),'red') for y in(1.05,1.6)]
    # la bouche d'incendie, et la fontaine a chevaux ratee
    for x,z in((9.6,3.5),(-16.4,-3.9)):
        own(x,0,z)
        with thing('bouche-incendie','Bouche d’incendie','rue',solid=True): g.lathe((x+.2,0,z+.2),[(.17,0),(.17,.08),(.12,.1),(.12,.5),(.15,.52),(.15,.58),(.1,.7),(.03,.8)],'red',8); [g.lathe((x+.2+(.08 if s>0 else -.2),.4,z+.2),[(.06,0),(.06,.12)],'gold',6,'x') for s in(-1,1)]; g.lathe((x+.2,.38,z+.28),[(.08,0),(.08,.12)],'gold',6,'z')
    # les pompes a essence
    for x in(13.7,14.3):
        own(round(x-.3,2),0,-5.9)
        with thing('pompe-essence','Pompe à essence','rue',solid=True): g.box((x-.27,0,-5.87),(x+.27,.2,-5.33),'stone','B'); g.box((x-.22,.2,-5.82),(x+.22,1.35,-5.38),'red'); wall_sign('pump',('z',-5.38,1),x-.18,x+.18,.62,1.24,.01,None,(.35,.32,.28)); g.lathe((x,1.35,-5.6),[(.1,0),(.1,.12)],'chrome',6); lit((1.3,1.2,.9),lambda:g.lathe((x,1.47,-5.6),[(.05,0),(.2,.1),(.2,.3),(.05,.42)],'foam',8)); g.bar((x-.24,1.1,-5.6),(x-.27,.5,-5.55),.02,'rubber')
    # les barrieres des quatre bouts de rue
    for x0,z0,x1,z1 in((-32,-5,-31.6,5),(31.6,-5,32,5),(0,-23,8,-22.6),(0,22.6,8,23)):
        own(x0,D,z0); long=x1-x0>2; a,b=(x0,x1) if long else (z0,z1); c=(z0+z1)/2 if long else (x0+x1)/2; n=int((b-a)/2)
        e=thing('barriere','Barrière de travaux','rue',0 if long else 90,True); e.__enter__()
        for i in range(n):
            p,q=a+i*2+.05,a+i*2+1.95; ins=1 if c<0 else -1
            for y0,y1 in((.12,.45),(.6,.95)):
                bxx=lambda u0,u1,o0,o1,y0,y1,m:g.box(*(((u0,y0,o0),(u1,y1,o1)) if long else ((o0,y0,u0),(o1,y1,u1))),m); bxx(p,q,c-.05,c+.05,y0,y1,'white'); u=p+.2
                while u<q-.25: bxx(u,u+.3,c-.058,c+.058,y0,y1,'red'); u+=.62
            [bxx(u,u+.1,c-.16,c+.16,D,1.0,'wood') for u in(p+.1,q-.2)]
            if i%2==0: lit((1.7,.5,.2),lambda:ball(((p+q)/2,1.03,c) if long else (c,1.03,(p+q)/2),.11,'neonr',6)); g.lathe(((p+q)/2,.93,c) if long else (c,.93,(p+q)/2),[(.07,0),(.09,.04)],'iron',6)
        m=(a+b)/2; s=1 if c<0 else -1; wall_sign('works',('z' if long else 'x',c+s*.16,s),m-1.0,m+1.0,.1,.93,.03); e.__exit__(None,None,None)   # (devant les poteaux)
    # plaques d'egout, flaques, papiers
    for x,y,z in DATA['vents']:
        e=thing('plaque-egout' if y<-.1 else 'grille-aeration','Plaque d’égout' if y<-.1 else 'Grille d’aération','rue'); e.__enter__()
        if y<-.1: g.lathe((x,D+.004,z),[(.42,0),(.4,.012)],'iron',12); [g.box((x-.28,D+.012,z-.2+i*.12),(x+.28,D+.02,z-.16+i*.12),'black') for i in range(4)]
        else: g.box((x-.4,.0,z-.3),(x+.4,.02,z+.3),'iron'); [g.box((x-.34,.015,z-.24+i*.11),(x+.34,.026,z-.19+i*.11),'black') for i in range(5)]
        e.__exit__(None,None,None)
    for x,z,r in((-27.5,-1.4,1.1),(-21.6,.2,.9),(-15.8,1.9,1.2),(-6,-2.2,1.0),(-1.6,-.6,1.1),(1.9,1.9,.7),(6,-3.0,.9),(8.7,2,1.2),(16.7,.4,1.1),(22.9,-2.3,.9),(29.6,1.1,1.2),(24,1.2,.8),(5.2,-12.6,1.0),(2.3,-19,1.0),(5.5,-20.6,.9),(3,5.6,.9),(5.7,8.0,1.0),(3.6,14.6,1.1),(5.2,20,1.1)): named_blob(x,z,r,D+.006)
    for x,z,r in((-16.8,-7.4,.9),(-17.5,-16.6,1.0),(-9,-21.6,1.1),(-24,-19.6,.9),(-29.4,-19.8,.9),(-30.7,-8,.6),(-16.9,9.4,.9),(-16.6,17.8,1.0),(-8,20.6,1.1),(-24.6,18.8,1.3),(-29.6,22,.9),(-1.6,21.2,.9),(9.4,-21.4,1.0),(18,-21.8,1.1),(25.2,-19.6,.9),(24.7,-10,.9),(25.8,8.6,1.0),(26.2,18.4,1.1),(18.6,21.8,1.2),(11,20.2,.9),(4.6 if 0 else 21.6,-5.8,.8),(18,3.9,.6),(-12,4,.6),(-24,3.9,.5)): named_blob(x,z,r,.006)
    for i in range(34):
        x,z=R()*62-31,R()*44-22; 
        if room(x,.3,z)!='out' or any(b['min'][0]-.3<x<b['max'][0]+.3 and b['min'][2]-.3<z<b['max'][2]+.3 and b['max'][1]>.2 for b in BLOCKS if not b.get('edge')): continue
        y=D if abs(z)<2.8 or 1.7<x<6.3 else 0; g.at(x,y+.008,z,R()*360); g.quad((-.14,0,.18),(.14,0,.18),(.14,0,-.18),(-.14,0,-.18),'paper',4); g.home()
    # caniveaux : une ligne claire au bord du trottoir
    for z in(-3,3): 
        for a,b in((-31.6,1.5),(6.5,31.6)): g.box((a,-.02,min(z,z+.14*(1 if z>0 else -1))),(b,.012,max(z,z+.14*(1 if z>0 else -1))),'stone','B')
    for x in(1.5,6.5):
        for a,b in((-22.6,-3),(3,22.6)): g.box((min(x,x+.14*(1 if x>4 else -1)),-.02,a),(max(x,x+.14*(1 if x>4 else -1)),.012,b),'stone','B')
    # passages cloutes
    for i in range(5):
        for x in(.15,7.0 if 0 else 6.75): g.quad((x,D+.006,-2.35+i*1.1),(x+1.1,D+.006,-2.35+i*1.1),(x+1.1,D+.006,-2.8+i*1.1),(x,D+.006,-2.8+i*1.1),'white') if x>6 or x<1 and 0 else None
        for z in(-4.3,3.4): x=1.9+i*.95; g.quad((x,D+.006,z+1.0),(x+.45,D+.006,z+1.0),(x+.45,D+.006,z),(x,D+.006,z),'white')
@made('mitrons','Mitrons de cheminée','toits')
def pot(x,y,z,n=2):
    for i in range(n): g.lathe((x+(i-(n-1)/2)*.42,y,z),[(.15,0),(.12,.5),(.16,.56),(.16,.62)],'orange',7,cap='black')
@made('linge-tendu','Linge tendu entre deux murs','ruelles')
def line(a,b,sag,items):
    a,b=V(a),V(b); m=8; P=[a.lerp(b,i/m)-V((0,sag*4*(i/m)*(1-i/m),0)) for i in range(m+1)]; [g.bar(p,q,.012,'rope') for p,q in zip(P,P[1:])]; d=(b-a).normalized()
    for t,w,h,mat in items:
        p=a.lerp(b,t)-V((0,sag*4*t*(1-t),0)); u=d*w/2; q=(p-u-V((0,h,0)),p+u-V((0,h,0)),p+u,p-u); g.quad(*q,mat,4); g.quad(q[1],q[0],q[3],q[2],mat,4)
def roofs():
    for x,y,z,n in((-23.4,U+1.8,-9,2),(-9.9,T+1.9,13.9,2),(-4,T+1.9,8.2,2),(-21.8,T+1.9,8.2,2),(11,U+1.9,11,2),(21.1,U+1.4,8.6,3)): pot(x,y,z,n)
    # verrieres basses et lanterneau du bar
    for x,z in((-10.4,7.8),(-25.6,8.6)):
        e=thing('verriere','Verrière de toit','toits',solid=True); e.__enter__(); lo,hi=own(x,T,z); g.box(lo,(hi[0],lo[1]+.7,hi[2]),'tin','BT'); g.box((lo[0]-.04,lo[1]+.7,lo[2]-.04),(hi[0]+.04,lo[1]+.78,hi[2]+.04),'iron','T'); m=(lo[2]+hi[2])/2; y=lo[1]+.78; lit((.5,.38,.2),lambda:(g.quad((lo[0],y,hi[2]),(hi[0],y,hi[2]),(hi[0],hi[1],m),(lo[0],hi[1],m),'lit'),g.quad((hi[0],y,lo[2]),(lo[0],y,lo[2]),(lo[0],hi[1],m),(hi[0],hi[1],m),'lit'),g.quad((hi[0],y,hi[2]),(hi[0],y,lo[2]),(hi[0],hi[1],m),(hi[0],hi[1],m),'lit'),g.quad((lo[0],y,lo[2]),(lo[0],y,hi[2]),(lo[0],hi[1],m),(lo[0],hi[1],m),'lit'))); g.bar((lo[0],hi[1],m),(hi[0],hi[1],m),.03,'iron'); e.__exit__(None,None,None)
    with thing('lanterneau','Lanterneau du bar','toits',solid=True): lo,hi=own(14.6,U,13); g.box(lo,(hi[0],lo[1]+.45,hi[2]),'brick','BT'); y=U+.45; m=(lo[2]+hi[2])/2; lit((.75,.5,.32),lambda:(g.quad((lo[0],y,hi[2]),(hi[0],y,hi[2]),(hi[0],hi[1],m),(lo[0],hi[1],m),'lit'),g.quad((hi[0],y,lo[2]),(lo[0],y,lo[2]),(lo[0],hi[1],m),(hi[0],hi[1],m),'lit'),g.quad((hi[0],y,hi[2]),(hi[0],y,lo[2]),(hi[0],hi[1],m),(hi[0],hi[1],m),'lit'),g.quad((lo[0],y,lo[2]),(lo[0],y,hi[2]),(lo[0],hi[1],m),(lo[0],hi[1],m),'lit'))); g.bar((lo[0],hi[1],m),(hi[0],hi[1],m),.05,'iron'); g.box((lo[0]-.05,y-.05,lo[2]-.05),(hi[0]+.05,y+.02,hi[2]+.05),'iron','T')
    # panneau de reclame, tourne vers la rue
    with thing('panneau-toit','Panneau de réclame','toits',180,solid=True): lo,hi=own(10.6,round(U+.9,2),6.6); g.box(lo,hi,'dark'); g.glow=(.38,.36,.3); g.sign((hi[0]-.05,lo[1]+.05,lo[2]-.012),(lo[0]+.05,lo[1]+.05,lo[2]-.012),(lo[0]+.05,hi[1]-.05,lo[2]-.012),(hi[0]-.05,hi[1]-.05,lo[2]-.012),'board'); g.glow=(0,0,0); [g.bar((x,U,8.1 if 0 else 7.0),(x,U+3.4,6.97),.05,'beam') for x in(10.9,14,17.1)]; [g.box((lo[0]+.05,U+1.1+i*.62,hi[2]),(hi[0]-.05,U+1.2+i*.62,hi[2]+.03),'beam') for i in range(5)]
    for x in(10.7,13.8,16.95): own(x,U,6.6); g.box((x,U,6.6),(x+.35,U+.95,6.95),'beam','TB',rot=True)
    for x in(12,14,16): g.bar((x,U+3.7,6.7),(x,U+3.95,6.1),.02,'iron'); lit((1.4,1.2,.7),lambda:g.lathe((x,U+3.86,6.08),[(.05,.08),(.12,0)],'bulb',6))
    # chateau d'eau
    with thing('chateau-eau','Château d’eau','toits',solid=True): lo,hi=own(-6.4,round(T+2,2),13.8); cx,cz=(lo[0]+hi[0])/2,(lo[2]+hi[2])/2; g.box((lo[0],T+1.9,lo[2]),(hi[0],T+2.15,hi[2]),'beam'); g.lathe((cx,T+2.15,cz),[(1.66,0),(1.62,2.3)],'barrel',14,caps=(1,1)); [g.lathe((cx,T+2.15+y,cz),[(1.69-.02*y,0),(1.69-.02*y,.06)],'iron',14,caps=(0,0)) for y in(.2,.8,1.4,2.0)]; g.lathe((cx,T+4.45,cz),[(1.8,0),(.06,.8)],'tin',14)
    for x,z in((-6.4,13.8),(-3.35,13.8),(-6.4,16.85),(-3.35,16.85)): own(x,T,z); g.box((x,T,z),(x+.35,T+2,z+.35),'beam','TB',rot=True)
    for a,b in(((-6.2,13.97),(-3.2,13.97)),((-6.2,17.03),(-3.2,17.03))): g.bar((a[0],T+1.3,a[1]),(b[0],T+1.9,b[1]),.05,'beam'); g.bar((a[0],T+1.9,a[1]),(b[0],T+1.3,b[1]),.05,'beam')
    # linge sur les toits et au-dessus des ruelles
    L=lambda n,s:[(.12+i*.8/n,.5+.3*R(),.5+.5*R(),['white','cream','pink','blue','cloth','red'][(i+s)%6]) for i in range(n)]
    line((-14.2,6.3,16.97),(-17.8,6.4,15.4),.25,L(4,0)); line((-15.1,7.2,-8.4),(-18.8,5.2,-7.2),.2,L(4,2)); line((-18.9,4.55,-12.6),(-15.1,6.5,-11.4),.2,L(3,4)) ; line((23.1,6.6,-14),(26.9,6.9,-12.6),.25,L(4,1)); line((27.9,5.6,10.4),(24.2,4.55,8.4),.15,L(3,3)); line((27.9,6.8,15.45),(24.1,4.5,16.8),.2,L(3,5))
    # planches bien visibles : rives claires et cordes
    for x0,x1,z0,z1,y in((-19,-15,-16.2,-14.6,U),(-18,-14,12.1,13.7,T)): own(x0,round(y-.2,2),z0); n=6; [g.box((x0-.35-(.1 if i%2 else 0),y-.12-.03*(i%2),z0+.02+i*.265),(x1+.35+(.12 if i%3 else 0),y+.006*(i%2),z0+.26+i*.265),['wood','plank','crate'][i%3]) for i in range(n)]; [g.box((x0-.0,y-.2,z),(x1,y-.13,z+.1),'dark') for z in(z0+.15,z1-.25)]
    # aerations et antennes de fortune
    for x,y,z in((-29.8,U,-6.4),(-12.4,T,17.6),(-1.5,T,12),(-30,T,13.8),(-20,T,14.6),(9.4,U,17.4),(22.4,U,17)):
        with thing('aeration','Aération de toit','toits'): g.lathe((x,y,z),[(.12,0),(.12,.16),(.22,.17),(.18,.28),(.02,.33)],'tin',8)
def backyards():
    """lampes de ruelle : une potence vers le mur le plus proche ; lampes de plafond : un fil"""
    from mathutils.bvhtree import BVHTree
    v=[];f=[]
    for b in BLOCKS:
        if b.get('edge') or b.get('open') or b.get('rise'): continue
        (x0,y0,z0),(x1,y1,z1)=b['min'],b['max']; n=len(v); v+=[(x,y,z) for x in(x0,x1) for y in(y0,y1) for z in(z0,z1)]; f+=[tuple(n+i for i in q) for q in((0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3))]
    B=BVHTree.FromPolygons(v,f); posts={(round(x,2),round(z,2)) for x,z in DATA['posts']}
    for l in LIGHTS:
        x,y,z=l['at']; c=TONE[l['tone']]; hot=tuple(.5+1.5*q for q in c); m={'warm':'bulb','pale':'foam','red':'neonr','blue':'neonb','green':'neong','pink':'neonp'}[l['tone']]
        if (round(x,2),round(z,2)) in posts: continue
        if l.get('out'):
            if (round(x,1),round(y,1)) in((-1.6,6.4),(-7,3.3),(14.2,3.5),(14.2,4.4),(29.4,5.2),(29.4,3.0),(-25.6,3.2),(-24.6,3.1),(25,2.9),(14,7.2)): continue
            best=min(((B.ray_cast(V((x,y,z)),V(d),1.6)[3] or 9,d) for d in((1,0,0),(-1,0,0),(0,0,1),(0,0,-1))),key=lambda e:e[0])
            if best[0]>2: print('lampe sans mur',l['at']); continue
            e=thing('applique','Lampe de ruelle','ruelles',facing('x' if best[1][0] else 'z',-sum(best[1]))); e.__enter__(); d=V(best[1])*best[0]; p=V((x,y+.3,z)); g.bar(p,p+d,.025,'iron'); g.box(tuple(p+d-V((.07,.14,.07))),tuple(p+d+V((.07,.14,.07))),'iron'); g.lathe((x,y+.02,z),[(.26,0),(.1,.2),(.05,.3)],'iron',8,caps=(0,1)); lit(hot,lambda:ball((x,y,z),.1,m,6)); e.__exit__(None,None,None)
        else:
            h=B.ray_cast(V((x,y+.1,z)),V((0,1,0)),6)[3]
            if h is None: continue
            e=thing('suspension','Suspension','mobilier'); e.__enter__(); g.bar((x,y+.2,z),(x,y+.1+h,z),.012,'black'); s=.34 if l['size']>1.4 else .24; g.lathe((x,y+.03,z),[(s,0),(s*.4,.16),(.04,.22)],{'warm':'green','pale':'white'}.get(l['tone'],'black'),9,caps=(0,1)); lit(hot,lambda:ball((x,y,z),.09 if s<.3 else .13,m,6)); e.__exit__(None,None,None)
    # la cour : cordes a linge, cage a poules, velo ; le terrain vague
    line((-31.9,3.0,-21.4),(-19.5,2.5,-22.2),.3,[(.1+i*.1,.5,.6,['white','cream','pink','blue'][i%4]) for i in range(8)])
    for x,z,n in((-31.95,-19.4,1),): wall_sign('laund2',('x',-32,1),-20.72,-19.28,1.45,1.93,.02,None)
    for x,z,s in((-31.4,19.4,1.2),(-30.9,20.6,.9),(-23.6,17.9 if 0 else 22.8,1.0),(-19.6,22.7,.8),(-31.7,-17.5,.9),(-20,-22.9 if 0 else -17.4,.7)):
        g.at(x,0,z,R()*360,s)
        with thing('herbes','Touffe d’herbes folles','ruelles'): [g.quad((-.04+.1*i,0,.05*i),(.04+.1*i,0,.05*i),(.2+.1*i,.4,.1*i),(.1+.1*i,.4,.1*i),'leaf',4) or g.quad((.04-.1*i,0,.05*i),(-.04-.1*i,0,.05*i),(-.1-.1*i,.36,-.1*i),(-.2-.1*i,.36,-.1*i),'leaf',4) for i in(0,1)]; g.home()
