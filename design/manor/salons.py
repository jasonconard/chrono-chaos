"""Les meubles du rez-de-chaussee : hall, salle a manger, bibliotheque, musique, trophees, bureau, cuisine, couloirs.
Chaque piece recoit la largeur, la hauteur et la profondeur de sa boite (w, h, d), et son rang (n) pour varier ; elle regarde le sud (+z)."""
from outils import *
from outils import bx as b
# ---- le hall et les couloirs
@piece('armure','Armure debout','manoir',True)
def armour(g,w=.7,h=2.1,d=.6,n=0):
    s=h/2.1; b(g,-w/2,w/2,0,.16,-d/2,d/2,'woodd','B'); b(g,-w/2+.05,w/2-.05,.16,.20,-d/2+.05,d/2-.05,'velr','B'); m='silver' if n%3 else 'iron'
    for x in(-.12,.12): g.lathe((x*s,.20,.02),[(.06,0),(.085,.05),(.06,.10),(.085,.30),(.065,.42),(.095,.48),(.10,.74)],m,7,caps=(0,0)); b(g,x*s-.05,x*s+.05,.20,.27,-.03,.20,m,'B')
    g.lathe((0,.90*s,0),[(.20,0),(.13,.14),(.22,.42),(.23,.56),(.10,.66)],m,9,caps=(1,0)); g.lathe((0,.86*s,0),[(.22,-.08),(.17,.06)],'chrome' if n%2 else 'brass',9,caps=(0,0)); [g.ball((x*s,1.44*s,0),.115,m,7,4) for x in(-.25,.25)]
    g.lathe((0,1.55*s,.01),[(.09,0),(.13,.05),(.14,.20),(.10,.32),(.02,.38)],m,8,caps=(0,0)); b(g,-.085,.085,1.70*s,1.725*s,.10,.150,'black'); [b(g,-.05+i*.04,-.035+i*.04,1.61*s,1.66*s,.10,.145,'black') for i in range(3)]; g.spike((0,1.92*s,0),(0,2.06*s,-.10),.03,'velr',5)
    g.chain([(.25*s,1.42*s,0),(.29,1.16*s,.05),(.27,1.0*s,.16)],[.06,.05,.055],m,6); g.chain([(-.25*s,1.42*s,0),(-.29,1.16*s,.05),(-.20,1.02*s,.18)],[.06,.05,.055],m,6)
    with g.on(kind='thin'):
        if n%3==1: g.bar((.29,.2,.20),(.29,1.55*s,.20),.016,'woodl',5); g.ball((.29,1.70*s,.20),.13,'feather',7,5,1.4)   # un plumeau
        elif n%3==2: g.bar((.29,.2,.20),(.29,1.98*s,.20),.016,'woodd',5); g.slab([(.29,1.60*s,.21),(.29,1.60*s,.19)][:0] or [(.20,1.55*s,.205),(.31,1.62*s,.205),(.31,1.88*s,.205),(.17,1.92*s,.205)],.02,'chrome')
        else: g.bar((.29,.21,.20),(.29,1.35*s,.20),.02,'chrome',4); b(g,.18,.40,1.10*s,1.14*s,.18,.22,'brass')
@piece('horloge-parquet','Horloge de parquet','manoir',True)
def longcase(g,w=.7,h=2.4,d=.5,n=0):
    m=('woodd','wood','panel2')[n%3]; b(g,-w/2,w/2,0,.12,-d/2,d/2,m,'B'); b(g,-w/2+.04,w/2-.04,.12,h*.26,-d/2,d/2-.03,m,'B'); b(g,-w/2+.12,w/2-.12,h*.26,h*.70,-d/2,d/2-.09,m,'B'); b(g,-w/2+.03,w/2-.03,h*.26,h*.29,-d/2,d/2-.02,m)
    b(g,-w/2+.18,w/2-.18,h*.30,h*.67,d/2-.10,d/2-.075,'black','NB'); [b(g,x-.015,x+.015,h*.30,h*.67,d/2-.10,d/2-.06,'brass') for x in(-w/2+.185,w/2-.185)]; r=w*.36; b(g,-w/2,w/2,h*.70,h*.93,-d/2,d/2,m); b(g,-w/2-.0,w/2,h*.93,h*.95,-d/2,d/2,'brass')
    g.fan([(-w/2,h*.95,d/2-.03),(w/2,h*.95,d/2-.03),(0,h,d/2-.03)],m); g.quad((-w/2,h*.95,d/2-.03),(0,h,d/2-.03),(0,h,-d/2),(-w/2,h*.95,-d/2),m); g.quad((0,h,d/2-.03),(w/2,h*.95,d/2-.03),(w/2,h*.95,-d/2),(0,h,-d/2),m)
    q=min(r,h*.108); clock(g,0,h*.815,d/2,q,('face1','face3','face1','face2')[n%4],pend=h*.24); b(g,-.05,.05,h*.42,h*.44,d/2-.07,d/2-.055,'gold') if 0 else None
@piece('console','Console de marbre','manoir',True)
def console(g,w=1.6,h=.85,d=.4,n=0):
    b(g,-w/2,w/2,h-.06,h,-d/2,d/2,'marble'); b(g,-w/2+.04,w/2-.04,h-.20,h-.06,-d/2,d/2-.04,'woodd','B'); b(g,-w/2+.02,w/2-.02,.12,.17,-d/2,d/2-.02,'woodd'); b(g,-w/2+.06,w/2-.06,.17,h-.2,-d/2,-d/2+.03,'panel2','NB')
    for x in(-w/2+.07,w/2-.07): g.chain([(x,h-.18,d/2-.07),(x*.98,h*.5,d/2-.11),(x*.99,.05,d/2-.05)],[.045,.028,.04],'gold',5); g.ball((x,.04,d/2-.05),.045,'gold',6,4)
    g.lathe((0,h-.13,d/2-.045),[(.05,0),(.02,.03)],'gold',7,'z')
    with g.on(kind='thin'):
        k=n%5
        if k==0: b(g,-.16,.14,h,h+.05,-.10,.10,'red','B'); g.lathe((-.01,h+.05,.01),[(.07,0),(.06,.03)],'cream',8); g.chain([(-.15,h+.12,0),(0,h+.15,0),(.15,h+.12,0)],[.035,.02,.035],'red',6); candlestick(g,w*.34,h,0,3,.7)
        elif k==1: candlestick(g,-w*.32,h,0,3,.7); [b(g,w*.18-.12+i*.01,w*.18+.10-i*.01,h+i*.035,h+.035+i*.035,-.08,.08,q,'B') for i,q in enumerate(('red','teal','mustardp'))]; skull(g,w*.18,h+.105,0,.09)
        elif k==2: g.ball((0,h+.17,0),.16,'glass',8,6); g.lathe((0,h,0),[(.17,0),(.17,.03)],'woodd',8); g.chain([(-.05,h+.03,0),(0,h+.22,.02),(.07,h+.12,0)],.02,'bark',4); g.ball((.0,h+.23,.02),.035,'feather',5,4); candlestick(g,w*.33,h,0,1,.5)
        elif k==3: g.lathe((-w*.25,h,0),[(.10,0),(.13,.10),(.09,.24),(.05,.28),(.08,.34)],'teal',8,caps=(0,0)); [g.chain([(-w*.25,h+.30,0),(-w*.25+.10*cos(a),h+.52,.06*sin(a)),(-w*.25+.2*cos(a),h+.44,.12*sin(a))],.008,'bark',3,False) for a in(0,1.2,2.4,3.8,5)]; candlestick(g,w*.3,h,0,3,.7)
        else: b(g,-.22,.22,h,h+.24,-.10,.09,'woodd','B'); g.sign((-.19,h+.03,.098),(.19,h+.03,.098),(.19,h+.22,.098),(-.19,h+.22,.098),'radio'); candlestick(g,-w*.36,h,0,1,.5)
def skull(g,x,y,z,r=.09,m='bone'):
    g.ball((x,y+r*1.15,z),r,m,8,5,1.0); b(g,x-r*.55,x+r*.55,y,y+r*.75,z-r*.2,z+r*.85,m,'B'); [b(g,x+s*r*.42-r*.22,x+s*r*.42+r*.22,y+r*.95,y+r*1.4,z+r*.72,z+r*1.02,'black') for s in(-1,1)]; [b(g,x-r*.42+i*r*.28,x-r*.36+i*r*.28,y+r*.05,y+r*.5,z+r*.84,z+r*.88,'black') for i in range(4)]
