from tetes import *
META=dict(name='Jack Dalton',era='Années 90',role='Flic en congé, au mauvais étage',weapon='sten',color='c8402c')
K=Skel(shx=.200,hip=.088,knee=.136,ank=.160,hand=1.06,scale=1.0)
STANCE=dict(hz=-.055,slean=7,hyaw=-5,hroll=2,look=(4,3,-3),fL=(.24,-.14,0,10,0),fR=(.24,.12,0,20,0))
MATS=dict(skin=('e6ac8a','skin'),face=('e6ac8a','skin'),torse=('e6ac8a','skin'),cil=('2a1712','plain'),sourcil=('7a431f','hair'),hair=('8a4c24','hair'),pant=('3b4150','cloth'),cuir=('6a3f22','leather'),noir=('1b1a1e','leather'),acier=('9aa2ae','metal'),or_=('e6b040','metal'),bande=('f0eadc','cloth'),sapin=('1f7a3c','cloth'),rouge=('ff3a2a','glow'),jaune=('ffc83a','glow'),bleu=('3aa0ff','glow'))
UVK=dict(face=5.,cil=.4,sourcil=1.5,torse=1.6,rouge=.4,jaune=.4,bleu=.4,noir=.7,skin=1.05)
F=Tete(rows=[(1.618,.076,.028,.0),(1.624,.091,.044,.02),(1.642,.0970,.059,.05),(1.670,.0955,.0705,.075),(1.700,.0935,.0775,.090),(1.732,.0915,.0830,.096),(1.760,.0895,.0840,.100),(1.788,.0940,.0835,.102),(1.826,.090,.082,.102),(1.866,.072,.069,.088),(1.896,.040,.038,.054),(1.9085,.020,.019,.028),(1.912,.002,.002,.003)],
    big=1.04,low=.006,oreilles=1.05,cou=0,ox=.0355,oz=1.7440,ow=.0212,oh=.0112,cap=.0080,ob=.0112,tilt=-.0012,ri=.80,iris=('16302e','2f6a68','78b4ac'),blanc='f4efe8',ombreoeil='b89a8e',fard='a4604c',fa=.38,fh=.012,trait='2a1712',tl=.55,aile=0,cils=0,pli=.7,
    bz=1.7705,bo=.0365,bl=.0215,bt=.0030,barc=.0036,binc=-.0012,basym=.0026,bc='7a431f',bv=.0036,mz=1.6625,mw=.0270,mc=5.0,ms=.0060,lu=.0030,ll=.0058,lq=.2,lip='b8675a',reflet='e0a090',ra=.35,trl='5a2620',tm=.0009,
    nw=2.05,nd=.0170,nz=1.7065,nl=.0330,nb=.0030,narine=.8,creux=.0095,joue=.0070,jz=1.706,arc=.0035,lv=.0018,mt=.0075,
    teint='ecb592',ta=.85,rose='e0705a',ra_=.36,ombre='a05a44',clair='ffe0c8',lum=.40,barbe=('9a6a50',.42),cerne=.42,sillon=.50,rides=.55)
