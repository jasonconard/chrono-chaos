from nuit import *
META=dict(name='Ponpon',era='Aujourd’hui',role='Mascotte du quartier, et employé fatigué dedans',weapon='blunder',color='6cc4a4')
K=Skel(shx=.196,hip=.104,knee=.156,ank=.182,hand=1.06,scale=.93)
PUSH=(-.020,-.060,-.020)
STANCE=dict(hz=-.045,slean=9,hroll=0,sroll=0,hyaw=5,look=(-4,4,6),fL=(.27,-.10,0,12,0),fR=(.27,.10,0,20,0))
MATS=dict(poil=('74c9a9','fur'),ventre=('f7ecd0','fur'),laine=('ffc93c','fur'),levre=('f7ecd0','fur'),fond=('2a1c24','plain'),oeil=('f4efe6','plain'),paup=('d9a184','skin'),bouton=('241c28','plain'),reflet=('ffffff','glow'),joue=('f58a9a','cloth'),nez=('4a2f4a','plain'),chemise=('f4f2ea','cloth'),cravate=('27406e','cloth'),zip_=('b9c0ca','metal'),semelle=('f2dcb0','cloth'))
UVK=dict(poil=1.0,fond=3.4,oeil=1.6,paup=1.2,bouton=.8,cravate=1.3,zip_=.8,laine=.7,semelle=.4,reflet=.3,joue=.8,levre=.7,ventre=1.3)
HYM=-.020
TETE=[(1.592,.120,.118,.105,HYM),(1.600,.158,.156,.140,HYM),(1.640,.200,.198,.176,HYM),(1.700,.222,.224,.196,HYM),(1.770,.228,.236,.204,HYM),(1.840,.220,.232,.202,HYM),(1.905,.198,.210,.186,HYM),(1.960,.158,.168,.152,HYM),(2.000,.100,.106,.098,HYM),(2.016,.040,.044,.040,HYM)]
def sur(x,z,d=0):
    """un point du visage de la peluche"""
    q=[r[0] for r in TETE]; f,a=(float(np.interp(z,q,[r[k] for r in TETE])) for k in(1,2)); t=min(.98,abs(x)/a); return V((x*(1+d/a),HYM-(f+d)*(1-t**2.2)**(1/2.2),z))
BZ=1.7020; BA,BH=.104,.046   # la bouche, par ou il regarde
def ovale(k,d,n=18,z=BZ): return [sur(BA*k*sp(math.sin(t),2.3),z+BH*k*sp(math.cos(t),2.3)-.010*math.sin(t)**2+.004,d) for t in(2*math.pi*i/n for i in range(n))]
OEIL=(.036,-.2380,1.7030); QO=(.10,-1,.02); RO=.0205
T=[(.800,.150,.140,.010),(.84,.206,.190,.004),(.92,.236,.226,-.006),(1.04,.240,.242,-.018),(1.16,.234,.238,-.022),(1.28,.224,.214,-.014),(1.40,.212,.176,.0),(1.49,.190,.140,.008),(1.555,.140,.112,.004),(1.60,.110,.100,-.004)]
def poids(b):
    wT,wS=b.K.wT,b.K.wS
    return lambda v:wS(v) if v.z<1.03 else (wT(v) if v.z<1.53 else {'chest':1})
