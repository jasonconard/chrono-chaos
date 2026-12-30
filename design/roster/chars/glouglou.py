"""Le kappa : un vieux maitre des rivieres, tres poli. Sa force tient dans l'eau de sa coupelle : la forme « Vide » la fait disparaitre."""
from nuit import *
YOKAI='glouglou'
META=dict(name='Maître Glouglou',era='Époque d’Edo',role='Sage des rivières, à cheval sur la politesse',weapon='revolver',color='3f9a5c')
K=Skel(shx=.200,hip=.098,knee=.158,ank=.186,hand=1.12,scale=.93)
STANCE=dict(hz=-.090,slean=12,hlean=4,look=(0,-6,0),fL=(.29,-.10,0,14,0),fR=(.29,.10,0,20,0))
MATS=dict(peau=('5fae5e','skin'),ventre=('e6dc9a','plain'),carap=('6a5a34','plain'),rebord=('c8a858','plain'),bec=('c9a044','plain'),becbas=('a8803a','plain'),oeil=('fbf6e0','plain'),paup=('4c9450','skin'),coupe=('e9e2cc','plain'),eau=('4fc8ec','glow'),crin=('2c2a30','hair'),barbe=('f0eee6','hair'),short=('2f4478','cloth'),corde=('d9c08a','cloth'),concombre=('3f8f34','plain'),gourde=('c47a34','wood'),lien=('b8302a','cloth'),griffe=('e8dcae','plain'))
UVK=dict(oeil=2.4,carap=1.35,bec=1.2,becbas=.7,coupe=.9,eau=.8,rebord=.6,corde=.6,griffe=.4,concombre=.9,lien=.5,barbe=.8,crin=.7)
T=[(.90,.12,.110,-.004),(.955,.190,.160,-.016),(1.03,.226,.208,-.040),(1.11,.240,.232,-.054),(1.20,.234,.222,-.048),(1.31,.214,.182,-.026),(1.41,.200,.138,.002),(1.485,.174,.112,.014),(1.535,.100,.088,.006),(1.56,.074,.074,.0)]
C_=(.062,-.108,1.792); Q_=(.26,-1,.05); R_=.0425; HC=1.872; EAU=[]; BARBE=[]; LOIN=.7; CZ=1.235
def carapace(b):
    """dome bombe, bord epais qui depasse de face"""
    n=22; g=lambda y,k,e=2.35:[V((.268*k*sp(math.sin(t),e)*(1-.10*math.cos(t)),y+.030*math.cos(t)*k,CZ+.322*k*sp(math.cos(t),e))) for t in(2*math.pi*i/n for i in range(n))]
    b.loft('carap',[g(.096,.96),g(.150,.955),g(.205,.86),g(.250,.66),g(.278,.40),g(.288,.10)],CH,caps=(0,1)); b.loft('rebord',[g(.080,.80),g(.082,1.0),g(.104,1.055),g(.134,1.035),g(.146,.95)],CH,caps=(1,0))
def main_palmee(b):
    b.hand('peau',fingers=((.013,1.05),(-.031,1.0)),fat=1.14); h=b.h
    for u,m in((.013,1.05),(-.031,1.0)): b.spikes('griffe',[(h(.098,u,.066),h(.070,u,.080),.0085)],HN,'B')