T=[(.86,.085,.060,.004),(.90,.150,.104,.003),(.945,.186,.131,.000),(1.03,.164,.128,-.008),(1.10,.160,.128,-.012),(1.20,.170,.128,-.010),(1.31,.194,.136,-.004),(1.41,.208,.140,.008)]
def build(b):
    wT=b.K.wT
    buste(b,'torse',T,18,bas=(1.03,'pant')); D=draper(b); bare(b,'skin',False); b.hand('skin',fat=1.08)
    jambe(b,'pant',[(.985,.070,.092,.0),(.935,.1000,.120,.002),(.86,.104,.122,.003),(.74,.096,.110,.0),(.62,.084,.097,-.002),(.565,.083,.096,-.005),(.52,.081,.094,-.006),(.47,.077,.090,.0),(.38,.079,.095,.007),(.27,.072,.086,.006),(.17,.066,.077,.003),(.105,.068,.080,.003),(.108,.050,.060,.003)],caps=(1,0),n=13)
    jambe(b,'skin',[(.17,.040,.048,.002),(.12,.039,.046,.002),(.08,.040,.048,.0)]); pied_nu(b,'skin',1.10,1.12)
    b.belt('noir',1.025,.166,.130,h=.019,y=-.008,n=20); b.box('acier',(0,-.150,1.025),(.026,.007,.021),wT)
    disc(b,'or_',(-.098,-.128,1.010),(-.42,-1,.0),[(0,.030),(.006,.030),(.010,.020)],wT,m=7); b.ball('or_',(-.103,-.140,1.010),.012,wT,n=6,m=3)
    # harnais d'epaule et etui
    C=(0,.0,1.38); q=lisse([D(p,.006,(p[0]*.5,0,min(p[2],1.40))) for p in((.010,.14,1.33),(.075,.13,1.42),(.112,.06,1.52),(.118,-.02,1.545),(.126,-.09,1.49),(.150,-.13,1.39),(.186,-.10,1.29),(.200,-.01,1.235),(.180,.09,1.26),(.100,.14,1.30),(.010,.14,1.33))],22)
    ruban(b,'cuir',q,wT,.0145,.0035,'B'); h=V((.212,-.020,1.205)); t=V((.05,-.38,-1)).normalized(); n=V((1,-.12,0)).normalized(); s=t.cross(n)
    b.box('cuir',h+t*.030,(.017,.036,.080),wT,ax=n,ay=s,az=-t,bev=.2,taper=1.1); b.box('noir',h-t*.055-s*.022,(.013,.018,.036),wT,ax=n,ay=s,az=(t*.7-s*.7).normalized(),bev=.2); b.box('acier',h-t*.050+s*.012,(.010,.030,.014),wT,ax=n,ay=s,az=-t,bev=.2)
    # guirlande de Noel : en bandouliere, elle finit accrochee a l'etui
    P=lisse([D(p,.018,(p[0]*.6,0,min(p[2],1.40))) for p in((-.090,.12,1.42),(-.112,.05,1.53),(-.112,-.05,1.535),(-.085,-.14,1.43),(-.030,-.17,1.34),(.045,-.17,1.265),(.120,-.15,1.215))]+[V((.190,-.085,1.170)),V((.232,-.045,1.110)),V((.236,-.030,1.02)),V((.218,-.050,.955))],46); w=lambda v:wT(v) if v.z>1.04 else HP; R=[]
    for i,p in enumerate(P):
        t=(P[min(i+1,45)]-P[max(i-1,0)]).normalized(); u=t.cross(V((.2,.3,.9))).normalized(); v=t.cross(u); r=(.0175 if i%2 else .0095); R.append([p+(u*math.cos(a+.5*(i%2))+v*math.sin(a+.5*(i%2)))*r for a in(2*math.pi*j/6 for j in range(6))])
    b.loft('sapin',R,w)
    for k,i in enumerate(range(5,45,3)): o=V((P[i].x*.7,P[i].y,.0)).normalized(); b.ball(('rouge','jaune','bleu')[k%3],P[i]+o*.016,.0118,w,n=6,m=4,sq=(1,1,1.15))
    # bandages : biceps gauche, main droite, pied gauche
    b.arm('bande',[(.105,.066,.060),(.106,.081,.076),(.165,.077,.071),(.166,.060,.055)],side='L'); b.arm('bande',[(.470,.036,.028),(.471,.048,.039),(.535,.047,.038),(.536,.034,.026)],side='R')
    b.loft('bande',[b.foot('',t*1.12,w_*1.10,-.002,z) for t,w_,z in((.030,.0400,.100),(.031,.0445,.112),(.088,.0490,.080),(.089,.0440,.070))],FT,'L',caps=(0,0))
    # tete
    F.visage(b)
    couronne(b,F,'hair',[(1.822,-.001,84),(1.812,.0065,80),(1.785,.0085,76),(1.760,.0085,86),(1.735,.0080,98),(1.700,.0080,108),(1.668,.0060,118),(1.664,-.004,120)],h=.030)
    meches(b,F,'hair',[[(.088,HY+y),(.050,HY+y-.006),(.0,HY+y-.010),(-.045,HY+y-.004),(-.080,HY+y+.004)] for y in(-.050,-.032,-.014,.004,.022,.040)])   # meches rabattues, tres fieres
    bacchante(b,F,'sourcil',((-.001,1.6860,.004),(.012,1.6855,.005),(.024,1.6790,.004),(.034,1.6690,.002),(.0375,1.6620,.0)),[(.0078,.0070),(.0085,.0075),(.0075,.0065),(.0050,.0045),(.0010,.0010)])
    for x,z,u in((-.049,1.712,(1,0,.35)),): p=F.peau(x,z,.0012); pansement(b,'bande',p,V(u),(p-V((0,HY,z))),.0165,.0062,HD,e=.0018)
    p=F.peau(.030,1.803,.0012); pansement(b,'bande',p,(1,0,-.5),(p-V((0,HY,1.80))),.0165,.0062,HD,e=.0018)
    F.grandir(b)
