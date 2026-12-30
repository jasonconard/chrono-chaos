from nuit import *
META=dict(name='Reiko Décibel',era='Aujourd’hui',role='Vedette de karaoké, à la retraite pour la sixième fois',weapon='guitar',color='d0287e')
K=Skel(shx=.168,hip=.078,knee=.100,ank=.122,hand=.93,scale=.97)
STANCE=dict(hz=-.032,slean=-4,hroll=7,sroll=-6,hyaw=-9,look=(8,5,-7),fL=(.17,-.13,0,8,0),fR=(.17,.08,0,18,0))
MATS=dict(skin=('efc7a6','skin'),face=('efc7a6','skin'),cil=('1a1018','plain'),sourcil=('6a4a72','hair'),hair=('b9a3c9','hair'),veste=('d0287e','cloth'),revers=('1d1722','cloth'),haut=('1fa6a0','cloth'),pant=('1d1a24','cloth'),or_=('e9b84a','metal'),verre=('3a2048','plain'),perle=('fbf3ea','plain'),gemme=('38c6d8','plain'),shoe=('e9b84a','leather'),sole=('8a5a1c','plain'),ongle=('d0287e','plain'))
UVK=dict(face=5.,cil=.4,sourcil=1.4,verre=2.4,perle=.5,or_=1.1,sole=.5,veste=1.45,revers=.7,gemme=.7,pant=.8,haut=.7)
F=Tete(rows=[(1.626,.076,.020,.0),(1.6315,.090,.033,.02),(1.648,.0955,.047,.05),(1.676,.0945,.0635,.075),(1.704,.0925,.0755,.090),(1.732,.0905,.0815,.096),(1.760,.0885,.0820,.100),(1.788,.0915,.083,.102),(1.826,.089,.081,.102),(1.866,.071,.067,.088),(1.896,.036,.034,.050)],
    big=1.07,low=.010,oreilles=0,cou=.98,ox=.0370,oz=1.7530,ow=.0246,oh=.0128,cap=.0092,ob=.0112,tilt=.0032,ri=.94,iris=('241420','5a3a34','a8785a'),blanc='f6efe8',ombreoeil='a890a8',fard='2a9aa2',fa=.88,fh=.0165,trait='1a1018',tl=1.25,aile=1.25,cils=1,pli=1.0,
    bz=1.7905,bo=.0375,bl=.0215,bt=.0016,barc=.0066,binc=.0016,basym=.0030,bc='5a3a62',mz=1.6680,mw=.0265,mc=9.5,ms=.0022,lu=.0066,ll=.0082,lq=.40,lip='c01c4e',reflet='f07a9a',ra=.65,trl='4a0618',tm=.0008,
    nw=1.26,nd=.0100,nz=1.7120,nl=.0280,narine=.5,joue=.0100,jz=1.713,mt=.0066,teint='f3cfb0',ta=.90,rose='ee6e78',ra_=.46,ombre='b07a62',clair='fff0de',lum=.46,sillon=.62,rides=.42,grain=(.0300,1.6830))
T=[(.93,.158,.126,.008),(1.02,.144,.112,.004),(1.10,.130,.104,-.002),(1.19,.132,.102,-.006),(1.29,.148,.122,-.014),(1.355,.160,.136,-.020),(1.41,.160,.120,-.006),(1.48,.148,.094,.010),(1.525,.088,.072,.008),(1.555,.058,.058,-.002)]
J=[(.880,.206,.170,.010,20),(.96,.196,.156,.008,17),(1.05,.172,.134,.003,15),(1.12,.160,.124,-.003,15),(1.20,.162,.126,-.008,17),(1.29,.176,.146,-.016,21),(1.37,.190,.152,-.014,25),(1.45,.192,.126,.004,32),(1.515,.138,.098,.010,44),(1.550,.092,.084,.006,54)]
def build(b):
    wT,wS=b.K.wT,b.K.wS; wC=lambda v:wS(v) if v.z<1.03 else wT(v)
    b.torso(T[1:],[(1.41,'haut'),(9,'skin')],n=16)
    # pattes d'elephant, chaussures dorees a semelle epaisse
    pantalon(b,'pant',[(1.034,.148,.116,.004),(.985,.160,.124,.006),(.935,.172,.130,.008),(.885,.180,.128,.008)],((.050,.850),(.0,.847),(-.040,.850)),
        [(.835,.093,.114,.005),(.750,.088,.104,.003),(.63,.076,.088,.0),(.52,.067,.078,-.005),(.44,.067,.078,.0),(.32,.080,.094,.008),(.20,.100,.118,.012),(.096,.120,.140,.016),(.090,.112,.132,.016),(.110,.060,.074,.010)],h=6)
    soulier(b,'shoe','sole',k=.90,L=1.0,top=.108,p=.040,talon=.030,bout=.94)
    # veste a sequins, coupe droite, revers de satin, epaules de scene
    b.shell('veste',J,w=wC,n=19); D=draper(b)
    for x in(-1,1): revers(b,'revers',J,[(.884,.014),(1.05,.018),(1.17,.034),(1.29,.054),(1.385,.070),(1.392,.046),(1.440,.050),(1.525,.030)],wC,x,.006)
    arcs(b,'revers',[(1.530,.098,.090,.008),(1.562,.086,.084,.008),(1.600,.092,.092,.014),(1.602,.082,.082,.014)],58,302,n=11,w={'chest':.8,'neck':.2})
    b.arm('veste',[(-.085,.044,.030),(-.050,.086,.074),(.0,.106,.098),(.065,.099,.091),(.20,.079,.073),(.285,.072,.066),(.452,.066,.055),(.450,.046,.038)],caps=(1,0),n=11); b.arm('or_',[(.440,.052,.043),(.442,.0695,.0585),(.462,.0685,.0575),(.463,.050,.041)],n=9)
    b.arm('skin',[(.44,.043,.036),(.50,.036,.030),(.53,.036,.029)],n=10); b.hand('skin',fat=.98); D=draper(b)
    # bijoux : trois rangs de perles, gros pendentif, bracelets, bagues
    for z,x,r,n in((1.440,.072,.0145,11),): perles(b,D,'perle',[(-x*.92,-.05,1.535),(-x,-.3,z+.046),(-x*.62,-.3,z+.014),(0,-.3,z),(x*.62,-.3,z+.014),(x,-.3,z+.046),(x*.92,-.05,1.535)],r,wT,n)
    q=longe(D,0,-.3,1.374,.010); disc(b,'or_',q,(0,-1,.12),[(-.004,.026),(.005,.027),(.010,.019)],wT,m=8); b.ball('gemme',q+V((0,-.010,.001)),.0165,wT,n=8,m=4,sq=(1,.6,1))
    b.arm('or_',[(.484,.036,.030),(.485,.0425,.0360),(.496,.0425,.0360),(.497,.035,.029)],n=8)
    b.belt('or_',1.020,.158,.126,h=.016,y=.005,n=14,th=.008); q=longe(D,0,-.3,1.020,.006); disc(b,'or_',q,(0,-1,0),[(0,.034),(.008,.034),(.012,.024)],wT,m=8); b.ball('gemme',q+V((0,-.010,0)),.017,wT,n=8,m=3,sq=(1,.5,1))
    F.visage(b); brushing(b,F,k=1.28); lunettes_fumees(b,F)
    for x in(-1,1): b.ball('or_',(.100*x,HY-.030,1.690),.0095,HD,n=6,m=3); b.loft('or_',[star(r,y,.100*x,1.654) for r,y in((.023,HY-.026),(.021,HY-.034))],HD)
    F.grandir(b)
