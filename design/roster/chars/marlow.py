from tetes import *
META=dict(name='Sam Mallone',era='Années 30',role='Détective privé, surtout de sommeil',weapon='revolver',color='b89a62')
K=Skel(shx=.196,hip=.086,knee=.132,ank=.156,hand=1.03,scale=1.01)
LOOSE=lambda v:.28<v.z<1.0 and (v.y>.12 or abs(v.x)>.21)   # pans de l'imper
STANCE=dict(hz=-.040,slean=5,hyaw=5,hroll=-3,sroll=4,look=(-4,4,5),fL=(.20,-.12,0,8,0),fR=(.22,.10,0,18,0))
MATS=dict(skin=('dfae8c','skin'),face=('dfae8c','skin'),cil=('20140f','plain'),sourcil=('3a261a','hair'),hair=('3a261a','hair'),imper=('cbb283','cloth'),revers=('b99e6d','cloth'),ceint=('9c8152','cloth'),chemise=('eee8da','cloth'),cravate=('9c2a2e','cloth'),pant=('54483f','cloth'),shoe=('4a2c1a','leather'),sole=('15110f','plain'),feutre=('5c4636','cloth'),galon=('231a16','cloth'),bouton=('4c3420','plain'),acier=('b0a890','metal'),bande=('f4ecdc','cloth'),beignet=('d9984e','plain'),glace=('f489ae','plain'))
UVK=dict(face=5.,cil=.4,sourcil=1.5,sole=.5,beignet=1.2,glace=2.2,bande=1.8,cravate=1.3)
F=Tete(rows=[(1.612,.080,.024,.0),(1.618,.095,.038,.02),(1.637,.0995,.052,.05),(1.668,.0955,.0635,.075),(1.700,.0930,.0725,.090),(1.732,.0915,.0800,.096),(1.760,.0895,.0820,.100),(1.788,.0945,.0820,.102),(1.826,.090,.081,.102),(1.866,.072,.068,.088),(1.896,.036,.034,.050)],
    big=1.04,low=.006,oreilles=1.03,cou=1.22,ox=.0350,oz=1.7440,ow=.0215,oh=.0100,cap=.0058,ob=.0108,tilt=-.0016,ri=.80,iris=('1e2a34','4c6478','93a9b8'),blanc='f0eae2',ombreoeil='a88e88',fard='8a5a56',fa=.55,fh=.0135,trait='20140f',tl=.70,aile=0,cils=0,pli=.9,
    bz=1.7715,bo=.0365,bl=.0220,bt=.0032,barc=.0030,binc=-.0008,basym=-.0030,bc='3a261a',bv=.0036,mz=1.6560,mw=.0265,mc=4.0,ms=-.0040,lu=.0034,ll=.0056,lq=.25,lip='a8655a',reflet='cf8f80',ra=.30,trl='4a221c',tm=.0009,
    nw=1.80,nd=.0195,nz=1.7030,nl=.0370,nb=.0040,narine=.8,creux=.0110,joue=.0075,jz=1.712,arc=.0040,lv=.0016,mt=.0090,
    teint='e2b08e',ta=.85,rose='c8604e',ra_=.26,ombre='8a5040',clair='fbdcc2',lum=.38,barbe=('4e3a30',.62),cerne=.85,sillon=.34,rides=.45)
