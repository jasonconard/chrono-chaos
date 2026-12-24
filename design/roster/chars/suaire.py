from manoir import *
META=dict(name='Mademoiselle Suaire',era='Années 60',role='Gouvernante, au service de la maison même après sa mort',weapon='umbrella',color='8a9a86')
K=Skel(shx=.168,hip=.070,knee=.092,ank=.112,hand=.96,scale=1.0)
def _ws(v):
    t=sst(.985,.78,v.z)*.90; l=sst(-.11,.11,v.x); return {'hips':1-t,'thigh.L':t*l,'thigh.R':t*(1-l)} if v.z<1.03 else K.wT(v)
K.wS=_ws; MORT='zombie'; ALLURE=dict(penche=2,tete=16,bras=.2)
LOOSE=lambda v:v.y>.12 and v.z<1.25
STANCE=dict(hz=-.020,slean=-2,hroll=-2,sroll=3,hyaw=-4,look=(6,-4,11),fL=(.13,-.08,0,8,0),fR=(.13,.08,0,12,0))
MATS=dict(skin=('aebb9f','skin'),face=('aebb9f','skin'),cil=('1a1418','plain'),hair=('c9ccc6','hair'),robe=('2b2a35','cloth'),fond=('14131a','cloth'),blanc=('e9e6da','cloth'),coiffe=('efece2','cloth'),bas=('4b4a58','cloth'),shoe=('1b191d','leather'),sole=('0e0d10','plain'),laiton=('d2a344','metal'),camee=('9c4a56','plain'),manche=('5a3a24','wood'),plume=('6a5f86','fur'),lien=('1b191d','leather'))
UVK=dict(face=5.,cil=.4,fond=.3,sole=.5,laiton=.7,camee=1.4,coiffe=1.1,plume=.7,manche=.6)
F=Tete(rows=[(1.624,.070,.016,.0),(1.630,.084,.026,.02),(1.648,.0890,.0375,.05),(1.678,.0885,.0520,.075),(1.704,.0885,.0690,.090),(1.732,.0885,.0785,.096),(1.760,.0885,.0815,.100),(1.788,.0915,.082,.102),(1.826,.088,.081,.102),(1.866,.070,.067,.088),(1.896,.036,.034,.050),(1.908,.018,.017,.026),(1.912,.002,.002,.003)],
    big=1.05,low=.010,oreilles=1.0,cou=.86,ox=.0364,ow=.0226,oh=.0136,cap=.0108,ob=.0138,tilt=-.0008,ri=.80,iris=('9aa58a','c9d0b4','eef0dc'),blanc='eeeccf',ombreoeil='a09a92',fard='54465e',fa=.85,fh=.0165,trait='1c151a',tl=.85,aile=.5,
    bz=1.7825,bl=.0190,bt=.0011,barc=.0062,binc=.0016,basym=.0022,bc='5a5a5c',mz=1.6690,mw=.0185,mc=-3.0,ms=.0030,lu=.0036,ll=.0044,lq=.3,lip='6e4a62',reflet='a88aa0',ra=.25,trl='241520',tm=.0009,
    nw=1.05,nd=.0140,nz=1.7065,nl=.0360,nb=.0040,narine=.6,creux=.0125,joue=.0100,jz=1.722,mt=.0050,teint='b3c0a4',ta=.92,rose='8e9a86',ra_=.30,ombre='6c7768',clair='dde4cc',lum=.42,cerne=.6,sillon=.65,rides=.8)