def detail(c):
    X_,Z_,A_,fv=F.portrait(c); m=c.mix; x,z,ax,y=c.x,c.z,c.ax,c.y
    t=c.M('torse'); dv=y<0; col=np.where(dv,1.385+.115*np.clip(ax/.092,0,1)**2.6,1.462+.05*np.clip(ax/.092,0,1)**2.6); bras=np.where(z>1.36,.160-.30*(z-1.36),.160+1.5*(1.36-z)**1.0); k=np.maximum(z-col,(ax-bras)*.75); k=np.where((z>1.535),9,k)
    ma=st(.0012,-.0012,k); m(t,'e2dacb',ma); m(t,'c4b8a2',ma*.5*(np.sin(c.ang*70)*.5+.5)); m(t,'efe8da',ma*st(-.011,-.007,k)*.8); m(t,'8a5a44',.6*st(.007,.0005,k)*(k>0))
    sal=st(.50,.72,noise(c.pos,9,3)); m(t,'8a7a5e',ma*.62*sal); m(t,'55483c',ma*.6*st(.56,.74,noise(c.pos,17,12))); m(t,'b0a284',ma*.45*np.exp(-((ax)/.05)**2-((z-1.30)/.07)**2)*dv)
    m(t,F.teint,.85*(1-ma)); c.glow[t]=((.12+.26*st(1.42,1.62,z))*(1-ma))[t];  s=c.M('skin')&(z<1.55); m(s,'6a4a3a',.42*st(.60,.78,noise(c.pos,13,7))); m(s&(z<.012),'5a4032',.8)
    uni(c,MATS,'pant'); p=c.M('pant'); m(p,'8c8a80',.45*st(.56,.76,noise(c.pos,10,5))*(z<.75)); q=np.hypot((x+.135)*1.0,(z-.55)*.8)-.030*(.8+.5*c.n2); m(p&dv&(x<0),'c88a6a',st(.001,-.001,q)); m(p&dv&(x<0),'8a90a0',.8*st(.0035,.001,np.abs(q)))
    b=c.M('bande'); m(b,'c8bca4',.6*(np.abs(((c.tarm*62+c.z*20)%1)-.5)<.10)); m(b,'b88a70',.35*st(.6,.8,c.n1)); m(b&(Z_>1.69)&(ax<.09),'d8a878',.85); hh=c.M('sapin'); m(hh,'5ad07a',.65*st(.55,.75,c.n4)); m(hh,'0c4a22',.5*st(.5,.3,c.n2)); c.glow[hh]=.30
