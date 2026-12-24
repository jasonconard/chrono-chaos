from tetes import *
META=dict(name='Don Gelato',era='Années 30',role='Parrain, à table',weapon='tommy',color='7a1f2a')
K=Skel(shx=.212,hip=.096,knee=.146,ank=.170,hand=1.07,scale=.99)
PUSH=(-.020,-.050,0); LOOSE=lambda v:v.x<-.20 and v.z<.99 and v.y<-.02   # la canne
STANCE=dict(hz=-.040,slean=-1,hroll=2,sroll=-2,hyaw=-4,look=(3,-3,-4),fL=(.26,-.10,0,12,0),fR=(.26,.10,0,18,0))
MATS=dict(skin=('dfa88a','skin'),face=('dfa88a','skin'),cil=('2a1c18','plain'),sourcil=('d6d2ca','hair'),hair=('c4c0b8','hair'),veste=('34303a','cloth'),revers=('211e26','cloth'),gilet=('7a1f2a','cloth'),chemise=('f2ece0','cloth'),pant=('34303a','cloth'),shoe=('1c1816','leather'),sole=('0e0c0c','plain'),serviette=('f6f0e6','cloth'),or_=('e8b444','metal'),canne=('1a1214','wood'),oeillet=('fbf6ee','cloth'),feuille=('3f7a3c','cloth'),feutre=('26232b','cloth'),galon=('8a8694','cloth'),bouton=('151318','plain'))
UVK=dict(face=5.,cil=.4,sourcil=1.5,serviette=1.7,sole=.5,oeillet=1.4,canne=.8,feutre=.9)
F=Tete(rows=[(1.616,.078,.036,.0),(1.622,.095,.055,.02),(1.642,.1025,.0800,.05),(1.670,.1005,.0915,.080),(1.700,.0975,.0930,.094),(1.732,.0935,.0895,.098),(1.760,.0905,.0855,.100),(1.788,.0950,.0845,.102),(1.826,.090,.082,.102),(1.866,.072,.069,.088),(1.896,.036,.034,.050)],
    big=1.05,low=.004,oreilles=1.10,cou=1.45,ox=.0350,oz=1.7440,ow=.0200,oh=.0092,cap=.0056,ob=.0096,tilt=-.0030,ri=.76,iris=('1c100a','4e301c','9a6a3c'),blanc='f2e9de',ombreoeil='b0928a',fard='a0645a',fa=.45,fh=.0140,trait='2a1c18',tl=.60,aile=0,cils=0,pli=1.0,
    bz=1.7725,bo=.0365,bl=.0235,bt=.0036,barc=.0050,binc=-.0010,basym=.0024,bc='cfcac0',bv=.0050,mz=1.6580,mw=.0250,mc=7.0,ms=.0030,lu=.0030,ll=.0062,lq=.2,lip='b0605a',reflet='dc9a90',ra=.35,trl='54241e',tm=.0009,
    nw=2.35,nd=.0205,nz=1.7040,nl=.0350,nb=.0045,narine=.8,creux=.0095,joue=.0105,jz=1.704,arc=.0045,lv=.0018,mt=.0085,
    teint='e8b294',ta=.85,rose='dc5a4c',ra_=.48,ombre='955444',clair='ffe2cc',lum=.40,cerne=.55,sillon=.62,rides=.95)