def detail(c):
    X_,Z_,A_,fv=F.portrait(c); m=c.mix; x,z,ax,y=c.x,c.z,c.ax,c.y; uni(c,MATS,'revers','haut','pant')
    v=c.M('veste'); man=v&(c.tarm>-.02)&((ax>.215)|(z>1.44)); bu=v&~man; ra=np.arctan2(y,(ax-.19)*s2+(z-1.445)*s2)
    S_=lambda k:paillettes(c,k,np.where(man,ra*.085,c.ang*.17),np.where(man,c.tarm,z),'8a0f50','f04aa0','ffd6ee'); S_(v)
    # dans le dos : « adieu », pour la sixieme fois
    d=bu&(y>.04); [ecrit(c,d,-x+o,z-1.350+q,'さよなら',.058,'3a0a28') for o in(-.005,.005) for q in(-.005,.005)]; ecrit(c,d,-x,z-1.350,'さよなら',.058,'ffd35a'); [ecrit(c,d,-x+o,z-1.235+q,'六回目',.082,'3a0a28') for o in(-.005,.005) for q in(-.005,.005)]; ecrit(c,d,-x,z-1.235,'六回目',.082,'fff0c0')
    for k in range(3): p=bu&(np.abs(z-.915-k*.022)<.005); m(p,'ffd35a',.9); c.glow[p]=.6
    r=c.M('revers'); m(r,'5a4a66',.5*st(.5,.85,np.sin(z*30+x*20)*.5+.5)); p=c.M('pant'); lg=np.interp(z,[0,.12,.53,.965],[K.ank,K.ank,K.knee,K.hipx+.012]); s_=np.abs(np.arctan2(ax-lg,-y)-1.57); m(p&(z<.96),'e9b84a',st(.17,.13,s_)); m(p&(z<.96),'fff0c0',.8*st(.05,.02,s_)); c.glow[p&(s_<.15)&(z<.96)]=.3
    h=c.M('haut'); m(h,'8ae8e0',.45*st(.55,.9,np.sin(z*40+x*24)*.5+.5)); c.glow[c.M('perle')]=.45; m(c.M('perle'),'d8b8c8',.5*st(.2,-.6,c.nz)); g=c.M('gemme'); m(g,'0c6a88',.7*st(.2,-.5,c.nz)); m(g,'e8ffff',.8*st(.55,.9,c.nz)); c.glow[g]=.5
    peindre_verres(c,c.M('verre'),Z_,X_)
    h=c.M('hair'); t=np.arctan2(X_,-(y-HY)); w=np.sin(t*21+Z_*46+c.n1*5); m(h,'7d6394',.55*st(.1,-.8,w)); m(h,'efe4f6',.60*st(.45,1.,w)); m(h&(np.abs(X_-.052-.010*np.sin(Z_*26))<.017)&(y<HY),'fbf6ff',.8*st(-.3,.4,w)); c.glow[h]=.18
    k=c.M('shoe'); m(k,'fff0b0',.6*st(.6,.95,c.nz)); k=c.M('sole'); m(k,'e9b84a',.8*(np.abs((z*90)%1-.5)<.2))
    k=c.M('skin')&(ax>.50)&(c.tarm>.735); m(k,'d0287e',.0)