def build(b):
    wT,wS=b.K.wT,b.K.wS; wC=lambda v:wS(v) if v.z<1.03 else wT(v)
    b.torso([(.90,.12,.10,.003),(.955,.160,.120,.003),(1.05,.150,.118,.0),(1.20,.166,.124,-.004),(1.31,.186,.136,-.004),(1.41,.194,.138,.008),(1.485,.176,.116,.016),(1.535,.100,.088,.010),(1.565,.072,.072,.0)],[(1.03,'pant'),(9,'chemise')],n=16)
    jambe(b,'pant',[(.80,.090,.106,.002),(.62,.084,.098,-.001),(.53,.079,.092,-.006),(.46,.075,.088,.0),(.36,.076,.092,.006),(.24,.071,.085,.005),(.13,.068,.082,.003),(.085,.071,.088,.004),(.089,.05,.06,.003)],n=12); soulier(b,'shoe','sole',k=1.06,L=1.14,top=.100,p=.012,talon=.014)
    # imper froisse, ceinture nouee
    fr=lambda k,j,n:.007*math.sin(j*2.1+k)*(k<3)
    J=[(.450,.262,.236,.014,7),(.60,.248,.222,.010,5),(.78,.228,.202,.006,3),(.93,.206,.178,.001,2),(1.045,.180,.150,-.002,1.5),(1.075,.180,.150,-.002,1.5),(1.17,.200,.163,-.004,5),(1.29,.217,.166,-.003,13),(1.40,.226,.158,.007,22),(1.49,.196,.131,.016,33),(1.545,.120,.104,.011,48)]
    b.shell('imper',J,w=wC,n=23,dz=fr); D=draper(b)
    b.belt('ceint',1.06,.183,.153,h=.021,y=-.002,n=22,th=.007); b.box('acier',(.030,-.168,1.060),(.022,.006,.026),wT); b.box('ceint',(.030,-.172,1.060),(.012,.005,.015),wT)
    b.tube('ceint',[(.052,-.168,1.060),(.092,-.176,1.030),(.100,-.188,.965),(.108,-.200,.895)],[(.018,.004)]*4,wC,n=4,up=Y,e=5)
    def av(x,z): q=J; a,e,y=(float(np.interp(z,[r[0] for r in q],[r[k] for r in q])) for k in(1,2,3)); return y-e*max(0,1-(x/a)**2.4)**(1/2.4)
    for x in(-1,1):   # grands revers a cran, et col releve
        revers(b,'revers',J,[(1.120,.010),(1.20,.045),(1.30,.078),(1.385,.096),(1.412,.098),(1.418,.052),(1.440,.066),(1.490,.050),(1.528,.030)],wT,x)
    arcs(b,'imper',[(1.520,.108,.096,.012,38,322),(1.560,.104,.096,.006,40,320),(1.605,.120,.112,.004,46,314),(1.628,.134,.126,.006,52,308)],0,0,n=17,w={'chest':.75,'neck':.25},e=2.2,th=.010)
    for z in(1.215,.965,.850):
        for x in((-.062,.062) if z>1.0 else (-.060,)): b.ball('bouton',D((x*(1.1 if z>1 else 1),-.3,z),.003),.0115,wC,n=7,m=3,sq=(1,.6,1))
    b.arm('imper',[(-.08,.050,.046),(-.045,.090,.085),(.02,.100,.095),(.10,.090,.084),(.20,.081,.074),(.275,.079,.072),(.36,.076,.068),(.468,.074,.065),(.466,.052,.044)],caps=(1,0),n=12); cuff(b,'ceint',.425,.0835,.024); b.arm('chemise',[(.45,.048,.040),(.455,.052,.044),(.488,.050,.042),(.487,.040,.031)]); b.hand('skin',fat=1.04)
    for x in(-1,1): ruban(b,'revers',[V((x*q,y,z)) for q,y,z in((.100,.004,1.560),(.150,.008,1.556),(.196,.012,1.540))],CH,.019,.004,dehors=lambda p:V((x*.25,0,1))); b.ball('bouton',(x*.118,.002,1.565),.008,CH,n=6,m=3)
    # chemise ouverte, cravate de travers
    for x in(-1,1): b.plate('chemise',[(.004*x,-.094,1.545),(.050*x,-.082,1.585),(.080*x,-.092,1.530),(.050*x,-.122,1.495)][::x],.007,(.3*x,-1,.4),CH)
    b.box('cravate',(.010,-.118,1.506),(.020,.013,.018),CH,ax=V((.95,0,.3)),az=V((-.3,0,.95))); b.tube('cravate',[(.012,-.122,1.495),(.010,-.150,1.42),(-.014,-.172,1.32),(-.052,-.186,1.21),(-.066,-.186,1.165)],[(.014,.008),(.022,.006),(.028,.006),(.031,.006),(.003,.003)],wT,n=6,up=Y,e=3)
    # beignet glace qui depasse de la poche
    h=wS(V((-.17,-.05,.93))); n=V((-.62,-1,.05)).normalized(); c=D((-.172,-.172,.955),.012,(-.03,.02,.955)); u=n.cross(Z).normalized(); v=u.cross(n).normalized(); m=12
    def tore(pid,R_,r,o,a0,a1,k=7): b.loft(pid,[[c+Z*.030+(u*math.cos(t)+v*math.sin(t))*(R_+r*math.cos(a))+n*(r*math.sin(a)*.95+o) for a in(math.radians(a0+(a1-a0)*j/k) for j in range(k+(a1-a0<350)))] for t in(2*math.pi*i/m for i in range(m+1))],h,caps=(0,0),closed=a1-a0>350)
    tore('beignet',.0385,.0210,0,0,360*7/8); tore('glace',.0385,.0232,.0012,8,172,6)
    b.box('imper',c-Z*.036+n*.010,(.052,.014,.044),h,ax=u,ay=n,az=v,bev=.15); b.box('revers',c-Z*.004+n*.017,(.055,.010,.011),h,ax=u,ay=n,az=v,bev=.2)
    c2=D((.185,-.16,.93),.006,(.03,.02,.93)); n2=V((.62,-1,.05)).normalized(); u2=n2.cross(Z).normalized(); b.box('revers',c2,(.055,.006,.016),wS(V((.17,-.05,.93))),ax=u2,ay=n2,az=Z,bev=.2)
    # tete
    F.visage(b); couronne(b,F,'hair',[(1.835,.004,68),(1.800,.0055,67),(1.770,.0060,66),(1.742,.0058,68),(1.722,.0055,72),(1.716,.0060,100),(1.700,.0060,104),(1.672,.0050,116),(1.668,-.004,118)],n=17)
    bacch=[(-.0215,-.0005),(-.0125,.0055),(-.0050,.0150),(.0050,.0150),(.0125,.0055),(.0215,-.0005)]; ruban(b,'bande',[F.peau(x,1.7225+.10*x,d) for x,d in bacch],HD,.0078,.0016,dehors=lambda p:V((p.x*9,-1,0)))
    i0=len(b.v); b.hat('feutre',[(.092,.112,.004,0),(.140,.158,-.002,.6),(.162,.186,-.004,1),(.164,.188,.004,1),(.140,.158,.008,.6),(.096,.116,.018,0)],[(.0975,.117,.010),(.096,.114,.075,.10),(.089,.107,.118,.26),(.072,.092,.136,.36),(.048,.070,.112,.32)],('galon',.012,.032,.1015,.1215),z0=1.822,curl=lambda t:.045*max(0,-math.cos(t))**1.5-.022*max(0,math.cos(t))**2+.014*abs(math.sin(t)))
    R_=Rx(-9)@Ry(5); p0=V((0,HY,1.83))
    for i in range(i0,len(b.v)): b.v[i]=tuple(R_@(V(b.v[i])-p0)+p0+V((0,.004,.004)))   # chapeau en arriere et de travers
    F.grandir(b)