T=[(.88,.12,.11,-.004),(.92,.190,.178,-.018),(1.00,.236,.240,-.042),(1.09,.250,.266,-.056),(1.18,.243,.256,-.052),(1.28,.225,.214,-.032),(1.37,.208,.164,-.006),(1.44,.204,.142,.008),(1.495,.180,.118,.016),(1.540,.112,.094,.010),(1.568,.082,.082,-.002)]
def build(b):
    wT,wS=b.K.wT,b.K.wS; wC=lambda v:wS(v) if v.z<1.03 else wT(v)
    b.torso(T,[(.93,'pant'),(1.38,'gilet'),(9,'chemise')],n=20)
    jambe(b,'pant',[(.95,.100,.130,-.004),(.87,.116,.138,-.002),(.76,.110,.128,.0),(.62,.098,.112,-.002),(.53,.090,.104,-.006),(.46,.085,.098,.0),(.36,.085,.102,.006),(.24,.080,.095,.005),(.125,.078,.093,.003),(.085,.082,.100,.004),(.089,.058,.070,.003)],n=12); soulier(b,'shoe','sole',k=1.12,L=1.14,top=.104,p=.012,talon=.016)
    J=[(.800,.272,.256,-.012,14),(.90,.272,.270,-.030,11),(1.00,.270,.276,-.046,9),(1.10,.268,.286,-.057,9),(1.19,.262,.274,-.052,11),(1.29,.250,.232,-.030,16),(1.38,.238,.180,-.004,22),(1.45,.232,.154,.010,29),(1.505,.198,.128,.018,38),(1.550,.126,.106,.012,52)]
    b.shell('veste',J,w=wC,n=23,dz=lambda k,j,n:.012*(j in(0,n-1)) if k==0 else 0); D=draper(b)
    for x in(-1,1): revers(b,'revers',J,[(1.110,.010),(1.20,.052),(1.30,.082),(1.385,.100),(1.415,.104),(1.422,.058),(1.445,.074),(1.500,.052),(1.535,.032)],wT,x,.007)
    for z in(1.215,1.150,1.085,1.020): b.ball('bouton',(0,float(np.interp(z,[q[0] for q in T],[q[3]-q[2] for q in T]))-.002,z),.0105,wT,n=7,m=3,sq=(1,.6,1))
    g=lambda x,z:(lambda a,c,y:V((x,y-c*max(0,1-(abs(x)/a)**2.4)**(1/2.4)-.006,z)))(*(float(np.interp(z,[q[0] for q in T],[q[k] for q in T])) for k in(1,2,3)))
    b.tube('or_',lisse([g(-.040,1.100),g(-.026,1.066),g(0,1.080),g(.026,1.066),g(.040,1.100)],9),.0038,wT,n=5,up=Y)
    for s in(-1,1): p=D((.150*s,-.25,.955),.004); n=V((.62*s,-1,.0)).normalized(); b.box('revers',p,(.052,.007,.015),wC,ax=n.cross(Z).normalized(),ay=n,az=Z,bev=.2)
    p=D((-.052,-.35,1.075),.004); b.ball('bouton',p,.0125,wT,n=7,m=3,sq=(1,.6,1))
    b.arm('veste',[(-.08,.058,.054),(-.045,.104,.098),(.02,.116,.110),(.10,.106,.100),(.20,.096,.090),(.275,.091,.085),(.36,.088,.079),(.462,.078,.068),(.457,.056,.048)],caps=(1,0),n=12); b.arm('chemise',[(.44,.052,.045),(.45,.062,.054),(.490,.060,.050),(.488,.044,.034)]); b.hand('skin',fat=1.16); b.loft('or_',chain([b.h(.112,.018,.008),b.h(.128,.018,.012)],[(.0215,.0215)]*2,8,U),HN,'R')
    # serviette a carreaux nouee sur la nuque
    from mathutils.bvhtree import BVHTree
    t_=BVHTree.FromPolygons([V(v) for v in b.v],b.f); R=[]
    def dv(x,z):   # le plus en avant autour du point : le tissu ne traverse ni revers ni chemise
        q=[h.y for h in (t_.ray_cast(V((x+i*.012,-1,z+k*.012)),Y)[0] for i in(-1.5,-.7,0,.7,1.5) for k in(-1.5,-.7,0,.7,1.5)) if h and h.y<.02]; return min(q) if q else 0
    for z,l in((1.568,.070),(1.545,.086),(1.520,.104),(1.490,.122),(1.455,.136),(1.415,.138),(1.370,.124),(1.325,.104),(1.280,.082),(1.235,.058),(1.195,.034),(1.160,.006)):
        r=[V((l*k,dv(l*k,z)-.011-.004*math.sin(k*8)**2,z)) for k in(-1,-.75,-.5,-.25,0,.25,.5,.75,1)]; R.append(r+[q+Y*.007 for q in r[::-1]])
    b.loft('serviette',R,wT); hn={'chest':.65,'neck':.35}
    b.loft('serviette',[ring((0,.000,z),r,r*1.02,16) for z,r in((1.540,.080),(1.538,.099),(1.560,.101),(1.584,.093),(1.586,.078))],hn,caps=(0,0)); b.ball('serviette',(0,.108,1.566),.022,hn,n=8,m=4,sq=(1.1,.8,.9))
    for s in(-1,1): b.loft('serviette',[[V((.010*s,.108,1.566))+V((s*a*.80,.18*a,a*.62))+V((-.62*s,0,.80))*q*l+Y*t for q,t in((-1,-.004),(-1,.004),(1,.004),(1,-.004))] for a,l in((.0,.008),(.045,.030),(.085,.036),(.120,.006))],hn)
    # oeillet a la boutonniere
    c=D((.176,-.22,1.385),.024); n=V((.45,-1,.15)).normalized(); u=n.cross(Z).normalized(); v=u.cross(n)
    b.loft('oeillet',[[c+n*o+(u*math.cos(t)+v*math.sin(t))*r*(1+(.16 if j%2 else -.10)) for j,t in enumerate(2*math.pi*i/14 for i in range(14))] for o,r in((-.010,.010),(.002,.033),(.006,.028),(.013,.030),(.016,.016),(.021,.014),(.022,.003))],CH); b.plate('feuille',[c-n*.006+u*.012-v*.018,c-n*.006-u*.012-v*.018,c-n*.004-v*.060],.005,n,CH)
    # canne accrochee a la poche
    h=wS(V((-.16,-.10,.92))); c=V((-.284,-.120,.985)); d=V((-.10,.03,-1)).normalized(); b.tube('or_',lisse([c+V((.030,-.018,-.045)),c+V((.028,-.016,.0)),c+V((.012,-.008,.032)),c+V((-.012,.004,.030)),c+V((-.026,.012,-.005)),c+V((-.026,.012,-.05))],12),[(.0125,.0125)]*12,h,n=7,up=X); q=c+V((-.026,.012,-.05))
    b.tube('canne',[q,q+d*.70],[(.0105,.0105),(.0085,.0085)],h,n=7,up=X); b.tube('or_',[q-d*.002,q+d*.028],[(.0135,.0135)]*2,h,n=7,up=X); b.tube('or_',[q+d*.68,q+d*.735],[(.0110,.0110),(.0090,.0090)],h,n=7,up=X)
    # tete : double menton, tempes grises, moustache cirée, feutre borde
    F.visage(b); b.ball('skin',(0,-.066,1.618),.064,HD,n=12,m=6,sq=(1.02,.82,.58)); couronne(b,F,'hair',[(1.835,.004,70),(1.800,.0060,70),(1.770,.0070,70),(1.742,.0066,76),(1.728,.0060,98),(1.700,.0060,106),(1.676,.0050,116),(1.670,-.004,118)],n=19)
    bacchante(b,F,'sourcil',((.0015,1.6850,.004),(.012,1.6830,.0045),(.026,1.6775,.004),(.040,1.6745,.004),(.0495,1.6810,.005),(.0530,1.6900,.006)),[(.0046,.0042),(.0056,.0050),(.0046,.0042),(.0034,.0032),(.0022,.0022),(.0006,.0006)])
    i0=len(b.v); b.hat('feutre',[(.094,.114,.004,0),(.128,.150,.000,.5),(.142,.166,.004,1),(.147,.171,.013,1),(.140,.164,.015,1),(.126,.148,.009,.5),(.098,.118,.018,0)],[(.0995,.1195,.010),(.0985,.1175,.072,.08),(.092,.110,.112,.22),(.075,.095,.130,.34),(.050,.072,.104,.32)],('galon',.012,.038,.1035,.1235),z0=1.818,curl=lambda t:.020*abs(math.sin(t))**2)
    R_=Rx(-5)@Ry(-3); p0=V((0,HY,1.83))
    for i in range(i0,len(b.v)): b.v[i]=tuple(R_@(V(b.v[i])-p0)+p0)
    F.grandir(b)
