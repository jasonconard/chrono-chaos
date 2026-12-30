"""Les cinq lieux de Karaoke-cho : meubles a la mesure de leur bloc (w, h, d), face a l'avenue, puis ce qui s'accroche aux murs et aux plafonds."""
import math,random
from kit import piece,put
from street import face,side,U,VV,RF
pi=math.pi
def up(g,n,x0,z0,x1,z1,y,glow=None):
    with g.on(glow=glow or g.glow): g.sign((x0,y,z1),(x1,y,z1),(x1,y,z0),(x0,y,z0),n)
# ---- la salle de jeux
@piece('pinces','Pinces à peluches','salle-de-jeux',True)
def claws(g,w,h,d):
    n=max(1,round(w/1.4)); m=('pink','cyan')
    for i in range(n):
        a,b=-w/2+w*i/n+.02,-w/2+w*(i+1)/n-.02; g.box((a,0,-d/2),(b,.72,d/2),m[i%2]); g.box((a,.72,-d/2+.03),(b,1.62,d/2-.03),'white','TB'); g.box((a,1.62,-d/2),(b,h,d/2),m[i%2])
        for s,k in((1,False),(-1,True)): z=s*(d/2-.02); face(g,'pinces',a+.05,b-.05,.76,1.6,z,.6,k); face(g,'pinceo',a+.05,b-.05,1.66,h-.03,s*(d/2+.008),1.1,k); g.box((a+.15,.66,min(z,z+s*.12)),(b-.15,.72,max(z,z+s*.12)),'black'); g.lathe((a+.35,.72,z+s*.05),[(.015,0),(.015,.09),(.035,.1),(.035,.15)],'red',6); g.box((a+.2,.18,min(z,z+s*.03)),(a+.6,.45,max(z,z+s*.03)),'black')
        [side(g,'pinces',-d/2+.06,d/2-.06,.76,1.6,(b+.006 if s>0 else a-.006),s,.6) for s in(1,-1) if (s>0 and i==n-1) or (s<0 and i==0)]
@piece('lots','Comptoir des lots','salle-de-jeux',True)
def prizes(g,w,h,d):
    """le long de z ; on se tient a l'est"""
    g.box((-w/2,0,-d/2),(w/2-.05,h-.06,d/2),'purple'); g.box((-w/2,h-.06,-d/2),(w/2,h,d/2),'white'); side(g,'lots',-d/2+.2,d/2-.2,.35,.85,w/2-.04,1,1.0)
@piece('bornes','Bornes d’arcade dos à dos','salle-de-jeux',True)
def cabinets(g,w,h,d):
    n=round(d/.85)
    for i in range(n):
        a,b=-d/2+d*i/n+.02,-d/2+d*(i+1)/n-.02; m=('purple','navy','red','green')[i%4]
        for s in(1,-1):
            x=lambda v:s*v; q=lambda u0,u1,y0,y1,mm:g.box((min(x(u0),x(u1)),y0,a),(max(x(u0),x(u1)),y1,b),mm)
            q(0,w/2-.18,0,h,m); q(w/2-.18,w/2,0,.78,m); q(w/2-.2,w/2-.02,.78,.86,'black'); q(w/2-.18,w/2-.04,h-.26,h,'black')
            side(g,'borne%d'%(1+(i+(s>0)*2)%4),a+.06,b-.06,.92,h-.3,x(w/2-.17),s,1.2); side(g,'pinceo' if i%2 else 'lots',a+.03,b-.03,h-.24,h-.02,x(w/2-.03),s,1.1)
            for k,c in((.2,'red'),(.42,'neony'),(.52,'neonc'),(.62,'neonp')): z=a+(b-a)*k; g.lathe((x(w/2-.11),.86,z),[(.02,0),(.02,.07 if k<.3 else .012),(.03,.08 if k<.3 else .02)],c,6)
        if i in(0,n-1): z=-d/2+.012 if i==0 else d/2-.012; [face(g,'flanc',s*.35-.3,s*.35+.3,.1,1.4,z,.5,i==0) for s in(1,-1)]
    for i in range(n):
        for s in(1,-1): pass
