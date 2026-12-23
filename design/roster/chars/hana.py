from kit import *
META=dict(name='Hana',era='Japon d’aujourd’hui',role='Championne de kendo du lycée',weapon='shinai',color='2f4a8a')
K=Skel(shx=.152,hip=.076,knee=.112,ank=.134,hand=.86,scale=.87)
STANCE=dict(hz=-.045,slean=3,hroll=3,sroll=-3,look=(3,-3,4),fL=(.18,-.14,0,6,0),fR=(.18,.10,0,18,0))
MATS=dict(skin=('fadcc6','skin'),hair=('2a2026','hair'),white=('f6f4f0','cloth'),collar=('262c48','cloth'),strap=('262c48','cloth'),skirt=('262c48','cloth'),ribbon=('1a1c2c','cloth'),bow=('34427a','cloth'),scrunch=('8a6ab8','cloth'),tights=('2a2a36','cloth'),shoe=('22181c','leather'),sole=('120e10','plain'),button=('f6f4f0','plain'))
UVK=dict(hair=.8,skin=2.1,strap=1.7,tights=.6,shoe=.6,sole=.5)
# bretelles et revers du col : ecart au centre selon la hauteur, pour y peindre les lignes blanches
STRAP=[(.060,-.108,1.215),(.076,-.131,1.33),(.088,-.122,1.42),(.098,-.074,1.505),(.102,.000,1.540),(.094,.080,1.490),(.076,.112,1.36),(.058,.104,1.215)]
LAPEL=[(.070,.104,1.545),(.106,.026,1.553),(.100,-.074,1.522),(.058,-.126,1.445),(.012,-.142,1.385)]
def bow(b,pid,c,u,v,n,k,w,side='C',tail=1.5):
    """noeud plat : u en largeur, v en hauteur, n vers l'exterieur, k demi-largeur"""
    c,u,v,n=V(c),V(u).normalized(),V(v).normalized(),V(n).normalized()
    for x in(-1,1):
        b.loft(pid,[[c+u*x*k*a+v*k*(h*i+up)+n*k*t*j for i,j in((-1,-1),(-1,1),(1,1),(1,-1))] for a,h,t,up in((.06,.16,.10,0),(.55,.50,.20,.05),(1,.42,.10,.08))],w,side)
        if tail: b.tube(pid,[c+u*x*k*.08,c+u*x*k*.30-v*k*tail*.55+n*k*.10,c+u*x*k*.42-v*k*tail],[(k*.12,k*.05),(k*.17,k*.05),(k*.15,k*.04)],w,side,n=4,up=n)
    b.ball(pid,c+n*k*.08,k*.20,w,side,n=6,m=4)