def build(b):
    wT,wS=b.K.wT,b.K.wS
    b.torso(T,[(9,'peau')],n=20); D=draper(b)
    # plastron en ecailles, du cou au bas-ventre
    arcs(b,'ventre',[(z,a+.010,c+.010,y,-g,g) for z,a,c,y,g in((1.500,.166,.108,.013,34),(1.41,.200,.138,.002,46),(1.31,.214,.182,-.026,52),(1.20,.234,.222,-.048,56),(1.11,.240,.232,-.054,56),(1.045,.230,.214,-.042,54))],0,0,n=11,th=.012)
    carapace(b)
    # short de toile, corde nouee, concombre a la ceinture, gourde
    culotte(b,'short',[(1.040,.232,.214,-.040),(.985,.222,.188,-.024),(.935,.208,.160,-.008),(.885,.206,.146,.0)],((.054,.842),(.0,.838),(-.048,.842)),[(.830,.110,.128,.002),(.74,.112,.128,.001),(.65,.114,.128,-.001),(.600,.118,.130,-.002),(.604,.080,.090,-.002)],h=9)
    b.belt('corde',1.040,.234,.218,h=.017,y=-.040,n=24,th=.014)
    for s in(-1,1): b.tube('corde',[(.030+.010*s,-.274,1.036),(.030+.030*s,-.288,.985),(.030+.026*s,-.276,.915)],[(.011,.011),(.012,.012),(.015,.015)],wS,n=6,up=Y)
    b.ball('corde',(.030,-.278,1.040),.024,wT,n=8,m=4)
    b.tube('concombre',lisse([V((-.226,-.176,1.165)),V((-.216,-.200,1.06)),V((-.200,-.186,.955)),V((-.188,-.164,.900))],6),[(.012,.012),(.023,.023),(.025,.025),(.025,.025),(.022,.022),(.009,.009)],HP,n=8,up=X)
    p=V((.252,-.076,.940)); b.loft('gourde',[ring(p+Z*z,r,r,10) for z,r in((-.082,.012),(-.074,.040),(-.040,.056),(-.008,.044),(.014,.022),(.036,.030),(.056,.025),(.066,.010))],HP); b.tube('lien',[p+Z*.012-X*.001,p+Z*.016],[(.026,.026)]*2,HP,n=9); b.tube('lien',[p+V((-.012,-.016,.016)),p+V((-.022,-.020,.062)),p+V((-.028,-.014,.104))],[(.005,.005)]*3,HP,n=5); b.tube('bec',[p+Z*.064,p+Z*.084],[(.011,.011),(.009,.009)],HP,n=7)
    # membres de grenouille musclee
    b.arm('peau',[(-.09,.060,.056),(-.045,.096,.088),(.03,.092,.084),(.11,.078,.072),(.20,.068,.062),(.275,.060,.056),(.34,.068,.058),(.42,.062,.050),(.50,.046,.038),(.535,.042,.034)],caps=(1,0),n=11); main_palmee(b)
    b.leg('peau',[(.66,.092,.100),(.54,.076,.086),(.46,.074,.086),(.36,.082,.096),(.26,.066,.078),(.16,.050,.058),(.085,.050,.056)],n=11,caps=(1,1)); palme(b,'peau',1.08)
    # tete : large, joues basses, bec court
    crane(b,'peau',[(1.520,.074,.074,.074,.004),(1.565,.068,.068,.068,-.006),(1.600,.074,.082,.076,-.016),(1.630,.100,.122,.094,-.024),(1.668,.120,.146,.108,-.028),(1.712,.124,.148,.114,-.028),(1.760,.114,.132,.112,-.026),(1.805,.104,.118,.106,-.024),(1.845,.094,.106,.098,-.022),(1.870,.080,.088,.086,-.020)],20)
    museau(b,'bec',[(-.112,1.708,.098,.034),(-.142,1.706,.090,.032),(-.166,1.697,.070,.028),(-.182,1.680,.042,.024),(-.188,1.660,.014,.014)],12)
    museau(b,'becbas',[(-.108,1.662,.092,.017),(-.140,1.656,.078,.014),(-.160,1.654,.056,.010),(-.170,1.656,.024,.005)],12)
    oeil(b,C_,Q_,R_,lid=.30,tilt=-.10,bas=.60)
    # sourcils, moustache et barbiche de vieux maitre
    b.tube('barbe',[(.022,-.146,1.832),(.058,-.156,1.848),(.100,-.136,1.836),(.140,-.104,1.790),(.152,-.092,1.735)],[(.006,.007),(.012,.012),(.013,.012),(.009,.008),(.001,.001)],HD,'B',n=6,up=Y)
    b.tube('barbe',lisse([V((.042,-.180,1.676)),V((.090,-.166,1.664)),V((.122,-.156,1.620)),V((.130,-.150,1.556)),V((.150,-.152,1.500))],7),[(.006,.006),(.010,.009),(.0105,.009),(.009,.008),(.007,.006),(.005,.004),(.0008,.0008)],HD,'B',n=6,up=Y)
    b.tube('barbe',lisse([V((0,-.136,1.650)),V((0,-.158,1.612)),V((.004,-.176,1.560)),V((-.006,-.190,1.485)),V((.006,-.190,1.430))],7),[(.022,.014),(.031,.017),(.030,.016),(.023,.013),(.016,.010),(.009,.006),(.001,.001)],HD,n=7,up=X)
    BARBE[:]=sorted({i for f,p in zip(b.f,b.p) if p==b.pid('barbe') for i in f})
    for i in BARBE: x,y,z=b.v[i]; b.v[i]=(x,y-LOIN,z)   # peints a l'ecart : sinon leur ombre reste sur le ventre
    # la coupelle, son eau, et la couronne de meches autour
    o=V((0,-.018,HC)); r=lambda k,z,n=18:[o+V((k*math.sin(t),-k*math.cos(t),z)) for t in(2*math.pi*i/n for i in range(n))]
    b.loft('coupe',[r(.070,-.016),r(.104,.000),r(.128,.030),r(.134,.034),r(.132,.039),r(.122,.032),r(.090,.010),r(.02,.004)],HD,caps=(1,1))
    n0=len(b.v); b.loft('eau',[r(.1215,.0315),r(.100,.0400),r(.060,.0465),r(.004,.0490)],HD,caps=(0,1)); EAU[:]=[n0,len(b.v)]
    for i in range(17):
        a=2*math.pi*(i+.5)/17; d=V((math.sin(a),-math.cos(a),0)); c=o+d*.094-Z*.012; L=.092+.024*((i*7)%5)/4; av=math.cos(a); L*=(.42 if av>.45 else 1.25 if av<-.2 else 1); t=d.cross(Z)
        b.tube('crin',[c,c+d*.040-Z*.012,c+d*(.050+.012*(i%2))-Z*L*.62+t*.006,c+d*(.058+.026*(i%2))-Z*L*1.08+t*.012*(1 if i%2 else -1)],[(.018,.008),(.023,.010),(.018,.008),(.002,.002)],HD,n=5,up=t.cross(d))
