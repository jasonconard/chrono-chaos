from manoir import *
META=dict(name='Monsieur Canapé',era='Années 60',role='Invité de cocktail, jamais reparti',weapon='silenced',color='e8dcc0')
K=Skel(shx=.190,hip=.082,knee=.120,ank=.142,hand=1.0,scale=1.01); MORT='zombie'; ALLURE=dict(penche=-6,tete=20,bras=.9)
LOOSE=lambda v:v.y>.13 and v.z<.95
STANCE=dict(hz=-.032,slean=-4,hroll=-5,sroll=5,hyaw=-6,look=(-6,-6,-14),fL=(.18,-.10,0,6,0),fR=(.17,.10,0,16,0))
MATS=dict(skin=('a8b3b0','skin'),face=('a8b3b0','skin'),cil=('17141a','plain'),sourcil=('231d22','hair'),hair=('231d22','hair'),veste=('e8dfc8','cloth'),revers=('d8c8a4','cloth'),doublure=('8a4a52','cloth'),chemise=('f4f1ea','cloth'),noeud=('9c2236','cloth'),ceinture=('9c2236','cloth'),pant=('24232c','cloth'),shoe=('141317','leather'),sole=('0b0b0d','plain'),bouton=('141317','plain'),olive=('8fa838','plain'),piment=('d8382c','plain'),pique=('d8b070','wood'),ombrelle=('f0607c','cloth'),os=('e8e0c4','plain'))
UVK=dict(face=5.,cil=.4,sourcil=1.4,sole=.5,ombrelle=1.3,olive=1.4,piment=.6,pique=.4,noeud=1.3,doublure=.5,os=1.2)
F=Tete(rows=[(1.616,.076,.022,.0),(1.622,.092,.036,.02),(1.641,.0960,.0500,.05),(1.670,.0930,.0590,.075),(1.700,.0915,.0720,.090),(1.732,.0905,.0800,.096),(1.760,.0890,.0825,.100),(1.788,.0930,.0825,.102),(1.826,.089,.081,.102),(1.866,.071,.068,.088),(1.896,.036,.034,.050)],
    big=1.05,low=.006,oreilles=1.04,cou=1.10,ox=.0360,oz=1.7440,ow=.0224,oh=.0124,cap=.0092,ob=.0118,tilt=-.0020,ri=.82,iris=('9aa58a','c9d0b4','eef0dc'),blanc='eeead0',ombreoeil='a09a9c',fard='4e4460',fa=.85,fh=.0150,trait='17141a',tl=.70,aile=0,cils=0,pli=.9,
    bz=1.7790,bo=.0365,bl=.0215,bt=.0018,barc=.0058,binc=.0014,basym=.0046,bc='231d22',bv=.0026,mz=1.6610,mw=.0250,mc=7.0,ms=.0045,lu=.0032,ll=.0054,lq=.3,lip='6c5868',reflet='a898a8',ra=.3,trl='221822',tm=.0009,
    nw=1.45,nd=.0175,nz=1.7050,nl=.0380,nb=.0060,narine=.7,creux=.0125,joue=.0095,jz=1.716,arc=.0034,lv=.0018,mt=.0080,teint='b0bbb4',ta=.92,rose='8a8a94',ra_=.35,ombre='66706e',clair='dfe6da',lum=.42,barbe=('5a6260',.30),cerne=.75,sillon=.55,rides=.35)
