"""Les meubles de la tour, chacun dans la boite de ses collisions ; puis affiches, enseignes et details.
Repere d'un meuble : x de -w/2 a w/2, y de 0 a h, z de -d/2 a d/2 ; il fait face a +z. Chacun est une piece de l'index (NAMES) ; les petits objets sont dans things.py."""
import math,random
from kit import piece,put
from mathutils import Matrix,Vector as V
pi=math.pi
# le nom de chaque meuble dans l'index des decors (sans nom : deja declare dans things.py)
NAMES=dict(desk=('bureau-poste','Bureau et sa chaise','bureaux'), treepot=('bac-sapin','Bac du sapin et ses cadeaux','fête'), tree=('grand-sapin','Sapin de trois étages','fête'), fountain=('fontaine','Fontaine et son canard','mobilier'),
    reception=('accueil','Banque d’accueil','mobilier'), buffet=('buffet-noel','Buffet de Noël','fête'), bar=('bar-cocktails','Bar à cocktails','fête'), shelf=('bibliotheque','Bibliothèque','bureaux'),
    cellar=('mur-bouteilles','Mur de bouteilles','fête'), stage=('estrade-noel','Estrade du père Noël','fête'), throne=('trone-noel','Trône du père Noël (sorti)','fête'), gifts=('cadeaux','Tas de cadeaux','fête'),
    rubble=('gravats','Gravats','chantier'), sofa=('canape-hall','Canapé','mobilier'), planter=('jardiniere','Jardinière','mobilier'), lockers=('casiers','Casiers du personnel','bureaux'),
    vending=('distributeur','Distributeur de boissons','bureaux'), bench=('banc-vestiaire','Banc de vestiaire','bureaux'), bin=('poubelle-bureau','Poubelle','bureaux'), wc=('wc','Cuvette','bureaux'),
    sinks=('lavabos','Lavabos','bureaux'), urinals=('urinoirs','Urinoirs','bureaux'), meeting=('table-reunion','Table de réunion','bureaux'), chair=('chaise-reunion','Chaise de réunion','bureaux'),
    cabinet=('classeurs','Classeurs à tiroirs','bureaux'), counter=('plan-cuisine','Plan de travail et évier','bureaux'), fridge=('frigo','Frigo du bureau','bureaux'), champagne=('caisse-champagne','Caisse de champagne','fête'),
    coats=('portant','Portant de manteaux','fête'), cart=('chariot-traiteur','Chariot du traiteur','fête'), copier=('photocopieuse','Photocopieuse','bureaux'), table=('table-cafeteria','Table de cafétéria','bureaux'),
    rack=('serveurs','Baie de serveurs','bureaux'), console=('pupitre','Pupitre de surveillance','bureaux'), paper=('ramettes','Palette de papier','bureaux'), wreck=('bureau-explose','Bureau explosé','bureaux'),
    divider=('cloison','Cloison de bureau','bureaux'), cooler=('fontaine-eau','Fontaine à eau','bureaux'), bigdesk=('bureau-patron','Bureau du patron','bureaux'), 
    scaffold=('echafaudage','Échafaudage','chantier'), crate=('caisse-bois','Caisse de bois','chantier'), plaster=('plaques-platre','Pile de plaques de plâtre','chantier'), cement=('sacs-ciment','Sacs de ciment','chantier'),
    mixer=('betonniere','Bétonnière','chantier'), beams=('poutrelles','Poutrelles','chantier'), workbench=('etabli','Établi','chantier'), barrels=('bidons','Bidons','chantier'),
    toilet=('toilettes-chantier','Toilettes de chantier','chantier'))
