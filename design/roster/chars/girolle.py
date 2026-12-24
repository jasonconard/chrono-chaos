from manoir import *
META=dict(name='Girolle',era='Années 60',role='A goûté les champignons du labo, et pris racine',weapon='acid',color='e8a03c')
K=Skel(shx=.214,hip=.098,knee=.156,ank=.186,hand=1.14,scale=1.03); MORT='mutant'; ALLURE=dict(penche=22,tete=-10,bras=.7)
PUSH=(-.012,-.035,0)
STANCE=dict(hz=-.070,slean=16,hroll=3,sroll=-3,hyaw=6,look=(5,-4,7),fL=(.29,-.12,0,16,0),fR=(.29,.12,0,26,0))
MATS=dict(skin=('b9c4a8','skin'),face=('b9c4a8','skin'),cil=('1c1a16','plain'),pyjama=('a4d3c0','cloth'),bord=('ecd48c','cloth'),bouton=('f2efe2','plain'),chapeau=('ec8f2a','plain'),lame=('f6dca0','glow'),pied=('f0e4c4','plain'),bleu=('4fd8d0','glow'),spore=('bff8e0','plain'),ongle=('8a8458','plain'))
UVK=dict(face=5.,cil=.4,lame=.4,pied=.5,ongle=.6,chapeau=.9,bouton=.9)
F=Tete(rows=[(1.616,.080,.040,.0),(1.622,.096,.058,.02),(1.642,.1010,.0780,.05),(1.672,.0985,.0860,.078),(1.702,.0955,.0885,.092),(1.732,.0920,.0870,.098),(1.760,.0900,.0855,.100),(1.788,.0930,.0845,.102),(1.826,.089,.082,.102),(1.866,.071,.068,.088),(1.896,.036,.034,.050),(1.908,.018,.017,.026),(1.912,.002,.002,.003)],
    big=1.06,low=.004,oreilles=1.0,cou=1.45,ox=.0400,oz=1.7420,ow=.0214,oh=.0150,cap=.0122,ob=.0142,tilt=-.0036,ri=.8,iris=('9aa58a','c9d0b4','eef0dc'),blanc='f0ecd0',ombreoeil='a4a090',fard='6a5a6a',fa=.60,fh=.0125,trait='1c1a16',tl=.6,aile=0,cils=0,pli=.7,
    bz=1.7850,bo=.0385,bl=.0180,bt=.0004,barc=.0040,binc=-.0050,bc='8e9a7a',bv=0,mz=1.6620,mw=.0240,mc=-5.0,ms=.0,lu=.0040,ll=.0070,lq=.2,lip='8a7a6c',reflet='c4bca4',ra=.3,trl='2c2620',tm=.0009,
    nw=1.90,nd=.0130,nz=1.7090,nl=.0210,nb=-.0010,narine=.6,creux=.0070,joue=.0125,jz=1.700,arc=.0020,lv=.0024,mt=.0070,teint='c0cbb0',ta=.92,rose='c8a07a',ra_=.40,ombre='78866a',clair='e8eed4',lum=.42,cerne=.55,sillon=.25)