def detail(c):
    X_,Z_,A_,fv=F.portrait(c); m=c.mix; x,z,ax,y=c.x,c.z,c.ax,c.y
    uni(c,MATS,'veste','pant','revers','gilet','chemise','feutre'); s=c.M('veste','pant'); aa=(ax>.245)&(z>1.0)|(c.tarm>.05)&(z>1.05)&(ax>.24); a=np.arctan2(x,-y)*57.3/9; lg=np.arctan2(ax-.14,-y)*57.3/18; ar=np.arctan2((ax-.212)*s2+(z-1.445)*s2,.012-y)*57.3/22; u=np.where(aa,ar,np.where(c.M('pant'),lg,a)); c.stripes(s,u,.085,'cfc8c0',.85)
    n=c.M('serviette'); k1=((x*20)%1<.5); k2=((z*20+.3)%1<.5); m(n&(k1^k2),'e2565a',.95); m(n&k1&k2,'b81e2c',.97)
    for x0,z0,r,h,h2 in((.040,1.325,.022,'b4d89a','8fbe72'),(-.060,1.425,.018,'5c3826','40261a'),(-.014,1.245,.014,'f6a8b8','e88098')): q=np.hypot(x-x0,(z-z0)*.9)-r*(.75+.5*c.n2); m(n&(y<0),h,st(.0015,-.0015,q)); m(n&(y<0),h2,.8*st(.003,.0008,np.abs(q)))
    c.glow[n]=.95; g=c.M('gilet'); m(g,'a83a44',.35*(np.abs(((x+z)*26)%1-.5)<.10)); m(g,'a83a44',.35*(np.abs(((x-z)*26)%1-.5)<.10)); m(g&(ax<.0016),'3a0c12',.8)
    o=c.M('oeillet'); m(o,'d8ccd0',.6*st(.5,.75,noise(c.pos,90,3))); m(o,'e87a8c',.7*st(.62,.74,noise(c.pos,70,5))); c.glow[o]=.4
    f=c.M('feutre'); m(f,'4c4856',.45*st(.4,.95,c.nz)); b=c.M('shoe'); q=np.stack([ax,y,z],1)-np.array(tuple(K.fb)); al=q@np.array(tuple(K.fd)); m(b&(al>.018)&(al<.118),'efe6d4',.95); m(b&((np.abs(al-.018)<.003)|(np.abs(al-.118)<.003)),'0c0a0a',.8)
