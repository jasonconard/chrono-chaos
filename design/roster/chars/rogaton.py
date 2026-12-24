from manoir import *
META=dict(name='Berthe Rogaton',era='Années 60',role='Cuisinière, tout se mange si l’on mijote assez',weapon='pan',color='d9c8a0')
K=Skel(shx=.206,hip=.094,knee=.140,ank=.164,hand=1.06,scale=.97); MORT='zombie'; ALLURE=dict(penche=6,tete=-14,bras=.4)
def _ws(v):
    t=sst(.985,.76,v.z)*.90; l=sst(-.15,.15,v.x); return {'hips':1-t,'thigh.L':t*l,'thigh.R':t*(1-l)} if v.z<1.03 else K.wT(v)
K.wS=_ws; PUSH=(-.020,-.045,0); HOLD={k:dict(one=True) for k in('musket','steam','kalash','laser','acid')}
STANCE=dict(hz=-.040,slean=-3,hroll=4,sroll=-3,hyaw=5,look=(4,4,8),fL=(.24,-.10,0,12,0),fR=(.24,.10,0,18,0))
MATS=dict(skin=('b7b98f','skin'),face=('b7b98f','skin'),cil=('1e1814','plain'),hair=('9a5634','hair'),bigoudi=('e88ca0','plain'),robe=('6f8fa0','cloth'),fond=('2a3238','cloth'),tablier=('ece4cc','cloth'),col=('ece4cc','cloth'),bas=('c8a184','cloth'),sabot=('8a5a34','wood'),semelle=('4a3020','plain'),acier=('b2b8bc','metal'),saucisse=('b85a48','leather'),ficelle=('d8c8a0','plain'),bois=('8a5a34','wood'))
UVK=dict(face=5.,cil=.4,fond=.3,semelle=.5,saucisse=1.1,bigoudi=.8,ficelle=.4,bois=.7)
F=Tete(rows=[(1.622,.078,.040,.0),(1.628,.094,.058,.02),(1.646,.1010,.0800,.05),(1.674,.0990,.0900,.080),(1.702,.0965,.0910,.094),(1.732,.0930,.0880,.098),(1.760,.0905,.0855,.100),(1.788,.0940,.0845,.102),(1.826,.090,.082,.102),(1.866,.072,.069,.088),(1.896,.036,.034,.050)],
    big=1.05,low=.006,oreilles=1.06,cou=1.35,ox=.0366,oz=1.7440,ow=.0220,oh=.0118,cap=.0088,ob=.0112,tilt=.0014,ri=.80,iris=('9aa58a','c9d0b4','eef0dc'),blanc='f0e8c4',ombreoeil='a89c88',fard='4f7a88',fa=.80,fh=.0165,trait='1e1814',tl=.8,aile=.6,
    bz=1.7815,bl=.0195,bt=.0014,barc=.0060,binc=.0020,basym=-.0034,bc='6a3a24',mz=1.6650,mw=.0230,mc=4.0,ms=.0,lu=.0060,ll=.0080,lq=.4,lip='a8404c',reflet='dc8a8c',ra=.35,trl='3a1418',tm=.0010,
    nw=2.10,nd=.0170,nz=1.7070,nl=.0270,nb=.0010,narine=.7,creux=.0085,joue=.0130,jz=1.704,arc=.0024,lv=.0030,mt=.0070,teint='bfc196',ta=.90,rose='c07a5a',ra_=.45,ombre='767a50',clair='e6e4ba',lum=.42,cerne=.5,sillon=.45,rides=.3)
