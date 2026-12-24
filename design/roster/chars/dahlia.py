from tetes import *
import random
META=dict(name='Dahlia Swing',era='Années 30',role='Chanteuse du bar clandestin',weapon='silenced',color='0f7a5c')
K=Skel(shx=.160,hip=.074,knee=.092,ank=.108,hand=.90,scale=1.0)
def _ws(v):   # robe longue : les cuisses en haut, les tibias en bas
    z=v.z
    if z>1.03: return K.wT(v)
    t=sst(.985,.80,z)*.93; l=sst(-.10,.10,v.x); q=sst(.58,.36,z)*.80; return {'hips':1-t,'thigh.L':t*l*(1-q),'thigh.R':t*(1-l)*(1-q),'shin.L':t*l*q,'shin.R':t*(1-l)*q}
K.wS=_ws; PUSH=(0,-.020,0)
STANCE=dict(hz=-.030,slean=-1,hroll=6,sroll=-5,hyaw=-6,look=(6,-4,-6),fL=(.15,-.13,0,6,0),fR=(.15,.07,0,14,0))
MATS=dict(skin=('83503a','skin'),face=('83503a','skin'),cil=('120a0c','plain'),hair=('1b1416','hair'),robe=('0f7a5c','cloth'),doublure=('0a3a2e','cloth'),gant=('f2e8d6','cloth'),boa=('f6eee0','cloth'),or_=('e8b444','metal'),gemme=('19b487','plain'),plume=('f8f0e2','cloth'),bandeau=('16463a','plain'),chrome=('ccd2da','metal'),grille=('2a2d34','plain'),fil=('1a1a1e','plain'),shoe=('d8a63e','leather'),sole=('5a3c18','plain'))
UVK=dict(face=5.,cil=.4,hair=1.1,robe=1.15,doublure=.3,plume=1.5,bandeau=2.2,or_=1.3,chrome=1.6,fil=.4,sole=.5,skin=1.0)
F=Tete(rows=[(1.634,.070,.018,.0),(1.639,.084,.031,.02),(1.653,.0910,.045,.05),(1.678,.0920,.0610,.075),(1.704,.0915,.0745,.090),(1.732,.0900,.0810,.096),(1.760,.0885,.0815,.100),(1.788,.0910,.082,.102),(1.826,.088,.081,.102),(1.866,.070,.067,.088),(1.896,.036,.034,.050)],
    big=1.05,low=.010,oreilles=0,cou=.92,ow=.0244,oh=.0130,cap=.0100,tilt=.0036,iris=('1a0e0a','4a2a18','9a6236'),blanc='f6efe6',ombreoeil='a8908a',fard='c08a2c',fa=.62,fh=.0135,trait='120a0c',tl=1.15,aile=1.15,
    bz=1.7765,bl=.0205,bt=.0013,barc=.0050,bc='1a1012',basym=.0010,mz=1.6775,mw=.0240,mc=8.0,ms=.0026,lu=.0078,ll=.0098,lip='9c1630',reflet='e87a86',ra=.60,trl='3a060e',nw=1.62,nd=.0092,nz=1.7115,nl=.026,narine=.6,joue=.0075,lv=.0040,
    teint='8a5540',ta=.90,rose='b04a3c',ra_=.34,ombre='54291f',clair='c88c68',lum=.36,grain=(.030,1.6925))
