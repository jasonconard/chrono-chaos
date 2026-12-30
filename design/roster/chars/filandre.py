"""La femme-araignee (jorogumo) : de face, une dame en kimono noir ; de dos, le gros noeud de sa ceinture est son abdomen. Six pattes et deux bras : le compte y est.
Les pattes auront leurs propres os (voir « pattes » sur l'objet) ; la forme « Eveil » ouvre six yeux de plus et sort les crochets."""
from nuit import *
YOKAI='filandre'
META=dict(name='Veuve Filandre',era='Époque d’Edo',role='Tisse des liens, au sens propre',weapon='revolver',color='d8b020')
K=Skel(shx=.158,hip=.052,knee=.060,ank=.062,hand=.92,scale=1.0)
STANCE=dict(hz=.0,slean=3,hroll=2,sroll=-2,look=(4,4,-6),fL=(.060,0,.06,0,38),fR=(.060,.02,.05,0,42))
MATS=dict(skin=('f2e6e2','skin'),face=('f2e6e2','skin'),cil=('120c14','plain'),hair=('15121c','hair'),kimono=('1c1826','cloth'),bord=('d8b020','cloth'),juban=('f4efe6','cloth'),rouge=('a82030','cloth'),obi=('d8b020','cloth'),cordon=('b8202e','cloth'),tabi=('f4f1ea','cloth'),patte=('17141e','chitin'),abdo=('17141e','plain'),filiere=('6a2430','plain'),epingle=('e4bc4a','metal'),yeux=('c8102a','glow'),croc=('1a1018','plain'))
UVK=dict(face=5.,cil=.4,kimono=1.3,obi=1.3,abdo=1.7,patte=.85,epingle=.6,yeux=2.,croc=1.2,rouge=.7,juban=.7,bord=.7,filiere=.6)
F=Tete(rows=[(1.634,.072,.016,.0),(1.639,.086,.028,.02),(1.653,.092,.042,.05),(1.678,.0920,.0590,.075),(1.704,.0915,.0725,.090),(1.732,.0900,.0800,.096),(1.760,.0885,.0815,.100),(1.788,.0915,.083,.102),(1.826,.089,.081,.102),(1.866,.071,.067,.088),(1.896,.036,.034,.050)],
    big=1.06,low=.008,oreilles=0,cou=.86,ox=.0365,oz=1.7420,ow=.0250,oh=.0105,cap=.0074,ob=.0100,tilt=.0050,ri=.92,iris=('3a0610','a81a2a','f0604a'),blanc='f6ecec',ombreoeil='a08090',fard='8a1430',fa=.85,fh=.0150,trait='120c14',tl=1.15,aile=1.6,cils=0,pli=.7,
    bz=1.7830,bo=.0340,bl=.0170,bt=.0013,barc=.0040,binc=.0030,bc='241a26',mz=1.6760,mw=.0165,mc=9.0,lu=.0070,ll=.0080,lq=.45,lip='7a0c22',reflet='e0607a',ra=.6,trl='2a0410',tm=.0005,
    nw=.95,nd=.0086,nz=1.7100,nl=.0280,joue=.0072,jz=1.709,mt=.0056,teint='f8ece8',ta=.95,rose='c87890',ra_=.22,ombre='c89aa8',clair='fffaf8',lum=.54)