def build(b):
    wC=poids(b); b.loft('poil',[ring((0,y,z),a,c,18,e=2.2,ph=.5) for z,a,c,y in T],wC,caps=(1,1))
    # pattes de peluche, gros pieds
    jambe(b,'poil',[(.93,.108,.124,.004),(.84,.124,.142,.004),(.70,.118,.134,.0),(.54,.108,.122,-.004),(.38,.106,.122,.004),(.24,.112,.130,.006),(.13,.124,.146,.004),(.085,.106,.126,.004)],caps=(1,1))
    P=lambda t,w,z0,z1:b.foot('poil',t,w,z0,z1); b.loft('poil',[P(-.112,.052,.030,.090),P(-.100,.074,.020,.128),P(-.02,.092,.018,.150),P(.08,.100,.018,.142),P(.165,.092,.018,.118),P(.215,.062,.022,.090),P(.232,.026,.034,.066)],FT,'B'); K_=b.K
    b.loft('semelle',[[K_.fb+K_.fd*t*q+K_.fs*x*q+Z*h for t,x in((-.112,-.040),(-.112,.040),(0,.090),(.12,.098),(.205,.066),(.228,0),(.205,-.066),(.12,-.098),(0,-.090))] for h,q in((.0,.98),(.026,1.0))],FT,'B')
    # bras, moufles, poignets de laine
    b.arm('poil',[(-.10,.060,.056),(-.05,.104,.098),(.02,.116,.110),(.12,.110,.104),(.24,.100,.094),(.36,.096,.086),(.455,.090,.078),(.470,.060,.052)],caps=(1,1),n=12); b.hand('ventre',fat=1.34)
    b.arm('laine',[(.432,.062,.054),(.436,.100,.087),(.452,.112,.098),(.470,.112,.098),(.486,.098,.086),(.489,.058,.050)],n=12)
    D=draper(b)
    # le ventre creme, piece rapportee
    b.loft('ventre',[[longe(D,.150*k*sp(math.sin(t),2.2),-.4,1.115+.190*k*sp(math.cos(t),2.2),d) for t in(2*math.pi*i/18 for i in range(18))] for k,d in((1.0,-.006),(1.0,.006),(.90,.010),(.55,.011),(.12,.011))],wC,caps=(0,1)); D=draper(b)
    # chemise et cravate : le col depasse sous la tete, la cravate a pris la tangente
    b.loft('chemise',[ring((0,y,z),a,c,14) for z,a,c,y in((1.545,.120,.106,-.002),(1.560,.134,.122,-.006),(1.596,.124,.116,-.010),(1.604,.090,.090,-.010))],CH,caps=(0,0))
    for s in(-1,1): b.plate('chemise',[(.006*s,-.132,1.592),(.066*s,-.126,1.600),(.090*s,-.150,1.530),(.030*s,-.176,1.522)][::s],.008,(.2*s,-1,.2),CH)
    D=draper(b); q=[(0,-.150,1.578),(.004,-.172,1.545)]; b.tube('cravate',[V(p)+V((0,-.010,0)) for p in q],[(.026,.016),(.018,.014)],CH,n=6,up=Y,e=3)
    P=lisse([V((.004,-.180,1.548)),longe(D,.022,-.4,1.46,.012),longe(D,.052,-.4,1.36,.014),longe(D,.070,-.4,1.25,.016),longe(D,.066,-.4,1.150,.026)],8); ruban_large(b,'cravate',P,[.015,.021,.027,.032,.036,.039,.036,.003],wC)
    # fermeture eclair dans le dos, et sa tirette ; queue en pompon
    P=[longe(D,0,.4,z,.004) for z in np.linspace(1.545,1.02,8)]; ruban(b,'zip_',P,wC,.021,.003); q=longe(D,.0,.4,1.445,.010); b.box('zip_',q,(.017,.007,.022),wC,bev=.1); b.box('zip_',q+V((.012,.010,-.044)),(.010,.004,.032),wC,ax=V((1,0,.3)),ay=Y,az=V((-.3,0,1)).normalized(),bev=.1)
    ponpon(b,'laine',(0,.262,.955),.066,HP)
    # la tete
    crane(b,'poil',TETE,n=22,w=HD); b.loft('fond',[ovale(1.0,-.004),ovale(.86,.0015),ovale(.45,.0035),ovale(.06,.0045)],HD,caps=(0,1)); b.loft('levre',[ovale(q,d) for q,d in((.93,-.006),(.95,.016),(1.08,.026),(1.30,.022),(1.46,.010),(1.52,-.008))],HD,caps=(0,0))
    oeil(b,OEIL,QO,RO,RO*.92,lid=.28,tilt=.30,bas=.70,n=12)
    for s in(-1,1):
        c=sur(.100*s,1.842,.002); n=V((.36*s,-1,.14)); disc(b,'bouton',c,n,[(-.010,.036),(.008,.036),(.017,.027),(.020,.010)],HD,m=14); q=n.normalized(); disc(b,'reflet',c+q*.0185+(X-q*q.x)*-.011+(Z-q*q.z)*.012,n,[(-.004,.0095),(.0035,.0088)],HD,m=8)
        c=sur(.176*s,1.752,.000); disc(b,'joue',c,V((.95*s,-1,-.05)),[(-.010,.036),(.006,.034),(.010,.020)],HD,m=12)
        oreille_peluche(b,(.150*s,.000,1.955),[(.235*s,.000,1.985),(.300*s,-.010,1.915),(.312*s,-.016,1.800)] if s>0 else [(-.205,.000,2.030),(-.285,-.006,2.030),(-.340,-.012,1.950)],.046)
    b.ball('nez',sur(0,1.780,.026),.027,HD,n=10,m=5,sq=(1.2,.75,.80))
    b.tube('poil',[(0,HYM,2.000),(.004,HYM-.004,2.045),(.018,HYM-.012,2.080)],[(.018,.018),(.012,.012),(.011,.011)],HD,n=6); ponpon(b,'laine',(.026,HYM-.016,2.120),.056,HD)