T=[(.90,.13,.12,-.004),(.96,.196,.172,-.014),(1.05,.208,.200,-.030),(1.14,.208,.206,-.032),(1.24,.214,.188,-.018),(1.34,.226,.174,.002),(1.42,.228,.164,.016),(1.49,.204,.142,.028),(1.540,.124,.108,.020),(1.568,.090,.092,.004)]
def build(b):
    wT,wS=b.K.wT,b.K.wS; wC=lambda v:wS(v) if v.z<1.03 else wT(v)
    b.torso(T,[(1.02,'pyjama'),(9,'pyjama')],n=20)
    b.loft('pyjama',[ring((0,.050+o,z),a,c,16) for z,a,c,o in((1.18,.02,.02,.070),(1.22,.130,.080,.062),(1.32,.182,.124,.064),(1.42,.184,.130,.066),(1.495,.140,.100,.050),(1.54,.060,.045,.030))],CH)
    n=20; H=[(1.10,.216,.212,-.032),(1.00,.224,.214,-.026),(.90,.234,.214,-.014),(.82,.240,.214,-.008)]
    R=[]
    for i,(z,a,c,y) in enumerate(H): R.append([V((a*sp(math.sin(t),2.3),y-c*sp(math.cos(t),2.3),z+(.05*((j*5%7)/6-.5) if i==3 else 0))) for j,t in enumerate(2*math.pi*k/n for k in range(n))])
    b.loft('pyjama',R+[[V((p.x*.90,p.y*.90,p.z+.02)) for p in R[-1]]],wC,caps=(0,0))
    jambe(b,'pyjama',[(.95,.108,.130,-.004),(.86,.118,.134,-.002),(.74,.114,.128,.0),(.62,.106,.120,-.002),(.53,.102,.116,-.006),(.40,.100,.116,.004)],n=14,caps=(1,0)); K_=b.K
    R=[[p+Y*o for p in ring(K_.legc(z),a,c,14,e=2.1,ph=.5)] for z,a,c,o in((.40,.100,.116,.004),(.30,.098,.114,.005),(.245,.100,.116,.004))]; R[-1]=[p+Z*(.075*((j*5%7)/6-.45)) for j,p in enumerate(R[-1])]; R.append([K_.legc(p.z)+(p-K_.legc(p.z))*.88 for p in R[-1]]); b.loft('pyjama',R,K_.wL,'B',caps=(0,0))
    jambe(b,'skin',[(.42,.070,.082,.006),(.34,.074,.088,.008),(.24,.062,.074,.004),(.14,.052,.061,.002),(.10,.052,.062,.0)]); pied_nu(b,'skin',1.34,1.10); D=draper(b)
    # col rond, gros boutons depareilles
    b.loft('bord',[[V((0,.006,1.556))+V((math.sin(t)*r,-math.cos(t)*r*.98,h-(.014*k_ if abs(math.sin(t/2))>.12 else -.004*k_))) for t in(2*math.pi*i/24 for i in range(24))] for r,h,k_ in((.082,.026,0),(.100,.028,0),(.156,-.012,1),(.153,-.024,1),(.098,.008,0))],CH,caps=(0,0))
    for z in(1.42,1.31,1.20,1.09): b.ball('bouton',D((0,-.4,z),.004),.021,wT,n=9,m=3,sq=(1,.5,1))
    # manches courtes et larges, bras epais, un liseré
    b.arm('pyjama',[(-.09,.062,.058),(-.05,.112,.106),(.02,.126,.118),(.10,.120,.112),(.18,.118,.110)],caps=(1,0),n=13); b.arm('bord',[(.165,.090,.082),(.168,.122,.114),(.196,.123,.115),(.198,.092,.084)],n=13); b.arm('skin',[(.12,.086,.080),(.20,.088,.081),(.265,.082,.075),(.33,.098,.088),(.41,.086,.076),(.48,.064,.055),(.525,.054,.045)],n=12); b.hand('skin',fat=1.26)
    # jardin de champignons : le dos, les epaules, un avant-bras, le crane
    S_=draper(b)
    def pousse(p,c0,r,h,pal='chapeau',w=CH,tilt=.35,n=10): c0=V(c0); p=S_(p,-.012,c0); d=(p-c0).normalized(); champignon(b,p,(d+Z*tilt).normalized(),r,h,pal,'lame','pied',w,n)
    c0=(0,.03,1.34)
    for x,y,z,r,h,q in((.030,.5,1.47,.092,.130,'chapeau'),(-.110,.5,1.42,.070,.100,'chapeau'),(.145,.5,1.38,.062,.085,'chapeau'),(-.030,.5,1.33,.060,.080,'bleu'),(.085,.5,1.29,.044,.062,'chapeau'),(-.130,.5,1.31,.040,.058,'bleu'),(.020,.5,1.23,.036,.050,'chapeau'),(-.075,.5,1.24,.030,.044,'chapeau')): pousse((x*1.15,y,z),(x*1.05,0,z-.02),r,h,q)
    cl={'clavicle.L':.6,'chest':.4}
    for x,y,z,r,h,q in((.205,.02,1.62,.058,.082,'chapeau'),(.262,.05,1.58,.036,.054,'bleu')): pousse((x,y,z),(.16,.02,1.42),r,h,q,cl,.2)
    pousse((-.215,.03,1.62),(-.17,.02,1.42),.046,.066,'chapeau',{'clavicle.R':.6,'chest':.4},.2); fa={'forearm.L':1}; e=b.at(.35,.03,-.05); champignon(b,e,-S+U*.3,.034,.050,'bleu','lame','pied',fa,8); champignon(b,b.at(.40,.05,-.030),-S+U*.7,.022,.036,'chapeau','lame','pied',fa,7)
    F.visage(b); T_=draper_tete(b)
    for x,y,r,h,q in((-.030,-.034,.056,.090,'chapeau'),(.036,-.020,.038,.062,'bleu'),(.006,.040,.044,.070,'chapeau'),(-.062,.020,.028,.046,'bleu'),(.066,.030,.030,.044,'chapeau'),(-.020,-.090,.018,.034,'chapeau')): p=T_(x,y+HY+.03,-.006); champignon(b,p,((p-V((0,HY,1.76))).normalized()*.7+Z*.6),r,h,q,'lame','pied',HD,10 if r>.03 else 7)
    F.grandir(b)