def build(b):
    T=[(z,a*.96,c*(.86 if 1.25<z<1.45 else .92),y+(.008 if 1.25<z<1.40 else 0)) for z,a,c,y in FEM]; b.torso(T,[(1.04,'tights'),(1.530,'white'),(9,'skin')])
    # jupe plissee a taille haute, boutons, bretelles, gros noeud dans le dos
    b.torso([(1.03,.146,.112,.003),(1.05,.140,.108,.002),(1.10,.129,.100,-.001),(1.205,.130,.101,-.003),(1.212,.120,.091,-.003)],'skirt',caps=(0,0))
    gown(b,'skirt',[(1.055,.138,.106,.002),(.97,.182,.150,.004),(.80,.232,.204,.006),(.62,.276,.250,.008),(.51,.298,.274,.010)],n=36,wav=.11,k=18)
    for x in(-1,1):
        for z in(1.095,1.165): b.ball('button',(.040*x,-.101,z),.0125,b.K.wT,n=7,m=4,sq=(1,.6,1))
    b.tube('strap',STRAP,[(.006,.021)]*8,b.K.wT,'B',n=4,up=X); bow(b,'collar',(0,.112,1.13),X,Z,Y,.105,b.K.wT,tail=1.5)
    for z in(1.265,1.315): b.ball('ribbon',(0,-.104-(z-1.265)*.24,z),.008,b.K.wT,n=6,m=3)
    # col marin et noeud
    b.loft('collar',[[V(p) for p in q] for q in(((-.112,.100,1.520),(.112,.100,1.520),(.112,.110,1.528),(-.112,.110,1.528)),((-.140,.128,1.42),(.140,.128,1.42),(.140,.137,1.42),(-.140,.137,1.42)),((-.138,.126,1.345),(.138,.126,1.345),(.138,.135,1.345),(-.138,.135,1.345)))],CH)
    W=[(1,0,-.35,.034),(1,0,-.50,.036),(.86,.10,-.55,.038),(.80,.22,-.52,.031),(.80,.05,-.55,.010)]; R=[]
    for (p,q),(x,y,z,h) in zip([(LAPEL[i],LAPEL[min(i+1,4)]) if i<4 else (LAPEL[4],None) for i in range(5)],W):   # revers a plat : largeur dirigee vers l'exterieur et le bas
        u=V((x,y,z)).normalized(); t=(V(q)-V(p)).normalized() if q else t; o=u.cross(t).normalized(); o=o if o.dot(V((0,-.6,.6)))>0 else -o; R.append([V(p)+u*h*i+o*(.005*j+.004) for i,j in((-1,-1),(-1,1),(1,1),(1,-1))])
    b.loft('collar',R,CH,'B'); bow(b,'ribbon',(0,-.152,1.385),X,Z,-Y,.062,CH,tail=2.0)
    # manches ballon, ruban noue
    b.arm('white',[(-.07,.040,.036),(-.035,.076,.070),(.02,.086,.080),(.08,.088,.082),(.135,.080,.074),(.165,.060,.055),(.195,.073,.067),(.198,.058,.052)],caps=(1,0),n=12); b.arm('ribbon',[(.155,.056,.050),(.156,.066,.060),(.172,.065,.059),(.173,.054,.048)],caps=(0,0))
    bow(b,'ribbon',b.at(.165,0,-.066),U,-A,-S,.044,b.K.wA,'B',tail=1.7); bare(b,'skin',fem=True,t0=.16); b.hand('skin')
    legs(b,'tights',.10,.86); b.shoe('shoe','sole',top=.12,k=.86,heel=.030,toe=.245)
    # tete ronde, petit menton, petit nez
    b.head(fem=True,nose=(1,0,1),socket=.25,neckr=.92,rows=[(1.643,.070,.018,.0),(1.648,.084,.029,.02),(1.662,.090,.049,.05),(1.683,.091,.069,.075),(1.706,.091,.081,.090),(1.732,.090,.086,.096),(1.760,.089,.086,.100),(1.788,.092,.085,.102),(1.826,.089,.082,.102),(1.866,.070,.068,.088),(1.896,.036,.034,.050)])
    b.loft('skin',[[fc(-w,.074,z),fc(0,d,z+.001),fc(w,.074,z)] for z,w,d in((1.738,.006,.089),(1.722,.0095,.0965),(1.713,.008,.089))],HD)
    b.hair('hair',[(1.890,.078,.102,40,.0),(1.835,.098,.121,52,.0),(1.768,.103,.127,70,.0),(1.705,.098,.122,86,.0),(1.645,.076,.100,104,-.004)],top=1.926,n=17)
    # frange balayee, d'un seul tenant, a pointes
    # (volume ferme : sinon ses faces peuvent se retourner, et elle devient noire)
    n=15; F=[]
    for a,c,z in((.016,.004,1.929),(.050,.066,1.916),(.084,.106,1.888),(.099,.123,1.845),(.101,.125,0)):
        r=[]
        for d in(0,.010):
            q=[]
            for i in range(n):
                u=i/(n-1)*2-1; t=math.radians(72*u); h=z or 1.783+.007*u-.030*max(0,abs(u)-.62)/.38+(.008 if i%2 else -.005); q.append(V((max(.001,a-d)*math.sin(t),HY-max(.001,c-d)*math.cos(t),h-(d if z else 0))))
            r+=q if d==0 else q[::-1]
        F.append(r)
    b.loft('hair',F,HD)
    for x in(-1,1):
        b.tube('hair',[(.092*x,HY-.050,1.80),(.096*x,HY-.050,1.73),(.090*x,HY-.056,1.665),(.084*x,HY-.060,1.625)],[(.010,.016),(.012,.018),(.010,.013),(.003,.003)],HD,n=5,up=X)
        # couettes
        b.ball('scrunch',(.112*x,HY+.030,1.815),.026,HD,n=8,m=5,sq=(.75,1,1))
        b.tube('hair',[(.100*x,HY+.030,1.820),(.138*x,HY+.030,1.812),(.176*x,HY+.026,1.765),(.190*x,HY+.020,1.700),(.184*x,HY+.012,1.640),(.200*x,HY+.004,1.585),(.226*x,HY-.004,1.545)],[(.018,.018),(.028,.030),(.040,.044),(.042,.048),(.036,.040),(.024,.026),(.003,.003)],HD,n=8,up=Y)
        b.tube('hair',[(.150*x,HY+.056,1.790),(.166*x,HY+.066,1.700),(.160*x,HY+.056,1.620),(.150*x,HY+.040,1.560)],[(.016,.018),(.026,.028),(.020,.020),(.003,.003)],HD,n=6,up=Y)
    bow(b,'bow',(.094,HY-.060,1.868),(.80,-.35,-.45),(.45,-.1,.85),(.45,-.85,.35),.062,HD,tail=.9)
    # tete un peu plus grosse et plus basse : tout ce qui suit l'os de la tete (detail() refait le calcul inverse)
    for i,w in enumerate(b.w):
        if w==HD: x,y,z=b.v[i]; b.v[i]=(x*BIG,HY+(y-HY)*BIG,1.66+(z-1.66)*BIG-LOW)