T=[(.93,.150,.124,.008),(1.02,.140,.114,.004),(1.10,.128,.106,-.002),(1.19,.132,.106,-.006),(1.29,.148,.116,-.010),(1.41,.160,.114,-.002),(1.48,.146,.092,.010),(1.525,.086,.070,.010),(1.550,.056,.058,.004)]
J=[(1.00,.158,.134,.004,2),(1.10,.150,.128,-.001,1),(1.20,.154,.130,-.006,1),(1.30,.170,.138,-.008,2),(1.40,.182,.136,-.001,5),(1.47,.176,.120,.010,13),(1.520,.130,.102,.022,34),(1.545,.102,.094,.030,56)]
# hanche, genou, cheville, bout, pour les trois pattes de gauche (de l'avant vers l'arriere)
PATTES=[((.070,.150,1.360),(.440,-.060,1.900),(.780,-.460,.960),(.860,-.640,.004)),((.085,.165,1.290),(.600,.200,1.820),(1.040,.260,.860),(1.160,.300,.004)),((.070,.175,1.220),(.440,.560,1.700),(.720,1.000,.800),(.800,1.180,.004))]
OS=[]; EVEIL=[]; LG=1.1; YX=((.0165,1.8080,.0062),(.0335,1.8170,.0072),(.0510,1.8080,.0056))
def pattes(b):
    for s in(-1,1):
        for k,(a,g,c,e) in enumerate(PATTES):
            a,g,c,e=(V((q[0]*s,q[1],q[2])) for q in(a,g,c,e)); n0=len(b.v)
            def seg(p,q,R,courbe=.0,n=7):
                m=len(R); d=(q-p).normalized(); u=(Z-d*d.z).normalized(); b.tube('patte',[p.lerp(q,i/(m-1))+u*courbe*math.sin(math.pi*i/(m-1)) for i in range(m)],[(r,r) for r in R],CH,n=n,up=X if abs(d.x)<.8 else Y)
            seg(a,g,(.024,.036,.040,.034,.024,.027),.045); i1=len(b.v); b.ball('patte',g,.031,CH,n=8,m=5)
            seg(g,c,(.026,.031,.027,.021,.018),.030); i2=len(b.v); b.ball('patte',c,.022,CH,n=7,m=4); seg(c,e,(.018,.017,.012,.0075,.0015),-.02,6)
            for p,q,l,R in((a,g,7,.036),(g,c,8,.026),(c,e,4,.015)):   # poils raides
                for i in range(l): t=(i+1)/(l+1); d=(q-p).normalized(); w=d.cross(V((math.sin(i*2.4+k),math.cos(i*2.4+k),.3))).normalized(); o=p.lerp(q,t)+w*R*.75; b.spikes('patte',[(o,o+w*.034+d*.026,.0050)],CH,n=3)
            OS.append((n0,i1,i2,len(b.v),*a,*g,*c,*e))
def abdomen(b):
    """le noeud de la ceinture : deux coques de soie, et au milieu l'abdomen"""
    A0,A1=V((0,.150,1.130)),V((0,.800,1.010)); d=(A1-A0).normalized(); u=X.cross(d)*-1; u=u if u.z>0 else -u; R=[]; w=lambda v:{'hips':.35,'spine':.65}
    for t,r in((0,.040),(.07,.048),(.12,.090),(.20,.150),(.32,.200),(.46,.222),(.60,.214),(.74,.176),(.86,.118),(.94,.066),(1.0,.034)):
        c=A0.lerp(A1,t)+u*.05*math.sin(math.pi*t); R.append([c+X*r*1.04*math.cos(q)+u*r*.95*math.sin(q) for q in(2*math.pi*i/18 for i in range(18))])
    b.loft('abdo',R,w)
    for x,z in((-.018,.006),(.018,.006),(0,-.018)): p=A1+X*x+u*z; b.tube('filiere',[p-d*.02,p+d*.035],[(.014,.014),(.004,.004)],w,n=6,up=X)
    for s in(-1,1):   # coques et pans du noeud
        P=[V((s*x,y,z)) for x,y,z in((.02,.175,1.16),(.12,.205,1.25),(.215,.215,1.245),(.235,.205,1.17),(.13,.190,1.105),(.02,.175,1.13))]; ruban(b,'obi',lisse(P,13),w,.050,.006,dehors=lambda p:p-V((s*.12,p.y,1.175)))
        b.loft('obi',[[V((s*(.075+.050*q+x*(.042+.018*q)),.170+.05*q+y*.006,1.10-.40*q)) for x,y in((-1,-1),(1,-1),(1,1),(-1,1))] for q in(0,.35,.7,1)],b.K.wS)