T=[(.90,.13,.13,-.008),(.96,.200,.186,-.016),(1.05,.214,.214,-.032),(1.14,.208,.212,-.036),(1.23,.204,.196,-.034),(1.31,.212,.196,-.036),(1.38,.212,.178,-.024),(1.44,.204,.140,.0),(1.495,.178,.114,.014),(1.540,.110,.094,.010),(1.568,.080,.080,-.002)]
def build(b):
    wT,wS=b.K.wT,b.K.wS
    b.torso(T,'robe',n=20)
    jambe(b,'bas',[(.62,.082,.094,.0),(.530,.0760,.0880,-.004),(.440,.0760,.0900,.004),(.360,.0740,.0890,.007),(.260,.0640,.0760,.005),(.200,.0660,.0780,.003),(.186,.0600,.0710,.003),(.165,.0660,.0780,.002),(.150,.0590,.0700,.002),(.09,.056,.066,.0)]); b.shoe('sabot','semelle',top=.125,k=1.12,heel=.030,toe=.246,tw=1.10)
    jupe(b,'robe',[(1.055,.212,.212,-.030),(.96,.226,.216,-.018),(.84,.238,.216,-.006),(.70,.246,.220,.0),(.56,.252,.226,.002),(.455,.258,.232,.002)],n=26,k=.050,double='fond')
    n=15; S_=[]
    for i,(z,a,c,y,g) in enumerate(((1.060,.220,.222,-.030,84),(.96,.234,.226,-.019,80),(.84,.246,.226,-.007,74),(.70,.254,.230,-.001,68),(.60,.260,.236,.001,62))):
        o=arc(z,a,c,y,-g,g,n,2.1); q=arc(z,a-.008,c-.008,y,-g,g,n,2.1)
        if i==4:
            for j in range(n): d=.036*((j*3%5)/4-.5); o[j].z+=d; q[j].z+=d
        S_.append(o+q[::-1])
    b.loft('tablier',S_,wS); arcs(b,'tablier',[(1.05,.222,.224,-.032,-54,54),(1.14,.218,.222,-.036,-52,52),(1.23,.214,.206,-.034,-48,48),(1.31,.222,.206,-.036,-44,44),(1.385,.222,.188,-.024,-40,40)],0,0,n=13); b.belt('tablier',1.068,.216,.216,h=.022,y=-.032,n=22,th=.010); D=draper(b)
    for s in(-1,1): ruban(b,'tablier',lisse([D((s*u,y,z),.007) for u,y,z in((.105,-.25,1.37),(.116,-.14,1.45),(.100,.0,1.545),(.084,.10,1.48),(.060,.2,1.34),(.030,.2,1.09))],12),wT,.018,.004); b.tube('tablier',[(.012*s,.182,1.066),(.060*s,.205,1.086),(.078*s,.200,1.050),(.040*s,.198,1.044),(.010*s,.186,1.062)],[(.010,.005),(.020,.006),(.024,.006),(.016,.006),(.008,.005)],wT,n=6,up=Y); b.tube('tablier',[(.012*s,.186,1.060),(.034*s,.206,.97),(.050*s,.222,.86)],[(.010,.004),(.022,.004),(.024,.003)],wS,n=6,up=Y,e=3)
    # manches courtes ballonnees, bras nus, louche a la ceinture
    b.arm('robe',[(-.08,.060,.056),(-.045,.112,.104),(.02,.126,.118),(.09,.116,.108),(.14,.094,.086),(.138,.074,.066)],caps=(1,0),n=12); b.arm('col',[(.124,.080,.072),(.126,.099,.090),(.156,.099,.090),(.158,.074,.066)],n=12); bare(b,'skin',False,.10); b.hand('skin',fat=1.14)
    b.loft('col',[[V((0,.004,1.562))+V((math.sin(t)*r*(1.04 if j%2 else .98),-math.cos(t)*r*.92*(1.04 if j%2 else .98),h)) for j,t in enumerate(2*math.pi*i/20 for i in range(20))] for r,h in((.078,.012),(.092,.016),(.132,-.026),(.130,-.034),(.090,.004))],CH,caps=(0,0))
    louche(b,D((-.175,-.16,1.00),.012),(-.05,.05,1),wT(V((0,0,1.07)))); trousse=D((.150,-.22,1.0),.012)
    b.tube('bois',[trousse+V((0,0,-.05)),trousse+V((.010,-.012,.10)),trousse+V((.014,-.016,.150))],[(.008,.008),(.008,.008),(.007,.007)],wT(V((0,0,1.05))),n=6,up=Y); b.ball('bois',trousse+V((.017,-.018,.176)),.024,wT(V((0,0,1.05))),n=8,m=4,sq=(1,.4,1.4))
    # chapelet de saucisses en collier
    P=[]
    for i in range(10): t=math.radians(-128+256*i/9); u=math.cos(t); z=1.500-.170*max(0,u)**1.3+.020*(u<0)*-u; P.append(D((.24*math.sin(t),-.30*u+.02,z),.024,(0,0,z)))
    saucisses(b,P,{'chest':.9,'neck':.1})
    # tete : joues pleines, bigoudis, passoire
    F.visage(b); b.ball('skin',(0,-.058,1.622),.060,HD,n=12,m=6,sq=(1.05,.84,.55)); couronne(b,F,'hair',[(1.850,.006,30),(1.826,.0085,54),(1.800,.0100,60),(1.770,.0100,66),(1.742,.0100,72),(1.722,.0100,80),(1.704,.0090,104),(1.680,.0060,112),(1.674,-.004,114)],n=21)
    for i,(t,z) in enumerate([(s*a,q) for s in(-1,1) for a,q in((40,1.815),(66,1.790),(88,1.752),(112,1.760),(112,1.716),(142,1.750),(142,1.706))]):
        r=math.radians(t); f,a,c_=F.tour(z); p=V(((a+.012)*sp(math.sin(r),2.25),HY-((f if abs(t)<90 else c_)+.012)*sp(math.cos(r),2.25),z)); q=V((math.cos(r),math.sin(r),0)); b.tube('bigoudi',[p-q*.022,p+q*.022],[(.0145,.0145)]*2,HD,n=8,up=Z); b.tube('hair',[p-q*.014,p+q*.014],[(.0175,.0175)]*2,HD,n=8,up=Z)
    i0=len(b.v); passoire(b); pencher(b,i0,Rx(-5)@Ry(-7),(0,.004,.004)); F.grandir(b)