@piece('danse','Piste de danse à flèches','salle-de-jeux',True)
def dance(g,w,h,d):
    g.box((-w/2,0,-d/2),(w/2,h-.02,d/2),'metal'); 
    for i in(0,1): z0,z1=-d/2+.05+d*i/2,-d/2+d*(i+1)/2-.05; up(g,'pas',-w/2+.5,z0,w/2-.05,z1,h,1.0)
    with g.on(glow=1.3): g.box((-w/2+.02,h-.12,-d/2-.015),(w/2-.02,h-.06,d/2+.015),'neonp','TB')
    for z in(-d/2+.12,d/2-.12): g.bar((-w/2+.15,h,z),(-w/2+.15,1.2,z),.03,'chrome')
@piece('ecran-danse','Écran de la piste','salle-de-jeux',True)
def dancescreen(g,w,h,d):
    g.box((-w/2,0,-d/2),(w/2-.05,h,d/2),'black'); side(g,'rythme',-d/2+.4,d/2-.4,.7,h-.1,w/2-.04,1,1.25); [side(g,'cadran',z-.17,z+.17,y-.17,y+.17,w/2-.035,1,.4) for z in(-d/2+.2,d/2-.2) for y in(.4,1.1)]; side(g,'flanc',-d/2+.4,d/2-.4,.1,.6,w/2-.04,1,.6)
@piece('tambour','Grand tambour à jeton','salle-de-jeux',True)
def drum(g,w,h,d):
    g.box((-w/2+.1,0,-d/2+.25),(w/2-.1,.55,d/2-.25),'black')
    with g.move(0,.72,0,0,1,0): g.lathe((0,0,-d/2+.12),[(.4,0),(.5,.25),(.52,d/2-.12),(.5,d-.5),(.4,d-.26)],'woodr',12,'z'); face(g,'peau',-.37,.37,-.37,.37,d/2-.125,.5); face(g,'peau',-.37,.37,-.37,.37,-d/2+.11,.3,True); [g.lathe((0,0,z),[(.44,0),(.44,.05)],'gold',12,'z',caps=(0,0)) for z in(-d/2+.16,d/2-.24)]
@piece('buvette','Comptoir de la buvette','salle-de-jeux',True)
def snack(g,w,h,d):
    g.box((-w/2+.03,0,-d/2+.03),(w/2-.03,h-.06,d/2-.03),'navy'); g.box((-w/2,h-.06,-d/2),(w/2,h,d/2),'chrome'); [side(g,'promo',-d/2+.4,d/2-.4,.3,.8,s*(w/2-.022),s,.8) for s in(1,-1)]
# ---- l'hotel
@piece('accueil','Accueil de l’hôtel','hotel',True)
def desk(g,w,h,d):
    g.box((-w/2+.03,0,-d/2+.03),(w/2-.03,h-.06,d/2-.05),'wood'); g.box((-w/2,h-.06,-d/2),(w/2,h,d/2),'panelw')
    with g.on(glow=1.2): g.box((-w/2+.05,.12,d/2-.055),(w/2-.05,.18,d/2-.03),'neonc')
    face(g,'reglement',-.5,.5,.24,.96,d/2-.04,.5); g.lathe((w/2-.4,h,0),[(.06,0),(.05,.03),(.01,.06)],'gold',8)
@piece('consignes','Consignes à chaussures','hotel',True)
def lockers(g,w,h,d): g.box((-w/2,0,-d/2),(w/2-.03,h,d/2),'steel'); n=2; [side(g,'consigne',-d/2+d*i/n+.02,-d/2+d*(i+1)/n-.02,.05,h-.05,w/2-.022,1,.3) for i in range(n)]
@piece('fauteuils','Fauteuils massants','hotel',True)
def chairs(g,w,h,d):
    for i in(0,1): x=-w/4+i*w/2; g.box((x-.45,.1,-d/2+.1),(x+.45,.42,d/2),'dark'); g.box((x-.3,.42,-d/2+.2),(x+.3,.5,d/2-.03),'cream'); g.box((x-.33,.42,-d/2),(x+.33,h,-d/2+.22),'cream'); [g.box((x+s*.4-.08,.42,-d/2+.1),(x+s*.4+.08,.62,d/2-.05),'black') for s in(-1,1)]