def coiffure(b):
    """un haut chignon lisse, deux longues meches devant, et des epingles en rayons comme des pattes"""
    couronne(b,F,'hair',[(1.892,.022,0),(1.866,.0245,0),(1.850,.0245,14),(1.834,.0235,40),(1.812,.0220,58),(1.785,.0200,68),(1.750,.0170,78),(1.716,.0130,92),(1.690,.0095,106),(1.668,.0060,118),(1.658,-.004,120)],n=23)
    o=lambda c,r,n=12,m=7:b.loft('hair',[[V(c)+V((r[0]*math.sin(math.pi*i/m)*math.sin(t),-r[1]*math.sin(math.pi*i/m)*math.cos(t),-r[2]*math.cos(math.pi*i/m))) for t in(2*math.pi*j/n for j in range(n))] for i in range(m+1)],HD)
    o((0,HY+.046,1.906),(.082,.080,.064)); o((0,HY+.070,1.985),(.052,.050,.040),10,6); o((0,HY+.100,1.760),(.060,.050,.060),10,6)
    o((0,HY-.016,1.893),(.058,.070,.017),12,4)
    b.tube('cordon',[(0,HY+.062,1.946),(0,HY+.064,1.962)],[(.050,.046)]*2,HD,n=12,up=X)
    for a,l in((-74,.150),(-48,.175),(-22,.150),(22,.150),(48,.175),(74,.150)):
        t=math.radians(a); d=V((math.sin(t),-.05,math.cos(t))); p=V((.030*math.sin(t),HY+.045,1.925+.03*math.cos(t))); g=p+d*l*.62; e=g+V((math.sin(t)*.9,-.10,math.cos(t)*.9-.75)).normalized()*l*.55; b.tube('epingle',[p,g,e],[(.0038,.0038),(.0046,.0046),(.0010,.0010)],HD,n=5,up=Y); b.ball('epingle',g,.0076,HD,n=6,m=4)
    for s in(-1,1):
        P=lisse([V((s*x,y,z)) for x,y,z in((.078,-.074,1.826),(.092,-.094,1.76),(.086,-.108,1.67),(.094,-.128,1.56),(.088,-.152,1.44),(.096,-.158,1.33))],12); b.tube('hair',P,[(.017*(1-(i/11.2)**3),.010*(1-(i/11.2)**3)) for i in range(12)],lambda v:(lambda t:{'chest':1-t,'head':t})(sst(1.44,1.66,v.z)),n=6,up=Y)
def eveil(b):
    n0=len(b.v)
    for s in(-1,1):
        for x,z,r in YX: p=F.peau(x*s,z,.0); b.ball('yeux',p-Y*r*.15,r,HD,n=8,m=5,sq=(1,.75,1))
        q=F.peau(.026*s,1.672,0); P=lisse([q+V((.004*s,.010,.004)),q+V((.010*s,-.012,-.004)),q+V((.010*s,-.026,-.024)),q+V((-.004*s,-.032,-.046)),q+V((-.021*s,-.026,-.058))],10); b.tube('croc',P,[(k,k) for k in(.0085,.0105,.0110,.0100,.0084,.0068,.0052,.0036,.0020,.0004)],HD,n=7,up=X)
    EVEIL[:]=[n0,len(b.v)]   # (peints a l'ecart, sinon leur ombre marque le front)