def detail(c):
    X_,Z_,A_,fv=F.portrait(c); m=c.mix; x,z,ax,y=c.x,c.z,c.ax,c.y
    uni(c,MATS,'pyjama','bord'); g=c.M('pyjama'); a=np.arctan2(x,-(y+.01)); lg=np.arctan2(ax-.15,-y); ar=np.arctan2((ax-K.SH.x)*s2+(z-1.445)*s2,.012-y); bras=(c.tarm>.02)&(z>1.05)&(ax>.235); u=np.where(bras,ar*6/6.2832,np.where(z<.80,lg*6/6.2832,a*10/6.2832)); nuages(c,g,u,np.where(bras,c.tarm/.125+.3,z/.125),'f7f1de','f0d98a',1.05); q=c.M('bouton'); [m(q&(np.abs(z-h)<.04),k_,1.) for h,k_ in((1.42,'d8574a'),(1.31,'4a86b8'),(1.20,'e9b43c'),(1.09,'8a5fa0'))]; moisi(c,g,'8a9a5a',.45,14,7); crasse(c,'pyjama','skin',z0=.05,z1=.70,a=.6); moisi(c,g&(y>.02)&(z>1.15),'6a8a4a',.55,20,11,(.42,.62))
    cernes(c,F,X_,Z_,A_,fv,'6a5a66',.6); yeux(c,F,X_,Z_,A_,fv,r=(.0048,.0034)); m(fv,'f4efda',.9*(np.abs(X_+.006)<.0062)*(np.abs(Z_-F.mz-.006)<.0062)); m(fv,'f4efda',.9*(np.abs(X_-.0068)<.0058)*(np.abs(Z_-F.mz-.0055)<.0055)); m(fv,'2c2620',.8*(np.abs(X_-.0002)<.0006)*(np.abs(Z_-F.mz-.006)<.006))   # deux dents de lapin
    couture(c,fv,X_,Z_,[(-.044,1.822),(-.020,1.806),(.012,1.812),(.040,1.800)],pas=.0085,l=.0058); couture(c,fv,X_,Z_,[(.030,1.672),(.048,1.682),(.066,1.678)]); k=c.M('face','skin'); moisi(c,k,'8a9c6c',.45,26,5); moisi(c,k,'d89a4a',.35,34,8,(.66,.80))
    s=c.M('skin'); couture(c,s&(x<0)&(c.tarm>.15),c.tarm,y,[(.24,-.05),(.32,-.075),(.40,-.055)],w=.0022,pas=.017,l=.012)
    q=c.M('chapeau'); m(q,'b85a14',.6*st(.75,.1,c.nz)); m(q,'ffd07a',.55*st(.55,.95,c.nz)); c.glow[q]=.38; q=c.M('bleu'); d=noise(c.pos,95,6); m(q,'eafff2',.95*st(.66,.74,d)); m(q,'1f9aa8',.55*st(.5,.0,c.nz)); c.glow[c.M('pied')]=.30