@piece('mangas','Bibliothèque de mangas','hotel',True)
def shelf(g,w,h,d): g.box((-w/2,0,-d/2),(w/2-.04,h,d/2),'wood'); [side(g,'mangas',-d/2+.05+(d-.1)*i/2,-d/2+.05+(d-.1)*(i+1)/2,.1,h-.08,w/2-.03,1,.35) for i in(0,1)]
# ---- les restaurants
@piece('comptoir-ramen','Comptoir à nouilles','restaurants',True)
def ramen(g,w,h,d):
    g.box((-w/2+.03,0,-d/2+.05),(w/2-.03,h-.07,d/2-.1),'woodr'); g.box((-w/2,h-.07,-d/2),(w/2,h,d/2),'wood'); [face(g,'noren1',-w/2+.2+i*1.45,-w/2+1.5+i*1.45,.3,.8,d/2-.09,.4) for i in range(3)]
    for i in range(5):
        x=-w/2+.45+i*(w-.9)/4; g.lathe((x+.28,h,.05),[(.07,0),(.13,.09)],'white',9,cap='orange'); g.box((x+.2,h+.1,.02),(x+.42,h+.105,.03),'wood')
@piece('cuisine','Fourneaux et marmites','restaurants',True)
def range_(g,w,h,d):
    g.box((-w/2,0,-d/2),(w/2,h,d/2),'steel'); [g.lathe((x,h,0),[(.3,0),(.32,.35),(.34,.36)],'metal',10,cap='orange') for x in(-w/2+.6,0,w/2-.6)]; [face(g,'cadran',x-.1,x+.1,.6,.8,d/2+.01,.3) for x in(-1.2,-.4,.4,1.2)]
@piece('comptoir-bar','Comptoir de bar','restaurants',True)
def bar(g,w,h,d):
    g.box((-w/2+.03,0,-d/2+.05),(w/2-.03,h-.06,d/2-.06),'dark'); g.box((-w/2,h-.06,-d/2),(w/2,h,d/2),'woodr')
    with g.on(glow=1.2): g.box((-w/2+.05,h-.14,d/2-.07),(w/2-.05,h-.09,d/2-.03),'neony')
    g.bar((-w/2+.1,.2,d/2+.0),(w/2-.1,.2,d/2+.0),.025,'gold')
@piece('etagere-bar','Mur de bouteilles','restaurants',True)
def bottles(g,w,h,d): g.box((-w/2,0,-d/2),(w/2,h,d/2-.04),'dark'); n=round(w/2); [face(g,'bouteilles',-w/2+.05+(w-.1)*i/n,-w/2+.05+(w-.1)*(i+1)/n,1.0,h-.08,d/2-.03,.9) for i in range(n)]; g.box((-w/2,.9,-d/2),(w/2,.96,d/2),'woodr')
@piece('table-ronde','Tonneau de saké, en guise de table','restaurants',True)
def round_(g,w,h,d):
    r=min(w,d)/2; g.lathe((0,0,0),[(r*.82,0),(r*.93,h*.4),(r*.86,h-.06)],'cream',12); [g.lathe((0,y,0),[(r*k,0),(r*k,.07)],'gold',12,caps=(0,0)) for y,k in((.1,.88),(h-.22,.91))]; g.lathe((0,h-.06,0),[(r,0),(r,.06)],'wood',12); [side(g,'lant2',-.16,.16,.26,.62,s*r*.94,s,.4) for s in(1,-1)]; [face(g,'lant2',-.16,.16,.26,.62,s*r*.94,.4,s<0) for s in(1,-1)]
# ---- la superette
@piece('rayon','Rayon de supérette','superette',True)
def aisle(g,w,h,d):
    g.box((-w/2+.03,0,-d/2),(w/2-.03,h-.03,d/2),'white'); g.box((-w/2,h-.03,-d/2-.02),(w/2,h,d/2+.02),'orange'); n=max(1,round(d/1.5)); [side(g,'bento',-d/2+.04+(d-.08)*i/n,-d/2+.04+(d-.08)*(i+1)/n,.08,h-.1,s*(w/2-.02),s,.35) for i in range(n) for s in(1,-1)]; [face(g,'promo',-w/2+.05,w/2-.05,.8,1.1,s*(d/2+.012),.8,s<0) for s in(1,-1)]