@piece('buste','Buste sur colonne','manoir',True)
def bustp(g,w=.5,h=1.7,d=.5,n=0):
    b(g,-w/2,w/2,0,.10,-d/2,d/2,'marble','B'); g.lathe((0,.10,0),[(w*.42,0),(w*.33,.06),(w*.31,h*.52),(w*.42,h*.56)],'marble',10,caps=(0,1)); b(g,-w/2+.02,w/2-.02,h*.62,h*.665,-d/2+.02,d/2-.02,'marble'); y=h*.665; g.lathe((0,y,0),[(.07,0),(.06,.05),(.19,.14),(.17,.22),(.06,.26),(.055,.32)],'limed',9,caps=(0,0))
    if n%4==1: skull(g,0,y+.30,0,.115); g.lathe((0,y+.50,0),[(.17,0),(.17,.015),(.10,.015),(.10,.07)],'black',8)
    elif n%4==2: [g.ball((s*.075,y+.40,.01),.085,'limed',7,5,1.25) for s in(-1,1)]; [b(g,s*.075-.02,s*.075+.02,y+.36,y+.42,.075,.115,'limed') for s in(-1,1)]   # deux tetes, un seul buste
    else:
        g.ball((0,y+.41,0),.105,'limed',8,6,1.25); b(g,-.018,.018,y+.36,y+.42,.09,.135,'limed'); [b(g,s*.045-.02,s*.045+.02,y+.42,y+.435,.085,.105,'tomb') for s in(-1,1)]
        if n%4==0: g.lathe((0,y+.49,-.01),[(.115,0),(.13,.03),(.03,.10)],'limed',8,caps=(0,0)); b(g,-.05,.05,y+.33,y+.35,.09,.115,'tomb')
        else: b(g,-.11,.11,y+.415,y+.455,.085,.115,'black'); b(g,-.115,-.105,y+.43,y+.45,-.02,.10,'black'); b(g,.105,.115,y+.43,y+.45,-.02,.10,'black')   # des lunettes de soleil
@piece('banc','Banc','manoir',True)
def bench(g,w=1.8,h=.9,d=.45,n=0):
    m='woodd'; b(g,-w/2,w/2,.40,.46,-d/2,d/2,m); [b(g,x-.03,x+.03,0,h if 0 else .62,-d/2,d/2,m,'B') for x in(-w/2+.03,w/2-.03)]; b(g,-w/2+.03,w/2-.03,.46,h,-d/2,-d/2+.05,'panel'); b(g,-w/2,w/2,h-.05,h,-d/2,-d/2+.08,m); b(g,-w/2+.08,w/2-.08,.08,.40,-d/2+.06,d/2-.10,m,'BT'); cushion(g,-w/2+.07,w/2-.07,.46,.53,-d/2+.06,d/2-.02,('velr','velg','velp','plaid')[n%4],.03)
@piece('radiateur','Radiateur en fonte','manoir',True)
def radiator(g,w=1.4,h=.9,d=.25,n=0):
    k=max(3,round(w/.13)); [b(g,-w/2+w*i/k+.012,-w/2+w*(i+1)/k-.012,.08,h-.04,-d/2+.03,d/2-.01,'cream' if n%2 else 'tin') for i in range(k)]; [b(g,-w/2,w/2,y,y+.05,-d/2+.06,d/2-.06,'tin') for y in(.14,h-.16)]; [b(g,x-.03,x+.03,0,.1,-d/2+.05,d/2-.03,'iron') for x in(-w/2+.07,w/2-.07)]; b(g,-w/2,w/2,h-.03,h,-d/2,d/2,'marble')
    with g.on(kind='thin'): g.lathe((w*.2,h,0),[(.06,0),(.075,.08),(.06,.12)],'terra',7,caps=(0,1),cap='soil'); [g.chain([(w*.2,h+.1,0),(w*.2+.07*cos(a),h+.24,.04*sin(a)),(w*.2+.17*cos(a),h+.10,.08*sin(a))],[.012,.016,.004],'leaf',4) for a in(0,1.3,2.5,3.7,5)]
@piece('fauteuil-roulant','Fauteuil roulant vide','manoir',True)
def wheelchair(g,w=.8,h=1.0,d=.75,n=0):
    [(g.chain([(s*(w/2-.03),.32+.31*sin(2*pi*i/12),.31*cos(2*pi*i/12)-.04) for i in range(13)],.018,'rubber' if 0 else 'black',4,False),[g.bar((s*(w/2-.03),.32,-.04),(s*(w/2-.03),.32+.3*sin(pi*i/3),.3*cos(pi*i/3)-.04),.006,'chrome',3) for i in range(6)]) for s in(-1,1)]
    cushion(g,-w/2+.08,w/2-.08,.40,.52,-d/2+.12,d/2-.08,'leather'); b(g,-w/2+.08,w/2-.08,.5,h,-d/2+.06,-d/2+.13,'wicker'); [b(g,s*(w/2-.09)-.03,s*(w/2-.09)+.03,.66,.70,-d/2+.1,d/2-.14,'woodd') for s in(-1,1)]; [g.bar((s*(w/2-.1),h-.06,-d/2+.08),(s*(w/2-.1),h-.02,-d/2-.0),.02,'black') for s in(-1,1)]; b(g,-.2,.2,.12,.15,d/2-.12,d/2,'iron'); g.quad((-.26,.53,-.05),(.26,.53,-.05),(.22,.62,-.24),(-.22,.62,-.24),'plaid'); g.quad((-.26,.22,d/2-.05),(.26,.22,d/2-.05),(.26,.53,d/2-.10),(-.26,.53,d/2-.10),'plaid')
# ---- la salle a manger
def chair(g,x,z,t,seat='velr',m='woodd'):
    with g.move(x,0,z,t):
        cushion(g,-.21,.21,.42,.50,-.16,.24,seat,.03); b(g,-.21,.21,.38,.42,-.18,.24,m,''); [b(g,a-.02,a+.02,0,.4,c-.02,c+.02,m,'TB') for a in(-.19,.19) for c in(-.14,.21)]; [b(g,a-.022,a+.022,.4,1.08,-.20,-.16,m,'B') for a in(-.19,.19)]; b(g,-.17,.17,.62,1.0,-.19,-.17,seat); b(g,-.21,.21,.98,1.06,-.205,-.155,m); g.fan([(-.12,1.06,-.16),(.12,1.06,-.16),(0,1.10,-.16)],m)
@piece('table-banquet','Table dressée','manoir',True)
def banquet(g,w=11.3,h=1.1,d=2.9,n=0):
    W,D,y=w/2-.4,d/2-.35,.95; b(g,-W,W,.86,y,-D,D,'woodd'); b(g,-W+.0,W,y,y+.006,-D,D,'cloth','B'); k=22
    for s in(-1,1):   # la nappe, poussiereuse et mangee par endroits
        for i in range(k):
            a,c=-W+2*W*i/k,-W+2*W*(i+1)/k; q=lambda i:.60+.06*sin(i*1.7)+(.05 if i%7==3 else 0); z=s*(D+.012); P=((a,q(i),z),(c,q(i+1),z),(c,y,z),(a,y,z)); g.quad(*(P if s>0 else (P[1],P[0],P[3],P[2])),'dust'); g.quad(*((P if s<0 else (P[1],P[0],P[3],P[2]))),'dust')
        x=s*(W+.012); P=((x,.62,D),(x,.62,-D),(x,y,-D),(x,y,D)); g.quad(*(P if s>0 else (P[1],P[0],P[3],P[2])),'dust')
    for x in(-3.65,0,3.65): b(g,x-.25,x+.25,0,.10,-.5,.5,'woodd','B'); g.lathe((x,.1,0),[(.22,0),(.13,.12),(.20,.35),(.14,.62),(.24,.76)],'woodd',8,caps=(0,0)); b(g,x-.24,x+.24,.78,.86,-.5,.5,'woodd')
    for i in range(8):
        x=-W+.72+i*(2*W-1.44)/7
        for s in(-1,1):
            chair(g,x,s*(D+.10),0 if s<0 else 180,'velr' if (i+s)%5 else 'velp')
            with g.on(kind='thin'):
                z=s*(D-.28); g.lathe((x,y,z),[(.10,.006),(.15,.024)],'white',9,cap='gold' if (i+s)%3==0 else 'cream',caps=(0,1)); [b(g,x+a-.008,x+a+.008,y+.006,y+.014,z-.09,z+.09,'silver','B') for a in(-.20,.20)]; g.lathe((x+.16,y,z-s*.20),[(.04,0),(.008,.02),(.008,.09),(.04,.13),(.045,.20)],'glass',6,caps=(0,0))
                if i==3 and s>0: skull(g,x,y+.02,z,.07)
                if i==6 and s<0: g.ball((x,y+.05,z),.045,'white',7,5); g.ball((x+.0,y+.06,z+.036),.02,'blue',6,4)
    with g.on(kind='thin'):
        for x in(-3.35,3.2): pass
        g.lathe((0.9,y,.05),[(.34,0),(.40,.03),(.36,.03)],'silver',12); g.ball((.9,y+.17,.05),.22,'leather',9,6,.75); g.ball((1.16,y+.16,.05),.09,'leather',6,4); [g.bar((1.1,y+.12,.05+s*.14),(1.34,y+.24,.05+s*.18),.03,'bone',5) for s in(-1,1)]; g.ball((.68,y+.16,.05),.05,'red',6,4)   # le roti (de qui ?)
        g.lathe((-1.7,y,.1),[(.14,0),(.05,.05),(.05,.16),(.26,.24)],'silver',10,cap='silver'); [g.ball((-1.7+.13*cos(a),y+.29,.1+.13*sin(a)),.07,c,6,4) for a,c in((0,'red'),(1.3,'green'),(2.6,'mustardp'),(3.9,'velp'),(5.1,'orange'))]; g.ball((-1.7,y+.36,.1),.07,'red',6,4)
        for x in(-4.35,2.5,4.6): candlestick(g,x,y,.0,3,1.15,'silver',.44)
        candlestick(g,-.35,y,0,3,1.15,'silver',.44); web(g,(2.5,y+.44,0),(3.2,y+.02,.3),(2.0,y+.02,.5)); g.lathe((-3.0,y,-.2),[(.20,0),(.24,.03),(.18,.16),(.03,.22),(.03,.26)],'silver',9)
