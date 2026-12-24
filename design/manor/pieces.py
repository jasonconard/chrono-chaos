"""Ce qui se pose sur les murs, les sols et les plafonds (rien qui arrete un corps), et la place de chaque chose dans la villa."""
from outils import *
from outils import bx as b
from salons import skull,web,candlestick,pans,hams
from chambres import frond,pot,gear
import murs
from murs import U,L,put
# ---- les lumieres
@piece('applique','Applique à deux bougies électriques','manoir')
def sconce(g,tone='lamp',n=0,k=.85):
    b(g,-.07,.07,-.16,.16,0,.03,'brass','N'); [g.chain([(0,-.05,.03),(s*.10,-.10,.12),(s*.13,.0,.13)],.012,'brass',4) for s in(-1,1)]
    with g.on(kind='thin',glow=dict(lamp=(1.9,1.5,.95),lampo=(1.9,1.1,.5),lampr=(1.8,.75,.55))[tone]): [g.lathe((s*.13,.0,.13),[(.035,0),(.055,.08),(.03,.17)],tone,6,caps=(0,1)) for s in(-1,1)]
    lamp(g,0,.12,.34,k,dict(lamp=WARM,lampo=AMBER,lampr=PINK)[tone])
@piece('chandelle-murale','Bras de lumière','manoir')
def bracket(g,n=0): b(g,-.05,.05,-.10,.10,0,.02,'iron','N'); g.chain([(0,-.04,.02),(0,-.09,.12),(0,.0,.16)],.012,'iron',4); g.lathe((0,.0,.16),[(.05,0),(.055,.015)],'iron',7); candle(g,0,.015,.16,.13+.05*(n%3),.75)
@piece('suspension','Suspension 1960','manoir')
def pendant(g,l=.55,m='orange',tone='lamp',k=1.15,r=.24):
    """elle pend du plafond : son origine est en haut"""
    g.bar((0,0,0),(0,-l,0),.010,'black',3); g.lathe((0,-.03,0),[(.05,0),(.05,.03)],'chrome',7,caps=(1,0)); g.lathe((0,-l-.22,0),[(r,0),(r*.96,.05),(r*.45,.20),(.04,.24)],m,11,caps=(0,1))
    with g.on(glow=(1.9,1.5,.95)): g.fan([(r*.94*cos(-t),-l-.205,r*.94*sin(-t)) for t in [2*pi*i/11 for i in range(11)]][::-1],tone); g.fan([(r*.94*cos(-t),-l-.205,r*.94*sin(-t)) for t in [2*pi*i/11 for i in range(11)]],tone)
    lamp(g,0,-l-.42,0,k,WARM)
@piece('lustre','Lustre à bougies','manoir')
def chandelier(g,r=.55,n=6,l=.6,light=1.5,elec=True):
    g.chain([(0,0,0),(0,-l,0)],.014,'brass',4); g.lathe((0,-l-.45,0),[(.02,0),(.09,.08),(.05,.18),(.11,.30),(.03,.45)],'brass',8,caps=(0,0))
    for i in range(n):
        a=2*pi*i/n; c,s=cos(a),sin(a); g.chain([(0,-l-.25,0),(c*r*.5,-l-.42,s*r*.5),(c*r,-l-.26,s*r)],.014,'brass',4); g.lathe((c*r,-l-.26,s*r),[(.045,0),(.05,.015)],'brass',6); candle(g,c*r,-l-.245,s*r,.10,light if i==0 and not elec else 0)
        with g.on(kind='thin'): g.spike((c*r,-l-.27,s*r),(c*r,-l-.38,s*r),.022,'glass',4)
    if elec: lamp(g,0,-l-.62,0,light,WARM)
    x,y,z=g.spot(0,-l-.55,0); g.fires[-1]=(*g.fires[-1][:4],max(g.fires[-1][4],light*.7))