T=[(.90,.10,.09,.008),(.95,.146,.116,.010),(1.02,.126,.098,.006),(1.10,.104,.082,-.002),(1.19,.110,.085,-.004),(1.29,.132,.104,-.010),(1.355,.142,.114,-.013),(1.41,.146,.110,-.004),(1.48,.142,.088,.010),(1.525,.086,.070,.008),(1.555,.054,.056,-.002)]
def build(b):
    wT,wS=b.K.wT,b.K.wS
    b.torso(T,'robe',n=18); D0=draper(b)
    jambe(b,'bas',[(.60,.058,.066,.0),(.530,.0530,.0620,-.004),(.440,.0490,.0590,.006),(.360,.0480,.0590,.009),(.260,.0400,.0490,.006),(.160,.0350,.0425,.001),(.120,.0350,.0425,.0)]); soulier(b,'shoe','sole',k=.92,L=1.06,top=.104,p=.012,talon=.022)
    jupe(b,'robe',[(1.045,.124,.096,.003),(.96,.158,.130,.007),(.84,.176,.150,.008),(.68,.184,.160,.008),(.52,.194,.170,.008),(.40,.206,.182,.008)],n=24,k=.075,double='fond')
    # tablier a bavette, ourlet mordu, noeud amidonne dans le dos
    n=13; S_=[]
    for i,(z,a,c,y,g) in enumerate(((1.050,.128,.101,.003,74),(.96,.164,.136,.007,66),(.84,.182,.156,.008,60),(.68,.190,.166,.008,56),(.56,.196,.172,.008,52))):
        o=arc(z,a,c,y,-g,g,n,2.0); q=arc(z,a-.007,c-.007,y,-g,g,n,2.0)
        if i==4:
            for j in range(n): d=.045*((j*3%5)/4-.5); o[j].z+=d; q[j].z+=d
        S_.append(o+q[::-1])
    b.loft('blanc',S_,wS); arcs(b,'blanc',[(1.05,.116,.093,.0,-52,52),(1.19,.116,.091,-.004,-46,46),(1.29,.138,.110,-.010,-42,42),(1.375,.150,.120,-.012,-38,38)],0,0,n=11); b.belt('blanc',1.062,.112,.088,h=.022,y=.001,n=20,th=.009)
    for x in(-1,1):
        ruban(b,'blanc',lisse([D0((x*u,y,z),.007) for u,y,z in((.088,-.10,1.36),(.096,-.07,1.44),(.092,.0,1.512),(.080,.08,1.43),(.050,.11,1.28),(.020,.10,1.10))],12),wT,.017,.004); 
    c=V((0,.106,1.062))
    for s in(-1,1): b.loft('blanc',[[c+V((s*x,.012*math.sin(min(1,x/.09)*2.7)+y_,dz+h_)) for y_,h_ in((-t,-h),(-t,h),(t,h),(t,-h))] for x,h,t,dz in((.005,.012,.008,0),(.050,.036,.012,.012),(.092,.034,.010,.002),(.100,.022,.004,-.004))],wT); b.tube('blanc',[c+V((.010*s,.004,-.010)),c+V((.030*s,.030,-.12)),c+V((.052*s,.056,-.27)),c+V((.056*s,.060,-.32))],[(.012,.004),(.024,.004),(.030,.004),(.018,.003)],lambda v:wS(V((v.x,v.y,max(v.z,.80)))),n=6,up=Y,e=3)
    b.ball('blanc',c+V((0,.008,0)),.017,wT,n=8,m=4)
    # manches etroites, poignets, mains
    b.arm('robe',[(-.07,.046,.042),(-.03,.082,.078),(.02,.088,.082),(.09,.070,.064),(.18,.052,.048),(.275,.048,.044),(.36,.047,.042),(.462,.041,.035),(.460,.032,.027)],caps=(1,0),n=11); b.arm('blanc',[(.440,.038,.033),(.442,.050,.043),(.488,.053,.046),(.486,.036,.030)]); b.hand('skin',fat=.88)
    # col montant et camee
    b.loft('blanc',[ring((0,y,z),r,r*1.06,16) for z,r,y in((1.540,.060,.000),(1.545,.066,-.001),(1.598,.0545,-.014),(1.606,.058,-.015),(1.604,.046,-.015))],{'chest':.45,'neck':.55},caps=(0,0)); disc(b,'laiton',(0,-.078,1.548),(0,-1,.25),[(-.004,.0190),(.004,.0190),(.006,.0150)],CH,m=12); disc(b,'camee',(0,-.0815,1.549),(0,-1,.25),[(-.002,.0150),(.004,.0135),(.006,.006)],CH,m=10)
    # trousseau de cles et plumeau
    trousseau(b,(-.112,-.082,1.052),wS(V((-.12,0,.97))),n=(-.65,-1,0),k=1.5); plumeau(b,(.120,.065,.985),(.34,.30,1),wT(V((0,0,1.10))),k=.95)
    # tete : cheveux tires, chignon strict, coiffe
    F.visage(b); couronne(b,F,'hair',[(1.911,.004,0),(1.905,.006,0),(1.890,.0065,0),(1.868,.0070,0),(1.846,.0070,14),(1.826,.0066,30),(1.800,.0064,46),(1.770,.0062,60),(1.740,.0060,70),(1.722,.0056,76),(1.706,.0052,96),(1.692,.0040,106),(1.686,-.005,108)],n=25)
    c=V((0,HY+.122,1.800)); d=V((0,1,.10)).normalized(); u=X; v=d.cross(u); b.loft('hair',[[c+d*o+(u*math.cos(t)+v*math.sin(t))*r*(1+(.05 if j%2 else -.03)) for j,t in enumerate(2*math.pi*i/14 for i in range(14))] for o,r in((-.036,.030),(-.018,.044),(.004,.050),(.022,.042),(.034,.014))],HD)
    for x,k in((.082,1),(-.086,.7)): b.tube('hair',[fc(x,.036,1.790),fc(x*1.14,.040,1.745),fc(x*1.12,.034,1.690*k+1.70*(1-k))],[(.004,.003),(.005,.003),(.0008,.0008)],HD,n=4)
    coiffe(b); F.grandir(b)