def build(b):
    wT,wS=b.K.wT,b.K.wS; wC=lambda v:wS(v) if v.z<1.03 else wT(v)
    b.torso(T[1:],[(1.48,'juban'),(9,'skin')],n=16)
    # fourreau long, fendu en bas sur la doublure rouge : ses pieds ne touchent pas le sol
    b.loft('kimono',[[V(((a+(.010 if 8<=j<=14 else 0)*(1 if i>2 else .5))*sp(math.sin(t),2.3),y-(q+(.008 if 0<j<5 else 0))*sp(math.cos(t),2.3),z+(.070*(1-math.cos(t))*.5 if i in(8,9) else 0))) for j,t in enumerate(2*math.pi*j/22 for j in range(22))] for i,(z,a,q,y) in enumerate(((1.04,.152,.130,.003),(.98,.164,.138,.008),(.90,.174,.144,.012),(.78,.170,.140,.012),(.62,.156,.134,.010),(.44,.140,.128,.010),(.28,.136,.130,.012),(.180,.150,.146,.016),(.140,.162,.158,.018),(.150,.130,.126,.016)))],wS,caps=(0,0))
    b.loft('rouge',[[V((a*sp(math.sin(t),2.3),.016-q*sp(math.cos(t),2.3),z+.04*(1-math.cos(t))*.5)) for t in(2*math.pi*j/16 for j in range(16))] for z,a,q in((.20,.128,.124),(.112,.142,.138),(.120,.09,.086))],wS,caps=(0,1))
    b.shell('kimono',J,w=wC,n=21); D=draper(b)
    for pid,s,z,l,dx in(('juban',1,.004,.0160,-.014),('juban',-1,.007,.0160,-.014),('rouge',1,.010,.0175,.0),('rouge',-1,.014,.0175,.0),('kimono',1,.018,.0215,.018),('kimono',-1,.024,.0215,.018)):
        P=[V((x*s,y,q)) for x,y,q in((0,.128,1.542),(.066,.112,1.552),(.104,.060,1.556),(.112,.000,1.545))]+[plastron(D,x*s,q,z) for x,y,q in((.056+dx,-.4,1.494),(.022+dx,-.4,1.448),(-.006+dx,-.4,1.38),(-.030+dx,-.4,1.29),(-.046+dx,-.4,1.20))]; P=[plastron(D,q.x,q.z,z) if q.y<-.045 else q for q in lisse(P,15)]; ruban(b,pid,P,wT,l,.004,dehors=dehors_col)
    b.belt('obi',1.130,.158,.138,h=.082,y=-.002,n=24,th=.012); b.belt('cordon',1.130,.168,.148,h=.010,y=-.002,n=24,th=.008); b.ball('cordon',(0,-.160,1.130),.017,wT,n=8,m=4)
    b.arm('kimono',[(-.08,.046,.036),(-.040,.088,.078),(.02,.094,.086),(.12,.092,.080),(.205,.092,.074)],caps=(1,0),n=12)
    sac=lambda t,h,e,d:[b.K.SH+A*t-U*d+U*h*sp(math.cos(a),3.2)+S*e*sp(math.sin(a),2.4) for a in(2*math.pi*(i+.5)/12 for i in range(12))]
    b.loft('kimono',[sac(.165,.074,.058,.002),sac(.215,.150,.062,.060),sac(.24,.196,.058,.106),sac(.40,.202,.056,.114),sac(.446,.198,.056,.114),sac(.444,.182,.044,.114)],b.K.wA,'B',caps=(0,0)); b.loft('rouge',[sac(.435,.188,.044,.114),sac(.456,.190,.050,.114),sac(.454,.166,.032,.114),sac(.30,.12,.024,.07)],b.K.wA,'B',caps=(0,1))
    b.arm('skin',[(.32,.036,.032),(.44,.034,.028),(.50,.030,.025),(.53,.031,.025)],n=10); b.hand('skin',fingers=((.018,1.08),(-.010,1.10),(-.037,1.0)),fat=.86); h=b.h
    for u,m in((.018,1.08),(-.010,1.10),(-.037,1.0),(.046,1.08)): b.spikes('croc',[(h(.110*m,u,.052),h(.090*m,u,.082),.0070)],HN,'B')
    jambe(b,'tabi',[(.300,.036,.042,.004),(.18,.036,.043,.003),(.105,.036,.044,.0)]); f=lambda t,w,z1:b.foot('tabi',t*.92,w*.88,.0,z1); b.loft('tabi',[f(-.074,.026,.050),f(-.062,.036,.100),f(-.018,.0405,.118),f(.035,.0405,.094),f(.090,.0445,.064),f(.135,.0460,.046),f(.176,.0380,.036),f(.195,.020,.022)],FT,'B')
    F.visage(b); coiffure(b); eveil(b); F.grandir(b)
    for i in range(*EVEIL): x,y,z=b.v[i]; b.v[i]=(x,y-LG,z)
    abdomen(b); pattes(b)
def fini(o):
    o.shape_key_add(name='Basis'); k=o.shape_key_add(name='Eveil'); B=o.data.shape_keys.key_blocks['Basis']
    for i in range(*EVEIL): p=o.data.vertices[i].co+Y*LG; q=V((p.x*.5,HY,1.76+(p.z-1.76)*.25)); B.data[i].co=q; k.data[i].co=p; o.data.vertices[i].co=q
    k.value=0; o['pattes']=[float(x) for q in OS for x in q]