@piece('frigos','Vitrines réfrigérées','superette',True)
def fridge(g,w,h,d): g.box((-w/2,0,-d/2),(w/2,h,d/2-.02),'steel'); face(g,'boissons',-w/2+.06,w/2-.06,.15,h-.28,d/2-.01,1.15); g.box((-w/2,h-.24,d/2-.03),(w/2,h,d/2),'cyan')
@piece('caisse','Caisse','superette',True)
def till(g,w,h,d): g.box((-w/2+.03,0,-d/2+.03),(w/2-.03,h-.05,d/2-.03),'green'); g.box((-w/2,h-.05,-d/2),(w/2,h,d/2),'white'); face(g,'caisse',-w/2+.1,w/2-.1,.35,.85,d/2-.02,.8); g.box((.1,h,-.22),(.5,h+.12,.1),'black'); g.box((.14,h+.12,-.2),(.46,h+.36,-.14),'black'); face(g,'carte',.17,.43,h+.15,h+.34,-.13,.7)
@piece('cartons','Cartons de la réserve','superette',True)
def boxes(g,w,h,d): g.box((-w/2,0,-d/2),(w/2-.05,h*.52,d/2),'cardboard'); g.box((-w/2+.06,h*.52,-d/2+.05),(w/2-.25,h,d/2-.1),'cardboard')
# ---- le karaoke
@piece('table-karaoke','Table et télécommande','karaoke',True)
def table(g,w,h,d): g.box((-w/2,h-.07,-d/2),(w/2,h,d/2),'black'); g.box((-w/2+.2,.05,-d/2+.2),(w/2-.2,h-.07,d/2-.2),'purple'); g.box((-w/2+.1,0,-d/2+.1),(w/2-.1,.05,d/2-.1),'chrome'); g.box((-.18,h,-.1),(.12,h+.03,.1),'white'); g.lathe((.3,h+.03,.18),[(.025,0),(.02,.16),(.045,.18),(.04,.25)],'pink',7,'x')
@piece('scene','Scène de la grande salle','karaoke',True)
def stage(g,w,h,d):
    g.box((-w/2,0,-d/2),(w/2,h-.03,d/2),'black'); g.box((-w/2,h-.03,-d/2),(w/2,h,d/2),'parquet')
    with g.on(glow=1.4): n=14; [g.box((-w/2+w*(i+.5)/n-.05,.14,-d/2-.02),(-w/2+w*(i+.5)/n+.05,.24,-d/2+.01),('neony','neonp')[i%2]) for i in range(n)]
@piece('plafonnier','Plafonnier','interieurs')
def ceiling(g,m='litb'):
    with g.on(glow=1.25): g.box((-.55,-.06,-.12),(.55,0,.12),m,'T')