def detail(c):
    X_,Z_,A_,fv=F.portrait(c); m=c.mix; x,z,ax,y=c.x,c.z,c.ax,c.y
    uni(c,MATS,'robe','fond','blanc','coiffe','bas'); cernes(c,F,X_,Z_,A_,fv,a=.75); yeux(c,F,X_,Z_,A_,fv,r=(.0026,.0040))
    f=c.M('face'); couture(c,fv,X_,Z_,[(-.062,1.815),(-.050,1.795),(-.030,1.788),(-.012,1.800)]); couture(c,fv,X_,Z_,[(.0190,1.6680),(.036,1.676),(.056,1.690)],pas=.0068,l=.0044)   # la bouche recousue d'un cote
    moisi(c,f|c.M('skin'),'7f927a',.40,30,5); k=c.M('blanc','coiffe'); moisi(c,k,'b9ad86',.40,18,7); c.glow[k]=.16; crasse(c,'robe','blanc','bas','shoe',z0=.30,z1=.80,col='4c4234'); h=c.M('blanc'); m(h&(y<0)&(np.hypot(x-.055,(z-.80)*1.1)<.030*(.6+.8*c.n2)),'6a4038',.7)
    couture(c,h&(y<0),x,z,[(-.10,.90),(-.075,.80),(-.085,.70)],w=.0022,pas=.016,l=.011,plaie='a89c80'); b=c.M('bas'); m(b,'aebb9f',.9*st(.60,.66,noise(c.pos,26,12))); r=c.M('camee'); m(r&(np.hypot(x,(z-1.551)*.8)<.0065),'f0e4d6',.95)
    h=c.M('hair'); th=np.arctan2(X_,-(c.y-HY)); m(h,'7a7f7c',.5*(np.sin(th*46+np.sin(th*9)*2)*.5+.5)**2); m(h&(np.abs(X_+.030)<.011+.004*np.sin(Z_*60)),'4a4a54',.8)