def web(g,a,bb,c): 
    """une toile d'araignee : quelques fils"""
    a,bb,c=V(a),V(bb),V(c)
    with g.on(kind='thin'): [g.chain([a.lerp(bb,k),a.lerp(c,k)+V((0,-.01,0))],.0035,'web',3,False) for k in(.3,.55,.8,1)]; [g.chain([a,bb.lerp(c,k)],.0035,'web',3,False) for k in(0,.33,.66,1)]
@piece('cheminee','Cheminée allumée','manoir',True)
def fireplace(g,w=3.0,h=3.4,d=.65,n=0):
    m='lime' if n%2==0 else 'marble'; o=w*.27; z=d/2; b(g,-w/2,-o,0,1.30,-z,z,m,'B'); b(g,o,w/2,0,1.30,-z,z,m,'B'); b(g,-o,o,.98,1.30,-z,z,m); b(g,-w/2,w/2,1.30,1.42,-z,z,'marble' if n%2==0 else 'woodd')
    b(g,-w/2+.18,w/2-.18,1.42,h,-z,z-.12,'panel' if n%2 else 'limed','BT'); b(g,-o,o,0,.05,-z,z,'stonef','B'); b(g,-o,o,.05,.98,-z,-z+.05,'coal','B'); [b(g,s*o-.004,s*o+.004,.05,.98,-z,z-.03,'coal','B') for s in(-1,1)]; g.quad((-o,.98,z-.02),(-o,.98,-z),(o,.98,-z),(o,.98,z-.02),'coal')
    [(g.lathe((s*(o+.12),.0,z-.03),[(.09,0),(.06,.08),(.06,.82),(.10,.92)],m,7,caps=(0,0)),g.ball((s*(o+.12),1.06,z-.0),.085,'gold',6,5)) for s in(-1,1)]; g.lathe((0,1.13,z),[(.13,0),(.08,.03)],'gold',8,'z')
    [g.bar((-o+.16+i*.02,.10+i*.07,-.02+k),(o-.16-i*.03,.10+i*.07,.02-k),.055,'bark',6) for i,k in((0,-.09),(0.4,.10),(1.2,0))]; b(g,-o+.14,o-.14,.05,.075,-.16,.16,'ember','B') if 0 else None
    with g.on(fire=1.6): b(g,-o+.12,o-.12,.05,.085,-.18,.18,'ember','B')
    [(g.bar((s*(o-.10),.05,z-.12),(s*(o-.10),.40,z-.12),.02,'iron'),g.ball((s*(o-.10),.43,z-.12),.035,'brass',6,4)) for s in(-1,1)]; flame(g,-.16,.22,.0,1.25,2.6); flame(g,.20,.20,.04,1.05); flame(g,.02,.26,-.06,1.5)
    with g.on(kind='thin'):
        candlestick(g,-w*.36,1.42,.05,3,.0,'brass',.30); g.lathe((w*.36,1.42,.05),[(.07,0),(.10,.12),(.05,.24),(.07,.30)],'teal' if n%2 else 'velp',8,caps=(0,0)); b(g,-.13,.13,1.42,1.46,-.02,.16,'woodd'); g.box((-.12,1.46,0),(.12,1.70,.14),'woodd'); clock(g,0,1.58,.14,.095,'face1')
    if n%2==0: picture(g,'p_founder',0,1.80,z-.12,1.35,'gold',.09)
    else: picture(g,'p_general',0,1.84,z-.12,1.2,'gold',.08)
@piece('buffet','Buffet','manoir',True)
def sideboard(g,w=2.4,h=1.0,d=.55,n=0):
    b(g,-w/2,w/2,h-.06,h,-d/2,d/2,'marble'); b(g,-w/2+.03,w/2-.03,.10,h-.06,-d/2,d/2-.03,'woodd','B'); b(g,-w/2,w/2,0,.10,-d/2,d/2,'woodd','B'); k=4
    for i in range(k): a=-w/2+.06+(w-.12)*i/k; c=a+(w-.12)/k-.03; b(g,a+.015,c,.16,h-.30,d/2-.04,d/2-.005,'panel','N'); b(g,a+.015,c,h-.26,h-.10,d/2-.04,d/2-.01,'wood','N'); g.ball(((a+c)/2,h-.18,d/2),.022,'brass',5,4); g.ball((c-.05,h*.45,d/2),.02,'brass',5,4)
    with g.on(kind='thin'): [g.lathe((x,h,-.02),[(.10,0),(.13,.03),(.11,.03)],'silver',9) for x in(-.8,-.45)]; g.lathe((-.8,h+.03,-.02),[(.10,0),(.16,.06),(.13,.14),(.02,.17),(.03,.20)],'silver',9); candlestick(g,.85,h,0,3,.8,'silver'); [g.lathe((x,h,.05),[(.035,0),(.008,.02),(.008,.08),(.035,.12),(.04,.18)],'glass',6,caps=(0,0)) for x in(.12,.24,.36)]
@piece('vaisselier','Vaisselier','manoir',True)
def dresser(g,w=1.8,h=2.2,d=.5,n=0):
    b(g,-w/2,w/2,0,.92,-d/2,d/2,'woodd','B'); [b(g,a,a+w/2-.08,.12,.62,d/2-.01,d/2+.012,'panel','N') for a in(-w/2+.05,.03)]; [b(g,a,a+w/2-.08,.68,.86,d/2-.01,d/2+.012,'wood','N') for a in(-w/2+.05,.03)]; b(g,-w/2,w/2,.92,h,-d/2,-d/2+.04,'panel'); [b(g,x-.03,x+.03,.92,h,-d/2,d/2-.12,'woodd','B') for x in(-w/2+.03,w/2-.03)]; b(g,-w/2,w/2,h-.08,h,-d/2,d/2-.06,'woodd')
    for y in(1.02,1.36,1.70):
        b(g,-w/2+.05,w/2-.05,y-.03,y,-d/2,d/2-.14,'woodd')
        with g.on(kind='thin'):
            for i in range(5):
                x=-w/2+.24+i*(w-.48)/4
                if (i+int(y*10))%4==3: g.lathe((x,y,0),[(.05,0),(.07,.10),(.05,.14)],'teal',7,caps=(0,0))
                else: g.lathe((x,y+.13,-d/2+.10),[(.12,0),(.07,-.03)],('white','blue','cream')[(i+int(y*7))%3],9,'z',caps=(1,0))