def detail(c):
    m=c.mix; x,z,ax,y=c.x,c.z,c.ax,c.y; p=c.M('poil'); m(p,'74c9a9',.80); n=noise(c.pos*np.array([1,1,.32]),120,4); m(p,'4aa489',.42*st(.48,.72,n)); m(p,'a8e6cc',.42*st(.50,.28,n))
    t=p&(z>1.60)&(ax<.24); m(t&(np.hypot(x+.085,(z-1.925)*1.1)<.036)&(y<0),'3f957c',.0); m(p&(z<.22),'6a6a58',.40*st(.4,.7,c.n1)*st(.24,.04,z))
    for s,(px,pz,r) in enumerate(((.150,.62,.030),(-.150,.50,.036),(-.205,1.235,.030))): pass
    # rayures plus sombres sur les oreilles, les bras, les jambes
    o=p&((ax>.236)&(z>1.62)); m(o,'3f957c',.75*st(.10,.06,np.abs((ax*11+z*3)%1-.5))); o=p&(z<.80)&(z>.16); m(o,'3f957c',.70*st(.12,.07,np.abs((z*8.2)%1-.5))); o=p&(c.tarm>.10)&(ax>.24)&(z<1.6); m(o,'3f957c',.70*st(.12,.07,np.abs((c.tarm*8.2)%1-.5)))
    v=c.M('ventre'); f=v&(ax<.19)&(y<-.12)&(z>.9)&(z<1.32); m(v,'f7ecd0',.65); m(v,'d8c090',.22*st(.5,.8,n)); q=np.hypot(x/.150,(z-1.115)/.190); m(f&(ax<.16)&(np.abs(q-.93)<.012)&((np.arctan2(x,z-1.115)*14%1)<.6),'a8845a',.9); m(v&(np.hypot(x+.07,(z-1.02)*1.3)<.022*(.6+.8*c.n2)),'8a5a2c',.55)
    g=lambda u,w:np.exp(-u*u-w*w); k=c.M('fond'); e=np.hypot(x/.082,(z-BZ)/.040); m(k,'d9a184',st(1.02,.66,e+.10*c.n1)); m(k,'8a5644',.7*st(.6,1.0,e)*(e<1.05)); m(k,'6a4460',.65*g((ax-.036)/.024,(z-BZ+.021)/.008)); m(k,'2a1c18',.95*st(.0040,.0028,np.abs(z-BZ-.0285+.10*np.clip(ax-.020,0,1)))*st(.058,.054,ax)*st(.016,.019,ax)); m(k,'a86a54',.6*g((ax-.007)/.003,(z-BZ+.018)/.014)); m(k,'c4705c',.45*g(x/.012,(z-BZ+.028)/.007)); c.glow[k]=.45
    regard(c,OEIL,QO,RO,iris='4a3020',ri=.52,rp=.26,dy=-.10); l=c.M('paup'); m(l,'b07868',.6*st(.5,.8,c.n2)); c.glow[l]=.35
    l=c.M('levre'); m(l,'f7ecd0',.7); m(l,'d8c090',.35*st(.5,.8,n)); s=c.M('laine'); m(s,'ffc93c',.6); m(s,'d08a14',.65*st(.46,.74,noise(c.pos,95,6))); m(s,'fff0a0',.5*st(.5,.25,noise(c.pos,95,6))); b=c.M('bouton'); m(b,'5a4a66',.6*st(.4,.9,c.nz))
    w=c.M('cravate'); a=(x*.55+z)*30; m(w,'9cc4e8',.9*(np.abs(a%1-.5)<.07)); m(w,'16284a',.6*(np.abs((a+.22)%1-.5)<.10)); h=c.M('chemise'); m(h,'c8c4b4',.5*st(.5,.8,c.n1))
    ecrit(c,f&(y<0),x,z-1.062,'ぽんぽん',.062,'d8344a',gras='rond'); [ecrit(c,f&(y<0),x+o,z-1.062,'ぽんぽん',.062,'d8344a',gras='rond') for o in(-.0016,.0016)]; ecrit(c,f&(y<0),x,z-.995,'商店街',.036,'2f7a66')
    e=c.M('zip_'); m(e,'4a4e58',.85*(np.abs((z*70)%1-.5)<.22)*(ax<.010)); m(e&(ax>.0125),'2f7a66',.9*(np.abs(c.nx)<.6)); m(c.M('semelle'),'a88a58',.5*st(.5,.8,c.n1)); c.glow[p]=.16