BIG,LOW=1.12,.022
def detail(c):
    up=c.M('hair')|(c.M('skin')&(c.z>1.605)); f=np.where(up,1/BIG,1.); c.x=c.x*f; c.ax=np.abs(c.x); c.z=np.where(up,1.66+(c.z+LOW-1.66)/BIG,c.z)
    m=c.mix; x,z,ax=c.x,c.z,c.ax; hd=c.M('skin')&(z>1.60)&(ax<.115); c.hd=c.M('skin')&(z>1.45)&(ax<.115); f=hd&(c.y<-.03)&(c.ny<-.05)
    m(c.M('skin')&(z>1.50)&(z<1.66)&(ax<.08),'f3cdb4',.95); m(hd&(z>1.64),'fbdfca',.6); m(f,'f58f8c',.50*st(.021,.004,np.hypot(ax-.055,(z-1.712)*1.25))); m(f,'f0a08c',.35*st(.009,.002,np.hypot(x,z-1.722)))
    # grands yeux : amande ronde, iris haut, deux reflets
    ex=(ax-.0365)/.0215; ez=z-1.7455-.07*(ax-.0365); q=np.sqrt(np.clip(1-ex**2,0,1)); up=.0178*q**.85; lo=-.0165*q; ins=f&(np.abs(ex)<1)&(ez<up)&(ez>lo)
    m(ins,'fffaf5'); m(ins,'c8b8c4',.55*st(.006,.0,up-ez)); xi=ax-.0355; ir=np.hypot(xi/.0132,(ez-.0002)/.0160)
    m(ins&(ir<1),'2a1410'); m(ins&(ir<.88),'6a3a22'); m(ins&(ir<.88),'c88850',st(.002,-.013,ez)); m(ins&(ir<.42),'120808'); m(ins&(np.hypot(x-np.sign(x)*.0355+.0042,(ez-.0066)*.9)<.0042),'ffffff'); m(ins&(np.hypot(x-np.sign(x)*.0355-.0044,ez+.0070)<.0021),'ffffff',.9)
    th=.0019+.0014*np.clip(ex,-.5,1); m(f&(np.abs(ex)<1.04)&(np.abs(ez-up)<th),'1c0e12'); m(f&(ex>.80)&(ex<1.32)&(np.abs(ez-.0035-(ex-.8)*.012)<.0022*(1.45-ex)),'1c0e12'); m(f&(np.abs(ex)<.75)&(np.abs(ez-lo)<.0007),'a0604e',.8); m(f&(np.abs(ex)<.85)&(np.abs(ez-up-.0058)<.0007),'c07a66',.7)
    # sourcils doux, petite bouche souriante
    m(f&(ax>.018)&(ax<.054)&(np.abs(z-1.7755-.0045*np.sin((ax-.018)/.036*2.8))<.0019),'6a4844')
    s=z-1.6805-ax**2*12; w=np.sqrt(np.clip(1-(ax/.0165)**2,0,1)); R='d01c38'
    m(f&(ax<.0165)&(s>-.0072*w)&(s<.0046*w-.0016*st(.004,.0,ax)),R); m(f&(ax<.0160)&(np.abs(s)<.0009),'6a0c1e'); m(f&(ax<.006)&(np.abs(s+.0038)<.0011),'f07a8c',.8)
    # lignes blanches de l'uniforme
    k=c.M('skirt'); W='f4f4f4'; m(k&(z<1.04),'141828',.6*(np.cos(c.ang*18)<-.4)); [c.line(k,z-h,.0055,W) for h in(.545,.575)]; c.line(k,z-1.203,.0045,W)
    g=c.M('strap'); d=ax-np.interp(z,[1.215,1.33,1.42,1.505,1.54],[.059,.076,.087,.097,.102]); [c.line(g,d-h,.0042,W) for h in(-.0095,.0095)]
    n=c.M('collar'); bk=n&(c.y>.09)&(z>1.33); [c.line(bk,z-1.345-h,.0035,W) for h in(.014,.028)]; [c.line(bk&(z>1.352),ax-.138+h,.0035,W) for h in(.014,.028)]
    fr=n&(c.y<.05)&(z>1.37); d=ax-np.interp(z,[1.385,1.445,1.522,1.553],[.012,.058,.100,.106]); [c.line(fr,d-h,.0032,W) for h in(.012,.024)]; c.line(n&(z<1.30),np.abs(z-1.135-.05*ax)-.026,.004,W)
    h=c.M('hair'); m(h,'8a4a30',.85*st(1.72,1.57,z)*(ax>.115)); m(h&(ax<.115),'5c4644',.35*st(.018,.004,np.abs(z-1.862+.10*ax)))