@piece('grand-lustre','Grand lustre du hall','manoir')
def grand(g):
    """trois couronnes ; son origine est au plafond"""
    g.chain([(0,0,0),(0,-1.1,0)],.03,'brass',5); g.lathe((0,-3.0,0),[(.03,0),(.16,.12),(.09,.35),(.22,.75),(.07,1.1),(.14,1.5),(.03,1.9)],'brass',10,caps=(0,0))
    for r,y,n in((1.35,-2.25,12),(.95,-1.75,8),(.55,-1.3,6)):
        g.chain([(r*cos(2*pi*i/20),y,r*sin(2*pi*i/20)) for i in range(21)],.025,'brass',5,False); [g.chain([(0,y+.25,0),(r*.55*cos(a),y-.12,r*.55*sin(a)),(r*cos(a),y,r*sin(a))],.016,'brass',4) for a in [2*pi*i/n*2 for i in range(n//2)]]
        for i in range(n):
            a=2*pi*(i+.5)/n; x,z=r*cos(a),r*sin(a); g.lathe((x,y+.02,z),[(.05,0),(.055,.02)],'brass',6); candle(g,x,y+.04,z,.13,.55 if i%4==0 else 0)
            with g.on(kind='thin'): g.chain([(x,y-.02,z),(r*cos(a+pi/n),y-.17,r*sin(a+pi/n)),(r*cos(a+2*pi/n),y-.02,r*sin(a+2*pi/n))],.014,'glass',3,False)
    [lamp(g,1.0*cos(a),-2.6,1.0*sin(a),1.5,WARM) for a in(0,2.1,4.2)]; web(g,(.95,-1.75,0),(.1,-1.0,.1),(.55,-1.3,.3))
@piece('lampe-cave','Lampe grillagée','manoir')
def bulkhead(g,tone='lampo',k=1.15):
    g.lathe((0,-.05,0),[(.10,0),(.12,.05)],'iron',8,caps=(1,0)); 
    with g.on(glow=(1.9,1.2,.55) if tone=='lampo' else (1.3,1.8,1.6)): g.ball((0,-.11,0),.075,'lamp' if tone!='lampo' else tone,7,4)
    [g.chain([(.10*cos(a),-.05,.10*sin(a)),(.10*cos(a),-.14,.10*sin(a)),(0,-.21,0)],.007,'iron',3) for a in(0,1.57,3.14,4.71)]; lamp(g,0,-.32,0,k,AMBER if tone=='lampo' else COLD)
@piece('neon','Tube au plafond','manoir')
def tube(g,l=1.6,k=1.3):
    b(g,-l/2,l/2,-.06,0,-.09,.09,'tin','T')
    with g.on(glow=(1.5,1.9,1.85)): b(g,-l/2+.06,l/2-.06,-.10,-.06,-.045,.045,'lamp','T')
    lamp(g,-l*.25,-.35,0,k*.6,COLD); lamp(g,l*.25,-.35,0,k*.6,COLD)
# ---- les murs
@piece('portrait','Portrait de famille','manoir')
def portrait(g,sign='p_count',h=.9,m='gold',e=.055): picture(g,sign,0,0,0,h,m,e)
@piece('affiche','Écriteau ou affiche','manoir')
def placard(g,sign='hush',h=.3,tilt=0): note(g,sign,0,0,0,h,tilt)
@piece('cadre','Image encadrée','manoir')
def framed(g,sign='starmap',h=.7,m='woodd'): picture(g,sign,0,0,0,h,m,.04,.03,False)
@piece('miroir','Miroir','manoir')
def mirror(g,w=.8,h=1.3,m='gold'): b(g,-w/2-.06,w/2+.06,-.06,h+.06,0,.05,m,'N'); g.quad((-w/2,0,.055),(w/2,0,.055),(w/2,h,.055),(-w/2,h,.055),'mirror'); g.fan([(-.2,h+.05,.05),(.2,h+.05,.05),(0,h+.24,.05)],m); g.fan([(0,h+.24,.045),(.2,h+.05,.045),(-.2,h+.05,.045)],m)
@piece('pendule','Pendule murale','manoir')
def wallclock(g,r=.28,sign='face1',pend=0,m='woodd'):
    g.lathe((0,0,0),[(r*1.14,0),(r*1.10,.05)],m,14,'z',caps=(0,1)); pend and b(g,-r*.42,r*.42,-r-pend-.12,-r*.8,0,.04,m,'N'); pend and b(g,-r*.32,r*.32,-r-pend-.07,-r*.95,.04,.045,'black','N'); clock(g,0,0,.05,r,sign,pend)
@piece('coucou','Coucou','manoir')
def cuckoo(g,n=0):
    b(g,-.16,.16,-.18,.14,0,.14,'wood','N'); [g.slab([V((s*.24,.08,.18)),V((0,.30,.18)),V((0,.30,0)),V((s*.24,.08,0))][::-s],.03,'woodd') for s in(-1,1)]; g.fan([(-.16,.14,.14),(.16,.14,.14),(0,.28,.14)],'wood'); clock(g,0,-.04,.14,.10,'face1',.22); b(g,-.05,.05,.10,.19,.14,.146,'black','N'); [g.chain([(x,-.18,.07),(x,-.55-.15*(x>0),.07)],.006,'iron',3) for x in(-.08,.08)]; [g.spike((x,-.52-.15*(x>0),.07),(x,-.70-.15*(x>0),.07),.03,'bark',5) for x in(-.08,.08)]
    with g.on(kind='thin'): n%2 or (g.ball((0,.145,.20),.035,'teal' if n else 'mustardp',6,4),g.spike((0,.145,.23),(0,.14,.27),.012,'orange',3))
@piece('rideaux','Rideaux de fenêtre','manoir')
def drapes(g,w=2.4,h=2.2,m='velr',sway=.14):
    """origine : au sol, sous le milieu de la fenetre ; rien ne passe devant la vitre"""
    y=3.05; g.bar((-w/2-.45,y,.14),(w/2+.45,y,.14),.024,'brass',5); [g.ball((s*(w/2+.46),y,.14),.05,'brass',6,4) for s in(-1,1)]; [curtain(g,s*(w/2+.42),.06,y-.02,.13,.40,m,-s,sway,4,.12) for s in(-1,1)]; [b(g,s*(w/2+.42)-(.02 if s>0 else .30),s*(w/2+.42)+(.30 if s<0 else .02),1.12,1.17,.05,.24,'gold') if 0 else None for s in(-1,1)]
@piece('tapis','Tapis','manoir')
def rug(g,w=3,d=2,m='rug1',fringe=None): carpet(g,-w/2,w/2,-d/2,d/2,m,.014,fringe)
@piece('tapis-persan','Tapis persan','manoir')
def persian(g,sign='rugbig',w=4,d=2.8): b(g,-w/2,w/2,0,.012,-d/2,d/2,'velr','B'); flat(g,sign,0,0,w-.02,d-.02,.0165); [b(g,s*(w/2)+(0 if s>0 else -.07),s*(w/2)+(.07 if s>0 else 0),0,.008,-d/2+i*d/int(d/.14)+.02,-d/2+i*d/int(d/.14)+.09,'cloth','B') for s in(-1,1) for i in range(int(d/.14))]
@piece('toile','Toile d\'araignée','manoir')
def cobweb(g,s=.6): 
    """dans un angle du plafond ; origine : l'angle"""
    with g.on(kind='thin'): A,B,C=(s,0,0),(0,0,s),(0,-s*.8,0); P=[V(p) for p in(A,B,C)]; O=V((0,0,0)); [g.chain([O.lerp(p,.05),p],.004,'web',3,False) for p in P]; [g.chain([O.lerp(P[i],k),(O.lerp(P[i],k)+O.lerp(P[(i+1)%3],k))*.46,O.lerp(P[(i+1)%3],k)],.003,'web',3,False) for k in(.35,.6,.85) for i in range(3)]
@piece('usure','Usure au sol d\'une porte cachée','manoir')
def worn(g,r=1.75,a0=0,a1=90,m='dust'):
    """l'arc que trace un battant en frottant ; origine : ses gonds"""
    n=9
    with g.on(kind='thin'): [g.fan([V((q*cos(math.radians(t)),.006,-q*sin(math.radians(t)))) for q,t in((r0,a),(r1,a),(r1,c),(r0,c))],m) for r0,r1 in((r-.10,r),(r-.42,r-.36),(r-.72,r-.69)) for i in range(n) for a,c in((a0+(a1-a0)*i/n,a0+(a1-a0)*(i+.72)/n),)]
@piece('ruban','Fil de poussière dans un courant d\'air','manoir')
def ribbon(g,l=.55,w=.05,m='web'):
    """il flotte devant une fente : la porte n'est pas un mur"""
    y0=g.spot(0,0,0)[1]
    with g.on(kind='cloth',sway=lambda p:.35*max(0,((g.T@p).z-g.spot(0,0,0)[2])**2+((g.T@p).x-g.spot(0,0,0)[0])**2)**.5/l):
        for i in range(4): q=[(-w/2,-.02*i*i*.5,.02+l*i/4),(w/2,-.02*i*i*.5,.02+l*i/4),(w/2,-.02*(i+1)**2*.5,.02+l*(i+1)/4),(-w/2,-.02*(i+1)**2*.5,.02+l*(i+1)/4)]; g.fan(q[::-1],m); g.fan(q,m)
@piece('soupente','Tuyau et câbles','manoir')
def pipes(g,l=6,n=0): [g.bar((-l/2,-.12-.09*i,.10+.05*(i%2)),(l/2,-.12-.09*i,.10+.05*(i%2)),r,m,6) for i,(r,m) in enumerate(((.05,'copperp'),(.035,'tin'),(.02,'cable')))]; [b(g,x-.03,x+.03,-.36,0,.02,.18,'iron') for x in [-l/2+.4+i*(l-.8)/max(1,round(l/2)) for i in range(max(1,round(l/2))+1)]]
@piece('cloche','Clochettes des domestiques','manoir')
def bells(g):
    b(g,-1.0,1.0,0,.12,0,.05,'woodd','N'); [(g.chain([(x,.0,.05),(x+.03,-.06,.10),(x,-.12,.12)],.010,'iron',3),g.lathe((x,-.22,.12),[(.06,0),(.045,.06),(.015,.10)],'brass',7,caps=(1,0))) for x in [-.85+i*.243 for i in range(8)]]
@piece('champignon-plafond','Trou d\'eau au plafond','manoir')
def drip(g): b(g,-.16,.16,-.0,.0,0,0,'dust') if 0 else (g.lathe((0,0,0),[(.13,0),(.17,.24)],'tin',9,cap='glassw'),g.chain([(-.17,.24,0),(0,.36,.05),(.17,.24,0)],.007,'iron',3,False))
@piece('grille-portail','Portail de la villa','manoir')
def gate(g):
    for s in(-1,1): b(g,s*2.1-.32,s*2.1+.32,0,3.0,-.32,.32,'limed','B'); b(g,s*2.1-.42,s*2.1+.42,3.0,3.18,-.42,.42,'lime'); g.lathe((s*2.1,3.18,0),[(.14,0),(.08,.1)],'lime',8); skull(g,s*2.1,3.26,0,.22,'limed')
    for s in(-1,1): [(g.bar((s*(.10+i*.21),.10,0),(s*(.10+i*.21),2.2+.5*sin((i+1)/8*pi*.5),0),.018,'iron',4),g.spike((s*(.10+i*.21),2.2+.5*sin((i+1)/8*pi*.5),0),(s*(.10+i*.21),2.45+.5*sin((i+1)/8*pi*.5),0),.035,'iron',4)) for i in range(8)]; [b(g,*sorted((s*.06,s*1.74)),y,y+.06,-.025,.025,'iron') for y in(.25,1.2,2.05)]
    for d in(.05,): 
        with g.move(turn=180): note(g,'gate',0,1.42,d,.42); note(g,'ring',1.35+.75,1.35,.33,.24)
        note(g,'gate',0,1.42,d,.42); note(g,'dog',-2.1,1.3,.33,.22)
@piece('cloture','Clôture de fer','manoir')
def fence(g,l=6,n=0):
    b(g,-l/2,l/2,0,.55,-.16,.16,'limed','B'); b(g,-l/2,l/2,.55,.63,-.21,.21,'lime'); k=round(l/.24); [(g.bar((x,.63,0),(x,2.0,0),.013,'iron',3),g.spike((x,2.0,0),(x,2.2,0),.03,'iron',4)) for x in [-l/2+l*(i+.5)/k for i in range(k)]]; [b(g,-l/2,l/2,y,y+.05,-.02,.02,'iron') for y in(.80,1.85)]; b(g,-l/2-.18,-l/2+.18,0,2.3,-.2,.2,'limed','B'); b(g,-l/2-.25,-l/2+.25,2.3,2.42,-.27,.27,'lime')
@piece('touffe-herbe','Touffe d\'herbe folle','manoir')
def tuft(g,n=0,k=1): q=random.Random(n); [(lambda a,r,h:[g.fan([(r*cos(a)-.02*sin(a),0,r*sin(a)+.02*cos(a)),(r*cos(a)+.02*sin(a),0,r*sin(a)-.02*cos(a)),(r*2.6*cos(a),h,r*2.6*sin(a))][::s],'grass' if n%3 else 'moss') for s in(-1,1)])(q.random()*6.3,.03+.05*q.random(),(.16+.20*q.random())*k) for _ in range(9)]
@piece('champignons','Champignons','manoir')
def shrooms(g,n=0): 
    with g.on(glow=(.05,.12,.08)): [(g.lathe((x,0,z),[(.022,0),(.018,h)],'cream',5,caps=(0,0)),g.lathe((x,h-.01,z),[(.09*k,0),(.06*k,.05*k),(.0,.07*k)],'red' if n%2 else 'teal',7,caps=(1,0))) for x,z,h,k in((0,0,.16,1),(.12,.05,.09,.7),(-.08,.10,.07,.6))]
@piece('feuilles-mortes','Feuilles mortes','manoir')
def litter(g,n=0,r=1.0): q=random.Random(n); [(lambda a,d,s,t:g.fan([(d*cos(a)+s*cos(t+u),.012+.02*q.random(),d*sin(a)-s*sin(t+u)) for u in(0,1.4,3.1,4.6)],('pumpkin','rustiron','leather')[int(s*100)%3]))(q.random()*6.3,r*q.random()**.5,.04+.04*q.random(),q.random()*6) for _ in range(12)]
@piece('serre-charpente','Charpente de la serre','manoir')
def greenhouse(g):
    """les nervures et les vitres, collees aux murs du bloc ; dessus, une verriere a deux pentes"""
    x0,x1,z0,z1=-28.4,-17,9.4,20.6
    for i in range(9): x=x0+(x1-x0)*i/8; [b(g,x-.05,x+.05,0,3.0,*q,'copper','B') for q in((z0-.03,z0+.0),(z1,z1+.03)) if not(q[0]<10 and -24.05<x<-21.55)]
    for i in range(9): z=z0+(z1-z0)*i/8; [b(g,*q,0,3.0,z-.05,z+.05,'copper','B') for q in((x0-.03,x0),(x1,x1+.03)) if not(q[0]>-18 and 13.5<z<16.05)]
    b(g,x0-.12,x1+.12,2.98,3.10,z0-.12,z1+.12,'copper'); m=(x0+x1)/2
    for s,x in((1,x0),(-1,x1)): P=[(x,3.08,z1),(x,3.08,z0),(m,5.4,z0),(m,5.4,z1)]; g.quad(*(P if s<0 else [P[1],P[0],P[3],P[2]]),'glassg'); [g.bar((x,3.12,z0+(z1-z0)*i/8),(m,5.44,z0+(z1-z0)*i/8),.05,'copper',4) for i in range(9)]
    for z,s in((z1,1),(z0,-1)): g.fan([(x0,3.08,z),(x1,3.08,z),(m,5.4,z)][::s],'glassg',m=5)
    g.bar((m,5.5,z0-.2),(m,5.5,z1+.2),.08,'copper',5); [g.spike((m,5.5,z),(m,6.4,z),.09,'copper',5) for z in(z0,(z0+z1)/2,z1)]
@piece('crypte-facade','Façade de la crypte','manoir')
def cryptface(g):
    x0,x1,z0,z1=18.8,26.4,12.6,23.4; b(g,x0-.14,x1+.14,3.1,3.36,z0-.14,z1+.14,'lime','B'); m=(z0+z1)/2; [g.quad(*q,'slate') for q in(((x0-.2,3.36,z1+.2),(x1+.2,3.36,z1+.2),(x1+.2,5.1,m),(x0-.2,5.1,m)),((x1+.2,3.36,z0-.2),(x0-.2,3.36,z0-.2),(x0-.2,5.1,m),(x1+.2,5.1,m)))]; [g.fan([(x,3.36,z0-.2),(x,3.36,z1+.2),(x,5.1,m)][::s],'limed',m=8) for x,s in((x0-.18,1),(x1+.18,-1))]
    g.lathe((x0-.1,5.0,m),[(.16,0),(.05,.3)],'lime',6); b(g,x0-.17,x0-.03,5.2,6.3,m-.06,m+.06,'lime'); b(g,x0-.17,x0-.03,5.75,5.9,m-.32,m+.32,'lime'); [g.lathe((x0-.16,0,z),[(.24,0),(.16,.14),(.14,2.6),(.24,2.85),(.24,3.1)],'lime',9,caps=(0,0)) for z in(20.0,23.0)]; g.poster('crypt','x',x0,-1,21.5,2.70,.32,.02); [put(g,'gargouille',x0-.02,3.7,z,270,k=.6,n=i) for i,z in enumerate((m-3.2,m+3.2))]
@piece('bois-mort','Bois mort au loin','manoir')
def far_tree(g,h=8,n=0):
    q=random.Random(n+40); g.chain([(0,-1,0),(.2,h*.3,0),(-.15,h*.65,.1),(.2,h,0)],[.45,.32,.18,.03],'bark',5)
    for i in range(7): a=i*2.4+q.random(); y=h*(.30+.09*i); l=h*(.30-.02*i); g.chain([(0,y,0),(cos(a)*l*.6,y+l*.35,sin(a)*l*.6),(cos(a)*l,y+l*.9,sin(a)*l)],[.14,.08,.015],'bark',4); g.chain([(cos(a)*l*.6,y+l*.35,sin(a)*l*.6),(cos(a+.7)*l*.9,y+l*.55,sin(a+.7)*l*.9)],[.06,.01],'bark',3)
# ================ la place de chaque chose
def interior(g):
    P=lambda id_,x,y,z,t=0,**k:put(g,id_,x,y,z,t,**k)
    for q in murs.DOORS: murs.casing(g,*q)
    for q in murs.CASE: murs.casing(g,*q)
    for z0,z1,x0,x1,y0,y1 in murs.PANES: murs.sill(g,z0,z1,x0,x1,y0,y1,1 if z0<0 else -1)
    for n in murs.ROOMS:
        if murs.ROOMS[n][4] in('g','h','g+') and n not in('servO','servE','derriere','fusil','cuisine','bains'): murs.cornice(g,n,'woodd' if n not in('horloges','verte') else 'brass')
    def wall(id_,ax,c,s,u,y,**k):
        """contre un mur : ax sa normale, c son plan, s vers ou il regarde"""
        t={('z',1):0,('z',-1):180,('x',1):90,('x',-1):270}[ax,s]; P(id_,*((u,y,c) if ax=='z' else (c,y,u)),t,**k)
    pic=lambda s_,ax,c,s,u,y,h,m='gold',**k:wall('portrait',ax,c,s,u,y,sign=s_,h=h,m=m,**k)
    tag=lambda s_,ax,c,s,u,y,h,**k:wall('affiche',ax,c,s,u,y,sign=s_,h=h,**k)
    # ---- le grand hall
    P('grand-lustre',0,7.2,-1.6); P('tapis-persan',0,0,-3.4,0,sign='rughall',w=4.2,d=7.4); [P('tapis',s*0,U,-10,0,w=8.6,d=1.7,m='rug1') for s in(0,)]
    for s in(-1,1):
        for i in range(20): b(g,s*5.8-.68,s*5.8+.68,U*(i+1)/20+.002,U*(i+1)/20+.014,1-8*(i+1)/20,1-8*i/20,'velr','B'); g.quad((s*5.8-.68,U*i/20,1-8*i/20+.012),(s*5.8+.68,U*i/20,1-8*i/20+.012),(s*5.8+.68,U*(i+1)/20+.012,1-8*i/20+.012),(s*5.8-.68,U*(i+1)/20+.012,1-8*i/20+.012),'velr')
        x=s*4.55; [g.lathe((x,U*(i+.5)/20,1-8*(i+.5)/20),[(.035,0),(.045,.16),(.025,.4),(.035,.78)],'woodd',5,caps=(0,0)) for i in range(20)]; g.bar((x,.86,1.0),(x,U+.86,-7),.05,'wood',6); b(g,x-.12,x+.12,0,1.12,.92,1.16,'panel','B'); g.ball((x,1.22,1.04),.12,'gold',8,5); b(g,x-.09,x+.09,U,U+1.0,-7.3,-7.02,'panel'); g.ball((x,U+1.08,-7.16),.09,'gold',7,5)
        b(g,*sorted((s*4.62,s*4.7)),0,.1,1,1.02,'woodd'); [wall('applique','x',s*7,-s,z,2.05,k=.8) for z in(-11.6,-4.2,.4)]; [wall('applique','x',s*7,-s,z,5.7,k=.8) for z in(-8.6,-2.2)]; pic('p_founder' if s<0 else 'p_aunt','x',s*7,-s,-6.4 if 0 else -5.6,5.0,1.5,e=.08); pic('p_general' if s<0 else 'p_bride','x',s*7,-s,.8,5.0,1.25,e=.07); pic('p_butler' if s<0 else 'p_count','z',-13,1,s*5.6,1.62,.95)
        P('rideaux',s*4.4,0,3.6,180,w=1.2,m='velr',sway=.05); 
        with g.on(glow=(.25,.18,.16)): g.sign((s*4.4+.55,1.0,3.588),(s*4.4-.55,1.0,3.588),(s*4.4-.55,2.95,3.588),(s*4.4+.55,2.95,3.588),'stain1' if s<0 else 'stain2')
        b(g,s*4.4-.68,s*4.4+.68,.86,1.0,3.54,3.6,'woodd','S'); murs.casing(g,'z',(3.6,4),s*4.4-.55,s*4.4+.55,1.0,2.95,'woodd',.10,.05,(0,))
    # la balustrade de la galerie : le muret est la, on l'habille
    b(g,-4.62,4.62,U+.74,U+.86,-7.34,-6.96,'wood'); [g.lathe((x,U+.1,z),[(.05,0),(.08,.14),(.045,.34),(.06,.62)],'limed',6,caps=(0,0)) for x in [-4.4+i*.40 for i in range(23)] for z in(-6.985,-7.315)] if 0 else [b(g,x-.42,x+.42,U+.16,U+.66,*q,'wood','NS'[q[0]<-7.1]) for x in [-4.05+i*1.0125 for i in range(9)] for q in((-7.0,-6.975),(-7.325,-7.3))]
    with g.on(kind='cloth',sway=lambda p:.08*max(0,(U-.0-p.y)/2.2)): [[g.quad((x-.6,1.75+.0,-6.96+k),(x+.6,1.75,-6.96+k),(x+.6,3.72,-6.96+k),(x-.6,3.72,-6.96+k),'velp') if k>0 else g.quad((x+.6,1.75,-6.96+k),(x-.6,1.75,-6.96+k),(x-.6,3.72,-6.96+k),(x+.6,3.72,-6.96+k),'velp') for k in(.012,-.012)] for x in() ]
    P('pendule',0,5.25,3.6,180,r=.75,sign='bigface',pend=0); tag('late','z',3.6,-1,0,4.0,.30); wall('chandelle-murale','z',-13,1,-1.9,2.0,n=1); wall('chandelle-murale','z',-13,1,1.9,2.0); [P('toile',x,3.4,z,t) for x,z,t in((-7,-13,0),(7,-13,270))]; tag('hush','x',7,-1,-9.0 if 0 else -11.0,1.35,.34) if 0 else tag('notice','z',-13,1,3.05,1.25,.5)
    # la salle du fusil : vide, et pour cause
    [wall('chandelle-murale','z',-18.4,1,x,2.0,n=int(x)) for x in(-5.6,5.4)]; [wall('chandelle-murale','z',-13.4,-1,x,2.0,n=int(x)) for x in(-4.4,4.4)]; tag('gun','x',7,-1,-16,2.35,.38); tag('pulley','z',-18.4,1,2.95,1.42,.62); tag('height','z',-13.4,-1,2.6,1.5,.36); b(g,6.82,7.0,1.05,1.12,-16.5,-15.5,'woodd','E'); P('usure',-7.0,0,-15.0,0,r=1.72,a0=2,a1=88)
    g.chain([(1.9,3.36,-18.24),(1.9,1.80,-18.24)],.018,'iron',4); [g.lathe((1.9,3.2,-18.36),[(.12,0),(.12,.05)],'brass',9,'z')]; [b(g,1.9+s*.42-.05,1.9+s*.42+.05,1.02,2.0,-18.4,-18.34,'mustardp','N') for s in(-1,1)]; [b(g,1.48,2.32,y,y+.08,-18.4,-18.34,'mustardp','N') for y in(1.02,1.92)]
    for x,z,t,m in((-2.6,-16.6,20,'velr'),(3.4,-14.6,75,'plaid')):   # ce qui est deja passe dessous : des meubles tres plats
        with g.move(x,0,z,t): b(g,-.65,.65,0,.05,-.45,.45,m,'B'); [b(g,a-.05,a+.05,0,.03,-.75,-.45,'woodd','B') for a in(-.5,0,.5)]; [b(g,a,a+.16,.05,.058,c,c+.12,'dust','B') for a,c in((-.4,-.2),(.1,.1),(.3,-.3))]
    with g.move(-4.6,0,-14.6,40): b(g,-.45,.45,0,.03,-.32,.32,'gold','B'); g.sign((-.38,.036,.27),(.38,.036,.27),(.38,.036,-.27),(-.38,.036,-.27),'p_uncle')
    q=random.Random(5); [b(g,x-.05,x+.05,.001,.010,z-.05,z+.05,'black','B') for x in [-6.3+i*1.0 for i in range(13)] for z in [-17.77+j*1.0 for j in range(4)] if q.random()<.6]; tag('draught','x',-7,1,-14.35,1.5,.28) if 0 else None; P('ruban',-6.98,1.5,-14.96,90,l=.5); P('ruban',-6.98,.7,-16.84,90,l=.42)
    # le couloir du nord : le plus noir
    for x in(-14.4,-11,-7,-1.9,2.4,7.2,12.9): 
        x in(-14.4,12.9) and wall('applique','z',-18.8,-1,x,2.05,tone='lampr',k=.55); x in(-7,2.4) and wall('chandelle-murale','z',-21.6,1,x+.1 if x<0 else 2.6,2.0)
    for i,(x,s_) in enumerate(((-15,'p_twins'),(-9.8,'p_baby'),(-2.2 if 0 else -2.5,'p_doctor'),(2.6,'p_diver'),(9.6,'p_cat'),(15,'p_sheep'))): pic(s_,'z',-18.8,-1,x,1.35,.95 if s_ not in('p_twins','p_sheep') else .62)
    for x in(-12.1,-8.1,-4.1,4.9): P('rideaux',x,0,-21.6,0,w=1.8,m='dust',sway=.38); g.chain([(x-.5,.012,-21.3),(x-.3,.012,-20.6)],.0,'black') if 0 else None
    for x in(-12.1,-8.1,-4.1,4.9):   # des traces de griffes, sous chaque fenetre
        with g.on(kind='thin'): [g.fan([(x-.35+i*.1+.02,.55,-21.588),(x-.35+i*.1+.035,.55,-21.588),(x-.26+i*.1,.90,-21.588),(x-.29+i*.1,.90,-21.588)],'black') for i in range(4)]; [g.fan([(x+.2*j+.05*cos(a),.018,-21.2+.45*j+.05*sin(a)) for a in(0,-1.2,-2.5,-3.8,-5.0)][::1],'mud') for j in range(3)]
    tag('dog','z',-21.6,1,7.9,1.45,.28); P('champignon-plafond',-1.5,0,-20.9); [P('toile',x,3.4,-21.6,0) for x in(-15.6,1.4)]; wall('miroir','x',15.6,-1,-19.4 if 0 else -19.45,.9,w=.6,h=1.2)
    # la salle a manger
    P('tapis-persan',-16.2,0,-1.9,0,sign='rugbig',w=13.0,d=5.4); [P('lustre',x,3.4,-1.9,0,l=.35,n=6,light=1.5) for x in(-19.8,-12.7)]; [wall('applique','z',-7.4,1,x,2.05,tone='lampo') for x in(-13.4,-24.6)]; [wall('applique','z',3.6,-1,x,2.05,tone='lampo') for x in(-19.4,-13.9)]; pic('p_general','z',-7.4,1,-11.4,1.5,1.0) ; pic('p_uncle','z',-7.4,1,-18.6,1.5,1.0); tag('menu','x',-7.4,-1,.55 if 0 else -.9,1.35,.8); pic('p_cat','x',-7.4,-1,-3.4,1.45,.95); P('rideaux',-22.2,0,3.6,180,w=2.4); P('rideaux',-11.2,0,3.6,180,w=2.4); wall('miroir','x',-7.4,-1,-5.6,1.0,w=1.0,h=1.5); wall('trophee','x',-25.6,1,-6.0,2.1,n=4,sign='tro2') if 0 else pic('p_aunt','x',-25.6,1,-5.9,1.5,1.0); pic('p_count','x',-25.6,1,1.6,1.5,1.0)
    # la bibliotheque
    [P('tapis-persan',x,0,z,t,sign=s_,w=w,d=d) for x,z,t,s_,w,d in((17.4,-1.5,0,'rugbig',5.6,3.6),(9.2,-2.6,0,'rughall',1.7,3.2))]; [P('suspension',x,3.4,z,0,l=.4,m='green',k=1.35,r=.3) for x,z in((17.3,-1.2),(12.3,-2.2),(12.3,2.0),(19.2,-6),(9.0,-6.1))]; [wall('applique','x',23,-1,z,2.15,tone='lampo',k=.7) for z in(-6.4,1.05)]; tag('redbook','x',23,-1,.2,1.5,.28); tag('hush','x',7.4,1,-.6,1.5,.34)
    P('rideaux',11.2,0,3.6,180,w=2.4,m='velg'); P('rideaux',21.6,0,3.6,180,w=2.4,m='velg'); pic('p_doctor','z',3.6,-1,8.7,1.4,.95); P('usure',23.0,0,3.4,180,r=1.72,a0=2,a1=88); P('ruban',22.98,1.4,1.62,270,l=.5); P('ruban',22.98,2.2,3.38,270,l=.4); wall('cadre','x',7.4,1,-5.6,1.3,sign='map',h=.85)
    for z,l in((-6.2,1.6),(-3.6,2.0),(-1.0,1.4)): wallbooks(g,22.99,z,l)
    # (derriere la bibliotheque)
    wall('chandelle-murale','x',25.6,-1,2.4,2.0); P('lampe-cave',24.5,3.4,-2.2,0,k=.9); tag('late','x',25.6,-1,.9,1.5,.28); [P('toile',25.6,3.4,3.6,180)]
    # les couloirs des ailes, en bas
    for s in(-1,1):
        P('tapis',s*16.5,0,-9.2,0,w=17.2,d=1.3,m='runner'); [P('suspension',s*x,3.4,-9.2,0,l=.32,m=m,k=1.0) for x,m in((9.6,'orange'),(14.2,'teal'),(18.8,'orange'),(23.8,'teal'))]; pic('p_bride' if s<0 else 'p_diver','z',-7.8,-1,s*13.6,1.4,.9); pic('p_doctor' if s<0 else 'p_uncle','z',-10.6,1,s*14.4,1.4,.9); wall('pendule','z',-10.6,1,s*8.8,2.1,r=.24,pend=.35); tag('bath' if s<0 else 'draught','z',-7.8,-1,s*18.8 if s>0 else s*18.9,1.45,.28); pic('p_twins' if s>0 else 'p_sheep','z',-7.8,-1,s*24 ,1.6,.55)
    # la cuisine
    [P('suspension',x,3.4,z,0,l=.6,m='avocado',k=1.35) for x,z in((-21,-14.2),(-21,-16.6),(-17.6,-13.6 if 0 else -12.6))]; P('jambons',-20.8,3.4,-20.0); wall('casseroles','z',-21.6,1,-21.6,2.55,w=2.6); wall('cloche','z',-21.6,1,-24.4,2.35); wall('cloche','x',-16,-1,-19.0,2.45) if 0 else None; pic('p_butler','x',-16,-1,-17.6 if 0 else -19.3,1.5,.8) if 0 else None; tag('fridge','z',-21.6,1,-19.4,1.5,.42); wall('pendule','z',-11,-1,-22.9 if 0 else -23.4,2.35,r=.26,sign='face2'); tag('calendar','z',-11,-1,-19.2,1.45,.45); [b(g,-22.9+i*.5,-22.5+i*.5,1.35,1.38,-21.6,-21.36,'woodl') for i in range(0,6,2)]
    for x0,x1,y in((-20.6,-18.8,1.55),(-20.6,-18.8,1.95)) if 0 else (): b(g,x0,x1,y,y+.03,-21.6,-21.36,'woodl')
    b(g,-22.8,-20.2,1.5,1.53,-21.6,-21.36,'woodl'); [g.lathe((-22.6+i*.24,1.53,-21.47),[(.07,0),(.075,.16),(.05,.19)],('orange','cream','avocado','teal')[i%4],7,cap='cork') for i in range(10)]
    # le salon de musique, les trophees
    P('tapis',-11.8,0,-14.6,0,w=5.0,d=4.0,m='rug2'); P('lustre',-11.6,3.4,-14.9,0,l=.3,light=1.5); [wall('applique','x',-15.6,1,z,2.05,tone='lampr',k=.7) for z in(-16.6,-13.2)]; wall('applique','z',-18.4,1,-13.0 if 0 else -14.7,2.05,tone='lampr',k=.6); pic('p_twins','x',-15.6,1,-15,1.45,.62); pic('p_diver','z',-11,-1,-9.2 if 0 else -13.4,1.6,.9); pic('p_baby','z',-18.4,1,-8.4,1.5,.8); P('usure',-7.4,0,-15.0,180,r=1.72,a0=272,a1=358) if 0 else None; P('ruban',-7.42,1.2,-14.96,270,l=.45); wall('pendule','x',-7.4,-1,-12.2,2.2,r=.24,sign='face2')
    P('tapis',11.2,0,-14.8,0,w=6.0,d=5.0,m='carpetr'); P('lustre',11.0,3.4,-12.8,0,l=.3,light=1.4); lamp(g,10.8,2.9,-17.2,.8,WARM); [wall('trophee',ax,c,s,u,2.15,n=n,sign=s_) for ax,c,s,u,n,s_ in(('x',7.4,1,-16.6,0,'tro1'),('x',7.4,1,-15.4,2,'tro3'),('z',-18.4,1,8.6,3,'tro4'),('z',-18.4,1,10.6,1,'tro2'),('x',15.6,-1,-13.4,4,'tro4'),('z',-11,-1,9.2,0,'tro1'))]; wall('trophee','z',-18.4,1,15.0 if 0 else 14.9,2.15,n=2,sign='tro3'); wall('applique','x',15.6,-1,-14.6,2.05,k=.7); wall('applique','x',7.4,1,-11.6,2.05,k=.7)
    # le bureau
    P('tapis-persan',21.6,0,-16.4,0,sign='rugbig',w=6.0,d=4.2); [P('suspension',x,3.4,z,0,l=.45,m='green',k=1.3,r=.3) for x,z in((21.7,-16.6),(23.6,-12.8),(17.4 if 0 else 19.6,-20.2))]; tag('safe','x',25.6,-1,-19.1,1.35,.30); wall('cadre','x',25.6,-1,-13.4,1.3,sign='starmap',h=.8); wall('cadre','x',25.6,-1,-16,1.65,sign='diploma',h=.4); pic('p_count','z',-11,-1,17.6,1.4,1.0); wall('pendule','z',-11,-1,24.9,2.0,r=.26,pend=.4); P('tapis',23.8,0,-12.4,0,w=2.6,d=1.8,m='rug1')
    # l'etage : les couloirs
    for s in(-1,1):
        P('tapis',s*16.4,U,-11.2,0,w=17.6,d=1.4,m='runner'); [P('suspension',s*x,7.2,-11.2,0,l=.4,m=m,k=1.05) for x,m in((9.0,'teal'),(14.6,'orange'),(19.4,'teal'),(24.4,'orange'))]; pic('p_general' if s<0 else 'p_founder','x',s*25.6,-s,-11.2,U+1.3,1.0); pic('p_baby' if s>0 else 'p_cat','z',-9.8,-1,s*14.8,U+1.35,.9); pic('p_diver' if s<0 else 'p_bride','z',-9.8,-1,s*24 ,U+1.35,.9); pic('p_twins' if s<0 else 'p_sheep','z',-12.6,1,s*20,U+1.55,.55); wall('pendule','z',-9.8,-1,s*18.9,U+1.9,r=.22,pend=.3)
    for x,z,t,m,k in((-24,3.6,180,'velb',0),(-19.6,3.6,180,'velb',1),(19.6,3.6,180,'velp',0),(24,3.6,180,'velp',2)): murs.dead_window(g,x,U+.95,z,t,m)
    for z,s in((-6.4,-1),(-1.0,-1),(-6.4 if 0 else -7.8,1),(-1.0 if 0 else 1.2,1)): 
        if s<0 and z==-6.4 or s>0 and z!=1.2 and 0: continue
        murs.dead_window(g,s*25.6,U+.95,z if s<0 else (-1.0 if z==1.2 else z),90 if s<0 else 270,'velb' if s<0 else 'velp') if not(s<0 and z==-1.0 and 0) else None
    for x,z,t,m in((-23.6,-21.6,0,'mustardp'),(-13.6,-21.6,0,'dust'),(-9.6,-21.6,0,'dust') ,(13.6,-21.6,0,'orange'),(20.9,-21.6,0,'velb'),(23.8,-21.6,0,'velb'),(-25.6,-15.0,90,'mustardp'),(25.6,-15.2,270,'velb')): murs.dead_window(g,x,U+.95,z,t,m)
    # les chambres
    P('tapis',-21,U,-3,0,w=4.4,d=3.4,m='rug3'); P('suspension',-21,7.2,-3,0,l=.5,m='blue',k=1.5,r=.32); wall('applique','x',-25.6,1,-5.2,U+1.9,k=.6); wall('applique','x',-25.6,1,-9.0 if 0 else -9.1,U+1.9,k=.5); pic('p_aunt','x',-16.6,-1,-6.4,U+1.3,1.0); pic('p_butler','z',-9.4,1,-23.8 if 0 else -24.0,U+1.35,.85); tag('hush','x',-16.6,-1,1.2,U+1.4,.34); pic('p_sheep','z',3.6,-1,-21.8 if 0 else -21.75,U+1.75,.5)
    P('tapis',-12,U,-3,0,w=4.2,d=3.6,m='rug2'); P('suspension',-11.8,7.2,-3,0,l=.5,m='red',tone='lampr',k=1.5,r=.34); [wall('applique','x',-7.4,-1,z,U+1.9,tone='lampr',k=.6) for z in(-7.6,-3.2)]; pic('p_founder','x',-7.4,-1,-5.45,U+1.35,1.05); wall('cadre','x',-16.2,1,-4.4,U+1.2,sign='film1',h=1.0); wall('cadre','x',-16.2,1,.2,U+1.2,sign='film2',h=1.0); wall('miroir','z',-9.4,1,-9.2,U+.9,w=.9,h=1.4)
    P('tapis',11.6,U,-3,0,w=4.2,d=3.6,m='carpetg'); P('tapis',11.6,U+.002,-3,0,w=2.6,d=2.2,m='rug3'); P('suspension',11.8,7.2,-3,0,l=.5,m='avocado',k=1.5,r=.32); [wall('applique','x',7.4,1,z,U+1.9,k=.55) for z in(-7.2,-3.4)]; pic('p_uncle','x',7.4,1,-5.3,U+1.35,1.0); wall('cadre','x',16.2,-1,-4.6,U+1.2,sign='sales',h=.55); [P('lierre',x,U+.0,z,t,w=w,h=h,n=i) for i,(x,z,t,w,h) in enumerate(((7.42,.6,90,1.4,2.4),(16.18,1.5,270,1.6,2.9),(9.2,3.58,180,1.4,2.7)))]
    P('tapis-persan',21.2,U,-3,0,sign='rugbig',w=5.0,d=3.6); P('lustre',21.2,7.2,-2.6,0,l=.35,light=1.5); [wall('applique','x',25.6,-1,z,U+1.95,tone='lampo',k=.55) for z in(-3.6,-7.0)]; pic('p_bride','x',16.6,1,-5.6,U+1.2,1.3); pic('p_count','z',-9.4,1,23.4 if 0 else 24.2,U+1.3,1.0); wall('miroir','x',16.6,1,.6,U+.8,w=.9,h=1.6); tag('notice','z',3.6,-1,17.5 if 0 else 17.6,U+1.3,.5)
    P('tapis',-22.4,U,-17.0,0,w=2.8,d=2.8,m='rug2'); P('suspension',-22.4,7.2,-17.2,0,l=.4,m='mustardp',k=1.45,r=.3); [tag(s_,'x',-19,-1,z,y,.36,tilt=t) for s_,z,y,t in(('kid1',-14.4,U+1.3,-4),('kid2',-15.1,U+1.5,3),('kid3',-14.7,U+.8,2))]; tag('kid3','z',-12.6 if 0 else -13,-1,-20.2,U+1.2,.4,tilt=-3); wall('coucou','z',-13,-1,-24.6,U+2.0); blocks(g,-21.4,U,-15.2)
    P('neon',-11.6,7.2,-17.4,0,l=2.2,k=1.5); [wall('miroir','z',-13,-1,x,U+1.05,w=.75,h=1.0,m='chrome') for x in(-9.47,-8.42)]; tag('bath','x',-15.8,1,-16.6,U+1.35,.34); P('tapis',-13.2,U,-16.6,0,w=1.4,d=2.0,m='rug3'); P('champignons',-15.6,U,-19.9,0,n=0); pic('p_diver','x',-7.4,-1,-19.6 if 0 else -19.4,U+1.35,.8,m='chrome'); [b(g,-15.8,-15.72,U+.95,U+1.0,z,z+.5,'chrome','W') for z in()]
    P('neon',11.6,7.2,-17.4,0,l=2.2,k=1.4); tag('sheets','z',-21.6,1,9.2,U+1.35,.34); sheets(g); P('tapis',11.4,U,-15.6,0,w=2.0,d=1.4,m='plaid'); wall('pendule','z',-13,-1,9.0 if 0 else 9.6,U+1.9,r=.26,sign='face2')
    P('tapis',22.3,U,-17.2,0,w=3.4,d=3.4,m='rug2'); P('suspension',20.6,7.2,-15.2,0,l=.4,m='blue',k=1.0); P('suspension',24.3,7.2,-19.6 if 0 else -18.4,0,l=.5,m='blue',k=.8); wall('cadre','z',-13,-1,24.5,U+1.0,sign='starmap',h=1.0); wall('cadre','x',19,1,-18.4,U+1.1,sign='moon',h=1.0); wall('chandelle-murale','x',19,1,-19.7,U+1.9); stars(g)
    # la salle aux horloges : elles ne sont d'accord sur rien
    P('tapis',0,U,-17.4,0,w=5.0,d=4.6,m='rug1'); P('lustre',0,7.2,-17.2,0,l=.3,r=.7,n=8,light=1.7)
    for ax,c,s,u,y,r,sg,pn in(('x',-7,1,-20.6,2.2,.34,'face1',.4),('x',-7,1,-19.4,1.7,.22,'face3',0),('x',-7,1,-18.5,2.4,.26,'face2',0),('x',-7,1,-14.6,2.1,.36,'face1',0),('x',7,-1,-20.4,2.0,.40,'face2',0),('x',7,-1,-19.2,2.5,.20,'face1',.3),('x',7,-1,-18.5,1.7,.26,'face3',0),('x',7,-1,-14.7,2.2,.32,'face1',.4),('z',-13.4,-1,-3.0,2.0,.34,'face3',.4),('z',-13.4,-1,-2.0,2.55,.18,'face1',0),('z',-13.4,-1,2.2,2.5,.24,'face2',0),('z',-13.4,-1,3.2,2.0,.36,'face1',.3),('z',-21.6,1,-4.3,2.4,.26,'face2',0),('z',-21.6,1,4.0,2.5,.20,'face3',.25),('z',-21.6,1,6.2,2.1,.30,'face1',0),('z',-21.6,1,-6.2,2.2,.30,'face1',.3)): wall('pendule',ax,c,s,u,U+y,r=r,sign=sg,pend=pn)
    [wall('coucou','x',s*7,-s,-15.0 if s<0 else -21.0,U+(1.5 if s<0 else 1.3),n=i) for i,s in enumerate((-1,1))] if 0 else wall('coucou','z',-13.4,-1,5.4,U+2.2,n=1); [wall('applique','x',s*7,-s,-17.95 if 0 else -14.0,U+1.95,k=.5) for s in(-1,1)]; tag('late','z',-13.4,-1,-1.75 if 0 else 1.95 if 0 else -5.4,U+2.62 if 0 else U+2.55,.30)
    # les escaliers de service
    for s in(-1,1): wall('applique','x',s*16.2 if 0 else s*(18.6),-s,-15.5,5.4,k=.8); wall('applique','x',s*18.6,-s,-19.2,2.2,k=.8); pic('p_butler' if s<0 else 'p_doctor','x',s*18.6,-s,-17.2,4.2,.8); pic('p_twins','z',-20,1,s*17.4,U+1.5 if 0 else 5.2,.6)
    # les coins
    [P('toile',x,y,z,t) for x,y,z,t in((-25.6,3.4,-7.4,0),(25.6,3.4,-21.6,270),(-15.6,3.4,-18.4,0),(15.6,3.4,-11,180),(-25.6,7.2,-9.4,0),(25.6,7.2,3.6,180),(7.4,7.2,-21.6,0),(-7,7.2,-21.6,0),(-7.4,7.2,3.6,180),(16.2,7.2,3.6,180))]
def wallbooks(g,x,z,l):
    """des livres sur la cloison qui cache l'escalier : le mur a l'air d'une bibliotheque de bout en bout"""
    with g.move(x,0,z,270):
        for y in(.75,1.15) if 0 else (1.25,1.65): pass
        b(g,-l/2,l/2,.0,2.5,.0,.035,'woodd','N'); [b(g,-l/2,l/2,y-.03,y,.035,.20 if 0 else .15,'woodd','N') for y in(.16,.60,1.04,1.48,1.92,2.36)]; [books(g,-l/2+.02,l/2-.02,y,.035,.14,.33) for y in(.16,.60,1.04,1.48,1.92)]; [b(g,s*l/2-.03,s*l/2+.03,0,2.42,.0,.16,'woodd','N') for s in(-1,1)]; b(g,-l/2-.06,l/2+.06,2.42,2.52,0,.19,'woodd','N')
def blocks(g,x,y,z):
    for i,(a,c,m,h) in enumerate(((0,0,'red',0),(.26,.05,'blue',0),(.12,.02,'mustardp',.2),(-.3,.3,'teal',0),(.6,.4,'orange',0))):
        with g.move(x+a,y+h,z+c,i*23): b(g,-.10,.10,0,.20,-.10,.10,m,'B')
def sheets(g):
    """les draps qui sechent en travers de la lingerie ; l'un d'eux a des yeux"""
    for z,(xs) in((-16.6,((8.2,9.5),(9.7,11.0))),(-19.6,((11.6,13.0),(13.2,14.6)))):
        g.bar((7.4,U+2.5,z),(15.8,U+2.5,z),.008,'rope',3)
        for i,(x0,x1) in enumerate(xs):
            with g.on(kind='cloth',sway=lambda p:.16*max(0,(U+2.5-p.y)/1.4)):
                for j in range(4):
                    for k in range(3):
                        X=lambda i_:x0+(x1-x0)*i_/4; Y=lambda k_:U+2.5-1.35*k_/3; Z=lambda i_,k_:z+.03*math.sin(i_*2.1+k_); q=[(X(j),Y(k+1),Z(j,k+1)),(X(j+1),Y(k+1),Z(j+1,k+1)),(X(j+1),Y(k),Z(j+1,k)),(X(j),Y(k),Z(j,k))]; g.quad(*q,'cloth' if (i+int(z))%2 else 'lace',3); g.quad(*[(a,c,e-.004) for a,c,e in q][::-1],'cloth',3)
                if x0==11.6: [g.fan([(12.3+s*.16+.07*cos(t),U+2.0+.11*sin(t),z+.05) for t in [2*pi*i_/8 for i_ in range(8)]],'black') for s in(-1,1)]; g.fan([(12.3+.10*cos(t),U+1.68+.13*sin(t),z+.05) for t in [2*pi*i_/8 for i_ in range(8)]],'black')
def stars(g):
    """des etoiles de papier qui pendent dans l'observatoire"""
    q=random.Random(3)
    with g.on(kind='thin',glow=(.10,.09,.04)):
        for i in range(12):
            x,z,l=19.6+5.6*q.random(),-21.0+7.4*q.random(),.35+.55*q.random(); g.bar((x,7.2,z),(x,7.2-l,z),.004,'rope',3); a=q.random()*3; P=[(x+r*cos(t)*cos(a),7.2-l-.12+r*sin(t),z+r*cos(t)*sin(a)) for t,r in [(pi/2+pi*k/5,.13 if k%2==0 else .055) for k in range(10)]]; c=(x,7.2-l-.12,z); [(g.fan((c,P[k],P[(k+1)%10]),'gold'),g.fan((c,P[(k+1)%10],P[k]),'gold')) for k in range(10)]
def below(g):
    P=lambda id_,x,y,z,t=0,**k:put(g,id_,x,y,z,t,**k); C=-.4
    [P('lampe-cave',x,C,z,0,k=k) for x,z,k in((-22,-9.6,1.2),(-17.6,-10.6,1.2),(-15,-9,.9),(-11,-10.3,1.1),(-6.4,-10.3,1.1),(-1.8,-10.3,1.1),(3,-10.3,1.1),(20.5,-2,1.1),(20.5,3.2,1.1),(20.5,8.4,1.1))]; P('lampe-cave',-24.5,3.4,-16.5,0,k=.9)
    [P('soupente',x,C,-11.6,0,l=l,n=1) for x,l in((-4.2,18.6),)]; [P('chandelle-murale',x,L+1.7,z,t,n=int(x)) for x,z,t in((-25.6,-9.0,90),(-14.02 if 0 else -20,-7.42,180),(23.42,-1.6,90),(25.58,-3.8,270))]; P('affiche',-14.02,L+1.5,-12.6 if 0 else -8.2,270,sign='cellar',h=.36) ; P('toile',-25.6,C,-7.4,90) ; [P('champignons',x,L,z,0,n=i) for i,(x,z) in enumerate(((-13.4,-9.2),(-8,-11.4),(-2.6,-9.2),(4.2,-11.4),(21.6,1.4),(19.4,6.2)))]
    # les cuves et le labo
    [P('neon',x,C,z,t,l=1.9,k=k) for x,z,t,k in((8.2,-14.4,0,1.3),(12.8,-14.2,0,1.3),(8.2,-8.4,0,1.2),(12.8,-7.6,0,1.2),(18.2,-15.2,0,1.3),(23.4,-13.0,90,1.2),(22.6,-8.0,0,1.3),(18.2,-8.6,0,1.1))]; P('scialytique',21.6,C,-16.2,0,l=.9)
    P('affiche',5.62,L+1.4,-7.6,90,sign='tank',h=.5); P('affiche',14.6 if 0 else 14.9,L+1.35,-16.98,0,sign='alive',h=.40) ; P('affiche',19.4,L+1.4,-16.98,0,sign='surgery',h=.36); P('affiche',24.2,L+1.35,-16.98,0,sign='blue',h=.8); P('affiche',15.82,L+1.5,-13.4,90,sign='blue',h=.6) if 0 else None; P('affiche',15.38,L+1.35,-11.4,270,sign='notice',h=.6); P('pendule',15.38,L+2.2,-10 ,270,r=.26,sign='face3'); P('soupente',10.5,C,-17,0,l=9.4); P('soupente',15.8 if 0 else 15.38,C,-11.4,270,l=4.2) ; P('soupente',22.6,C,-4.82,180,l=1.2) if 0 else None
    [P('affiche',19.22,L+1.4,z,90,sign=s_,h=h) for z,s_,h in((-2.6,'draught',.36),(5.8,'cellar',.36))]; b(g,16.6,19.4,L,L+.012,-14.4,-10.8,'mustardp','B') if 0 else None; cables(g)
    # la crypte
    [P('niche-crypte',25.99,1.2,z,270,w=1.1,h=.75,n=i) for i,z in enumerate((14.4,16.4,18.4,20.4))]; [P('niche-crypte',x,1.2,13.02,0,w=.9,h=.75,n=i+1) for i,x in enumerate((23.2,24.9))]; [P('niche-crypte',x,1.2,22.98,180,w=.9,h=.75,n=i) for i,x in enumerate((20.6,22.4,24.4))]; [P('chandelle-murale',x,2.0,z,t,n=int(z)) for x,z,t in((19.22,19.95 if 0 else 14.2,90),(22.9 if 0 else 23.4,22.98,180),(25.98,22.2,270),(25.98,15.4,270))]; P('toile',19.2,2.9,13,0); P('toile',26,2.9,23,180); b(g,21.78,22.12,.98,1.06,12.98,19.6,'lime')
def cables(g):
    """les cables de la machine a la table, au plafond et au sol"""
    q=random.Random(9); [g.chain([(18.9,-.55,-12.6),(19.4+i*.2,-.62,-13.6),(20.6+i*.3,-.60,-15.2),(21.2+i*.3,-.7,-16.0)],.028,m,5) for i,m in enumerate(('red','cable','liquid'))]; [g.chain([(x,L+.03,-11.6+.2*i),(x-.6,L+.03,-10.8+.3*i),(16.5,L+.03,-10.9+.2*i)],.03,'cable',5) for i,x in enumerate((18.2,18.5))]
def yard(g):
    P=lambda id_,x,y,z,t=0,**k:put(g,id_,x,y,z,t,**k); murs.roof(g); murs.front(g); [murs.balcony(g,s) for s in(-1,1)]; [murs.false_window(g,*q,k=i) for i,q in enumerate(murs.FAKE_S+murs.FAKE_N+murs.FAKE_W)]
    [P('lierre',x,0,z,t,w=w,h=h,n=i) for i,(x,z,t,w,h) in enumerate(((-24.9,4.02,0,1.5,6.2),(-14.2,4.02,0,1.2,3.3),(8.6,4.02,0,1.8,3.2),(25.0,4.02,0,1.6,5.6),(-6.0,4.02,0,1.2,4.6),(-26.02,-14,270,4.2,5.0),(26.02,-4,90,3.6,5.6),(26.02,-18,90,3,4.4),(-15,-22.02,180,1.6,5.4),(1.6,-22.02,180,2.2,6.2),(16.4,-22.02,180,4.0,5.6),(-22,-22.02,180,3.6,4.6),(18.78,16,270,3.6,2.9),(-26.02,-3,270,3.2,4.0)))]
    P('serre-charpente',0,0,0); P('crypte-facade',0,0,0); P('grille-portail',0,0,25.0); [P('cloture',x,0,25.1,0,l=6.0) for x in(-27,-21,-15,-9)]; [P('cloture',x,0,25.1,0,l=6.0) for x in(9,15,21,27)]; [P('cloture',s*4.3,0,25.1,0,l=3.4) for s in(-1,1)]; [P('cloture',s*30.1,0,z,90,l=6.5) for s in(-1,1) for z in [-23.75+i*6.5 for i in range(8)]]; [P('cloture',x,0,-27.1,0,l=6.0) for x in range(-27,28,6)]
    [P('lampadaire-mural',0,0,0)] if 0 else None
    G=[(14,13),(16.4,15.4),(13.6,18),(16.2,21),(28,10)]; [P('terre-tombe',x,0,z+1.25,0,n=i) for i,(x,z) in enumerate(G)]; P('affiche',-8.2 if 0 else 0,0,0,0,sign='garden',h=.0001) if 0 else None
    for x,z,t,s_,h in((-14.2,8.0,20,'garden',.42),(3.4,21.4 if 0 else 21.2,-15,'sales',.55),(12.0,13.2,-10,'dog',.0)): 
        if h: 
            with g.move(x,0,z,t): b(g,-.035,.035,0,1.15,-.05,-.01,'woodd','B'); note(g,s_,0,.75,0,h); b(g,-h*1.75 if s_=='garden' else -.52,h*1.75 if s_=='garden' else .52,.74,.76+h,-.012,.008,'woodd')
    # le sol : herbes, feuilles, champignons
    q=random.Random(12); n=0; import json,os; W=json.load(open(os.path.join(os.path.dirname(__file__),'walk.json'))); spots=[p for p in W if abs(p[1])<.01 and murs.room(p[0],1,p[2])=='out']; q.shuffle(spots)
    for i,(x,y,z) in enumerate(spots[:560]):
        if murs.ground(x,z)!='grass': i%4==0 and P('feuilles-mortes',x,0,z,i*50,n=i%7); continue
        P(*(('champignons',x,0,z,i*70) if i%19==0 else ('feuilles-mortes',x,0,z,i*50) if i%9==0 else ('touffe-herbe',x,0,z,i*37)),n=i%8,**({} if i%19==0 or i%9==0 else dict(k=.7+.5*q.random())))
    # le balcon d'ou l'on saute : deux pots, une chaise longue
    for s in(-1,1): [pot(g,s*x,U,z,.2,.36,'teal') or frond(g,s*x,U+.34,z,6,.34,.3,'bark') for x,z in((8.4,5.7),(15.6,5.7))]
    # les abords : la route, le bois mort
    q=random.Random(21); k=0
    while k<54:
        a=q.random()*2*pi; r=1.12+q.random()*.9; x,z=36*r*cos(a),32*r*sin(a)
        if abs(x)<4 and z>0: continue
        P('bois-mort',x,-.4,z,q.random()*360,h=6+6*q.random(),n=k%9); k+=1
def far_ground(g):
    """au-dela de la grille : une lande noire qui monte, et deux collines"""
    R_=[(30.0,27.0,0),(44,40,-.3),(64,60,1.5),(90,86,6)]; n=40; q=random.Random(2); H=[[0]*n if i==0 else [y+(q.random()-.5)*(.5+i*1.2) for _ in range(n)] for i,(_,_,y) in enumerate(R_)]
    def pt(i,j): a=2*pi*(j%n)/n; rx,rz,_=R_[i]; c,s=cos(a),sin(a); k=(abs(c)**6+abs(s)**6)**(-1/6) if i==0 else 1; return (rx*c*k,H[i][j%n],(rz*s*k)-(1.0 if i==0 else 0))
    for i in range(3):
        for j in range(n): g.fan((pt(i,j+1),pt(i+1,j+1),pt(i+1,j)),'grass',m=2); g.fan((pt(i,j+1),pt(i+1,j),pt(i,j)),'grass',m=2)
# ---- ce qui bouge : le jeu pose ces morceaux lui-meme
def beast(g,wings=False):
    """un chien, une chauve-souris, et personne n'a voulu trancher ; il regarde vers +z, assis sur l'appui"""
    if wings:   # une aile, epaule a l'origine, vers +x
        J=[(0,0,0),(.42,.34,-.05),(1.05,.42,-.12)]; T=[(1.30,.05,-.10),(1.02,-.32,-.05),(.62,-.46,.0),(.18,-.36,.02)]; g.chain(J,[.05,.04,.015],'fur',5); [g.chain([J[1],p],[.022,.008],'fur',4) for p in T]; F=[J[2],*T]; [(g.fan((J[1],b_,a),'velr'),g.fan((J[1],a,b_),'velp')) for a,b_ in zip(F,F[1:])]; g.fan((J[0],J[1],T[-1]),'velp'); g.fan((T[-1],J[1],J[0]),'velr'); return
    m='fur'; g.lathe((0,.34,-.18),[(.10,0),(.26,.12),(.28,.34),(.20,.56),(.10,.66)],m,9,caps=(1,0)); [g.chain([(s*.15,.80,-.02),(s*.17,.45,.10),(s*.17,.10,.13)],[.08,.06,.05],m,6) for s in(-1,1)]; [g.ball((s*.17,.06,.17),.075,m,6,4,.7) for s in(-1,1)]; [g.spike((s*.17+k*.04,.05,.22),(s*.17+k*.05,.02,.31),.016,'bone',4) for s in(-1,1) for k in(-1,0,1)]; [g.ball((s*.22,.36,-.10),.15,m,7,5) for s in(-1,1)]
    g.ball((0,1.10,.06),.22,m,9,6); g.chain([(0,1.05,.2),(0,1.02,.42)],[.13,.10],m,8); g.ball((0,1.08,.52),.045,'black',6,4); b(g,-.10,.10,.86,.90,.16,.42,'red'); g.chain([(0,.88,.38),(.04,.78,.50),(.05,.62,.50)],[.045,.04,.02],'pink',5); [g.spike((s*.07,.97,.45),(s*.07,.85,.47),.018,'white',4) for s in(-1,1)]; [g.spike((s*.03,.97,.48),(s*.03,.91,.49),.012,'white',4) for s in(-1,1)]
    for s in(-1,1):   # des oreilles bien trop grandes
        P=[V((s*.10,1.26,.02)),V((s*.24,1.18,.0)),V((s*.42,1.62,-.06)),V((s*.20,1.52,-.02))]; g.fan(P if s<0 else P[::-1],m); Q=[p*1 for p in P]; g.fan([p-V((0,0,.02)) for p in (P[::-1] if s<0 else P)],m); g.fan([P[0].lerp(P[2],t)+V((0,0,.012))+e for t,e in((.15,V((s*.05,-.02,0))),(.75,V((s*.02,0,0))),(.45,V((-s*.05,0,0))))][::(-1 if s<0 else 1)],'pink')
    with g.on(fire=2.2): g.ball((-.10,1.18,.22),.062,'lampo',7,5); g.ball((.10,1.18,.22),.045,'lampo',7,5)
    [g.ball((x,1.18,z),.018,'black',5,3) for x,z in((-.085,.278),(.09,.262))]; g.chain([(0,.42,-.42),(.10,.36,-.66),(.02,.52,-.86)],[.05,.035,.02],m,5); g.fan([(.02,.52,-.86),(.14,.62,-.98),(-.02,.70,-.92)],'velr'); g.fan([(-.02,.70,-.92),(.14,.62,-.98),(.02,.52,-.86)],'velr'); g.chain([(.17*cos(t),.80+.03*sin(t),.0+.17*sin(t)) for t in [2*pi*i/10 for i in range(11)]],.028,'red',5,False); g.lathe((0,.74,.18),[(.045,0),(.045,.012)],'gold',8,'z')
def leaf_shelf(g):
    """le battant de la bibliotheque : 1,78 m x 2,6 m x 0,38 m ; gonds a x = 0. Un livre rouge depasse"""
    w,h,d=1.78,2.6,.19; b(g,0,w,0,h,-.02,.02,'panel'); [b(g,x,x+.06,0,h,-d,d,'woodd') for x in(0,w-.06)]; [b(g,.06,w-.06,y,y+.06,-d,d,'woodd') for y in(0,.55,1.06,1.57,2.08,h-.07)]
    for t in(0,180):
        with g.move(w/2,0,0,t): [books(g,-w/2+.08,w/2-.08,y,.02,d-.02,.38) for y in(.06,.61,1.12,1.63,2.14)]; t and None
    [b(g,.80,.86,1.12,1.50,z0,z1,'red') for z0,z1 in((d-.03,d+.07),(-d-.07,-d+.03))]; [b(g,.80,.86,1.40,1.43,z0,z1,'gold') for z0,z1 in((d-.02,d+.075),(-d-.075,-d+.02))]
def leaf_hearth(g):
    """la cheminee qui pivote : la meme des deux cotes, et des braises froides"""
    w,h,d=1.78,2.6,.19; b(g,0,w,0,h,-.03,.03,'brickd')
    for t in(0,180):
        with g.move(w/2,0,0,t):
            for s in(-1,1): b(g,*sorted((s*w/2,s*(w/2-.34))),0,1.25,.03,d,'limed','N'); g.lathe((s*(w/2-.17),.0,d-.05),[(.07,0),(.05,.08),(.05,1.05),(.08,1.18)],'lime',7,caps=(0,0))
            b(g,-w/2,w/2,1.25,1.45,.03,d,'limed','N'); b(g,-w/2,w/2,1.45,1.53,.03,d+.09,'lime','N'); b(g,-w/2,w/2,1.53,h,.03,d-.05,'brickd','N'); b(g,-w/2+.34,w/2-.34,0,1.25,.03,.035,'coal','N'); b(g,-w/2+.34,w/2-.34,0,.05,.03,d,'stonef','N'); [g.bar((-.36+i*.03,.10+i*.07,.10),(.36-i*.05,.11+i*.07,.12),.045,'bark',6) for i in range(2)]; picture(g,'p_cat' if t else 'p_uncle',0,1.62,d-.05,.80,'gold',.05,.03,False)
            [b(g,s*.52-.05,s*.52+.05,1.53,1.75,.10,d+.04,m) for s,m in((-1,'teal'),(1,'copperp'))]
def trap_slab(g,x0,x1,z0,z1):
    """le plafond : des poutres, des plaques, des pointes ; le bas des pointes est a y = 0. Ici autour de l'origine"""
    b(g,x0,x1,.24,.5,z0,z1,'beam','T'); [b(g,x,x+.2,.16,.24,z0,z1,'rustiron','T') for x in [x0+(x1-x0-.2)*i/6 for i in range(7)]]; [b(g,x0,x1,.19,.24,z,z+.16,'iron','T') for z in [z0+(z1-z0-.16)*i/3 for i in range(4)]]
    nx,nz=13,5
    for i in range(nx):
        for j in range(nz): x,z=x0+(x1-x0)*(i+.5)/nx,z0+(z1-z0)*(j+.5)/nz; g.spike((x,.24,z),(x,0,z),.085,'silver',5)
    with g.on(kind='main'): g.sign((-1.0,.150,-.3),(1.0,.150,-.3),(1.0,.150,.3),(-1.0,.150,.3),'height')
def trap_gate(g,w=2.4,h=2.6):
    k=9; [(g.bar((-w/2+.05+(w-.1)*i/k,.12,0),(-w/2+.05+(w-.1)*i/k,h,0),.028,'iron',5),g.spike((-w/2+.05+(w-.1)*i/k,.12,0),(-w/2+.05+(w-.1)*i/k,0,0),.04,'iron',5)) for i in range(k+1)]; [b(g,-w/2,w/2,y,y+.07,-.035,.035,'rustiron') for y in(.35,1.0,1.65,2.3)]
def trap_wheel(g):
    r=.30; g.chain([(r*cos(2*pi*i/16),r*sin(2*pi*i/16),.02) for i in range(17)],.045,'red',6,False); [g.bar((0,0,.02),(r*cos(a),r*sin(a),.02),.028,'chrome',5) for a in [2*pi*i/5 for i in range(5)]]; [g.bar((r*cos(a),r*sin(a),.02),(r*cos(a),r*sin(a),.16),.022,'woodd',5) for a in [2*pi*i/5 for i in range(5)]]; g.lathe((0,0,-.05),[(.08,0),(.10,.06),(.06,.14)],'gold',9,'z')