@piece('desserte','Desserte roulante','manoir',True)
def trolley(g,w=1.4,h=.9,d=.55,n=0):
    [b(g,-w/2,w/2,y,y+.03,-d/2,d/2,'wood') for y in(.24,h-.10)]; b(g,-w/2,w/2,.0+.08,h-.1,-d/2,-d/2+.02,'panel','B'); [g.bar((x,.08,z),(x,h,z),.018,'brass',5) for x in(-w/2+.03,w/2-.03) for z in(-d/2+.03,d/2-.03)]; [g.lathe((x-.02,.05,z),[(.05,0),(.05,.04)],'black',8,'x') for x in(-w/2+.05,w/2-.05) for z in(-d/2+.05,d/2-.05)]; [g.bar((x,h,-d/2+.03),(x,h,d/2-.03),.014,'brass') for x in(-w/2+.03,w/2-.03)]; b(g,-w/2+.03,w/2-.03,.27,h-.12,-d/2+.05,d/2-.05,'cloth','B')
    with g.on(kind='thin'): [(g.lathe((x,h-.07,z),[(.045,0),(.045,.18),(.015,.24),(.015,.31)],m,7)) for x,z,m in((-.5,0,'wine'),(-.36,.08,'bottle'),(-.24,-.05,'copperp'))]; g.lathe((.3,h-.07,0),[(.19,0),(.20,.02),(.18,.15),(.02,.20),(.03,.23)],'silver',10)