def fini(o):
    """« Vide » : l'eau est partie, le fond de la coupelle est sec"""
    for i in BARBE: o.data.vertices[i].co.y+=LOIN
    o.shape_key_add(name='Basis'); k=o.shape_key_add(name='Vide')
    for i in range(*EAU): p=o.data.vertices[i].co; k.data[i].co=V((p.x*.05,-.018+(p.y+.018)*.05,HC-.004))
    k.value=0
def detail(c):
    m=c.mix; x,y,z,ax=c.x,c.y,c.z,c.ax; uni(c,MATS,'short'); regard(c,C_,Q_,R_,iris='e0a020',ri=.62,rp=.30,fente=(.36,.13),lueur=.55); g=lambda u,v:np.exp(-u*u-v*v)
    s=c.M('peau'); n=noise(c.pos,30,4); m(s,'3c7f48',.55*st(.55,.72,n)); m(s,'8fcf74',.45*st(.45,.95,c.nz)); m(s,'c8dc90',.40*st(-.2,-.9,c.nz)); m(s,'2f6a40',.5*st(.66,.74,noise(c.pos,85,8))*(y>-.05)); t=s&(z>1.62); m(t,'d8785a',.34*g((ax-.112)/.024,(z-1.728)/.020)); c.glow[s]=.20
    e=c.M('paup'); m(e,'2f6a40',.5*st(.4,.8,n)); b=c.M('bec','becbas'); m(b,'ecd088',.5*st(.3,.95,c.nz)); m(b,'7a5a24',.55*st(.5,.8,noise(c.pos*np.array([1,1,.3]),60,3))); m(b,'6a4a1c',.6*st(1.690,1.655,z)*(y<-.16)); m(b,'5a3010',.9*st(.0060,.0036,np.hypot((y+.158)*.8,ax-.018))*(c.nz>.2)); c.glow[b]=.28
    v=c.M('ventre'); q=((z-1.045)*13)%1; m(v,'a88f4c',.85*st(.10,.03,np.abs(q-.5)*0+np.minimum(q,1-q))); m(v,'a88f4c',.7*st(.0045,.0018,ax)); m(v,'fbf4c8',.4*st(.5,.8,c.n2)); c.glow[v]=.2
    # ecailles de la carapace : un rang au milieu, deux de chaque cote ; et, peint a la main, « je ne suis pas une tortue »
    k=c.M('carap'); h=.104; iz=(z-CZ)/h; col=np.round(x/.128); w=iz+.5*(np.abs(col)%2); d1=np.abs(x/.128-col); d2=np.abs(w-np.round(w)); f=np.maximum(d1,d2*.92+d1*.18); m(k,'8a7a44',.55*st(.42,.10,f)); m(k,'4a7a44',.40*st(.5,.8,noise(c.pos,16,3))); m(k,'2c2414',.92*st(.445,.475,f)); m(k,'c8b878',.30*st(.36,.43,f)*st(.47,.44,f)); d=k&(y>.12)
    for o in((-.004,0),(.004,0),(0,-.004),(0,.004)): ecrit(c,d,-x+o[0],z-CZ+o[1],'亀ではない',.420,'2c2414',vertical=True)
    ecrit(c,d,-x,z-CZ,'亀ではない',.420,'f6eed2',vertical=True); c.glow[d]=.14
    r=c.M('rebord'); m(r,'8a6a2c',.7*(np.abs(((np.arctan2(x,z-CZ)*24/np.pi)%1)-.5)<.07)); m(r,'f0dc98',.4*st(.3,.9,c.nz))
    w=c.M('eau'); rr=np.hypot(x,y+.018); m(w,'d8f8ff',.75*st(.010,.002,np.abs(rr-.066-.004*np.sin(np.arctan2(x,y)*3)))); m(w,'2a94c8',.5*st(.098,.120,rr)); m(w,'ffffff',.9*g((x+.030)/.016,(y+.045)/.010)); c.glow[w]=.85; q=c.M('coupe'); m(q,'3a6aa8',.9*(np.abs(np.hypot(x,y+.018)-.120)<.0050)*(c.nz<.3)); m(q,'c0b490',.4*st(.5,.8,c.n2)); c.glow[q]=.3
    q=c.M('short'); m(q,'e8e4d0',.85*(np.abs(z-.640)<.006)); u=np.arctan2(x-np.sign(x)*.12,-y)*.12; zz=z-.755; m(q&(z<.84)&(z>.665),'e8e4d0',.8*st(.0036,.0018,np.abs(((np.hypot((u%.062)-.031,(zz%.040)))%.0125)-.0062))*((zz%.040)<.036))
    q=c.M('corde'); m(q,'8a6c38',.7*(np.abs((c.ang*22+z*60)%1-.5)<.16)); q=c.M('concombre'); m(q,'a8d868',.6*(np.abs(((np.arctan2(x+.19,y+.16)*5/np.pi)%1)-.5)<.12)); m(q,'d8f0a0',.6*st(.7,.78,noise(c.pos,170,5))); q=c.M('gourde'); m(q,'f0b468',.5*st(.4,.95,c.nz)); ecrit(c,q&(y<-.07),x-.232,z-.905,'水',.050,'3a1c10')
    q=c.M('crin'); m(q,'5a5a68',.5*st(.5,.8,c.n3)); q=c.M('barbe'); m(q,'b8b4b0',.6*st(.5,.8,noise(c.pos*np.array([1,1,.2]),190,5))); c.glow[q]=.35
def mine(o,c,t): o.data.shape_keys.key_blocks['Vide'].value=1 if c=='Salut' and t>.9 else 0