def detail(c):
    X_,Z_,A_,fv=F.portrait(c); m=c.mix; x,z,ax,y=c.x,c.z,c.ax,c.y
    uni(c,MATS,'robe','fond','tablier','col','bas'); cernes(c,F,X_,Z_,A_,fv,'5c4e4c',.55); yeux(c,F,X_,Z_,A_,fv,r=(.0026,.0042)); gueule(c,F,X_,Z_,A_,fv,w=.0225,h=.0080,travers=.06,trous=(3,),n=6,dents='e8d898',gencive='a8404c')
    couture(c,fv,X_,Z_,[(-.066,1.700),(-.048,1.694),(-.034,1.702),(-.022,1.716)]); moisi(c,c.M('face','skin'),'84885a',.42,26,5); s=c.M('skin'); couture(c,s&(x>0)&(c.tarm>.1),c.tarm,y,[(.30,-.02),(.36,-.05),(.42,-.03)],w=.0018,pas=.014,l=.010); couture(c,s&(x<0)&(c.tarm>.1),c.tarm,y,[(.18,-.06),(.26,-.05)],w=.0018,pas=.014,l=.010)
    r=c.M('robe'); q=np.floor(c.pos*22); m(r&(np.hypot((x*22+.5*(np.floor(z*22)%2))%1-.5,(z*22)%1-.5)<.17),'e8e2cc',.8); t=c.M('tablier')
    for x0,z0,k,h in((.09,.86,.050,'8c3a30'),(-.07,.78,.038,'7a5a28'),(.02,.96,.030,'a8842c'),(-.12,.92,.030,'5c7a34'),(.05,1.24,.034,'8c3a30'),(-.06,1.18,.024,'7a5a28')): m(t&(y<0)&(np.hypot(x-x0,(z-z0)*1.15)<k*(.55+.9*c.n2)),h,.75)
    for x0,z0 in((-.02,.70),(.03,.715),(.075,.695)): m(t&(y<0)&(np.hypot((x-x0)*1.6,z-z0)<.026),'8c3a30',.45)
    moisi(c,t,'b8a878',.4,16,7); crasse(c,'robe','tablier','bas','sabot',z0=.25,z1=.80); couture(c,t&(y<0),x,z,[(-.12,1.32),(-.085,1.27),(-.09,1.20)],w=.0024,pas=.017,l=.012,plaie='a89c80')
    X2,Y2,Z2=c.x/F.big,HY+(c.y-HY)/F.big,1.66+(c.z+F.low-1.66)/F.big; M_=np.array((Rx(-5)@Ry(-7)).inverted()); q=np.stack([X2,Y2-.004-HY,Z2-.004-1.83],1)@M_.T; trous(c,c.M('acier')&(c.z>1.7),q[:,0],q[:,1]+HY,q[:,2]+1.83)
    g=c.M('saucisse'); m(g,'e08a70',.6*st(.35,.95,c.nz)); g=c.M('sabot'); m(g,'d8a868',.4*st(.45,.95,c.nz)); g=c.M('bigoudi'); m(g,'b85a74',.6*(np.abs((c.pos[:,2]*160)%1-.5)<.16)); c.glow[g]=.2
