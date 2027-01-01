from vigiles import *
import vigiles as G
META=dict(name='Chef Ronflemard',era='Aujourd’hui',role='Chef de la sécurité, ne dort que d’un œil',weapon='sawed',color='2f8f9a')
K=Skel(shx=.200,hip=.092,knee=.132,ank=.152,hand=1.08,scale=1.04)
STANCE=dict(hz=-.040,slean=-3,hroll=0,sroll=0,hyaw=4,look=(-3,-1,0),fL=(.24,-.10,0,12,0),fR=(.24,.10,0,20,0))
MATS=dict(G.MATS,skin=('d8a580','skin'),face=('d8a580','skin'),hair=('5a5658','hair'),sourcil=('4a4648','hair'),gilet=('1d2440','cloth'),pant=('1d2440','cloth'),poche=('e0b04a','cloth'),toile=('1d2440','cloth'),tour=('b3302a','cloth'),cravate=('a82c28','cloth'),bande_=('b3302a','plain'),coussin=('7f9fd0','cloth'),cordon=('f4efe0','cloth'),moustache=('5a5658','hair')); UVK=dict(G.UVK,coussin=1.3,cordon=.6)
F=Tete(rows=[(1.616,.082,.036,.0),(1.622,.099,.053,.02),(1.643,.1060,.0730,.05),(1.672,.1040,.0850,.078),(1.702,.0995,.0880,.092),(1.732,.0945,.0865,.097),(1.760,.0905,.0850,.100),(1.788,.0965,.0860,.102),(1.826,.092,.083,.102),(1.866,.074,.070,.088),(1.896,.036,.034,.050)],
    big=1.06,low=.006,oreilles=1.16,cou=1.45,ox=.0350,oz=1.7400,ow=.0214,oh=.0098,cap=.0052,ob=.0094,tilt=.0006,ri=.78,iris=('120c0a','32221a','6e4e38'),blanc='f0e6da',ombreoeil='a48478',fard='8a5646',fa=.62,fh=.0140,trait='17110f',tl=.75,aile=0,cils=0,pli=1.0,
    bz=1.7720,bo=.0370,bl=.0240,bt=.0044,barc=.0018,binc=.0060,basym=.0050,bc='4a4648',bv=.0052,mz=1.6520,mw=.0220,mc=-6.0,ms=.0,lu=.0026,ll=.0056,lq=.15,lip='a25e4e',reflet='cc8a76',ra=.25,trl='3e1a14',tm=.0012,
    nw=2.10,nd=.0185,nz=1.7030,nl=.0330,nb=.0026,narine=.8,creux=.0118,joue=.0090,jz=1.704,arc=.0060,lv=.0022,mt=.0120,
    teint='dcab86',ta=.86,rose='d8523e',ra_=.42,ombre='86482f',clair='ffdcc0',lum=.40,barbe=('5a504c',.32),cerne=.7,sillon=.6,rides=.75)