@piece('coussin','Banquette basse','karaoke')
def seat(g,w=1.6): g.box((-w/2,0,-.22),(w/2,.38,.22),'octob'); g.box((-w/2,.38,.12),(w/2,.8,.22),'octob')
SUSHI=(('orange','white'),('red','white'),('gold','white'),('white','octo'),('green','white'))
def build(E):
    g=E['g']; thing=E['thing']; L=E['LIGHTS']
    for l in L:
        if l.get('out'): continue
        x,y,z=l['at']; k=0 if y<U else 1 if y<VV else 2; put(g,'plafonnier',x,(0,U,VV)[k]+3.1,z,90 if abs(x)<4 and k==0 else 0,m=dict(pink='litp',cyan='litb',blue='litb',pale='litb',gold='lit',red='litp',green='litb')[l['tone']])
    # ---- la salle de jeux (nord-ouest) : murs x -20.1 et -8.4, fond -18.1, facade -5.4
    B=-18.08
    face(g,'neonjeu',-16.2,-12.6,2.05,3.0,B,1.25); face(g,'tarif',-11.8,-10.9,1.1,2.2,B,.4); face(g,'etages',-7.4,-6.85,1.2,2.3,-15.02,.0) if False else None
    side(g,'etages',-9.6,-9.0,1.1,2.3,-8.42,-1,.6); side(g,'neonjeu',-14.6,-11.6,U+1.7,U+2.5,-20.08,1,1.25); side(g,'concert',-9.2,-8.5,U+1.1,U+2.05,-20.08,1,.3); face(g,'neonjeu',-15,-12,VV+1.8,VV+2.6,B,1.25)
    for x,n in((-18.6,'fete'),(-10.4,'regle')): face(g,n,x-.33,x+.33,VV+1.1,VV+2.0,B,.3)
    [side(g,'borne%d'%(1+i%4),-14.6+i*1.3,-13.6+i*1.3,VV+1.3,VV+2.1,-8.42,-1,1.1) for i in range(3)]
    # ---- les restaurants (nord-est) : murs x -.6 et 11.6
    face(g,'menuramen',4.3,8.9,2.2,2.95,-12.98,.8); side(g,'etages3',-9.4,-8.8,1.1,2.3,3.42,1,.6) if False else None
    side(g,'menu',-9.2,-8.5,1.0,2.0,11.58,-1,.4); face(g,'menusushi',5.4,9.6,U+1.7,U+2.6,B,.8); side(g,'tako',-9.6,-6.8,U+1.6,U+2.4,11.58,-1,.7); face(g,'neonbar',9.0,11.3,VV+1.6,VV+2.3,B,1.25); side(g,'neonbar',-12.6,-9.8,VV+1.7,VV+2.5,11.58,-1,1.2); side(g,'menusushi',-9.2,-6.4,VV+1.5,VV+2.4,-.58,1,.5)
    side(g,'etages3',-8.6,-8.0,1.1,2.3,-.58,1,.6)
    with thing('tapis-sushi','Tapis roulant à sushis','restaurants',0,True):
        y=U+1.05; ring=[(5.35+.0,z/10) for z in range(-135,-86,7)]+[(5.35+i*.68,-13.65) for i in range(1,7)]+[(5.35+i*.68,-8.75) for i in range(1,7)]+[(9.45,z) for z in(-13,-12.5,-10.2,-9.5)]
        g.quad((5.12,y+.004,-8.5),(5.58,y+.004,-8.5),(5.58,y+.004,-13.9),(5.12,y+.004,-13.9),'black'); [g.quad((5.58,y+.004,b),(9.68,y+.004,b),(9.68,y+.004,a),(5.58,y+.004,a),'black') for a,b in((-13.88,-13.42),(-8.98,-8.52))]
        for i,(x,z) in enumerate(ring): f,r=SUSHI[i%5]; g.lathe((x,y+.004,z),[(.09,0),(.13,.025)],('white','red','blue','gold')[i%4],8); [g.box((x-.06,y+.03,z+k-.03),(x+.06,y+.065,z+k+.03),r,'B') for k in(-.045,.045)]; [g.box((x-.065,y+.065,z+k-.032),(x+.065,y+.09,z+k+.032),f,'B') for k in(-.045,.045)]
    # le socle de la pieuvre, vu des toits ; et les cones que la soiree d'hier a poses la-haut
    side(g,'tako',-8.95,-6.05,RF+.75,RF+1.65,5.588,-1,.9); face(g,'tako',7.15,10.05,RF+.75,RF+1.65,-9.612,.9,True)
    put(g,'cones',-4.0,2.3,-.35,12); put(g,'cones',18.3,1.9,-15.2,-20)
    # ---- le sud, retourne
    with g.frame(), g.move(turn=180):
        # l'hotel : l'accueil, puis les bains
        face(g,'reglement',-13.9,-12.7,1.5,2.5,-11.78,.5); face(g,'hotel',-17,-14.4,2.3,2.85,-11.78,1.0); side(g,'etages2',-9.6,-9.0,1.1,2.3,-8.42,-1,.6); face(g,'bain',-19.6,-9,1.2,2.95,B,.75)
        for a,b in((-17,-14.6),(-13.2,-11)): 
            with g.on(glow=.55): g.quad((a,-.14,-13.6),(b,-.14,-13.6),(b,-.14,-16),(a,-.14,-16),'water')
            [g.box((a-.1,0,z-.06),(b+.1,.04,z+.06),'stone','B') for z in(-16.04,-13.56)]
        for x in(-19.4,-18.6): put(g,'baquet',x,0,-17.4)
        # les cabines : une image entre et au-dessus des trous
        with thing('cabines','Cabines de l’hôtel capsule','hotel',0,True):
            for y,z in((U,-9.8),(U,-14.9),(VV,-9.8)):
                for s,zz in((1,z+2.11),(-1,z-.01)):
                    for x in(-17.6,-14.8,-12): face(g,'capsule',x-.08,x+1.28,y+1.36,y+2.3,zz,.4,s<0); [g.box((a,y,zz-.02),(b,y+1.27,zz+.02),'steel') for a,b in((x-.07,x),(x+1.2,x+1.27))]; g.box((x-.07,y+1.25,zz-.02),(x+1.27,y+1.31,zz+.02),'steel')
                    for x in(-16.4,-13.6): face(g,'capsule',x+.12,x+1.48,y+.12,y+1.08,zz,.3,s<0)
                [(g.quad((x,y+.02,z+2.05),(x+1.2,y+.02,z+2.05),(x+1.2,y+.02,z+.05),(x,y+.02,z+.05),'cream')) for x in(-17.6,-14.8,-12)]
        face(g,'reglement',-14.6,-13.4,VV+1.2,VV+2.2,B,.5); side(g,'chat',-9.4,-8.7,U+1.1,U+2.0,-8.42,-1,.3)
        # la superette
        for i,x in enumerate((4.6,7.6)): face(g,'promo',x,x+2.4,2.35,2.85,-12.98,.9)
        side(g,'boissons',-12.6,-9.4,.3,2.1,11.58,-1,.6); side(g,'bento',-9.2,-7.2,.3,1.9,11.58,-1,.7); side(g,'etages4',-8.8,-8.2,1.1,2.3,-.58,1,.6); side(g,'revues',-9.0,-6.6,.9,2.0,3.42,1,.3) if False else None
        # les petites salles
        side(g,'neonchant',-14.6,-11.6,U+1.8,U+2.6,-.58,1,1.2)
        for i,z in enumerate((-16.4,-12.0,-7.4)): side(g,'micro',z-1.35,z-.75,U+1.3,U+1.9,5.18,-1,.7); put(g,'coussin',8.1,U,z-.75+.1,180,w=2.0)
        side(g,'neonchant',-12,-9,VV+1.8,VV+2.6,11.58,-1,1.25); face(g,'neonchant',5,8.6,VV+1.7,VV+2.7,B,1.25); face(g,'tarif',9.4,10.4,VV+1.0,VV+2.2,B,.5)
        face(g,'paroles2',8.9,11.3,VV+1.1,VV+2.4,-5.42,1.1,True); [g.lathe((x,VV+.4,-6.4),[(.16,0),(.16,.02),(.012,.03),(.012,1.15)],'chrome',8) for x in(6.4,)]; g.lathe((6.4,VV+1.55,-6.4),[(.02,0),(.045,.1),(.04,.17)],'pink',7)
        g.ball((7.6,VV+2.75,-9.6),.24,'chrome',9,7); g.bar((7.6,VV+2.95,-9.6),(7.6,VV+3.1,-9.6),.015,'black')
    # sorties de secours au-dessus des portes de service
    for s in(1,-1):
        with g.frame(), g.move(turn=0 if s>0 else 180): [face(g,'sortie',x-.3,x+.3,2.6,2.86,B,1.1) for x in(-15.8,7.4)]; [face(g,'toilettes',x-.25,x+.25,1.6,1.9,B,.4) for x in(-17.9,)]
@piece('tabouret','Tabouret de comptoir','restaurants',True)
def stool(g,w,h,d): r=min(w,d)/2; g.lathe((0,0,0),[(r,0),(r*.9,.04),(.05,.07),(.05,h-.12),(r,h-.08),(r,h)],'chrome',8,cap='red')
@piece('baquet','Baquet de bain','hotel')
def pail(g): g.lathe((0,0,0),[(.16,0),(.2,.2)],'wood',9,cap='water'); g.lathe((0,.05,0),[(.176,0),(.18,.03)],'gold',9,caps=(0,0))