def detail(c):
    X_,Z_,A_,fv=F.portrait(c); m=c.mix; x,z,ax,y=c.x,c.z,c.ax,c.y
    uni(c,MATS,'imper','revers','ceint','chemise','feutre','pant'); k=c.M('imper'); m(k,'9c855a',.22*st(.56,.47,z)); m(k,'efe0bc',.40*st(.488,.472,z)); c.line(k,z-.475,.0045,'8a7248'); m(k&(np.abs(c.ang)<.035)&(z<1.0),'8a7248',.7)
    m(k&(y<0)&(np.hypot(x-.10,(z-1.255)*1.1)<.017*(.6+.8*c.n2)),'6a4a30',.75)   # tache de cafe
    t=c.M('cravate'); c.stripes(t,(z*1.0+x*1.3)*24,.28,'e0b45a',.95); m(t,'5a1418',.35*st(.5,.8,c.n1))
    g=c.M('glace'); q=c.pos*165; i=np.floor(q).astype(np.int64); h=((i[:,0]*374761393+i[:,1]*668265263+i[:,2]*2147483647)&0xffff)/65535.; r=np.hypot(np.hypot(q[:,0]%1-.5,q[:,1]%1-.5),q[:,2]%1-.5)
    for lo,co in((0,'fff4c0'),(.12,'6ad0ff'),(.24,'fff060'),(.36,'ffffff')): m(g&(h>=lo)&(h<lo+.12)&(r<.48),co)
    c.glow[g]=.45; c.glow[c.M('beignet')]=.25; b=c.M('bande'); m(b&(np.abs(x)<.0065),'e2cfae',.9); m(b,'b89a7a',.6*(np.abs(np.abs(x)-.0072)<.0007)); c.glow[b]=.45
    f=c.M('feutre'); m(f,'86694f',.35*st(.45,.95,c.nz)); p=c.M('pant'); m(p,'3a312b',.5*(np.abs(((c.ang*20)%1)-.5)<.10))