T=[(.90,.10,.09,.008),(.95,.160,.125,.010),(1.02,.146,.110,.006),(1.10,.116,.089,-.002),(1.19,.123,.093,-.004),(1.29,.144,.116,-.014),(1.355,.158,.136,-.022),(1.41,.159,.119,-.008),(1.48,.149,.092,.010),(1.525,.088,.070,.008),(1.555,.056,.056,-.002)]
def build(b):
    wT,wS=b.K.wT,b.K.wS
    b.torso(T,[(1.48,'robe'),(9,'skin')],n=16)
    # robe sirene, fermee dessous
    b.skirt('robe',[(1.075,.122,.096,.0),(1.03,.146,.112,.003),(.97,.166,.134,.006),(.88,.172,.146,.007),(.74,.164,.142,.006),(.60,.152,.134,.004),(.48,.148,.132,.004),(.37,.158,.144,.006),(.27,.182,.170,.010),(.18,.216,.206,.016),(.105,.252,.246,.024),(.070,.272,.268,.030)],n=28,wav=.085,k=7)
    b.skirt('doublure',[(.071,.272,.268,.030),(.085,.250,.246,.028),(.20,.130,.124,.014),(.25,.020,.020,.008)],n=28,wav=.05,k=7,caps=(0,1))
    jambe(b,'skin',[(.36,.047,.058,.008),(.26,.040,.048,.005),(.16,.032,.038,.001),(.09,.033,.041,0)])
    soulier(b,'shoe','sole',k=.80,L=.98,top=.082,p=.010,talon=.030,bout=.92)
    b.belt('or_',1.055,.127,.100,h=.013,y=.0,n=18,th=.010); disc(b,'or_',(0,-.105,1.055),(0,-1,.05),[(0,.034),(.010,.034),(.014,.026)],wT,m=8); b.ball('gemme',(0,-.120,1.055),.018,wT,n=8,m=4,sq=(1,.5,1))
    # petites manches volantes, gants longs
    bare(b,'skin',True,.02); b.arm('robe',[(-.07,.042,.038),(-.035,.071,.066),(.02,.080,.074),(.075,.092,.084),(.072,.070,.064)],caps=(1,0),n=12)
    b.arm('gant',[(.196,.050,.046),(.198,.060,.055),(.235,.054,.050),(.275,.051,.047),(.33,.056,.049),(.42,.047,.040),(.50,.038,.032),(.53,.036,.031)],n=11); b.hand('gant',fat=1.02); cuff(b,'or_',.485,.047,.020)
    # boa : une ame souple et des touffes de plumes, un pan plus long que l'autre
    rnd=random.Random(5); n=31; P=lisse([(.100,-.195,1.075),(.112,-.192,1.18),(.122,-.188,1.30),(.134,-.150,1.415),(.132,-.060,1.515),(.098,.040,1.565),(.045,.082,1.570),(-.045,.082,1.570),(-.098,.040,1.565),(-.132,-.060,1.515),(-.134,-.150,1.415),(-.122,-.188,1.30),(-.110,-.188,1.215)],n); R=[]; bw=lambda v:wT(v) if v.z<1.40 else {'chest':1}
    for i,p in enumerate(P):
        t=(P[min(i+1,n-1)]-P[max(i-1,0)]).normalized(); u=t.cross(V((.3,.9,.2))).normalized(); v=t.cross(u); k=min(1,(i+.6)/2.5,(n-.4-i)/2.5); r=.036*k; R.append([p+(u*math.cos(a)+v*math.sin(a))*r for a in(2*math.pi*j/7 for j in range(7))])
        for q in range(6):
            a=2*math.pi*(q+.5*(i%2)+rnd.uniform(-.2,.2))/6; o=u*math.cos(a)+v*math.sin(a)
            if o.dot(V((-p.x,-p.y*.6,0)))>.075: continue   # rien du cote du cou
            s_=t.cross(o); L=.021*rnd.uniform(.8,1.3)*(.6+.4*k); c0=p+o*r*.80; tip=c0+o*L+V((0,0,-.026))+s_*rnd.uniform(-.012,.012); b.part('boa',[c0+Z*.020+s_*.004,c0-Z*.004+s_*.019,c0-Z*.004-s_*.019,tip],[[0,1,3],[1,2,3],[2,0,3]],bw)
    b.loft('boa',R,bw)
    # micro d'epoque passe a la ceinture
    c=V((.150,-.112,1.030)); ax=V((.10,-.28,1)).normalized(); nx=V((.50,-.86,0)); nx=(nx-ax*nx.dot(ax)).normalized(); s_=ax.cross(nx); hw=wT(V((.15,-.05,1.0)))
    b.tube('fil',[c-ax*.115,c-ax*.02],[(.012,.012),(.015,.015)],hw,n=8); b.tube('or_',[c-ax*.030,c-ax*.012],[(.021,.021)]*2,hw,n=8)
    b.loft('chrome',[ring(c+ax*h,a*1.2,d*1.2,12,s_,nx,3.0,.5) for h,a,d in((-.014,.012,.010),(-.008,.030,.022),(.012,.038,.027),(.050,.040,.028),(.080,.035,.026),(.098,.016,.013))],hw); [b.loft('grille',[ring(c+ax*h,a*1.2,d*1.2,12,s_,nx,3.0,.5) for h,a,d in((z-.004,.0385,.0275),(z-.003,.0415,.0300),(z+.003,.0415,.0300),(z+.004,.0385,.0275))],hw,caps=(0,0)) for z in(.016,.034,.052)]
    b.tube('fil',lisse([c-ax*.11,c-ax*.15+nx*.02,c-ax*.17+nx*.035-s_*.035,c-ax*.12+nx*.034-s_*.065,c-ax*.03+nx*.016-s_*.070],12),.0042,hw,n=5)
    b.loft('or_',[ring((0,-.004,z),r,r*1.04,16) for z,r in((1.547,.050),(1.545,.0635),(1.556,.0655),(1.567,.0600),(1.566,.048))],{'chest':.6,'neck':.4},caps=(0,0)); b.ball('gemme',(0,-.074,1.552),.012,CH,n=8,m=4,sq=(.9,.6,1.2))
    # tete
    F.visage(b)
    n=25; G=[]; L=27   # cheveux courts crantes : des vagues qui descendent en biais
    for i in range(L):
        t=i/(L-1); z=1.914-.258*t; g=float(np.interp(z,[1.66,1.70,1.735,1.770,1.800,1.822,1.835,1.92],[80,72,65,60,52,30,0,0])); a=float(np.interp(z,[1.656,1.68,1.72,1.76,1.80,1.84,1.875,1.90,1.914],[.074,.086,.0925,.0945,.0945,.0915,.077,.048,.004])); q=float(np.interp(z,[1.656,1.68,1.72,1.76,1.80,1.84,1.875,1.90,1.914],[.088,.103,.113,.1155,.1155,.110,.092,.060,.004])); r=[]
        for j in range(n):
            th=math.radians(g+(360-2*g)*j/(n-1)); w=.0050*math.sin(2*math.pi*(z/.040)+2.2*math.cos(th))*min(1,t*5); r.append(V(((a+w)*math.sin(th),HY-(q+w)*math.cos(th),z)))
        G.append(r)
    G.append([V((p.x*.90,HY+(p.y-HY)*.90,p.z+.006)) for p in G[-1]]); b.loft('hair',G,HD,caps=(0,0),closed=False)
    for x in(-1,1): b.ball('or_',(.082*x,HY-.012,1.690),.0075,HD,n=7,m=4); b.loft('or_',[[V((.083*x+o,HY-.012+w*s,z)) for w,z in((0,1.684),(1,1.655),(0,1.640),(-1,1.655))] for o,s in((-.003,.010),(.003,.010))],HD)
    # bandeau perle, broche et grande plume
    tl=lambda t:.010*math.sin(t); b.loft('bandeau',[[V((a*math.sin(t),HY-q*math.cos(t),z+tl(t))) for t in(2*math.pi*j/26 for j in range(26))] for a,q,z in((.092,.110,1.8135),(.0995,.1185,1.8135),(.0980,.1165,1.8400),(.090,.108,1.8400))],HD,caps=(0,0))
    [b.loft('or_',[[V((a*math.sin(t),HY-q*math.cos(t),z+h+tl(t))) for t in(2*math.pi*j/26 for j in range(26))] for a,q,h in((.096,.114,-.003),(.1015,.1205,0),(.096,.114,.003))],HD,caps=(0,0)) for z in(1.8145,1.8395)]
    p=V((.076,HY-.084,1.832)); nn=V((.72,-.70,.10)).normalized(); disc(b,'or_',p,nn,[(-.004,.023),(.006,.023),(.010,.016)],HD,m=10); b.ball('gemme',p+nn*.010,.0125,HD,n=8,m=4)
    S_=lisse([p+nn*.002,(.088,HY-.070,1.905),(.094,HY-.040,1.985),(.086,HY+.010,2.045),(.070,HY+.066,2.052),(.060,HY+.092,2.020)],15); R=[]
    for i,q in enumerate(S_):
        t=i/14; d=(S_[min(i+1,14)]-S_[max(i-1,0)]).normalized(); s=V((.80,.60,0)); s=(s-d*s.dot(d)).normalized(); o=d.cross(s); w=.058*math.sin(math.pi*min(1,t*.88+.10))**.7*(1.12 if i%2 else .80)+.002; R.append([q+s*w-d*.012,q+o*.007,q-s*w-d*.012,q-o*.007])
    b.loft('plume',R,HD); F.grandir(b)