def detail(c):
    X_,Z_,A_,fv=F.portrait(c); m=c.mix; x,y,z,ax=c.x,c.y,c.z,c.ax; uni(c,MATS,'kimono','juban','rouge','obi','cordon','tabi'); g=lambda u,v:np.exp(-u*u-v*v); s=c.M('skin'); m(s,F.teint,.8); c.glow[s]=.62
    # sur le front, six fentes a peine visibles : elles s'ouvrent quand elle s'eveille
    for a,b_,r in YX: m(fv,'a87080',.6*st(.0008,.0003,np.abs(Z_-b_-.10*(A_-a)))*st(r,r*.7,np.abs(A_-a)))
    # le kimono : la toile, tissee en fils d'argent depuis l'ourlet, et de petites araignees d'or
    k=c.M('kimono'); arm=k&(ax>.19)&(z>.98)
    def fil(m_,u,v,n_,pas,a):
        """toile : n_ rayons, des arceaux tendus entre eux"""
        R=np.hypot(u,v); q=((np.arctan2(u,v)*n_/np.pi+.5)%1)-.5; m(m_,'b8b4d0',a*st(.0016,.0007,np.abs(q)*np.pi/n_*R)); w=R*(1+.12*np.cos(q*np.pi))/pas; m(m_,'b8b4d0',a*st(.0015,.0006,np.abs((w%1)-.5)*pas))
    m(k,'3a2848',.5*st(.9,.2,z)); d=k&~arm; fil(d&(np.hypot((c.ang-.9)*.155,z-.16)<.52),(c.ang-.9)*.155,z-.16,11,.052,.75); fil(d&(np.hypot((c.ang+2.2)*.155,z-.62)<.30),(c.ang+2.2)*.155,z-.62,9,.044,.6); fil(arm&(np.hypot(c.tarm-.45,y-.29)<.24),c.tarm-.45,y-.29,10,.040,.7); c.glow[k]=.14
    def bestiole(m_,u,v,r):
        q=np.minimum(np.hypot(u,v+r*.5)-r*.75,np.hypot(u,v-r*.55)-r*.48); a=np.abs(u)
        for i,t in enumerate((-.9,-.3,.35,.95)): X0,Y0=r*1.3,r*(.35-.0*i)+r*t*.9; q=np.minimum(q,np.where(a<X0,np.abs(v-a/X0*Y0-0)-r*.10,np.abs(v-Y0-(a-X0)*(1.1*t))-r*.09)+9*(a>r*2.3))
        m(m_,'e4bc4a',st(.0007,-.0007,q))
    for a,h,r in((.55,.560,.019),(1.35,.36,.015),(-.7,.80,.016),(-1.9,.42,.018),(2.6,.70,.017),(-.35,.30,.014)): bestiole(d,(c.ang-a)*.155,z-h,r)
    m(k&(z<.30)&(z>.1)&(np.abs(z-.205-.035*(1-np.cos(c.ang)))<.005),'d8b020')
    # la ceinture : jaune et noire, comme elle ; sur les pans, « beaux liens » (le caractere du fil a la place de celui de l'amour)
    o=c.M('obi'); q=z/.030; r_=np.floor(q); a=c.ang*.155/.034+.5*(r_%2); w=np.abs((a%1)-.5)*2+(q%1); m(o,'8a6a10',.7*st(.10,.03,np.abs(w-1))); m(o&(y<.16)&((np.abs(z-1.186)<.010)|(np.abs(z-1.074)<.010)),'1c1826'); m(o&(y>.165)&(z<1.10)&(ax>.05),'c8a01c',.6); m(o&(y>.165)&(z<.76)&(z>.735),'1c1826'); ecrit(c,o&(y>.19)&(x>.05)&(z<1.0),-(x-.118),z-.865,'糸しい',.170,'1c1826',vertical=True); ecrit(c,o&(y>.19)&(x<-.05)&(z<1.0),-(x+.118),z-.865,'人',.050,'1c1826'); c.glow[o]=.2
    m(c.M('cordon'),'6a1018',.5*(np.abs((c.ang*26+z*50)%1-.5)<.15)); c.glow[c.M('juban')]=.35; k=c.M('tabi'); c.glow[k]=.25; m(c.M('rouge'),'e0705a',.35*st(.55,.8,c.n2))
    # l'abdomen : bandes jaunes et gris-bleu, flancs rouges
    k=c.M('abdo'); t=(y-.15)/.65; n=noise(c.pos,30,4)*.05; q=np.abs(((t+n*.5-.10*np.abs(x)/.2)*5.2)%1-.5); j=(np.floor((t+n*.5-.10*np.abs(x)/.2)*5.2)%2)<1; m(k&j&(t>.13),'e8c424',st(.30,.24,q)); m(k&~j&(t>.13),'5c8494',st(.24,.18,q)); low=1.13-.12*t+.05*np.sin(np.pi*np.clip(t,0,1))-.09; m(k,'b81c28',.95*st(.02,-.02,z-low+n*.6)*st(.45,.62,noise(c.pos*np.array([.6,1,1]),14,6)+.12)*(t>.2)); m(k,'fff4b0',.35*st(.6,.95,c.nz)*(t>.15)); c.glow[k]=.26
    # les pattes : un anneau jaune a chaque segment
    k=c.M('patte')
    for q in OS:
        for p0,p1,U0 in((q[4:7],q[7:10],(.42,.60)),(q[7:10],q[10:13],(.30,.46,.72,.86)),(q[10:13],q[13:16],(.12,.34))):
            p0,p1=np.array(p0),np.array(p1); d=p1-p0; L=np.linalg.norm(d); u=(c.pos-p0)@d/L/L; e=np.linalg.norm(c.pos-p0-np.clip(u,0,1)[:,None]*d,axis=1); near=k&(e<.085)
            for i in range(0,len(U0),2): m(near,'e8c424',st(.012,-.012,np.abs(u-(U0[i]+U0[i+1])/2)-(U0[i+1]-U0[i])/2))
    m(k,'8a90b8',.30*st(.4,.95,c.nz)); c.glow[k]=.18
    h=c.M('hair'); q=noise(np.stack([x,y,z*.08],1),110,3); m(h,'5a4a78',.50*st(.62,.80,q)); m(h,'0a080e',.5*st(.42,.25,q)); k=c.M('epingle'); m(k,'fff0b0',.6*st(.5,.95,c.nz)); c.glow[k]=.25; k=c.M('yeux'); m(k,'5a0010',.8*st(.2,-.6,c.nz)); m(k,'ffd0c0',.9*st(.55,.85,c.nz)); k=c.M('croc'); m(k,'7a1828',.8*st(1.640,1.615,z)*(z>1.55)); m(k,'6a5a78',.4*st(.3,.9,c.nz)); c.glow[k]=.2
def mine(o,c,t): o.data.shape_keys.key_blocks['Eveil'].value=1 if c in('Drop','Spin') else 0
_BAS=((.36,-.20,1.04),(.10,-.75,-.8),(.3,-.9,.4),(.7,.5,-.3)); _INV=((-.32,-.46,1.32),(-.10,-1,.10),(-.6,.1,1),(-.9,.3,-.6)); _G=((.26,-.50,1.42),(-.15,-.8,.7),(.2,-.6,-1),(.9,.2,-.5)); _D=((-.26,-.50,1.42),(.15,-.8,.7),(-.2,-.6,-1),(-.9,.2,-.5)); _H=lambda g,d:dict(L=g,R=d)
VUES=[({},_H(_BAS,_INV),(1.7,-6.0,1.55),(0,-.02,1.00),52,(900,960),''),({},_H(_BAS,_INV),(-3.0,5.4,2.0),(0,.12,.98),52,(900,960),''),(dict(look=(0,2,-5)),_H(_BAS,_INV),(.34,-1.45,1.80),(0,-.05,1.76),62,(700,960),''),(dict(slean=10,look=(-3,0,7)),_H(_G,_D),(.30,-1.40,1.74),(0,-.1,1.72),62,(700,960),'Eveil')]