T=[(.90,.12,.10,.003),(.955,.152,.114,.003),(1.05,.142,.110,.0),(1.20,.156,.116,-.004),(1.31,.176,.128,-.004),(1.41,.186,.132,.008),(1.485,.172,.114,.016),(1.535,.098,.086,.010),(1.565,.070,.070,.0)]
def build(b):
    wT,wS=b.K.wT,b.K.wS; wC=lambda v:wS(v) if v.z<1.03 else wT(v)
    b.torso(T,[(1.03,'pant'),(9,'chemise')],n=16)
    jambe(b,'pant',[(.95,.092,.112,.003),(.86,.090,.108,.002),(.62,.078,.092,-.001),(.53,.074,.087,-.006),(.36,.070,.085,.006),(.20,.066,.080,.004),(.105,.068,.084,.003),(.109,.05,.06,.003)],n=12)
    # un soulier verni, et un pied nu : l'autre est reste dans la tombe
    i=len(b.f); soulier(b,'shoe','sole',k=1.02,L=1.12,top=.100,p=.012,talon=.016); garder(b,i,1); i=len(b.f); jambe(b,'skin',[(.20,.036,.043,.002),(.14,.036,.043,.001),(.10,.038,.046,.0)]); pied_nu(b,'skin',1.02,1.0); garder(b,i,-1)
    b.belt('ceinture',1.070,.146,.114,h=.036,y=.000,n=20,th=.008)
    J=[(.800,.214,.186,.008,16),(.90,.202,.172,.006,10),(1.00,.182,.150,.002,6),(1.07,.170,.138,-.002,5),(1.17,.182,.146,-.005,8),(1.29,.202,.156,-.005,16),(1.40,.214,.150,.007,24),(1.49,.188,.126,.016,34),(1.545,.114,.100,.011,48)]
    b.shell('veste',J,w=wC,n=23,dz=dechire(J,.075)); D=draper(b)
    for x in(-1,1): revers(b,'revers',J,[(1.080,.010),(1.17,.040),(1.28,.060),(1.38,.068),(1.45,.062),(1.500,.050),(1.535,.032)],wT,x,.008)
    for z in(1.36,1.27,1.18): b.ball('bouton',(0,float(np.interp(z,[q[0] for q in T],[q[3]-q[2] for q in T]))-.002,z),.0085,wT,n=7,m=3,sq=(1,.6,1))
    p=D((-.120,-.24,1.335),.004); n=V((-.42,-1,.05)).normalized(); b.box('revers',p,(.036,.005,.008),wT,ax=n.cross(Z).normalized(),ay=n,az=Z,bev=.2); b.plate('noeud',[p+n*.004+V((x,0,z)) for x,z in((-.024,.004),(.022,.004),(.026,.034),(.008,.018),(-.006,.040),(-.018,.020),(-.030,.030))],.006,n,wT)
    olive(b,D((.136,-.24,1.36),.018),(.55,-.25,.85),k=1.15); noeud_pap(b,(.006,-.098,1.548),k=1.12,defait=1.0)
    # manche gauche arrachee au coude, l'autre entiere
    b.arm('veste',[(-.08,.050,.046),(-.045,.092,.087),(.02,.102,.097),(.10,.090,.084),(.20,.080,.073),(.275,.077,.070),(.36,.073,.065),(.462,.066,.057),(.460,.048,.040)],side='R',caps=(1,0),n=12)
    n=12; R=[ring(b.K.SH+A*t,a,c,n,U,S,2.0,.5) for t,a,c in((-.08,.050,.046),(-.045,.092,.087),(.02,.102,.097),(.10,.090,.084),(.18,.083,.077),(.235,.086,.080))]; R[-1]=[p+A*(.034*((j*5%7)/6-.4)) for j,p in enumerate(R[-1])]; R.append([b.K.SH+A*(p-b.K.SH).dot(A)*.97+(p-b.K.SH-A*(p-b.K.SH).dot(A))*.84 for p in R[-1]]); b.loft('veste',R,b.K.wA,'L',caps=(1,0))
    b.arm('chemise',[(.18,.060,.055),(.26,.068,.062),(.34,.066,.059),(.43,.058,.050),(.445,.066,.057),(.490,.062,.053),(.488,.044,.036)],side='B'); b.hand('skin',fat=.98)
    b.loft('chemise',[ring((0,.002,z),r,r*1.04,16) for z,r in((1.545,.074),(1.548,.083),(1.600,.0715),(1.602,.062))],{'chest':.5,'neck':.5},caps=(0,0))
    # tete : cheveux gomines, une meche qui tombe, fine moustache, ombrelle plantee dans le crane
    F.visage(b); couronne(b,F,'hair',[(1.908,.004,0),(1.898,.0075,0),(1.886,.0085,0),(1.870,.0085,0),(1.853,.0085,14),(1.838,.0082,40),(1.812,.0076,56),(1.785,.0070,62),(1.768,.0066,66),(1.744,.0060,72),(1.730,.0056,98),(1.700,.0052,106),(1.676,.0046,114),(1.668,-.004,116)],n=23)
    b.tube('hair',[fc(.030,.082,1.874),fc(.012,.103,1.850),fc(-.014,.108,1.822),fc(-.026,.103,1.796)],[(.010,.006),(.010,.005),(.006,.004),(.001,.001)],HD,n=6); bacchante(b,F,'sourcil',((.003,1.6800,.002),(.012,1.6790,.0025),(.022,1.6750,.002),(.030,1.6700,.001)),[(.0014,.0014),(.0020,.0020),(.0018,.0018),(.0005,.0005)])
    ombrelle(b,(-.040,HY-.002,1.880),(-.32,-.22,1),k=1.35); F.grandir(b)
def detail(c):
    X_,Z_,A_,fv=F.portrait(c); m=c.mix; x,z,ax,y=c.x,c.z,c.ax,c.y
    uni(c,MATS,'veste','revers','chemise','noeud','ceinture','pant','ombrelle'); cernes(c,F,X_,Z_,A_,fv,'50465e',.8); yeux(c,F,X_,Z_,A_,fv,r=(.0032,.0032)); gueule(c,F,X_,Z_,A_,fv,w=.0235,h=.0070,travers=-.16,trous=(),n=8,dents='efe6c4')   # sourire mondain, fige
    couture(c,fv,X_,Z_,[(-.060,1.735),(-.048,1.715),(-.044,1.692),(-.052,1.668)]); couture(c,c.M('skin')&(z<1.63)&(z>1.5),x,z,[(-.05,1.600),(.0,1.592),(.05,1.602)]); moisi(c,c.M('face','skin'),'7c8a86',.40,30,5)
    k=c.M('veste','revers'); moisi(c,k,'a89a6a',.45,14,7); crasse(c,'veste','pant',z0=.10,z1=1.15,col='5a4a34',a=.6); m(k&(y<0)&(np.hypot(x+.10,(z-1.16)*.9)<.040*(.55+.9*c.n2)),'9c2f44',.75); m(k&(y<0)&(np.hypot(x+.085,(z-1.075)*.45)<.012),'9c2f44',.7)   # vin renverse
    couture(c,k&(y>0),x,z,[(-.06,1.36),(.0,1.28),(.03,1.18)],w=.0024,pas=.018,l=.012,plaie='b8a878'); h=c.M('chemise'); m(h&(ax<.0016)&(y<0),'b8b4aa',.8); m(h&(y<0)&(np.abs(ax-.030)<.0014),'c4c0b6',.7); moisi(c,h,'c8bd92',.4,20,9)
    o=c.M('ombrelle'); a=np.arctan2(x+.055,-(y-HY)); c.stripes(o,a*8/(2*np.pi),.42,'fbe8b0',.95); c.glow[o]=.35; o=c.M('olive'); m(o,'c8d870',.5*st(.4,.9,c.nz)); q=c.M('hair'); m(q,'5c5662',.55*st(.55,.95,c.nz)*(np.sin(X_*420)*.5+.5)); s=c.M('shoe'); m(s,'6a6874',.6*st(.65,.95,c.nz))