# ---- la bibliotheque
@piece('rayonnage','Rayonnage double','manoir',True)
def shelves(g,w=4.6,h=2.6,d=.8,n=0):
    b(g,-w/2,w/2,0,.10,-d/2,d/2,'woodd','B'); b(g,-w/2,w/2,h-.10,h,-d/2,d/2,'woodd'); b(g,-w/2+.04,w/2-.04,.10,h-.1,-.02,.02,'panel','BT'); k=max(2,round(w/1.15)); [b(g,-w/2+(w-.05)*i/k,-w/2+(w-.05)*i/k+.05,.10,h-.1,-d/2+.01,d/2-.01,'woodd','BT') for i in range(k+1)]; r=5
    for s in(0,180):
        with g.move(turn=s):
            for i in range(k):
                x0,x1=-w/2+(w-.05)*i/k+.055,-w/2+(w-.05)*(i+1)/k-.005
                if s: x0,x1=-x1,-x0
                for j in range(r):
                    y=.10+(h-.2)*j/r; q=(h-.2)/r; j and b(g,x0,x1,y-.03,y,.02,d/2-.02,'woodd','N')
                    if (i*7+j*3+n+s//180)%6==0: a=x0+(x1-x0)*.55; books(g,x0,a,y,.03,d/2-.05,q-.07); thing(g,(a+x1)/2,y,d/4+.06,i+j+n)
                    elif (i+j*2+n)%3: g.quad((x0,y,d/2-.06),(x1,y,d/2-.06),(x1,y+q-.09,d/2-.06),(x0,y+q-.09,d/2-.06),'books') if 0 else books(g,x0,x1,y,.03,d/2-.05,q-.06)
                    else: books(g,x0,x1,y,.03,d/2-.05,q-.06,.8)
def thing(g,x,y,z,k):
    with g.on(kind='thin'):
        k%=5
        if k==0: skull(g,x,y,z,.075)
        elif k==1: g.lathe((x,y,z),[(.05,0),(.06,.02),(.06,.17),(.05,.18)],'jar',7,cap='brass'); g.ball((x,y+.09,z+.03),.03,'white',5,4)
        elif k==2: g.lathe((x,y,z),[(.05,0),(.02,.03),(.05,.09),(.02,.16),(.05,.2)],'brass',7)
        elif k==3: b(g,x-.09,x+.09,y,y+.12,z-.06,z+.06,'leather','B'); b(g,x-.09,x+.09,y+.05,y+.065,z-.062,z+.064,'brass')
        else: g.ball((x,y+.12,z),.09,'velp',7,5); g.lathe((x,y,z),[(.06,0),(.03,.04)],'brass',7)
@piece('bibliotheque-murale','Bibliothèque murale','manoir',True)
def wallshelf(g,w=11,h=2.9,d=.35,n=0):
    b(g,-w/2,w/2,0,.55,-d/2,d/2,'panel','B'); b(g,-w/2,w/2,h-.12,h,-d/2,d/2,'woodd'); b(g,-w/2,w/2,.55,.60,-d/2,d/2,'woodd'); g.quad((-w/2,.6,-d/2+.01),(w/2,.6,-d/2+.01),(w/2,h-.1,-d/2+.01),(-w/2,h-.1,-d/2+.01),'panel'); k=max(2,round(w/1.2)); r=max(3,round((h-.72)/.40))
    for i in range(k+1): x=-w/2+(w-.06)*i/k; b(g,x,x+.06,.60,h-.12,-d/2,d/2,'woodd','BT')
    for i in range(k):
        x0,x1=-w/2+(w-.06)*i/k+.06,-w/2+(w-.06)*(i+1)/k
        for j in range(r):
            y=.60+(h-.72)*j/r; q=(h-.72)/r; j and b(g,x0,x1,y-.03,y,-d/2,d/2-.01,'woodd','N')
            if (i*5+j*2+n)%7==0: a=x0+(x1-x0)*.5; books(g,x0,a,y,-d/2+.05,d/2-.03,q-.08); thing(g,(a+x1)/2,y,0,i+j)
            elif (i+j)%2: g.quad((x0,y,d/2-.05),(x1,y,d/2-.05),(x1,y+q*.86,d/2-.05),(x0,y+q*.86,d/2-.05),'books') if 0 else books(g,x0,x1,y,-d/2+.05,d/2-.03,q-.07)
            else: books(g,x0,x1,y,-d/2+.05,d/2-.03,q-.07,.86)
@piece('fauteuil','Fauteuil club','manoir',True)
def armchair(g,w=.9,h=1.1,d=.9,n=0):
    m=('leather','velg','velb','velr','orange','mustardp')[n%6]; b(g,-w/2+.03,w/2-.03,.10,.30,-d/2+.03,d/2-.05,m,''); cushion(g,-w/2+.15,w/2-.15,.30,.46,-d/2+.18,d/2,m); cushion(g,-w/2,-w/2+.17,.10,.62,-d/2+.05,d/2-.02,m); cushion(g,w/2-.17,w/2,.10,.62,-d/2+.05,d/2-.02,m)
    b(g,-w/2+.04,w/2-.04,.30,h-.06,-d/2,-d/2+.18,m); cushion(g,-w/2+.08,w/2-.08,h-.3,h,-d/2,-d/2+.2,m); [cushion(g,s*(w/2-.10)-.09,s*(w/2-.10)+.09,.62,h-.12,-d/2,-d/2+.28,m) for s in(-1,1)]; [g.lathe((x,0,z),[(.02,0),(.035,.11)],'woodd',6,caps=(0,0)) for x in(-w/2+.09,w/2-.09) for z in(-d/2+.09,d/2-.10)]
    if n%3==1: b(g,-.16,.16,.46,.60,-.10,.02,'plaid') if 0 else cushion(g,-.18,.18,.46,.62,-.16,.0,'plaid',.05)
@piece('table-lecture','Table de lecture','manoir',True)
def reading(g,w=1.8,h=.8,d=1.4,n=0):
    b(g,-w/2,w/2,h-.08,h,-d/2,d/2,'wood'); b(g,-w/2+.08,w/2-.08,h,h+.004,-d/2+.08,d/2-.08,'felt','B'); b(g,-w/2+.05,w/2-.05,h-.10,h-.08,-d/2+.05,d/2-.05,'woodd'); legs(g,w,d,h-.1,.045,'woodd',.12); [b(g,-w/2+.12,w/2-.12,.14,.18,-.03,.03,'woodd')]
    with g.on(kind='thin'):
        with g.move(-.30,h,.1,12): b(g,-.24,.24,0,.03,-.16,.16,'leather','B'); g.sign((-.23,.034,.15),(.23,.034,.15),(.23,.034,-.15),(-.23,.034,-.15),'book')
        [b(g,.42-i*.01,.70+i*.012,h+i*.05,h+.05+i*.05,-.35,-.12,c,'B') for i,c in enumerate(('velp','teal','leather'))]; candlestick(g,.55,h,.30,1,.7); g.ball((-.72,h+.12,-.4),.10,'glass',8,6); g.lathe((-.72,h,-.4),[(.08,0),(.05,.04)],'brass',7)
@piece('globe','Globe terrestre','manoir',True)
def globe(g,w=.8,h=1.2,d=.8,n=0):
    g.lathe((0,0,0),[(w*.42,0),(w*.38,.06),(.04,.10),(.04,h*.42)],'woodd',8,caps=(0,0)); g.lathe((0,h*.44,0),[(w*.47,0),(w*.49,.04),(w*.40,.06)],'woodd',12,caps=(1,0)); [g.bar((w*.42*cos(a),.05,w*.42*sin(a)),(w*.44*cos(a),h*.46,w*.44*sin(a)),.025,'woodd',5) for a in(.8,2.36,3.93,5.5)]; g.ball((0,h*.64,0),h*.34 if h*.34<w*.44 else w*.44,'teal',12,8); r=w*.44
    [g.fan([(r*1.01*cos(a+u)*cos(e+v),h*.64+r*1.01*sin(e+v),r*1.01*sin(a+u)*cos(e+v)) for u,v in((-.35,-.2),(-.1,-.35),(.3,-.25),(.4,.1),(.05,.32),(-.3,.2))][::-1],'mustardp') for a,e in((.2,.3),(1.9,-.1),(3.4,.4),(4.7,.0),(1.0,.8))]; g.bar((0,h*.64+r,0),(0,h,0),.02,'brass')
@piece('lutrin','Lutrin et grimoire','manoir',True)
def lectern(g,w=.7,h=1.25,d=.55,n=0):
    b(g,-w/2,w/2,0,.08,-d/2,d/2,'woodd','B'); g.lathe((0,.08,0),[(.14,0),(.06,.10),(.05,h*.5),(.10,h*.66)],'woodd',8,caps=(0,0)); g.slab([(-w/2,h*.74,d/2),(w/2,h*.74,d/2),(w/2,h*.93,-d/2+.05),(-w/2,h*.93,-d/2+.05)],.05,'woodd')
    with g.on(kind='thin'):
        q=[(-w/2+.07,h*.77,d/2-.05),(w/2-.07,h*.77,d/2-.05),(w/2-.07,h*.95,-d/2+.10),(-w/2+.07,h*.95,-d/2+.10)]; g.slab(q,.04,'red'); g.sign(*[(x*.94,y+.008,z) for x,y,z in q],'book'); candle(g,-w/2+.05,h*.93,-d/2+.07,.12,.7); candle(g,w/2-.05,h*.93,-d/2+.07,.07)
# ---- le salon de musique
@piece('piano','Piano à queue','manoir',True)
def piano(g,w=2.4,h=1.3,d=1.8,n=0):
    """le clavier au sud"""
    P=[(-w/2,d/2-.36),(w/2,d/2-.36),(w/2,-.05),(w*.36,-d*.18),(w*.20,-d*.36),(-w*.05,-d*.48),(-w*.32,-d/2),(-w/2,-d*.46)]; T=[V((x,1.0,z)) for x,z in P]; g.slab(T,.34,'black'); b(g,-w/2,w/2,.60,.80,d/2-.36,d/2,'black'); b(g,-w/2,-w/2+.12,.8,.92,d/2-.34,d/2,'black','B'); b(g,w/2-.12,w/2,.8,.92,d/2-.34,d/2,'black','B')
    k=max(1,round((w-.28)/2)); X,Y=cell('keys'); x0,x1=-w/2+.13,w/2-.13; [g.face([(x0+(x1-x0)*i/2,.806,d/2-.03),(x0+(x1-x0)*(i+1)/2,.806,d/2-.03),(x0+(x1-x0)*(i+1)/2,.806,d/2-.30),(x0+(x1-x0)*i/2,.806,d/2-.30)],[((X+.5)/1024,1-(Y+63)/atlas.HIGH),((X+55.5)/1024,1-(Y+63)/atlas.HIGH),((X+55.5)/1024,1-(Y+1)/atlas.HIGH),((X+.5)/1024,1-(Y+1)/atlas.HIGH)]) for i in range(2)]
    g.slab([V((x*.98,1.02+(x+w/2)*.0,z)) for x,z in P],.02,'black'); L=[V((-w/2+.02+(x+w/2)*cos(.46)*.98,1.02+(x+w/2)*sin(.46)*0+.0,z)) for x,z in P]
    [g.lathe((x,0,z),[(.04,.0),(.05,.04),(.04,.10),(.07,.5),(.09,.68)],'black',7,caps=(0,0)) for x,z in((-w/2+.14,d/2-.45),(w/2-.14,d/2-.45),(-w*.26,-d/2+.22))]; b(g,-.16,.16,.10,.14,d/2-.52,d/2-.40,'brass'); g.bar((0,.12,d/2-.46),(0,.66,d/2-.46),.03,'black')
    with g.on(kind='thin'): b(g,-.42,.42,1.02,1.05,d/2-.50,d/2-.42,'black'); g.slab([(-.38,1.05,d/2-.44),(.38,1.05,d/2-.44),(.38,1.3,d/2-.52),(-.38,1.3,d/2-.52)],.02,'black'); g.sign((-.22,1.06,d/2-.43),(.22,1.06,d/2-.43),(.22,1.28,d/2-.505),(-.22,1.28,d/2-.505),'music'); candlestick(g,w*.36,1.02,.25,3,.9,'silver',.26)
@piece('tabouret-piano','Tabouret de piano','manoir',True)
def stool(g,w=.6,h=.5,d=.4,n=0): cushion(g,-w/2,w/2,h-.12,h,-d/2,d/2,'velr',.03); b(g,-w/2+.02,w/2-.02,h-.18,h-.12,-d/2+.02,d/2-.02,'black',''); legs(g,w,d,h-.18,.025,'black',.06)
@piece('canape','Canapé','manoir',True)
def sofa(g,w=2.2,h=.9,d=.9,n=0):
    m=('velg','orange','velp')[n%3]; b(g,-w/2+.04,w/2-.04,.10,.30,-d/2+.04,d/2-.04,'woodd' if n%2 else m,''); k=3; q=(w-.36)/k; [cushion(g,-w/2+.18+q*i,-w/2+.18+q*(i+1)-.01,.30,.46,-d/2+.2,d/2,m) for i in range(k)]; b(g,-w/2+.05,w/2-.05,.3,h-.05,-d/2,-d/2+.16,m,'B'); [cushion(g,-w/2+.18+q*i,-w/2+.18+q*(i+1)-.01,.46,h,-d/2+.05,-d/2+.26,m) for i in range(k)]; [cushion(g,s*(w/2-.09)-.09,s*(w/2-.09)+.09,.10,.64,-d/2+.02,d/2-.03,m) for s in(-1,1)]; [g.lathe((x,0,z),[(.02,0),(.03,.11)],'woodd',6,caps=(0,0)) for x in(-w/2+.1,w/2-.1) for z in(-d/2+.1,d/2-.1)]
    with g.on(kind='thin'): cushion(g,-w*.36,-w*.20,.46,.70,-.20,-.04,'mustardp',.06); cushion(g,w*.20,w*.35,.46,.68,-.18,-.02,'teal',.06)
@piece('gramophone','Gramophone','manoir',True)
def gramophone(g,w=.7,h=1.5,d=.7,n=0):
    b(g,-w/2,w/2,0,.70,-d/2,d/2,'woodd','B'); b(g,-w/2+.06,w/2-.06,.10,.60,d/2-.01,d/2+.01,'panel','N'); b(g,-w/2+.06,w/2-.06,.70,.84,-d/2+.06,d/2-.06,'wood','B'); g.lathe((0,.84,0),[(.22,0),(.22,.015)],'black',12); g.lathe((0,.855,0),[(.07,0),(.07,.004)],'red',8)
    with g.on(kind='thin'):
        g.chain([(-.16,.86,-.18),(-.16,1.02,-.22),(-.05,1.08,-.18)],.022,'brass',5); q=[(-.05,1.08,-.18),(.02,1.12,-.10),(.10,1.20,.02),(.18,1.28,.16)]; g.chain(q,[.03,.06,.13,.24],'brass',9,False); g.chain(q[::-1],[.235,.125,.055,.02],'gold',9,False); g.chain([(.20,.88,.12),(.10,.90,.16),(.0,.87,.1)],.014,'brass',4)
@piece('harpe','Harpe','manoir',True)
def harp(g,w=1.0,h=1.8,d=.6,n=0):
    b(g,-w/2,w/2,0,.12,-d/2+.1,d/2-.1,'gold','B'); g.chain([(w*.36,.1,0),(w*.42,h*.5,0),(w*.38,h*.94,0)],[.05,.035,.045],'gold',6); g.chain([(-w*.38,.1,0),(-w*.18,h*.45,0),(-w*.02,h*.78,0)],[.13,.09,.05],'wood',7); g.chain([(-w*.02,h*.78,0),(w*.10,h*.88,0),(w*.24,h*.82,0),(w*.38,h*.94,0)],.05,'gold',6); g.ball((w*.38,h*.96,0),.07,'gold',6,5)
    with g.on(kind='thin'): [g.bar((-w*.32+i*w*.066,.16+i*.145,0),(w*.0+i*w*.036,h*.80+(.05 if i>3 else 0),0),.004,'silver',3) for i in range(9)]
@piece('chaises-concert','Chaises du public','manoir',True)
def audience(g,w=2.0,h=1.0,d=.7,n=0):
    for i in range(3): chair(g,-w/2+.28+i*(w-.56)/2,.0,(-6,4,8)[i],'velb','black')
    with g.on(kind='thin'): skull(g,-w/2+.28+(w-.56)/2,.50,.04,.10); g.lathe((-w/2+.28+(w-.56)/2,.71,.02),[(.16,0),(.16,.012),(.09,.012),(.095,.10)],'black',8)   # il a attendu le rappel
@piece('contrebasse','Contrebasse','manoir',True)
def bass(g,w=.7,h=1.9,d=.7,n=0):
    with g.move(z=-.05,tip=-7):
        O=[(.27,.12),(.31,.32),(.24,.50),(.17,.62),(.21,.76),(.23,.92),(.15,1.06),(0,1.10)]; P=[(x,y,.12) for x,y in O]+[(-x,y,.12) for x,y in O[::-1][1:]]; g.fan(P,'wood'); g.fan([(x,y,-.10) for x,y,_ in P[::-1]],'wood'); [g.quad((p[0],p[1],-.10),(q[0],q[1],-.10),q,p,'woodd') for p,q in zip(P,P[1:]+P[:1])]; b(g,-.035,.035,.72,h-.16,.12,.17,'black'); g.lathe((0,h-.16,.14),[(.03,0),(.05,.05),(.02,.15)],'woodd',6); [b(g,s*.10-.01,s*.10+.01,.46,.66,.118,.126,'black') for s in(-1,1)]; [g.bar((x,.32,.18),(x,h-.12,.175),.004,'silver',3) for x in(-.02,-.007,.007,.02)]; g.bar((0,0,0),(0,.14,0),.012,'iron'); b(g,-.07,.07,.42,.50,.12,.18,'woodl')
# ---- les trophees
@piece('bete-empaillee','Yéti empaillé','manoir',True)
def yeti(g,w=2.4,h=2.3,d=1.8,n=0):
    b(g,-w/2,w/2,0,.44,-d/2,d/2,'panel','B'); b(g,-w/2,w/2,.44,.5,-d/2,d/2,'woodd'); b(g,-w/2+.1,w/2-.1,.5,.515,-d/2+.1,d/2-.1,'moss','B'); note(g,'yeti',0,.10,d/2,.28); note(g,'yeti',0,.10,d/2,.28) if 0 else None
    with g.move(turn=180): note(g,'yeti',0,.10,d/2,.28)
    s='fur'; [g.lathe((x,.5,0),[(.17,0),(.19,.10),(.17,.35),(.22,.62)],'white',8,caps=(0,0)) for x in(-.20,.20)]; [g.ball((x,.56,.12),.13,'white',7,4,.6) for x in(-.2,.2)]; g.lathe((0,1.05,0),[(.30,0),(.42,.18),(.44,.42),(.34,.68),(.16,.80)],'white',10,caps=(1,0)); g.ball((0,1.98,.06),.26,'white',9,6,1.08)
    g.ball((0,1.94,.20),.17,'skin',8,5,.9); [g.ball((x*.075,2.0,.335),.04,'white',6,4) for x in(-1,1)]; [g.ball((.075*x+.015*x,2.005,.37),.018,'black',5,4) for x in(-1,1)]; b(g,-.09,.09,1.83,1.875,.30,.37,'red'); [b(g,x-.012,x+.012,1.845,1.88,.36,.38,'white') for x in(-.06,-.02,.02,.06)]
    g.chain([(.38,1.62,0),(.60,1.40,.10),(.58,1.60,.36)],[.15,.12,.10],'white',7); g.chain([(-.38,1.62,0),(-.62,1.30,.05),(-.60,1.02,.16)],[.15,.12,.10],'white',7)
    with g.on(kind='thin'): g.lathe((.58,1.68,.40),[(.0,0),(.10,.10),(.12,.22)],'pumpkin',8,caps=(0,0)); g.ball((.58,1.94,.40),.10,'pink',7,5); g.chain([(-.60,1.02,.2),(-.60,.94,.2)],.03,'leather',5); b(g,-.86,-.36,.52,.92,.08,.26,'leather'); [b(g,x-.03,x+.03,.515,.925,.075,.265,'brass') for x in(-.76,-.46)]; g.lathe((0,2.20,.04),[(.27,-.02),(.24,.04),(.20,.10)],'red',9,caps=(0,1)) if 0 else None   # il partait en vacances
@piece('vitrine','Vitrine','manoir',True)
def cabinet(g,w=2.0,h=1.9,d=.5,n=0):
    b(g,-w/2,w/2,0,.5,-d/2,d/2,'woodd','B'); b(g,-w/2,w/2,h-.1,h,-d/2,d/2,'woodd'); b(g,-w/2,w/2,.5,h-.1,-d/2,-d/2+.03,'velr'); [b(g,x-.025,x+.025,.5,h-.1,z-.025,z+.025,'brass','BT') for x in(-w/2+.025,0,w/2-.025) for z in(d/2-.025,)]; [b(g,x-.025,x+.025,.5,h-.1,-d/2,d/2-.05,'glass','BT') for x in(-w/2+.025,w/2-.025)]; b(g,-w/2+.05,w/2-.05,1.12,1.14,-d/2+.03,d/2-.04,'glass')
    A=[('tooth','eggs','boot'),('duck','hand','teeth')][n%2]; x=-w*.33
    with g.on(kind='thin'):
        if n%2==0: [g.ball((-w*.3+i*.16,.5+.07,.0),.07,c,7,5,1.3) for i,c in enumerate(('white','pink','teal','mustardp'))]; b(g,.2,.62,.5,.60,-.1,.1,'leather'); g.chain([(.28,.60,0),(.28,.86,0)],[.10,.11],'leather',7); g.lathe((-w*.28,1.14,0),[(.10,0),(.10,.02),(.05,.03)],'gold',8); g.spike((-w*.28,1.16,0),(-w*.24,1.52,0),.06,'bone',6); [g.ball((.15+i*.18,1.20,0),.06,'glass',7,5) for i in range(4)]
        else:
            g.ball((-w*.27,.62,0),.13,'mustardp',8,5,.8); g.ball((-w*.27,.78,.06),.08,'mustardp',7,5); g.spike((-w*.27,.77,.12),(-w*.27,.76,.22),.03,'orange',4); g.lathe((.05,.5,0),[(.08,0),(.08,.03)],'woodd',7); g.chain([(.05,.53,0),(.05,.72,0)],[.05,.045],'skin',6); [g.chain([(.05+i*.028-.04,.71,0),(.05+i*.034-.05,.86,.01)],.012,'skin',4) for i in range(4)]; g.lathe((w*.3,.5,0),[(.09,0),(.10,.04),(.10,.20),(.09,.21)],'jar',8,cap='brass'); b(g,w*.3-.05,w*.3+.05,.58,.61,.06,.11,'white'); b(g,w*.3-.05,w*.3+.05,.63,.66,.06,.11,'white')
            [g.lathe((-w*.3+i*.3,1.14,0),[(.05,0),(.05,.02),(.015,.04),(.015,.10),(.07,.16),(.08,.26)],'gold',7,caps=(0,0)) for i in range(5)]
    with g.on(glow=(1.5,1.1,.7)): b(g,-w/2+.08,w/2-.08,h-.13,h-.10,d/2-.10,d/2-.05,'lamp')
    lamp(g,0,h-.35,d/2+.15,.55,WARM)
@piece('trophee','Trophée au mur','manoir')
def trophy(g,n=0,sign='tro1'):
    """l'ecusson de bois, la chose, et sa plaque ; origine au milieu, contre le mur"""
    g.slab([(-.30,-.16,.06),(0,-.42,.06),(.30,-.16,.06),(.32,.30,.06),(0,.40,.06),(-.32,.30,.06)],.06,'woodd'); note(g,sign,0,-.62,.0,.15)
    if n==0: g.lathe((0,.02,.06),[(.12,0),(.28,.02),(.31,.06),(.31,.16),(.28,.20),(.18,.21),(.16,.10)],'black',14,'z',caps=(1,1),cap='silver'); [g.ball((.06*cos(a),.02+.06*sin(a),.17),.018,'iron',5,3) for a in(0,1.57,3.14,4.71)]
    if n==1:
        g.ball((0,.0,.18),.17,'skin',9,6,1.2); b(g,-.03,.03,-.06,.04,.33,.40,'skin'); b(g,-.16,.16,-.12,-.05,.29,.36,'hair'); [g.ball((x,.05,.32),.035,'white',6,4) for x in(-.07,.07)]; [g.ball((x*1.0,.05,.352),.014,'black',4,3) for x in(-.07,.07)]; g.lathe((0,.14,.17),[(.24,0),(.24,.02),(.16,.03),(.15,.18)],'leather',10)
    if n==2: g.chain([(0,.24,.12),(0,.04,.12),(.03,-.10,.14),(.18,-.17,.18)],[.085,.08,.085,.05],'red',8); [g.lathe((0,y,.12),[(.09,0),(.09,.035)],'white',8,caps=(0,0)) for y in(.02,.12,.20)]
    if n==3: g.chain([(-.32,0,.14),(-.2,.01,.15),(.0,.02,.17),(.2,.0,.16),(.30,0,.15)],[.03,.09,.11,.07,.02],'teal',8); g.fan([(.28,0,.15),(.42,.12,.15),(.40,0,.15),(.42,-.12,.15)],'teal'); g.fan([(.42,-.12,.148),(.40,0,.148),(.42,.12,.148),(.28,0,.148)],'teal'); g.ball((-.22,.04,.235),.028,'white',6,4); g.ball((-.22,.04,.258),.013,'black',4,3)
    if n==4: g.ball((0,.05,.20),.20,'fur',9,6,.95); g.ball((0,-.03,.36),.11,'fur',7,5,.8); g.ball((0,.0,.47),.035,'black',5,4); [g.ball((x,.10,.35),.045,'white',6,4) for x in(-.09,.09)]; [g.ball((x*1.2,.10,.385),.018,'black',4,3) for x in(-.09,.09)]; [g.chain([(s*.10,.22,.18),(s*.28,.36,.18),(s*.30,.52,.22)],[.03,.025,.01],'bone',5) for s in(-1,1)]; [g.chain([(s*.25,.34,.18),(s*.40,.40,.22)],[.022,.006],'bone',4) for s in(-1,1)]; b(g,-.07,.07,-.115,-.09,.40,.46,'red')
# ---- le bureau
@piece('bureau','Bureau de notaire','manoir',True)
def desk(g,w=3.4,h=.95,d=1.8,n=0):
    b(g,-w/2,w/2,h-.08,h,-d/2,d/2,'woodd'); b(g,-w/2+.12,w/2-.12,h,h+.004,-d/2+.12,d/2-.12,'felt','B'); [b(g,a,c,0,h-.08,-d/2+.06,d/2-.06,'panel','BT') for a,c in((-w/2+.06,-w*.2),(w*.2,w/2-.06))]; b(g,-w*.2,w*.2,.05,h-.08,d/2-.14,d/2-.08,'panel','BT'); b(g,-w/2,w/2,0,.06,-d/2+.02,d/2-.02,'woodd','B')
    for s in(-1,1): [(b(g,s*w*.35-.38,s*w*.35+.38,.10+i*.27,.33+i*.27,-d/2+.03,-d/2+.07,'wood','S'),g.ball((s*w*.35,.22+i*.27,-d/2+.02),.022,'brass',5,4)) for i in range(3)]
    with g.on(kind='thin'):
        b(g,-1.25,-.75,h,h+.10,-.45,-.05,'iron','B'); g.slab([(-1.23,h+.10,-.40),(-.77,h+.10,-.40),(-.77,h+.20,-.12),(-1.23,h+.20,-.12)][::-1],.02,'black') if 0 else b(g,-1.2,-.8,h+.10,h+.22,-.2,-.06,'iron'); g.quad((-1.12,h+.22,-.13),(-.88,h+.22,-.13),(-.88,h+.48,-.16),(-1.12,h+.48,-.16),'paper'); g.quad((-.88,h+.22,-.131),(-1.12,h+.22,-.131),(-1.12,h+.48,-.161),(-.88,h+.48,-.161),'paper')
        [b(g,.0+i*.06,.30+i*.05,h+i*.012,h+.012+i*.012,-.3-i*.03,.12-i*.02,'paper','B') for i in range(4)]; skull(g,1.2,h,.35,.10); candle(g,1.2,h+.21,.35,.06,.5); g.lathe((.55,h,-.45),[(.05,0),(.06,.05),(.03,.07)],'black',7); g.spike((.55,h+.06,-.45),(.66,h+.36,-.50),.012,'feather',4); b(g,.75,1.05,h,h+.07,-.5,-.38,'red','B'); g.chain([(.74,h+.10,-.44),(.90,h+.12,-.44),(1.06,h+.10,-.44)],[.03,.018,.03],'red',6); b(g,-.28,.02,h,h+.05,.42,.62,'marble'); g.lathe((-.13,h+.05,.52),[(.03,0),(.03,.12)],'gold',6)
@piece('classeur','Classeur métallique','manoir',True)
def files(g,w=2.0,h=1.35,d=.55,n=0):
    k=3; b(g,-w/2,w/2,0,h,-d/2,d/2-.03,'green','B')
    for i in range(k):
        a,c=-w/2+w*i/k+.02,-w/2+w*(i+1)/k-.02
        for j in range(3): o=.10 if (i,j)==(1,1) else 0; b(g,a,c,.06+j*h*.31,.03+(j+1)*h*.31,d/2-.03,d/2+o*0+.0,'avocado' if o else 'green','N'); b(g,(a+c)/2-.08,(a+c)/2+.08,.12+j*h*.31+.15,.15+j*h*.31+.15,d/2,d/2+.02,'chrome'); b(g,(a+c)/2-.06,(a+c)/2+.06,.12+j*h*.31+.05,.12+j*h*.31+.11,d/2,d/2+.006,'paper')
    with g.on(kind='thin'): [b(g,-.8+i*.02,-.4+i*.03,h+i*.045,h+.04+i*.045,-.2,.15,c,'B') for i,c in enumerate(('paper','cream','paper','mustardp'))]; g.lathe((.5,h,0),[(.08,0),(.11,.10)],'terra',7,cap='soil'); [g.spike((.5,h+.1,0),(.5+.2*cos(a),h+.36,.16*sin(a)),.03,'leaf',4) for a in(0,1,2.1,3.2,4.3,5.3)]
@piece('coffre-fort','Coffre-fort','manoir',True)
def safe(g,w=.9,h=1.1,d=.85,n=0):
    b(g,-w/2,w/2,.08,h,-d/2,d/2-.05,'iron','B'); [b(g,x-.06,x+.06,0,.08,z-.06,z+.06,'iron') for x in(-w/2+.1,w/2-.1) for z in(-d/2+.1,d/2-.14)]; b(g,-w/2+.06,w/2-.06,.14,h-.06,d/2-.06,d/2-.01,'slateg','N'); g.lathe((-.05,h*.55,d/2-.01),[(.10,0),(.09,.04)],'brass',12,'z'); g.chain([(.20+.09*cos(2*pi*i/8),h*.55+.09*sin(2*pi*i/8),d/2+.02) for i in range(9)],.013,'brass',4,False); [g.lathe((w/2-.07,y,d/2-.04),[(.035,0),(.035,.16)],'brass',6) for y in(.22,h-.36)]; note(g,'safe',-.02,.22,d/2-.012,.20,3)
# ---- la cuisine
@piece('ilot','Billot de cuisine','manoir',True)
def island(g,w=1.6,h=.95,d=3.6,n=0):
    b(g,-w/2,w/2,h-.10,h,-d/2,d/2,'woodl'); b(g,-w/2+.05,w/2-.05,.08,h-.10,-d/2+.05,d/2-.05,'teal','BT'); b(g,-w/2+.02,w/2-.02,0,.08,-d/2+.02,d/2-.02,'black','B')
    for s in(-1,1):
        for i in range(4): z=-d/2+.10+i*(d-.2)/4; b(g,s*(w/2-.055),s*(w/2-.02),.14,h-.32,z+.02,z+(d-.2)/4-.02,'panelt'); b(g,s*(w/2-.055),s*(w/2-.02),h-.28,h-.13,z+.02,z+(d-.2)/4-.02,'cream'); g.ball((s*(w/2),h-.2,z+(d-.2)/8),.02,'chrome',5,4)
    with g.on(kind='thin'):
        b(g,-.30,.30,h,h+.035,.50,1.0,'wood','B'); g.ball((0,h+.12,.74),.13,'leather',8,5,.8); g.bar((.14,h+.10,.74),(.30,h+.18,.78),.03,'bone',5); b(g,.22,.25,h+.03,h+.16,.52,.80,'chrome'); g.bar((.235,h+.13,.52),(.235,h+.20,.36),.018,'woodd')   # le couperet, plante
        g.lathe((-.3,h,-.55),[(.16,0),(.24,.10),(.23,.10)],'copperp',10,cap='liquid'); [g.ball((-.3+.09*cos(a),h+.11,-.55+.09*sin(a)),.035,'white',6,4) for a in(0,2.1,4.2)]; [g.ball((-.3+.09*cos(a),h+.142,-.55+.09*sin(a)),.014,'blue',4,3) for a in(0,2.1,4.2)]
        g.ball((.35,h+.13,-1.3),.16,'pumpkin',9,5,.85); g.bar((.35,h+.26,-1.3),(.37,h+.33,-1.3),.02,'leaf'); g.lathe((-.35,h,1.35),[(.08,0),(.09,.20),(.05,.24)],'white',8,cap='cork'); [g.chain([(-.1+i*.07,h+.02,-1.45),(-.05+i*.07,h+.03,-1.15)],[.022,.012],'orange',5) for i in range(4)]
@piece('fourneau','Fourneau','manoir',True)
def stove(g,w=2.25,h=.95,d=.85,n=0):
    b(g,-w/2,w/2,.10,h,-d/2,d/2-.03,'black','B'); b(g,-w/2,w/2,h-.03,h,-d/2,d/2,'iron'); b(g,-w/2,w/2,0,.10,-d/2+.05,d/2-.08,'iron','B'); [(b(g,a,a+w/3-.06,.18,.66,d/2-.04,d/2,'iron','N'),g.bar((a+.06,.60,d/2+.02),(a+w/3-.12,.60,d/2+.02),.014,'brass')) for a in(-w/2+.03,-w/6+.03,w/6+.03)]; [g.lathe((x,.80,d/2-.03),[(.035,0),(.03,.035)],'brass',7,'z') for x in(-.8,-.6,-.4,.4,.6,.8)]
    with g.on(fire=1.5): b(g,-w/6+.10,w/6-.10,.26,.44,d/2-.012,d/2+.004,'ember')
    flame(g,0,.30,d/2+.06,.5,.8)
    with g.on(kind='thin'):
        g.lathe((-.6,h,-.02),[(.22,0),(.25,.05),(.25,.32),(.27,.34)],'copperp',12,cap='liquid'); g.chain([(-.5,h+.33,0),(-.42,h+.62,.12)],.014,'woodl',4); g.chain([(-.68,h+.34,.05),(-.72,h+.44,.10),(-.66,h+.42,.16)],[.03,.03,.01],'velp',5)   # une tentacule prend l'air
        g.lathe((.5,h,.05),[(.18,0),(.19,.14)],'iron',10,cap='black'); g.bar((.68,h+.12,.05),(1.0,h+.14,.10),.018,'iron')
    # la hotte et son conduit : au-dessus des tetes
    z0,z1=-d/2,d/2-.05; g.quad((-w/2,1.95,z1),(w/2,1.95,z1),(w*.18,2.7,z0+.32),(-w*.18,2.7,z0+.32),'copper'); [g.quad(*(q if s>0 else q[::-1]),'copper') for s in(-1,1) for q in(((s*w/2,1.95,z1),(s*w/2,1.95,z0),(s*w*.18,2.7,z0),(s*w*.18,2.7,z0+.32)),)]; b(g,-w*.18,w*.18,2.7,3.4,z0,z0+.32,'copper','BT'); b(g,-w/2,w/2,1.88,1.95,z0,z1+.02,'brass')
@piece('frigo','Réfrigérateur 1960','manoir',True)
def fridge(g,w=.9,h=1.9,d=.9,n=0):
    b(g,-w/2,w/2,.06,h-.06,-d/2,d/2-.10,'avocado' if 0 else 'cream','B'); cushion(g,-w/2,w/2,h-.1,h,-d/2,d/2-.10,'cream',.05); cushion(g,-w/2+.01,w/2-.01,.10,.12,-d/2,d/2-.1,'cream') if 0 else None; b(g,-w/2+.01,w/2-.01,.10,h*.68,d/2-.10,d/2-.02,'cream','N'); b(g,-w/2+.01,w/2-.01,h*.70,h-.04,d/2-.10,d/2-.02,'cream','N'); b(g,-w/2+.03,w/2-.03,0,.08,-d/2+.04,d/2-.14,'black','B'); g.bar((w/2-.12,h*.42,d/2+.0),(w/2-.12,h*.62,d/2+.0),.018,'chrome'); g.bar((w/2-.12,h*.74,d/2),(w/2-.12,h*.84,d/2),.018,'chrome'); b(g,-.30,.02,h*.86,h*.89,d/2-.022,d/2-.008,'chrome'); note(g,'fridge',-.14,h*.36,d/2-.022,.36,-4); g.chain([(-w/2-.0,1.28,d/2-.18),(0,1.30,d/2+.012),(w/2,1.28,d/2-.18)],.016,'iron',4,False); b(g,-.05,.05,1.22,1.33,d/2-.01,d/2+.04,'brass')   # une chaine : le roti est dedans
@piece('evier','Évier','manoir',True)
def sink(g,w=2.0,h=.95,d=.7,n=0):
    b(g,-w/2,w/2,.08,h-.05,-d/2,d/2-.04,'panelt','B'); b(g,-w/2,w/2,h-.05,h,-d/2,d/2,'formica'); b(g,-w/2,w/2,0,.08,-d/2,d/2-.08,'black','B'); [b(g,a,a+w/3-.04,.14,h-.12,d/2-.05,d/2-.015,'cream','N') for a in(-w/2+.02,-w/6+.02,w/6+.02)]; [g.bar((a+.44,.55,d/2+.0),(a+.44,.68,d/2),.012,'chrome') for a in(-w/2+.02,-w/6+.02,w/6+.02)]; b(g,-.38,.38,h,h+.004,-.20,.20,'tin','B'); b(g,-.33,.33,h+.004,h+.006,-.16,.16,'black','B')
    with g.on(kind='thin'):
        g.chain([(0,h,-.26),(0,h+.26,-.26),(0,h+.30,-.14),(0,h+.22,-.08)],.018,'chrome',5); [g.lathe((x,h,-.26),[(.02,0),(.03,.06)],'chrome',6) for x in(-.12,.12)]; [g.lathe((.62+.02*(i%2),h+i*.018,.0),[(.10,0),(.14,.018)],'white' if i%3 else 'blue',9) for i in range(8)]; [g.lathe((-.7+i*.1,h,.08),[(.035,0),(.04,.10)],'glass',6,caps=(0,0)) for i in range(3)]
@piece('garde-corps','Garde-corps','manoir',True)
def rail(g,w=.1,h=.9,d=6,n=0):
    along=d>w; L=max(w,d); k=max(2,round(L/.5)); P=(lambda u,y:(0,y,u)) if along else (lambda u,y:(u,y,0)); [g.bar(P(-L/2+.03+(L-.06)*i/k,0),P(-L/2+.03+(L-.06)*i/k,h-.03),.018 if i%4 else .03,'iron',4) for i in range(k+1)]; g.bar(P(-L/2,h-.03),P(L/2,h-.03),.032,'woodd'); g.bar(P(-L/2,h*.5),P(L/2,h*.5),.014,'iron')
@piece('casseroles','Batterie de cuivres','manoir')
def pans(g,w=1.6):
    """pendue au mur, au-dessus des tetes"""
    g.bar((-w/2,0,.08),(w/2,0,.08),.016,'iron'); [(g.bar((-w/2+.15+i*(w-.3)/4,0,.08),(-w/2+.15+i*(w-.3)/4,-.16,.08),.008,'iron',3),g.lathe((-w/2+.15+i*(w-.3)/4,-.28-.02*(i%2),.04),[(.10+.02*(i%3),0),(.11+.02*(i%3),.07)],'copperp',9,'z',caps=(1,1),cap='copperp')) for i in range(5)]
@piece('jambons','Jambons pendus','manoir')
def hams(g):
    for x,l,m in((-.5,.35,'leather'),(0,.25,'pink'),(.45,.4,'leather')): g.bar((x,0,0),(x,-l,0),.008,'rope',3); g.chain([(x,-l,0),(x+.02,-l-.16,0),(x,-l-.42,0),(x,-l-.52,0)],[.02,.07,.12,.05],m,7)
    g.chain([(-1.1,0,0),(-1.0,-.4,0),(-.8,-.45,0),(-.75,0,0)],.03,'red',5)