def F_(z): return 1.66+(z-1.66)*F.big-F.low
def detail(c):
    X_,Z_,A_,fv=F.portrait(c); m=c.mix; x,z,ax=c.x,c.z,c.ax
    r=c.M('robe'); u=c.ang*22; v=z*78; row=np.floor(v); uu=u+.5*(row%2); i=np.floor(uu).astype(np.int64); j=row.astype(np.int64); h=((i*374761393+j*668265263)&0xffff)/65535.; h=(h*7.13+((i*7919+j*104729)&1023)/1023.)%1
    d=np.hypot((uu%1)-.5,((v%1)-.62)*.95); m(r,'074535',.75*st(.36,.52,d)); m(r,'1fae84',.70*(h>.55)*st(.45,.20,d)); m(r,'9af0cc',.85*(h>.86)*st(.34,.12,d)); c.glow[r]=np.where((h>.86)&(d<.32),.8,.18)[r]
    for k,a0 in((.0,1),(1.0,1)):   # eventails art deco dores
        for zc,hh,nb in((.985,.075,7),(.250,.110,7)):
            q=(c.ang*nb/(2*math.pi)+.5*k)%1-.5; cz=zc-.0-(k*hh*.5); rr=np.hypot(q*2*math.pi/nb*.165*(1.35 if zc<.5 else 1),z-cz+hh*.5)
            for ra in(hh*.92,hh*.66): m(r&(z>cz-hh*.5),'e8bc50',.9*st(.0042,.0022,np.abs(rr-ra)))
    m(r&(z<.098),'e8bc50',.9); m(r&(np.abs(z-1.462)<.010)&(ax<.16),'e8bc50',.9)
    b=c.M('boa'); m(b,'cdbda6',.75*st(.42,.62,noise(c.pos*np.array([1,1,.6]),70,4))); m(b,'d8cab4',.5*st(.2,-.5,c.nz)); c.glow[b]=.72; p=c.M('plume'); m(p,'b8a890',.55*st(.4,.75,noise(c.pos*np.array([1,1,3.]),42,6))); m(p,'19906c',.75*st(1.97,2.05,z)); c.glow[p]=.35
    g=c.M('gant'); m(g,'cdbfa8',.4*st(.5,.8,c.n1)); c.glow[g]=.15
    h=c.M('hair'); X_,Z_=F.local(c); th=np.arctan2(X_,-(c.y-HY)/F.big); w=np.sin(2*math.pi*(Z_/.040)+2.2*np.cos(th)); m(h,'0c080a',.7*st(-.2,-.9,w)); m(h,'6a4a44',.60*st(.45,.98,w)); m(h,'a88478',.35*st(.86,1.,w))
    ac=[(.088,1.752),(.083,1.733),(.0765,1.7185),(.0685,1.7125),(.0615,1.7155),(.0600,1.7235),(.0650,1.7280),(.0690,1.7240)]; d=np.full(len(A_),9.); Lc=np.zeros(len(A_))   # accroche-coeurs
    for k,(a,e) in enumerate(zip(ac,ac[1:])): ux,uz=e[0]-a[0],e[1]-a[1]; t=np.clip(((A_-a[0])*ux+(Z_-a[1])*uz)/(ux*ux+uz*uz),0,1); q=np.hypot(A_-a[0]-t*ux,Z_-a[1]-t*uz)-.0048*(1-(k+t)/7.4); d=np.minimum(d,q)
    m(c.M('face','skin')&(c.y<.03)&(Z_>1.69)&(Z_<1.76),'1b1416',st(.0004,-.0004,d))
    b=c.M('bandeau'); m(b,'e8bc50',.9*st(.0052,.0036,np.hypot(((th*18/(2*math.pi))%1-.5)*.036,(c.z-F_(1.827)-.0105*np.sin(th))*.62)))