T=[(.93,.182,.158,-.012),(1.03,.186,.170,-.022),(1.11,.188,.176,-.028),(1.20,.190,.168,-.024),(1.31,.194,.152,-.012),(1.41,.198,.138,.004),(1.480,.184,.116,.014),(1.532,.110,.090,.010),(1.560,.074,.074,.0)]
J=[(.870,.228,.190,-.008,3),(.96,.214,.186,-.014,2),(1.045,.204,.184,-.022,1),(1.11,.204,.190,-.028,1),(1.20,.206,.182,-.024,2),(1.31,.210,.167,-.012,6),(1.41,.214,.153,.004,14),(1.480,.199,.129,.014,24),(1.530,.130,.104,.012,42)]
def build(b):
    wT,wS=b.K.wT,b.K.wS; wC=lambda v:wS(v) if v.z<1.03 else wT(v)
    b.torso(T[1:],'chemise',n=18); col(b,z=1.526,k=1.10); D=draper(b); cravate(b,D,bas=1.32,larg=1.1,z=1.530)
    pantalon(b,'pant',[(1.034,.186,.166,-.018),(.985,.190,.162,-.012),(.935,.196,.152,-.006),(.885,.202,.144,.0)],((.052,.848),(.0,.845),(-.044,.848)),
        [(.835,.104,.126,.003),(.720,.101,.118,.001),(.60,.095,.108,-.002),(.47,.089,.103,-.002),(.33,.084,.100,.006),(.20,.082,.098,.006),(.108,.084,.102,.004),(.096,.080,.098,.004),(.100,.054,.068,.004)],h=7)
    soulier(b,'shoe','sole',k=1.18,L=1.14,top=.110,p=.022,bout=1.10)
    b.shell('gilet',J,w=wC,n=23); D=draper(b)
    for x in(-1,1): revers(b,'gilet',J,[(1.285,.008),(1.33,.040),(1.395,.062),(1.400,.040),(1.440,.044),(1.515,.026)],wC,x,.005)
    D=draper(b)
    for s in(-1,1):
        for z in(1.245,1.165,1.095): b.ball('laiton',D((.052*s,-.4,z),.003),.0115,wT,n=7,m=3,sq=(1,.6,1))
    b.arm('gilet',[(-.07,.050,.046),(-.035,.092,.086),(.02,.104,.098),(.10,.098,.092),(.20,.086,.080),(.30,.082,.073),(.42,.072,.060),(.470,.070,.057),(.471,.050,.041)],caps=(1,0),n=12); b.arm('laiton',[(.424,.060,.050),(.425,.0745,.0622),(.436,.0740,.0618),(.437,.060,.050)],n=12); b.arm('laiton',[(.446,.058,.048),(.447,.0730,.0605),(.458,.0725,.0600),(.459,.058,.048)],n=12)
    b.arm('gant',[(.455,.044,.036),(.50,.043,.035),(.53,.043,.034)],n=10); b.hand('gant',fat=1.14)
    ceinturon(b,.204,.184,-.022,z=1.045,n=22); D=draper(b); epaulettes(b,D); lampe(b,D,x=.124,z=1.385); talkie(b,D,x=-.126,z=1.300)
    trousseau_porte(b,(.214,-.060,1.000),{'hips':.8,'thigh.L':.2},k=1.0,q=(1,-.35,0))
    # fourragere blanche, de l'epaule droite au revers
    for q,r in((((-.168,-.05,1.49),(-.190,-.3,1.40),(-.150,-.3,1.365),(-.058,-.3,1.385)),.0062),(((-.166,-.05,1.49),(-.176,-.3,1.43),(-.120,-.3,1.395),(-.058,-.3,1.388)),.0055)): P=[longe(D,p.x,p.y,p.z,r*.9) for p in lisse(q,13)]; b.tube('cordon',P,[(r*(1.25 if i%2 else .85),)*2 for i in range(13)],wT,n=6,up=Y)
    b.ball('laiton',longe(D,-.058,-.3,1.386,.008),.0125,wT,n=8,m=4,sq=(1,.7,1))
    # coussin de voyage autour du cou : il surveille un hotel ou l'on dort
    R=[]; n=17
    for j in range(n):
        t=math.radians(38+284*j/(n-1)); r=.040*(.62 if j in(0,n-1) else .96 if j in(1,n-2) else 1); o=V((math.sin(t),-math.cos(t),0)); p=V((0,-.012,1.577))+V((o.x*.106,o.y*.108,.010*-math.cos(t)*-1)); R.append([p+o*r*math.cos(a)+Z*r*.92*math.sin(a) for a in(2*math.pi*i/10 for i in range(10))])
    b.loft('coussin',R,{'chest':.6,'neck':.4})
    F.visage(b); couronne(b,F,'hair',[(1.892,.008,0),(1.864,.0085,0),(1.842,.0085,20),(1.820,.0085,44),(1.800,.0080,58),(1.770,.0075,69),(1.742,.0065,76),(1.722,.0065,85),(1.700,.0060,100),(1.672,.0050,114),(1.660,-.004,116)],n=21)
    b.loft('hair',[[V((a*math.sin(2*math.pi*j/10),HY-c_*math.cos(2*math.pi*j/10),z)) for j in range(10)] for a,c_,z in((.0445,.0430,1.8965),(.030,.029,1.9040),(.002,.003,1.9075))],HD)
    bacchante(b,F,'moustache',[(.0010,1.6790,.006),(.014,1.6775,.0100),(.030,1.6715,.0090),(.043,1.6620,.0070),(.050,1.6520,.0045)],[(.0075,.0075),(.0115,.0095),(.0105,.0085),(.0070,.0060),(.0012,.0012)])
    coiffer(b); F.grandir(b)
def detail(c):
    X_,Z_,A_,fv=F.portrait(c); c.kx=jambieres(K); uni(c,MATS,'chemise','gilet','pant','cravate','poche','toile','tour','coussin','gant'); peindre_uniforme(c,'主任',bandes=(.960,),h=.195,zt=1.300,lat=9,galon='c8382e'); peindre_coiffe(c,X_,Z_,'b3302a'); m=c.mix; x,y,z=c.x,c.y,c.z
    g=c.M('gilet'); d=g&(y>.03)&(c.ax<.17); ecrit(c,d,-x,z-1.155,'警備',.062,BANDE); c.glow[d]=np.maximum(c.glow[d],.3); m(g&(np.abs(x)<.0016)&(y<0)&(z<1.29),'0e1224',.9)
    k=c.M('coussin'); a=np.arctan2(x,-(y+.012)); [ecrit(c,k&(c.nz>.0),(np.abs(a)-t)*.108*np.sign(a),np.hypot(x,y+.012)*-1+.112,'Z',.030,'f4f6f0') for t in(1.25,1.95,2.65)]; m(k,'4a6aa0',.5*st(.0,-.8,c.nz))
    k=c.M('cordon'); m(k,'b8a888',.6*st(.5,.8,np.sin(z*400)*.5+.5)); h=c.M('hair','moustache'); m(h,'9a9698',.6*st(.5,.8,c.n4)); m(h,'2e2c2e',.45*st(.45,.2,c.n3))