def build(T,DATA):
    pool,jet,ripple=(T[k] for k in('pool','jet','ripple'))
    g,lit,bulb,B,ball,wall_sign,F,CLEAR=(T[k] for k in('g','lit','bulb','B','ball','wall_sign','F','CLEAR')); R=random.Random(4).random; pick=lambda l:l[int(R()*len(l))]
    def sign(n,x0,x1,y0,y1,z,glow=None): lit(glow or (0,0,0),lambda:g.sign((x0,y0,z),(x1,y0,z),(x1,y1,z),(x0,y1,z),n))
    def back(n,x0,x1,y0,y1,z): g.sign((x1,y0,z),(x0,y0,z),(x0,y1,z),(x1,y1,z),n)
    def flat(n,x0,x1,z0,z1,y): g.sign((x0,y,z1),(x1,y,z1),(x1,y,z0),(x0,y,z0),n)
    def legs(w,d,h,mat='metaldark',t=.05): [B((sx*(w/2-.06)-t/2,0,sz*(d/2-.06)-t/2),(sx*(w/2-.06)+t/2,h,sz*(d/2-.06)+t/2),mat,'TB') for sx in(-1,1) for sz in(-1,1)]
    K={}
    def kind(f):
        id,nom,theme=NAMES[f.__name__]; K[f.__name__]=id; piece(id,nom,theme,f.__name__!='tree')(lambda g_,w,h,d:f(w,h,d)); return f
    n_=[0]
    @kind
    def desk(w,h,d):
        i=n_[0]; n_[0]+=1; B((-w/2,h-.05,-d/2),(w/2,h,d/2),'wood' if i%3 else 'beige'); B((-w/2+.02,.05,-d/2+.03),(-w/2+.42,h-.05,d/2-.05),'beige'); [B((-w/2+.05,.12+j*.19,d/2-.05),(-w/2+.39,.28+j*.19,d/2-.035),'white') or B((-w/2+.17,.2+j*.19,d/2-.035),(-w/2+.27,.215+j*.19,d/2-.02),'metaldark','N') for j in range(3)]; B((w/2-.06,0,-d/2+.03),(w/2-.02,h-.05,d/2-.05),'beige'); B((-w/2+.42,.3,-d/2+.03),(w/2-.06,h-.05,-d/2+.06),'beige')
        flat('keys',-.02,.46,.12,.32,h+.02); B((-.02,h,.12),(.46,h+.018,.32),'beige','B'); B((.55,h,.14),(.62,h+.03,.24),'beige','B')
        if i%2: B((-.66,h,-.16),(-.36,h+.1+.05*(i%3),.08),'paper','B')
        else: g.lathe((-.6,h,.1),[(.05,0),(.05,.1)],pick(['red','white','blue','yellow']),6); B((-.7,h,-.22),(-.4,h+.012,.0),'yellow','B')
        if i%4==1: B((-.7,h,.12),(-.5,h+.07,.3),'black','B'); B((-.71,h+.07,.17),(-.49,h+.11,.24),'black','B')
        if i%5==2: g.lathe((.62,h,-.2),[(.05,0),(.07,.02),(.02,.03),(.02,.2)],'metaldark',5)
        # le siege, range sous le bureau
        z=d/2-.12; c=pick(['fabricblue','fabricgrey','purple']); B((-.12,.42,z-.2),(.34,.5,z+.12),c); B((-.1,.52,z+.08),(.32,.72,z+.12),c); g.lathe((.11,.06,z-.04),[(.03,0),(.03,.36)],'chrome',5); [B((.11-a,.02,z-.04-b),(.11+a,.07,z-.04+b),'black') for a,b in((.22,.03),(.03,.16))]
    @kind
    def treepot(w,h,d):
        B((-w/2,0,-d/2),(w/2,h-.12,d/2),'gift'); B((-w/2-.03,h-.12,-d/2-.03),(w/2+.03,h,d/2+.03),'brass'); B((-w/2+.08,h,-d/2+.08),(w/2-.08,h+.01,d/2-.08),'soil','B')
        for i in range(9): a=i*2.1; s=.13+.09*R(); r=.62; B((r*math.cos(a)-s,h,r*math.sin(a)-s),(r*math.cos(a)+s,h+s*1.6,r*math.sin(a)+s),pick(['gift','green','blue','gold','purple','red']),'B')
    @kind
    def tree(w,h,d):
        y0=.7; H=7.1; n=14; g.lathe((0,-.0,0),[(.22,0),(.16,H)],'brown',6)
        for k in range(6):
            a=y0-.7+.2+k*1.18; r0=1.62-(k*1.18)/7.1*1.4; r1=max(.05,r0-.78)
            for i in range(n):
                t0,t1=2*pi*i/n,2*pi*(i+1)/n; P=lambda r,t,y:(r*math.cos(t),y,-r*math.sin(t)); q0=r0*(1 if i%2 else .84); q1=r0*(.84 if i%2 else 1); e0=0 if i%2 else .12; e1=.12 if i%2 else 0
                g.quad(P(q0,t0,a+e0),P(q1,t1,a+e1),P(r1,t1,a+1.36),P(r1,t0,a+1.36),'foliage',2); g.face([P(q1,t1,a+e1),P(q0,t0,a+e0),(0,a+.3,0)],[(0,0)]*3) if False else g.quad(P(q1,t1,a+e1),P(q0,t0,a+e0),P(.1,t0,a+.32),P(.1,t1,a+.32),'foliage',4)
        # la guirlande monte en helice
        for i in range(74):
            y=.32+i*.088; q=(y-.2)/1.18; r=1.62-((y-.2)/7.1)*1.4-(q%1)*.6+.03; t=i*.62; c=('yellow','red','blue','pink')[i%4]; v={'yellow':(1.6,1.2,.5),'red':(1.5,.4,.4),'blue':(.6,.9,1.7),'pink':(1.5,.7,1.1)}[c]; x,z=r*math.cos(t),r*math.sin(t); bulb(i,v,lambda:B((x-.035,y-.035,z-.035),(x+.035,y+.035,z+.035),c))
        def star():
            for i in range(5):
                a=pi/2+i*2*pi/5; p=lambda r,t,z:(r*math.cos(t),H+.42+r*math.sin(t),z)
                for s in(-1,1): q=[p(.34,a,0),p(.14,a+pi/5,0),(0,H+.42,.09*s),p(.14,a-pi/5,0)]; g.quad(*(q if s>0 else q[::-1]),'gold')
        lit((1.6,1.25,.6),star)
    @kind
    def fountain(w,h,d):
        r=w/2; g.lathe((0,0,0),[(r*1.06,0),(r*1.06,.14),(r*.98,.18),(r*.98,h-.12),(r*1.06,h-.08),(r*1.06,h),(r*.86,h),(r*.86,h-.2)],'marble',12,caps=(0,0)); pool((0,h-.2,0),r*.87,True); B((-r*.64,0,-r*.64),(r*.64,h-.3,r*.64),'marbledark')
        g.lathe((0,h-.2,0),[(.4,0),(.32,.3),(.2,.8),(.26,1.0),(.74,1.12),(.8,1.22),(.68,1.22)],'marble',10,caps=(0,0)); pool((0,h+1.0,0),.7,True); g.lathe((0,h+.95,0),[(.12,0),(.07,.3),(.1,.4),(.02,.5)],'brass',6)
        for i in range(8): a=i*pi/4+.2; c,s=math.cos(a),math.sin(a); jet((.76*c,h+1.0,.76*s),(.3*c,0,.3*s),h-.2,.03); ripple((.905*c,h-.185,.905*s),.17)
        for i in range(8): a=i*pi/4+.5; x,z=1.02*math.cos(a),1.02*math.sin(a); lit((.5,1.1,1.5),lambda:B((x-.05,h-.19,z-.05),(x+.05,h-.15,z+.05),'ledblue'))
        g.lathe((.35,h-.17,.95),[(.1,0),(.14,.06),(.06,.12),(.07,.18),(.02,.24)],'yellow',6)   # le canard du comptable
    @kind
    def reception(w,h,d):
        B((-w/2,.08,-d/2),(w/2,h-.06,d/2),'walnut',N='wood'); B((-w/2+.05,0,-d/2+.05),(w/2-.05,.08,d/2-.05),'black'); B((-w/2-.05,h-.06,-d/2-.05),(w/2+.05,h,d/2+.05),'marbledark'); B((-w/2,.36,d/2),(w/2,.4,d/2+.012),'brass'); m=min(1.15,w/2-.2); sign('logo',-m,m,.46,.46+m*.44,d/2+.03,(.55,.52,.45)); B((-m,.44,d/2),(m,.48+m*.44,d/2+.02),'black'); B((w/2-.9,h,-.1),(w/2-.6,h+.05,.12),'black'); B((w/2-.94,h+.05,-.04),(w/2-.56,h+.1,.05),'black'); g.lathe((-w/2+.4,h,.1),[(.08,0),(.07,.05),(.01,.07)],'brass',8)
        [B((-w/2+.3+i*.42,.12,-d/2-.012),(-w/2+.66+i*.42,.8,-d/2),'wood') for i in range(int((w-.4)/.42))]
    @kind
    def buffet(w,h,d):
        B((-w/2,h-.04,-d/2),(w/2,h,d/2),'white'); [g.quad((-w/2+i*w/8,.12 if i%2 else .2,s*d/2),(-w/2+(i+1)*w/8,.2 if i%2 else .12,s*d/2),(-w/2+(i+1)*w/8,h-.04,s*d/2),(-w/2+i*w/8,h-.04,s*d/2),'red' if i%2 else 'white') if s>0 else g.quad((-w/2+(i+1)*w/8,.2 if i%2 else .12,s*d/2),(-w/2+i*w/8,.12 if i%2 else .2,s*d/2),(-w/2+i*w/8,h-.04,s*d/2),(-w/2+(i+1)*w/8,h-.04,s*d/2),'red' if i%2 else 'white') for i in range(8) for s in(-1,1)]
        [g.quad((s*w/2,.14,-s*-d/2 if s<0 else d/2),(s*w/2,.14,-d/2 if s>0 else d/2),(s*w/2,h-.04,-d/2 if s>0 else d/2),(s*w/2,h-.04,d/2 if s>0 else -d/2),'white') if s>0 else g.quad((-w/2,.14,-d/2),(-w/2,.14,d/2),(-w/2,h-.04,d/2),(-w/2,h-.04,-d/2),'white') for s in(-1,1)]; legs(w-.2,d-.2,h-.04)
        for i in range(5):
            x=-w/2+.5+i*(w-1)/4; m=i%5
            if m==0: g.lathe((x,h,.05),[(.24,0),(.26,.02)],'chrome',9,cap='food'); [ball((x-.12+j%3*.12,h+.05,-.03+j//3*.13),.045,pick(['brown','orange','yellow','green']),5) for j in range(6)]
            if m==1: g.lathe((x-.28,h+.09,.05),[(.09,0),(.1,.1),(.1,.5),(.08,.56)],'brown',7,'x',cap='pink'); B((x-.3,h,-.08),(x+.32,h+.01,.18),'chrome','B')
            if m==2: [g.lathe((x,h+.02+j*.12,0),[(.26-j*.07,0),(.26-j*.07,.11)],'white' if j%2 else 'pink',9) for j in range(3)]; ball((x,h+.42,0),.05,'red',5)
            if m==3: [g.lathe((x-.2+j*.1,h,-.1+(j%2)*.14),[(.03,0),(.012,.01),(.012,.09),(.045,.11),(.04,.2)],'gold',5) for j in range(5)]
            if m==4: g.lathe((x,h,0),[(.2,0),(.26,.1),(.24,.12)],'chrome',8,cap='food'); g.bar((x+.05,h+.1,0),(x+.26,h+.3,.05),.012,'chrome')
        sign('menu',-.32,.12,.24,.8,d/2+.02)
    @kind
    def bar(w,h,d):
        B((-w/2,0,-d/2),(w/2,h-.06,d/2),'walnut'); B((-w/2-.06,h-.06,-d/2-.04),(w/2+.06,h,d/2+.06),'marbledark'); g.bar((-w/2,.16,d/2+.08),(w/2,.16,d/2+.08),.025,'brass'); lit((.9,.35,.7),lambda:B((-w/2+.05,h-.12,d/2),(w/2-.05,h-.08,d/2+.03),'pink')); [B((-w/2+.1+i*.62,.24,d/2),(-w/2+.6+i*.62,h-.2,d/2+.015),'wood') for i in range(int((w-.1)/.62))]; [g.lathe((-w/2+.4+i*.3,h,-.12),[(.03,0),(.012,.01),(.012,.08),(.05,.1),(.045,.18)],'chrome',5) for i in range(4)]
    @kind
    def shelf(w,h,d):
        B((-w/2,0,-d/2),(w/2,h,-d/2+.05),'walnut'); [B((s*w/2-(.05 if s>0 else 0),0,-d/2),(s*w/2+(0 if s>0 else .05),h,d/2),'walnut') for s in(-1,1)]; n=5
        for j in range(n+1): y=min(h-.05,j*(h-.05)/n); B((-w/2+.05,y,-d/2+.05),(w/2-.05,y+.05,d/2),'walnut')
        for j in range(n):
            y=j*(h-.05)/n+.05; x=-w/2+.09; top=(h-.05)/n-.08
            while x<w/2-.14:
                t=.05+.05*R(); q=top*(.6+.38*R())
                if R()<.12: x+=.16; continue
                B((x,y,-d/2+.05),(x+t,y+q,d/2-.07-.05*R()),pick(['red','green','blue','brown','beige','purple','white','orange']),'BN'); x+=t+.006
    @kind
    def cellar(w,h,d):
        B((-w/2,0,-d/2),(w/2,h,-d/2+.05),'walnut'); [B((s*w/2-(.05 if s>0 else 0),0,-d/2),(s*w/2+(0 if s>0 else .05),h,d/2),'walnut') for s in(-1,1)]; B((-w/2,h-.06,-d/2),(w/2,h,d/2+.02),'brass'); B((-w/2+.05,0,-d/2+.05),(w/2-.05,.85,d/2-.03),'walnut'); n=round(w/.55); [B((-w/2+.08+i*(w-.1)/n,.08,d/2-.03),(-w/2+.03+(i+1)*(w-.1)/n,.78,d/2-.01),'wood') for i in range(n)]
        lit((.3,.36,.42),lambda:g.quad((-w/2+.05,.85,-d/2+.056),(w/2-.05,.85,-d/2+.056),(w/2-.05,h-.06,-d/2+.056),(-w/2+.05,h-.06,-d/2+.056),'glass')); [B((-w/2+.05,y,-d/2+.05),(w/2-.05,y+.04,d/2-.02),'glassdark') for y in(.85,1.25,1.65)]; lit((1.4,1.0,.6),lambda:B((-w/2+.08,h-.1,d/2-.08),(w/2-.08,h-.07,d/2-.03),'lamp'))
        for y,m in((.89,0),(1.29,1),(1.69,2)):   # (au fond ; devant, celles qu'on casse : tower-fittings.ts)
            for i in range(int((w-.2)/.17)): x=-w/2+.14+i*.17; c=('green','brown','glass','red','yellow','blue')[(i*5+m*2)%6]; q=.2+.03*((i+m)%3); q=min(q,h-.12-y-.08); g.lathe((x,y,-d/2+.13),[(.04,0),(.04,q*.62),(.014,q*.8),(.014,q)],c,5)
    @kind
    def stage(w,h,d): B((-w/2,0,-d/2),(w/2,h-.04,d/2),'red'); B((-w/2,h-.04,-d/2),(w/2,h,d/2),'white'); [lit((1.4,1.1,.5),lambda x=x:B((x-.04,h-.17,d/2),(x+.04,h-.09,d/2+.03),'yellow')) for x in[-w/2+.2+i*.36 for i in range(int((w-.2)/.36))]]; g.quad((-w/2+.4,h+.012,d/2-.02),(w/2-.4,h+.012,d/2-.02),(w/2-.4,h+.012,-d/2+.4),(-w/2+.4,h+.012,-d/2+.4),'carpetblue')
    @kind
    def throne(w,h,d):
        B((-w/2,0,-d/2),(w/2,.5,d/2),'red'); B((-w/2,.5,-d/2),(w/2,h,-d/2+.2),'red'); B((-w/2-.03,h-.1,-d/2-.02),(w/2+.03,h+.02,-d/2+.24),'gold'); [B((s*w/2-(.16 if s>0 else 0),.5,-d/2+.2),(s*w/2+(0 if s>0 else .16),.74,d/2),'gold') for s in(-1,1)]; B((-.27,.56,-d/2+.2),(.27,1.1,-d/2+.255),'cardboard'); sign('bubble',-.26,.26,.57,1.09,-d/2+.263); B((-w/2+.16,.5,-d/2+.2),(w/2-.16,.56,d/2-.02),'white')
    def presents(w,h,d,cols):
        B((-w/2,0,-d/2),(w/2*.2,h*.62,d/2*.4),cols[0]); B((w/2*.2,0,-d/2),(w/2,h*.8,d/2*.3),cols[1]); B((-w/2,0,d/2*.4),(w/2*.35,h*.5,d/2),cols[2]); B((w/2*.35,0,d/2*.3),(w/2,h*.55,d/2),cols[3]); B((-w/2*.8,h*.62,-d/2*.8),(0,h,d/2*.1),cols[4])
        for x,y,z in((-w/2*.4,h,-d/2*.35),(w/2*.6,h*.8,-d/2*.35),(-w/2*.3,h*.5,d/2*.7),(w/2*.67,h*.55,d/2*.65)): [g.bar((x,y,z),(x+s*.12,y+.1,z+.03),.02,'gold') for s in(-1,1)]
    @kind
    def gifts(w,h,d): presents(w,h,d,('gift','green','blue','purple','gold'))
    @kind
    def rubble(w,h,d):
        for i in range(17):
            a=i*2.4; r=(i/17)**.5*w*.44; s=.13+.2*R(); g.at(*(g.T@V((r*math.cos(a),0,r*math.sin(a)*.9)))[:],R()*90) if False else None; x,z=r*math.cos(a),r*math.sin(a)*d/w; k=h*(1-(i/17)*.75); B((max(-w/2,x-s),0,max(-d/2,z-s)),(min(w/2,x+s*1.1),k*(.6+.4*R()),min(d/2,z+s)),pick(['concrete','plasterboard','concrete','ceiling','carpetgrey']),'B')
        [g.bar((-w*.3+i*.3,.1,-.2),(-w*.3+i*.32+.14*R(),h+.12*i%.3,.3*R()),.012,'steel') for i in range(5)]
    @kind
    def sofa(w,h,d):
        m='leather' if n_[0]%2 else 'fabricblue'; n_[0]+=1; B((-w/2,.06,-d/2),(w/2,.4,d/2),m); B((-w/2,.4,-d/2),(w/2,h,-d/2+.24),m); [B((s*w/2-(.2 if s>0 else 0),.4,-d/2+.24),(s*w/2+(0 if s>0 else .2),.62,d/2),m) for s in(-1,1)]; n=max(1,round((w-.4)/.75)); [B((-w/2+.21+i*(w-.4)/n,.4,-d/2+.24),(-w/2+.19+(i+1)*(w-.4)/n,.5,d/2-.02),m) for i in range(n)]; B((w/2-.62,.5,-d/2+.26),(w/2-.26,.78,-d/2+.38),'yellow'); legs(w,d,.06,'black',.08)
    @kind
    def planter(w,h,d): B((-w/2,0,-d/2),(w/2,h-.1,d/2),'marbledark'); B((-w/2-.02,h-.1,-d/2-.02),(w/2+.02,h,d/2+.02),'brass'); B((-w/2+.05,h,-d/2+.05),(w/2-.05,h+.01,d/2-.05),'soil','B')
    @kind
    def lockers(w,h,d):
        B((-w/2,0,-d/2),(w/2,h,d/2),'blue'); n=round(w/.5); [sign('locker',-w/2+i*w/n+.01,-w/2+(i+1)*w/n-.01,.04,h-.04,d/2+.012) for i in range(n)]; [back('locker',-w/2+i*w/n+.01,-w/2+(i+1)*w/n-.01,.04,h-.04,-d/2-.012) for i in range(n)]
    @kind
    def vending(w,h,d): i=n_[0]; n_[0]+=1; m='red' if i%2 else 'blue'; B((-w/2,0,-d/2),(w/2,h,d/2),m); sign('vend' if i%2 else 'vend2',-w/2+.02,w/2-.02,.06,h-.04,d/2+.012,(.75,.75,.75))
    @kind
    def bench(w,h,d): B((-w/2,h-.08,-d/2),(w/2,h,d/2),'wood'); [B((s*(w/2-.3)-.05,0,-d/2+.04),(s*(w/2-.3)+.05,h-.08,d/2-.04),'metaldark') for s in(-1,1)]; B((-w/2+.1,.08,-d/2+.12),(w/2-.1,h-.08,d/2-.12),'metaldark')
    @kind
    def bin(w,h,d): B((-w/2,0,-d/2),(w/2,h-.08,d/2),'metal'); B((-w/2-.02,h-.08,-d/2-.02),(w/2+.02,h,d/2+.02),'metaldark'); B((-w/2+.1,h,-d/2+.1),(w/2-.1,h+.01,d/2-.1),'black','B'); g.lathe((.05,h,.02),[(.06,0),(.08,.12)],'white',6); B((-.14,h,-.1),(0,h+.07,.06),'cardboard')
    @kind
    def wc(w,h,d):
        B((-w/2,.4,-d/2),(w/2,h,-d/2+.2),'white'); B((-w/2+.04,h-.0,-d/2),(w/2-.04,h+.02,-d/2+.2),'white','B'); B((-.05,h,-d/2+.07),(.05,h+.04,-d/2+.13),'chrome'); g.lathe((0,0,.08),[(.14,0),(.13,.2),(.23,.36),(.24,.42)],'white',9,cap='water'); g.lathe((0,.42,.08),[(.25,0),(.25,.03),(.16,.03)],'beige',9,caps=(0,0)); B((-.14,0,-d/2),(.14,.4,-d/2+.3),'white','T'); g.lathe((w/2+.1,.62,-d/2+.12),[(.06,0),(.06,.12)],'paper',6,'x')
    @kind
    def sinks(w,h,d):
        B((-w/2,h-.14,-d/2),(w/2,h,d/2),'marble'); B((-w/2,.25,-d/2),(w/2,h-.14,-d/2+.12),'marble'); n=round(w/1.0)
        for i in range(n): x=-w/2+(i+.5)*w/n; g.lathe((x,h,.04),[(.2,0),(.22,.02),(.17,.02)],'white',9,caps=(0,1),cap='water'); g.bar((x,h,-d/2+.1),(x,h+.18,-d/2+.1),.018,'chrome'); g.bar((x,h+.18,-d/2+.1),(x,h+.16,-d/2+.24),.016,'chrome'); g.lathe((x+.3,h,0),[(.04,0),(.04,.12),(.015,.16)],pick(['pink','green','yellow']),6); g.bar((x,h-.14,0),(x,.25,-.05),.025,'chrome')
    @kind
    def urinals(w,h,d):
        n=3
        for i in range(n): x=-w/2+(i+.5)*w/n; B((x-.2,.45,-d/2),(x+.2,h,-d/2+.12),'white'); B((x-.2,.45,-d/2+.12),(x-.13,h-.2,d/2-.03),'white'); B((x+.13,.45,-d/2+.12),(x+.2,h-.2,d/2-.03),'white'); B((x-.2,.4,-d/2),(x+.2,.58,d/2-.02),'white'); g.bar((x,h,-d/2+.06),(x,h+.2,-d/2+.06),.02,'chrome'); B((x-.13,.58,-d/2+.12),(x+.13,.585,d/2-.05),'water','B')
        B((-w/2,0,-d/2),(w/2,.4,-d/2+.1),'tilewhite'); [B((-w/2+i*w/n-.03,.3,-d/2),(-w/2+i*w/n+.03,h,d/2),'metaldark') for i in range(1,n)]
    @kind
    def meeting(w,h,d):
        B((-w/2,h-.08,-d/2),(w/2,h,d/2),'walnut'); [B((s*w*.3-.35,0,-.22),(s*w*.3+.35,h-.08,.22),'walnut') for s in(-1,1)]
        for i in range(4):
            x=-w/2+.6+i*1.15
            for s in(-1,1): B((x-.14,h,s*.5-.1),(x+.14,h+.012,s*.5+.1),'paper','B'); (g.lathe((x+.26,h,s*.46),[(.04,0),(.04,.1)],pick(['white','red']),6) if (i+s)%3 else ball((x+.28,h+.03,s*.45),.05,'orange',5))
        g.lathe((.1,h,0),[(.2,0),(.2,.05),(.07,.08)],'black',3)
    @kind
    def chair(w,h,d): c='fabricblue'; B((-w/2,.4,-d/2+.02),(w/2,.48,d/2),c); B((-w/2,.52,-d/2),(w/2,h,-d/2+.07),c); [B((s*.2-.02,0,z-.02),(s*.2+.02,.4,z+.02),'chrome','TB') for s in(-1,1) for z in(-d/2+.05,d/2-.05)]; [B((s*.2-.02,.4,-d/2+.0),(s*.2+.02,.6,-d/2+.04),'chrome') for s in(-1,1)]
    @kind
    def cabinet(w,h,d):
        B((-w/2,0,-d/2),(w/2,h,d/2),'beige' if n_[0]%2 else 'metal'); n=max(1,round(w/.6)); m=max(3,round(h/.34)); n_[0]+=1
        for i in range(n):
            for j in range(m): x0,x1=-w/2+i*w/n+.02,-w/2+(i+1)*w/n-.02; y0,y1=.05+j*(h-.07)/m+.01,.05+(j+1)*(h-.07)/m-.01; o=.09 if (i*3+j+n_[0])%11==0 else .012; B((x0,y0,d/2),(x1,y1,d/2+o),'beige' if n_[0]%2==0 else 'metal','N'); B(((x0+x1)/2-.07,(y0+y1)/2+.02,d/2+o),((x0+x1)/2+.07,(y0+y1)/2+.045,d/2+o+.02),'chrome','N'); B(((x0+x1)/2-.05,(y0+y1)/2-.06,d/2+o),((x0+x1)/2+.05,(y0+y1)/2-.01,d/2+o+.004),'white','N')
        for i in range(n):
            if R()<.6: x=-w/2+(i+.5)*w/n; B((x-.17,h,-d/2+.08),(x+.15,h+.07+.12*R(),d/2-.1),pick(['paper','cardboard','paper','blue']),'B')
    @kind
    def counter(w,h,d):
        B((-w/2,.08,-d/2),(w/2,h-.05,d/2-.02),'white'); B((-w/2,h-.05,-d/2),(w/2,h,d/2+.02),'metal'); B((-w/2+.02,0,-d/2),(w/2-.02,.08,d/2-.08),'black'); n=round(w/.6); [B((-w/2+i*w/n+.015,.12,d/2-.02),(-w/2+(i+1)*w/n-.015,h-.09,d/2),'wood','N') or B((-w/2+(i+.8)*w/n,.6,d/2),(-w/2+(i+.8)*w/n+.02,.75,d/2+.02),'chrome') for i in range(n)]
        g.lathe((-w*.12,h,0),[(.2,0),(.22,.015),(.17,.015)],'chrome',8,cap='water'); g.bar((-w*.12,h,-.22),(-w*.12,h+.26,-.2),.016,'chrome'); g.bar((-w*.12,h+.26,-.2),(-w*.12,h+.22,-.02),.014,'chrome')
        x=w*.2; B((x-.13,h,-.18),(x+.13,h+.36,.08),'black'); lit((.6,.2,.15),lambda:B((x+.06,h+.06,.08),(x+.1,h+.09,.1),'ledred')); g.lathe((x,h+.03,.0),[(.07,0),(.08,.1),(.06,.16)],'brown',7); x=w*.36; B((x-.25,h,-.2),(x+.25,h+.28,.14),'beige'); B((x-.21,h+.04,.14),(x+.1,h+.24,.15),'black')
    @kind
    def fridge(w,h,d): B((-w/2,0,-d/2),(w/2,h,d/2),'white'); sign('fridge',-w/2+.02,w/2-.02,.05,h-.03,d/2+.012); [B((-w/2+.06,a,d/2+.01),(-w/2+.1,b,d/2+.06),'chrome') for a,b in((h*.42,h*.62),(h*.7,h*.86))]; B((-w/2+.1,h,-d/2+.1),(w/2-.2,h+.12,d/2-.1),'cardboard')
    @kind
    def champagne(w,h,d):
        B((-w/2+.02,0,-d/2+.02),(w/2-.02,h-.02,d/2-.02),'plywood'); [B((s*(w/2-.06)-.06,0,z*(d/2-.06)-.06),(s*(w/2-.06)+.06,h,z*(d/2-.06)+.06),'wood') for s in(-1,1) for z in(-1,1)]; [B((-w/2+.1,y,s*(d/2-.02)-.02),(w/2-.1,y+.1,s*(d/2-.02)+.02),'wood') for y in(.04,h/2-.05,h-.12) for s in(-1,1)]; [B((s*(w/2-.02)-.02,y,-d/2+.1),(s*(w/2-.02)+.02,y+.1,d/2-.1),'wood') for y in(.04,h/2-.05,h-.12) for s in(-1,1)]; sign('logob',-.4,.4,h*.6,h*.6+.24,d/2+.006)
    @kind
    def coats(w,h,d):
        [g.bar((s*(w/2-.05),0,0),(s*(w/2-.05),h-.05,0),.025,'chrome') for s in(-1,1)]; g.bar((-w/2+.03,h-.06,0),(w/2-.03,h-.06,0),.022,'chrome'); [B((s*(w/2-.05)-.03,0,-d/2),(s*(w/2-.05)+.03,.06,d/2),'black') for s in(-1,1)]; n=int((w-.2)/.19)
        B((-w/2+.06,h+.02,-d/2+.08),(w/2-.06,h+.05,d/2-.08),'chrome'); [g.lathe((-w*.32+i*w*.21,h+.05,0),[(.17,0),(.17,.015),(.1,.02),(.09,.11)],m,8) for i,m in enumerate(('black','brown','red','fabricgrey'))]
        for i in range(n):
            if i%6==4: g.chain([(-w/2+.18+i*(w-.3)/n,h-.06,0),(-w/2+.18+i*(w-.3)/n,h-.16,0)],.008,'metaldark',3); continue
            x=-w/2+.18+i*(w-.3)/n; q=.85+.3*R(); m=pick(['brown','fabricgrey','black','red','fabricblue','green','beige','purple']); t=.045; y=h-.16; P=[(.06,0),(.2,-.09),(.25,-q),(-.25,-q),(-.2,-.09),(-.06,0)]
            g.slab([(x+t,y+b,a) for a,b in P],2*t,m); [g.chain([(x,y-.1,s*.19),(x,y-.35,s*.27),(x,y-.62,s*.27)],[.055,.05,.04],m,5) for s in(-1,1)]; B((x-t-.012,y-.05,-.075),(x+t+.012,y+.025,.075),'white' if i%3 else 'fabricgrey'); g.bar((x,y,0),(x,h-.05,0),.008,'metaldark'); i%4==1 and B((x-.052,y-.5,.1),(x+.052,y-.1,.17),pick(['red','yellow','candy']))
    @kind
    def cart(w,h,d): [B((-w/2,y,-d/2),(w/2,y+.04,d/2),'chrome') for y in(.2,.55,h-.04)]; legs(w,d,h,'chrome',.04); [B((-w/2+.05,y,-d/2+.05),(w/2-.05,y+.25,d/2-.05),m,'B') for y,m in((.24,'cardboard'),(.59,'food'))]; [g.lathe((-w/2+.25+i*.3,h,0),[(.14,0),(.15,.02)],'white',7,cap='food') for i in range(3)]
    @kind
    def copier(w,h,d):
        B((-w/2,.08,-d/2),(w/2,h-.12,d/2),'beige'); B((-w/2+.03,0,-d/2+.03),(w/2-.03,.08,d/2-.03),'black'); B((-w/2,h-.12,-d/2),(w/2,h-.03,d/2-.14),'white'); B((-w/2,h-.03,-d/2),(w/2*.55,h,d/2-.16),'beige'); sign('copy',w/2-.42,w/2-.04,h-.34,h-.06,d/2+.012,(.35,.4,.35)); [B((-w/2+.08,.14+i*.2,d/2),(w/2-.5,.3+i*.2,d/2+.015),'white','N') for i in range(3)]; lit((.7,1.3,.8),lambda:B((-w/2+.05,h-.125,d/2-.139),(w/2-.05,h-.105,d/2-.12),'leds'))
        [B((-w/2+.1+.1*R(),h,-d/2+.1),(-w/2+.45+.1*R(),h+.012+.012*i,.1),'paper','B') for i in range(2)]; [g.quad((x,.012,d/2+z),(x+.21,.012,d/2+z+.05),(x+.18,.012,d/2+z-.25),(x-.03,.012,d/2+z-.3),'white') for x,z in((-.3,.5),(.15,.62),(.0,.9))]
    @kind
    def table(w,h,d): g.lathe((0,h-.04,0),[(w*.56,0),(w*.56,.04)],'white',10); g.lathe((0,0,0),[(.3,0),(.28,.04),(.05,.06),(.05,h-.04)],'metaldark',7,caps=(0,0)); [g.lathe((a,.44,b),[(.17,0),(.17,.05)],'orange',7) or g.lathe((a,0,b),[(.13,0),(.03,.04),(.03,.44)],'chrome',5,caps=(0,0)) for a,b in((-.45,-.3),(.42,.34))]
    @kind
    def rack(w,h,d):
        n=max(1,round(w/.8)); B((-w/2,0,-d/2),(w/2,h,d/2),'black',S='rack',N='cables')
        for i in range(n+1): x=-w/2+i*w/n; B((max(-w/2,x-.03),0,-d/2-.01),(min(w/2,x+.03),h,d/2+.02),'metaldark','B')
        B((-w/2,h-.08,-d/2-.01),(w/2,h,d/2+.02),'metaldark','B'); [lit((.35,.75,1.3),lambda x=x:B((x-.2,h-.06,d/2+.02),(x+.2,h-.03,d/2+.03),'ledblue')) for x in[-w/2+(i+.5)*w/n for i in range(n)]]
        for i in range(n):
            for j in range(5):
                if R()<.7: x=-w/2+(i+.2+.5*R())*w/n; y=.25+j*.36; lit((.3,.9,.45) if R()<.7 else (.4,.7,1.2),lambda:B((x,y,d/2+.0),(x+.12,y+.03,d/2+.012),'leds'))
    @kind
    def console(w,h,d): B((-w/2,0,-d/2),(w/2,h-.05,d/2-.04),'metaldark'); B((-w/2,h-.05,-d/2),(w/2,h,d/2),'black'); flat('keys',-.7,-.2,d/2-.26,d/2-.06,h+.012); flat('keys',.2,.7,d/2-.26,d/2-.06,h+.012); [B((-w/2+.1+i*.4,.2,d/2-.04),(-w/2+.42+i*.4,.8,d/2-.02),'grille','N') for i in range(4)]
    @kind
    def paper(w,h,d): [B((-w/2+.02*(j%2),j*h/5,-d/2),(0-.01,(j+1)*h/5-.01,d/2-.02*(j%3)),'cardboard' if j<4 else 'paper') or B((.01,j*h/5,-d/2+.02*(j%2)),(w/2-.02*(j%2),(j+1)*h/5-.01,d/2),'cardboard' if j<3 else 'paper') for j in range(5)]
    @kind
    def wreck(w,h,d):
        T0=g.T.copy(); g.T=T0@Matrix.Rotation(.18,4,'Z'); B((-w/2+.06,h-.32,-d/2),(w/2-.08,h-.26,d/2),'wood'); g.T=T0; B((-w/2,0,-d/2),(-w/2+.4,h-.4,d/2),'beige'); B((-w/2+.4,0,-d/2+.05),(w/2,.24,d/2-.1),'concrete'); B((.1,.24,-.2),(.45,.42,.2),'black'); [B((-.2+.2*i,.24,-.1+.1*i),(-.02+.2*i,.27,.12+.1*i),'paper') for i in range(3)]; B((w/2-.3,.24,-d/2+.1),(w/2-.02,.5,.1),'plasterboard')
    @kind
    def divider(w,h,d):
        B((-w/2,.06,-d/2+.05),(w/2,h-.05,d/2-.05),'fabricblue' if n_[0]%2 else 'fabricgrey'); B((-w/2,h-.05,-d/2),(w/2,h,d/2),'white'); B((-w/2,0,-d/2),(w/2,.06,d/2),'metaldark'); [B((s*w/2-(.04 if s>0 else 0),.06,-d/2+.03),(s*w/2+(0 if s>0 else .04),h-.05,d/2-.03),'metal') for s in(-1,1)]; n_[0]+=1
        if w>3: [ (sign if s>0 else back)(m,x,x+c,.78,.78+c*r,s*(d/2-.05)+s*.01) for s,x,m,c,r in((1,-1.9,'prime',.42,.75),(1,-.9,'coffee',.36,.7),(1,.5,'chart',.42,.7),(1,1.3,'numbers',.7,.22),(-1,-1.7,'plan',.42,.7),(-1,-.6,'month',.26,1.3),(-1,.4,'cork',.5,.62),(-1,1.4,'diploma',.36,.78))]
    @kind
    def cooler(w,h,d): B((-w/2+.08,0,-d/2+.08),(w/2-.08,h-.36,d/2-.08),'white'); g.lathe((0,h-.36,0),[(.1,0),(.2,.06),(.2,.33),(.17,.36)],'water',8); [B((x-.025,h-.55,d/2-.08),(x+.025,h-.49,d/2),'red' if x<0 else 'blue') for x in(-.08,.08)]; B((-w/2,0,-d/2),(w/2,.05,d/2),'metaldark'); B((-w/2+.0,.05,-d/2),(-w/2+.08,.6,-d/2+.1),'metal')
    @kind
    def bigdesk(w,h,d):
        B((-w/2,h-.07,-d/2),(w/2,h,d/2),'walnut'); B((-w/2+.05,0,-d/2+.05),(-w/2+.75,h-.07,d/2-.05),'walnut'); B((w/2-.75,0,-d/2+.05),(w/2-.05,h-.07,d/2-.05),'walnut'); B((-w/2+.75,.1,d/2-.12),(w/2-.75,h-.07,d/2-.05),'walnut'); B((-w/2-.01,h-.1,-d/2-.01),(w/2+.01,h-.07,d/2+.01),'brass'); g.quad((-.5,h+.012,.3),(.5,h+.012,.3),(.5,h+.012,-.35),(-.5,h+.012,-.35),'leather'); sign('logob',-.55,.55,.3,.64,d/2-.04); B((.7,h,.1),(1.05,h+.05,.35),'black'); g.lathe((-.75,h,.2),[(.06,0),(.02,.05),(.05,.12),(.09,.2),(.02,.26)],'gold',6); B((.62,h,-.4),(.95,h+.01,-.1),'paper','B')
        z=-d/2+.14; g.lathe((.1,0,z),[(.28,0),(.05,.08),(.05,.42)],'chrome',6,caps=(0,0)); B((-.22,.42,z-.24),(.42,.54,z+.26),'leather'); B((-.22,.54,z-.3),(.42,1.05,z-.18),'leather')   # (le fauteuil : derriere le bureau, bas)
    K['model']='maquette-tour'
    @kind
    def scaffold(w,h,d):
        [B((-w/2,h-.06,-d/2+i*d/4+.01),(w/2,h,-d/2+(i+1)*d/4-.01),'plywood') for i in range(4)]; B((-w/2,h-.14,-d/2),(w/2,h-.06,-d/2+.05),'metal'); B((-w/2,h-.14,d/2-.05),(w/2,h-.06,d/2),'metal'); [g.bar((sx*(w/2-.05),0,sz*(d/2-.05)),(sx*(w/2-.05),h-.06,sz*(d/2-.05)),.03,'yellow') for sx in(-1,1) for sz in(-1,1)]; [g.bar((-w/2+.05,.1,sz*(d/2-.05)),(w/2-.05,h-.2,sz*(d/2-.05)),.02,'metal') for sz in(-1,1)]; [g.bar((sx*(w/2-.05),.1,-d/2+.05),(sx*(w/2-.05),h-.2,d/2-.05),.02,'metal') for sx in(-1,1)]
    @kind
    def crate(w,h,d):
        e=.04; t=.11; B((-w/2+e,0,-d/2+e),(w/2-e,h-e,d/2-e),'plywood','B'); [B((sx*(w/2-t/2)-t/2,0,sz*(d/2-t/2)-t/2),(sx*(w/2-t/2)+t/2,h,sz*(d/2-t/2)+t/2),'wood','B') for sx in(-1,1) for sz in(-1,1)]; [B((-w/2+t,y,s*(d/2-t/2)-t/2),(w/2-t,y+t,s*(d/2-t/2)+t/2),'wood','EW') or B((s*(w/2-t/2)-t/2,y,-d/2+t),(s*(w/2-t/2)+t/2,y+t,d/2-t),'wood','NS') for y in(0,h-t) for s in(-1,1)]; sign('logob',-w*.3,w*.3,h*.4,h*.4+w*.18,d/2-e+.01)
    @kind
    def plaster(w,h,d):
        [B((-w/2+i*w/3+.05,0,-d/2+.05),(-w/2+i*w/3+.2,.12,d/2-.05),'wood') for i in range(3)]; n=6; [B((-w/2+.03*(i%2),.12+i*(h-.12)/n,-d/2+.03*(i%3)),(w/2-.03*(i%3),.12+(i+1)*(h-.12)/n-.012,d/2-.03*(i%2)),'plasterboard') for i in range(n)]; B((-w/2-.0,.12,-.04),(w/2+.01,h+.008,.04),'yellow','B'); B((-w/2,0,-d/2+.1),(w/2,.12,-d/2+.2),'wood'); B((-w/2,0,d/2-.2),(w/2,.12,d/2-.1),'wood')
        g.lathe((w*.25,h,.2),[(.11,0),(.12,.2)],'white',8,cap='water'); B((-w*.3,h,-.2),(-w*.3+.3,h+.06,-.1),'yellow')
    @kind
    def cement(w,h,d):
        n=4; m=max(2,round(w/.6)); q=max(1,round(d/.6)); B((-w/2,0,-d/2),(w/2,.1,d/2),'wood')
        for j in range(n):
            for i in range(m):
                for k in range(q): x0,x1=-w/2+i*w/m,-w/2+(i+1)*w/m; z0,z1=-d/2+k*d/q,-d/2+(k+1)*d/q; s=.012*((i+j+k)%3); B((x0+.012,.1+j*(h-.1)/n,z0+s),(x1-.012,.1+(j+1)*(h-.1)/n-.006,z1-.01),'cement','B' if j else '')
    @kind
    def mixer(w,h,d):
        [B((s*(w/2-.1)-.05,0,-d/2+.1),(s*(w/2-.1)+.05,.75,-d/2+.2),'orange') or B((s*(w/2-.1)-.05,0,d/2-.2),(s*(w/2-.1)+.05,.75,d/2-.1),'orange') for s in(-1,1)]; [B((s*(w/2-.1)-.05,.65,-d/2+.1),(s*(w/2-.1)+.05,.75,d/2-.1),'orange') for s in(-1,1)]; T0=g.T.copy(); g.T=T0@Matrix.Translation((0,.72,0))@Matrix.Rotation(.5,4,'X'); g.lathe((0,-.42,0),[(.2,0),(.46,.2),(.5,.5),(.3,.86),(.32,.9),(.26,.9)],'orange',10,cap='black'); g.T=T0; [g.lathe((s*(w/2-.02)-.05,.2,0),[(.2,0),(.2,.1)],'black',9,'x') for s in(-1,1)]; B((-w/2+.1,.1,-.1),(w/2-.1,.2,.1),'metaldark'); B((-w/2+.15,.2,-.3),(w/2-.15,.36,.3),'metaldark')
    @kind
    def beams(w,h,d):
        for j,(z,y) in enumerate(((-d/2+.14,0),(0,0),(d/2-.14,0),(-.13,h/2),(.14,h/2))): m='steel'; e=.03*(j%3); B((-w/2+e,y,z-.13),(w/2-e,y+.04,z+.13),m); B((-w/2+e,y+h/2-.05,z-.13),(w/2-e,y+h/2-.01,z+.13),m); B((-w/2+e,y+.04,z-.03),(w/2-e,y+h/2-.05,z+.03),m)
    @kind
    def workbench(w,h,d): B((-w/2,h-.08,-d/2),(w/2,h,d/2),'plywood'); legs(w,d,h-.08,'wood',.1); B((-w/2+.1,.2,-d/2+.1),(w/2-.1,.24,d/2-.1),'plywood'); B((-.6,h,-.2),(-.2,h+.2,.1),'red'); B((-.55,h+.2,-.08),(-.25,h+.24,-.03),'black'); B((.1,h,-.1),(.5,h+.12,.05),'yellow'); g.bar((.5,h+.06,-.02),(.7,h+.06,-.02),.02,'chrome'); B((.75,h,-.2),(1.0,h+.02,.2),'metal'); B((-.4,.24,-.2),(.3,.5,.2),'cardboard')
    @kind
    def barrels(w,h,d):
        r=w/4.1
        for i,(x,z) in enumerate(((-r,-r),(r,-r),(-r,r),(r,r))): m=('blue','red','blue','yellow')[i]; g.lathe((x*1.02,0,z*1.02),[(r*.97,0),(r*.97,h*.32),(r,h*.34),(r*.97,h*.36),(r*.97,h*.66),(r,h*.68),(r*.97,h*.7),(r*.97,h)],m,9,cap='metaldark')
        B((-r*.6,0,-r*.6),(r*.6,h*.96,r*.6),'black')
    @kind
    def toilet(w,h,d): B((-w/2,.05,-d/2),(w/2,h-.12,d/2),'blue'); B((-w/2-.04,h-.12,-d/2-.04),(w/2+.04,h,d/2+.04),'white'); B((-w/2+.15,.1,d/2),(w/2-.15,h-.22,d/2+.03),'tarp'); sign('toilet',-.18,.18,1.3,1.78,d/2+.04); sign('broken',-.3,.3,.9,1.25,d/2+.04); B((w/2-.3,1.0,d/2+.03),(w/2-.24,1.12,d/2+.07),'chrome'); B((-w/2+.1,0,-d/2+.1),(w/2-.1,.05,d/2-.1),'black')
    for f in DATA['fittings']:
        (x0,y0,z0),(x1,y1,z1)=f['min'],f['max']; w,h,d=x1-x0,y1-y0,z1-z0; turn={'S':0,'N':180,'E':90,'W':-90}[f['face']]
        if f['face'] in 'EW': w,d=d,w
        if f['kind'] in K: put(g,K[f['kind']],(x0+x1)/2,y0,(z0+z1)/2,turn,w=w,h=h,d=d)
    # ================ les murs parlent
    N_=lambda c:('z',c,-1); S_=lambda c:('z',c,1); E_=lambda c:('x',c,1); W_=lambda c:('x',c,-1); A,M_,U=F
    WARM=(.5,.46,.38)
    # ascenseurs : deux portes par face, tous en panne
    for i,y in enumerate(F):
        for sg,x in((-1,10.2),(1,13.2)):
            for z in(-1.4,1.4): wall_sign('lift',('x',x,sg),z-.95,z+.95,y+.02,y+2.25,.03,'brass'); lit((1.0,.7,.3),lambda:None); wall_sign('numbers',('x',x,sg),z-.5,z+.5,y+2.42,y+2.64,.04,'black',(1.2,1.0,.7))
        wall_sign(('n60','n61','n62')[i],('x',10.2,-1),-.3,.3,y+1.3,y+1.9,.02,'white'); wall_sign('plan',('x',13.2,1),-.42,.42,y+1.2,y+1.8,.02,'white')
        for z in(-2.8,2.8): wall_sign('fire',('z',z,1 if z>0 else -1),11.4,11.8,y+1.1,y+1.74,.05,'white')
        # cages d'escalier : numero, sortie
        for sg in(-1,1):
            wall_sign(('n60','n61','n62')[i],('x',sg*19.65,-sg),(sg*3.55 if i==0 else 0)-.45,(sg*3.55 if i==0 else 0)+.45,y+1.6,y+2.5,.02,None); wall_sign('exit',('x',sg*15.6,-sg),sg*3.55-.5,sg*3.55+.5,y+2.45,y+2.8,.05,'white',(.9,1.0,.9)); wall_sign('exit',('x',sg*15.6,-sg),-sg*3.55-.5,-sg*3.55+.5,y+2.45,y+2.8,.05,'white',(.9,1.0,.9)); wall_sign('jump' if i!=1 else 'fire',('z',sg*4.4,-sg),sg*17.2-.35,sg*17.2+.35,y+1.3,y+2.15,.03,'white')
            z=-sg*0; [g.bar((sg*(17.625 if q else 17.975)-0,y+(.9 if False else 0)+0,0),(sg*17.9,y,0),.001,'metal') for q in()]
    # mains courantes des deux volees de chaque cage
    for sg in(-1,1):
        for y,x,k in((A,17.99,1),(M_,17.61,-1),(A,19.62,1),(M_,15.98,-1)): a=(sg*x,y+.95,-sg*-2.7*k*(1 if sg<0 else 1)) if False else None; z0=2.7*k*(1 if sg<0 else -1); g.bar((sg*x+(sg*.04 if x in(17.99,) else -sg*.04 if x in(17.61,19.62) else sg*.04),y+.95,-z0),(sg*x+(sg*.04 if x in(17.99,) else -sg*.04 if x in(17.61,19.62) else sg*.04),y+4.5,z0),.025,'yellow')
    # le hall
    wall_sign('mural',('x',-10.4,-1),6.9,11.1,.75,2.3,.03,'brass'); wall_sign('xmas',('x',-10.05,1),7.0,11.0,1.15,2.15,.03,'brass',WARM); wall_sign('santa',('x',14,-1),6.9,7.9,.8,2.1,.03,'brass'); wall_sign('menu',('x',14,-1),8.6,9.5,.8,2.05,.03,'brass')
    wall_sign('logo',S_(-6.5),-7.0,-3.6,2.68,3.14,.05,'brass',(.8,.75,.65)); wall_sign('days',S_(-6.5),8.4,9.8,1.2,2.1); wall_sign('wc',S_(-6.5),-16.9,-16.3,1.4,2.0); wall_sign('wc',S_(-6.5),-13,-12.4,1.4,2.0); wall_sign('mirror',S_(-6.5),-15.9,-13.7,.9,2.0,.03,'brass')
    wall_sign('xmas',N_(14.65),-.6-.6+.55,-.1,0,.01) if False else None
    for x in(-6.05,6.05): g.lathe((x,0,8.95),[(.46,0),(.46,.12),(.4,.18)],'brass',8,caps=(0,0)); [B((x-.37,y,8.58),(x+.37,y+.05,9.32),'brass','TB') for y in(1.1,2.7)]
    @piece('guirlande','Guirlande de sapin','fête')
    def _(g,q=(5,0,0),n=12,sag=.42):
        q=V(q); f=lambda i:q*(i/n)-V((0,sag*4*(i/n)*(1-i/n),0))
        for i in range(n):
            g.bar(f(i),f(i+1),.05,'foliage'); c=f(i+.5)-V((0,.09,0)); m=('red','yellow','blue','pink')[i%4]; bulb(i,{'red':(1.4,.4,.4),'yellow':(1.5,1.2,.5),'blue':(.6,.9,1.6),'pink':(1.4,.7,1.0)}[m],lambda:B(c-V((.045,.045,.045)),c+V((.045,.045,.045)),m))
    garland=lambda p,q,n,sag:put(g,'guirlande',*p,q=tuple(V(q)-V(p)),n=n,sag=sag)
    @piece('ballon','Ballon de baudruche','fête')
    def _(g,mat='red'): ball((0,0,0),.2,mat,7,1.2); g.bar((0,-.24,0),(.05,-1.2,0),.006,'white')
    for a,b in(((-15.4,3.0,6.2),(-10.6,3.0,6.2)),((-10.0,3.0,14.4),(-6.4,3.0,9.4)),((-5.7,3.0,8.95),(5.7,3.0,8.95)),((6.5,3.0,9.4),(9.9,3.0,14.4)),((6.5,3.0,8.6),(14,3.0,6.6)),((14.5,3.0,14.4),(19.5,3.0,14.4))): garland(a,b,12,.42)
    for i in range(9):   # confettis et ballons
        x,z=pick([-4,-1,2,5,8,11,14])+R()*2,5.4+R()*8.6; [g.quad((x+a,.008,z+b+.05),(x+a+.05,.008,z+b+.05),(x+a+.05,.008,z+b),(x+a,.008,z+b),pick(['red','yellow','blue','pink','green'])) for a,b in[(R(),R()) for _ in range(7)]]
    for x,z,c in((12.4,7.0,'red'),(12.7,7.4,'yellow'),(7.4,12.4,'blue'),(7.2,12.0,'pink'),(-15.6,13.8,'green'),(-15.2,14.1,'red'),(19.2,10.6,'yellow'),(3.4,14.3,'pink')): put(g,'ballon',x,2.35+R()*.3,z,mat=c)
    # toilettes, salle de reunion, traiteur
    wall_sign('mirror',W_(-14.85),-11.6,-9.4,1.1,2.2,.03,'chrome'); wall_sign('mirror',E_(-14.5),-12.3,-9.5,1.1,2.2,.03,'chrome'); wall_sign('prime',W_(-10.1),-9.0,-8.2,1.2,1.8); wall_sign('toilet',E_(-19.65),-8.0,-7.4,1.2,2.0,.02,'white')
    for x in(-18.25,-16.6,-12.4): B((x-.02,2.1,-14.65),(x+.37,2.14,-12.97),'metal'); B((x-.02,0,-13.0),(x+.37,2.1,-12.96),'blue')
    # (la facade des cabines ; les battants sont mobiles : src/app/render/doors-view.ts)
    for x0,x1 in((-19.65,-19.25),(-17.9,-17.75),(-16.75,-16.6),(-15.25,-14.85),(-14.5,-13.75),(-12.75,-12.4)): B((x0,0,-13.13),(x1,2.1,-12.99),'blue')
    for x0,x1 in((-19.65,-18.25),(-17.9,-16.6),(-16.25,-14.85),(-14.5,-12.4)): B((x0,2.0,-13.13),(x1,2.14,-12.97),'metal')
    wall_sign('board',S_(-12.75),-8.6,-6.0,.95,2.5,.03,'metal'); wall_sign('chart',W_(4.25),-10.0,-8.7,1.2,2.1); wall_sign('map',E_(-9.75),-12.2,-9.6,1.0,2.4,.03,'walnut'); wall_sign('clock',W_(4.25),-7.9,-7.3,2.0,2.6,.05,None)
    wall_sign('menu',E_(4.6),-9.4,-8.6,1.0,2.1); wall_sign('coffee',W_(19.65),-10.6,-9.9,1.4,1.9) if False else wall_sign('coffee',N_(-6.85),9.0,10.2,1.3,2.1); wall_sign('vault',N_(-6.85),13.0,13.05,1.0,1.02) if False else None; wall_sign('cork',N_(-6.85),11.6,14.0,1.0,2.3,.03,'walnut')
    # bouches des gaines : grille demontee, posee a cote, et un rectangle bien visible
    def mouth(ax,c,sg,a,b,y0,y1,side=1):
        e=.07; bx=lambda u0,u1,v0,v1,m,o=.035:B(*(((c,v0,u0),(c+sg*o,v1,u1)) if ax=='x' else ((u0,v0,c),(u1,v1,c+sg*o))),m); bx(a-e,a,y0,y1+e,'yellow'); bx(b,b+e,y0,y1+e,'yellow'); bx(a,b,y1,y1+e,'yellow')
        u=(b+.12) if side>0 else (a-.12-(b-a)*.8); q=lambda o,v,w_:(c+sg*o,v,w_) if ax=='x' else (w_,v,c+sg*o); L=(b-a)*.8; P=[q(.32,y0+.02,u),q(.32,y0+.02,u+L),q(.03,y0+1.0,u+L),q(.03,y0+1.0,u)]; flip=(ax=='x')==(sg>0); P=[P[1],P[0],P[3],P[2]] if flip else P; g.quad(*P,'grille'); g.quad(P[1],P[0],P[3],P[2],'metaldark')
    mouth('x',-10.1,-1,-14.3,-13.1,A,A+1.25,1); mouth('x',-5.1,1,-14.3,-13.1,A,A+1.25,1); mouth('x',4.25,-1,-14.4,-13.2,M_,M_+1.25,-1) if False else mouth('x',4.25,-1,-14.4,-13.2,M_,M_+1.25,1); mouth('x',9.4,1,-14.4,-13.2,M_,M_+1.25,1)
    for x,sg in((-8,-1),(-3.2,1)): B((x,U+1.8,7.13),(x+sg*.035,U+3.05,7.2),'yellow'); B((x,U+1.8,8.4),(x+sg*.035,U+3.05,8.47),'yellow'); B((x,U+3.05,7.13),(x+sg*.035,U+3.12,8.47),'yellow')
    # 61e
    wall_sign('coffee',N_(-6.85),-17.46,-16.74,M_+1.35,M_+1.85); wall_sign('month',S_(-14.65),-10.9,-10.3,M_+1.1,M_+1.9) if False else wall_sign('month',W_(-10.1),-11.4,-10.4,M_+1.0,M_+2.3); wall_sign('prime',W_(-10.1),-9.8,-9.0,M_+1.2,M_+1.8); wall_sign('clock',N_(-6.85),-16.9,-16.8,0,.01) if False else None
    wall_sign('server',S_(-14.65),-4.4,-1.4,M_+2.2,M_+3.0,.04,'black',(.4,.4,.5)); wall_sign('server',S_(-6.5),.8,2.0,M_+1.6,M_+2.1,.03,'black'); wall_sign('vault',E_(-9.75),0,.01,0,.01) if False else None
    hx0,hz0,hx1,hz1=.75,-11.75,3.35,-9.15   # (le trou du chantier, bords casses compris)
    def dangle(p,way,n,wide):   # des bouts de cable qui pendent d'une coupe ; way : vers le trou
        p,way=V(p),V(way); side=V((-way.z,0,way.x))
        for i in range(n): a=p+side*wide*((i+.5)/n-.5); b=a+way*(.1+.1*R())-V((0,.12+.1*R(),0)); c=b+way*.06*R()-V((0,.15+.5*R(),0)); m=pick(['red','blue','yellow','green','beige']); g.bar(a-way*.05,b,.014,m); g.bar(b,c,.014,m)
    for i in range(6):
        x=-9.4+i*2.2; cut=hx0<x+.15 and x<hx1
        for z0,z1 in(((-14.4,hz0),(hz1,-7.0)) if cut else ((-14.4,-7.0),)): B((x,M_+2.95,z0),(x+.15,M_+3.2,z1),'cables','T')
        if cut: dangle((x+.075,M_+3.05,hz0),(0,0,1),6,.13); dangle((x+.075,M_+3.05,hz1),(0,0,-1),6,.13)
    for z in(-11.2,-8.4):
        cut=hz0<z+.3 and z<hz1
        for x0,x1 in(((-9.6,hx0),(hx1,4.1)) if cut else ((-9.6,4.1),)): B((x0,M_+2.9,z),(x1,M_+2.95,z+.3),'grille')
        if cut: dangle((hx0,M_+2.96,z+.15),(1,0,0),7,.26); dangle((hx1,M_+2.96,z+.15),(-1,0,0),5,.26)
    wall_sign('prime',S_(-12.9),5.4,6.4,M_+1.4,M_+2.1); wall_sign('broken',S_(-12.9),6.8,7.8,M_+1.5,M_+2.1); wall_sign('floppy',W_(9.05),-7.9,-7.1,M_+2.05,M_+3.1) if False else wall_sign('floppy',N_(-6.85),4.75,5.75,M_+1.4,M_+2.7)
    wall_sign('chart',E_(9.4),-8.4,-7.2,M_+1.2,M_+2.05); wall_sign('diploma',W_(-15.2+.35),7.0,7.4,M_+1.4,M_+1.7) if False else None; wall_sign('jump',S_(-6.5),12.9-.0,12.95,0,.01) if False else None; wall_sign('jump',S_(-6.5),8.4,9.4,M_+1.0,M_+2.25); wall_sign('synergy',N_(6.5),-15.2,-14.2,M_+1.0,M_+2.25); wall_sign('synergy',S_(6.85),-15.2+.1,-14.95+.0,0,.01) if False else None
    wall_sign('logo',E_(-9.75),11.9-0,12.0,0,.01) if False else None; wall_sign('days',N_(6.5),-12.95,-12.6,0,.01) if False else None
    # papiers envoles et taches de brulure autour du trou de l'explosion
    for x,z,y in((-11.2,8.2,M_),(-14.2,11.2,M_),(-12.4,11.4,M_),(-11.0,10.6,M_),(-12.8,8.0,A+.0),(6.8,9.6,M_),(6.2,13.0,M_),(-1.4,12.9,M_)): a=R()*6; c,s=math.cos(a)*.15,math.sin(a)*.15; g.quad((x-c-s,y+.012,z-s+c),(x+c-s,y+.012,z+s+c),(x+c+s,y+.012,z+s-c),(x-c+s,y+.012,z-s-c),'white')
    # bords des trous : beton casse, fers et tuiles
    HO=dict(leak=(-17.7,-11.7,-15.4,-9.3,M_),blast=(-14,8.5,-11.5,11,M_),works=(12,8,14.6,10.4,U),wires=(.9,-11.6,3.2,-9.3,U))
    for n,(x0,z0,x1,z1,y) in HO.items():
        for i in range(26):
            t=i/26; L=2*(x1-x0+z1-z0); u=t*L
            if u<x1-x0: x,z,ix,iz=x0+u,z0,0,1
            elif u<x1-x0+z1-z0: x,z,ix,iz=x1,z0+u-(x1-x0),-1,0
            elif u<2*(x1-x0)+z1-z0: x,z,ix,iz=x1-(u-(x1-x0+z1-z0)),z1,0,-1
            else: x,z,ix,iz=x0,z1-(u-2*(x1-x0)-(z1-z0)),1,0
            s=.1+.12*R(); k=.05+.16*R(); B((x-s*(1 if iz else 0)-(0 if ix>0 else k if ix else 0),y-.38+.1*R(),z-s*(1 if ix else 0)-(0 if iz>0 else k if iz else 0)),(x+s*(1 if iz else 0)+(k if ix>0 else 0),y-.04-.1*R(),z+s*(1 if ix else 0)+(k if iz>0 else 0)),'concrete')
            if i%3==0: g.bar((x,y-.2,z),(x+ix*(.3+.3*R()),y-.2-.25*R(),z+iz*(.3+.3*R())),.012,'steel')
    x0,z0,x1,z1,y=HO['leak']; g.bar((x0-.3,y-.18,z0+.7),(x0+1.0,y-.18,z0+.7),.06,'chrome'); jet((x0+1.0,y-.18,z0+.7),(.5,0,.03),.015,.055); ripple((x0+1.41,.02,z0+.725),.5)
    pool((x0+1.3,.012,z0+.75),.95); pool((-13.0,M_+.012,-12.6),.62)
    # (la flaque de la cuisine deborde dans le trou, en deux filets)
    pool((-15.4,M_+.012,-8.4),1.0,lo=(-99,-9.3))
    for x in(-16.05,-15.7): jet((x,M_-.08,-9.5),(0,0,-.1),.015,.016); ripple((x,.02,-9.585),.2)
    pool((-15.9,.012,-9.55),.42)
    # ruban de chantier autour des trous du 62e
    for n in('works','wires'):
        x0,z0,x1,z1,y=HO[n]; e=.22
        for x,z in((x0-e,z0-e),(x1+e,z0-e),(x0-e,z1+e),(x1+e,z1+e)): put(g,'cone',x,y,z,0,1.3)
    # 62e : direction
    wall_sign('logo',S_(-14.65),-10,-9.9,0,.01) if False else None; wall_sign('patron',W_(-10.1),-10.6+2.9,-6.95,U+1.0,U+1.98); wall_sign('patron2',E_(-19.65),-10.6,-9.0,U+1.0,U+1.02) if False else None; wall_sign('patron',S_(-6.5),-15.2,-13.8,U+.0,U+.02) if False else None
    wall_sign('patron2',S_(6.85),-15.6+2.6,-12.1,U+1.2,U+2.37,.05,'gold'); wall_sign('city',S_(6.85),-10.1,-8.2,U+1.2,U+2.35,.05,'gold'); wall_sign('city',S_(-6.5),-10.4+.1,-9.7,U+0,U+.02) if False else None; wall_sign('patron',W_(-5.3),9.9,11.2,U+1.2,U+2.9,.05,'gold'); wall_sign('diploma',W_(-5.3),11.5,12.0,U+1.5,U+1.9,.04,'gold')
    for i in range(4): B((-5.57,U+.1+i*.38,6.9),(-5.3,U+.14+i*.38,9.2),'metal'); [B((-5.54,U+.14+i*.38,7.0+j*.32),(-5.34,U+.2+i*.38,7.2+j*.32),'gold' if (i+j)%3 else 'paper') for j in range(6)]
    # tapis du patron et de l'atrium du 62e
    [g.quad((-15.6+i*1.9,U+.012,11.2),(-13.7+i*1.9,U+.012,11.2),(-13.7+i*1.9,U+.012,9.2),(-15.6+i*1.9,U+.012,9.2),'red') for i in range(2)]; [B((a,U,b),(c,U+.016,e),'gold','B') for a,b,c,e in((-15.7,9.1,-11.7,9.2),(-15.7,11.2,-11.7,11.3),(-15.7,9.2,-15.6,11.2),(-11.8,9.2,-11.7,11.2))]
    # le tapis de course jamais deballe du salon
    # chantier : poutres au plafond, baches, seaux, cables
    [B((x-.12,U+2.92,-14.6),(x+.12,U+3.2,-7.0),'steel','T') for x in(-2.6,3.6,10,16)]; [B((x-.12,U+2.92,6.6),(x+.12,U+3.2,14.6),'steel','T') for x in(-2.6,3.6,10,16)]; [B((-4.8,U+3.0,z-.08),(19.6,U+3.2,z+.08),'metal','T') for z in(-10.8,10.9)]
    @piece('bache','Bâche de chantier','chantier')
    def _(g,p=(4,0),h=2.8,m='tarp',n=6):
        dx,dz=p[0]/n,p[1]/n; L=math.hypot(dx,dz); nx,nz=dz/L*.05,-dx/L*.05
        for i in range(n):
            s,t=(1 if i%2 else -1),(-1 if i%2 else 1); a=(dx*i+nx*s,dz*i+nz*s); b=(dx*(i+1)+nx*t,dz*(i+1)+nz*t); q=[(a[0],.05*(i%2),a[1]),(b[0],.05*((i+1)%2),b[1]),(b[0],h,b[1]),(a[0],h,a[1])]; g.quad(*q,m); g.quad(q[1],q[0],q[3],q[2],m)
    tarp=lambda x0,z0,x1,z1,y0,y1,m='tarp',n=6:put(g,'bache',x0,y0,z0,p=(x1-x0,z1-z0),h=y1-y0,m=m,n=n)
    tarp(4.5,-6.93,9.3,-6.93,U+.2,U+3.0); tarp(12.3,-6.42,15.5,-6.42,U+.2,U+3.0,'tarp',5); tarp(8.97,6.6,8.97,11.0,U+.15,U+3.0,'tarp',6); tarp(9.47,11.0,9.47,6.6,U+.15,U+3.0,'tarp',6); tarp(8.97,-14.4,8.97,-11.3,U+.15,U+3.0,'tarp',4)
    wall_sign('noentry',('x',-4.95,1),9.4,11.2,U+1.1,U+2.25,.03); wall_sign('works',('x',-4.95,1),-10.9,-8.9,U+1.2,U+2.2,.03); wall_sign('blue',S_(-6.5),5.4,8.4,U+1.0,U+2.6,.03,'wood') ; wall_sign('works',S_(-6.33),13.0,14.8,U+1.2,U+2.1,.03); [g.bar((x,U+2.1,-6.315),(x,U+3.0,-6.36),.01,'white') for x in(13.1,14.7)]
    @piece('projecteur-chantier','Projecteur de chantier','chantier')
    def _(g): g.bar((0,0,0),(0,-.6,0),.012,'black'); B((-.2,-.74,-.13),(.2,-.6,.13),'yellow'); lit((1.7,1.35,.9),lambda:B((-.17,-.77,-.1),(.17,-.74,.1),'lamp'))
    for x,z in((.4,13.4),(11,11.6),(6.4,-7.8),(16,-7.4)): put(g,'projecteur-chantier',x,U+3.1,z)
    @piece('plafonnier','Plafonnier de laiton','mobilier')
    def _(g): g.lathe((0,-.02,0),[(.26,0),(.3,.03),(.3,.1)],'brass',8,caps=(0,0)); lit((1.7,1.3,.75),lambda:g.lathe((0,-.05,0),[(.24,0),(.26,.03)],'lamp',8))
    # boules de lumiere chaude : appliques du hall et du bureau
    for x,y,z in((-.4,3.12,9.4),(9.9,3.12,9.6),(16.8,3.12,12.8),(-17.2,3.12,11.4),(-7.4,3.12,11.6),(4.6,3.12,12.6),(-17.6,U+2.95,8.6),(-9.4,U+2.95,10.6),(-7.6,U+2.95,-12.6)): put(g,'plafonnier',x,y,z)
    # nappe de lumiere sous les marches du grand escalier : un filet de laiton de chaque cote
    for (xa,ya),(xb,yb),zs in(((-1,A),(4.8,M_),(-4,-2)),((1,M_),(-4.8,U),(2,4))):
        for z in zs: s=1 if z in(-2,4) else -1; g.bar((xa,ya+.2,z+s*.012),(xb,yb+.2,z+s*.012),.05,'brass')
    import things; things.build(g,wall_sign)
