"""La femme au long cou (rokurokubi) : une dame tres comme il faut, jusqu'a ce que son cou se deroule.
Le cou a ses propres os (cou1..cou9), que le jeu deplace en direct ; la forme « Gueule » ouvre une bouche pleine de dents."""
from nuit import *
YOKAI='etirette'
META=dict(name='Madame Étirette',era='Époque d’Edo',role='Curieuse de naissance, surtout des voisins',weapon='revolver',color='6a3a7c')
K=Skel(shx=.158,hip=.060,knee=.072,ank=.080,hand=.90,scale=.98)
STANCE=dict(hz=-.020,slean=2,hroll=3,sroll=-3,look=(4,2,3),fL=(.10,-.05,0,4,0),fR=(.10,.05,0,8,0))
MATS=dict(skin=('f6e6dc','skin'),face=('f6e6dc','skin'),cou=('f6e6dc','skin'),cil=('17101a','plain'),hair=('1c1822','hair'),kimono=('4a2a62','cloth'),bord=('2a1838','cloth'),juban=('f6efe4','cloth'),obi=('d8a63c','cloth'),cordon=('c8323c','cloth'),bois=('3a2018','wood'),lien=('c8323c','cloth'),tabi=('f8f4ec','cloth'),peigne=('e2b04a','metal'),corail=('e0483c','plain'),fleur=('f8d8e0','plain'),gueule=('4a0c18','plain'),levre=('c01c34','plain'),dent=('fbf4e0','plain'))
UVK=dict(face=5.,cil=.4,cou=1.1,obi=1.5,kimono=1.35,peigne=.8,corail=.5,fleur=.8,gueule=.8,dent=.6,levre=.7,bois=.7,lien=.5,juban=.8,bord=.7)
F=Tete(rows=[(1.632,.072,.016,.0),(1.637,.086,.027,.02),(1.651,.092,.041,.05),(1.677,.0920,.0585,.075),(1.704,.0915,.0720,.090),(1.732,.0900,.0795,.096),(1.760,.0885,.0815,.100),(1.788,.0915,.083,.102),(1.826,.089,.081,.102),(1.866,.071,.067,.088),(1.896,.036,.034,.050)],
    big=1.06,low=.008,oreilles=0,cou=0,ox=.0368,oz=1.7440,ow=.0242,oh=.0098,cap=.0062,ob=.0098,tilt=.0046,ri=.90,iris=('1a1018','3a2438','8a5a86'),blanc='f6eff0',ombreoeil='a890a8',fard='c8323c',fa=.62,fh=.0100,trait='17101a',tl=1.05,aile=1.35,cils=0,pli=.8,
    bz=1.7880,bo=.0310,bl=.0110,bt=.0034,barc=.0016,binc=.0020,bc='2a2030',mz=1.6720,mw=.0150,mc=7.0,lu=.0066,ll=.0082,lq=.45,lip='c01c34',reflet='f08a90',ra=.6,trl='4a0618',tm=.0005,
    nw=.96,nd=.0088,nz=1.7090,nl=.0290,joue=.0068,jz=1.709,mt=.0056,teint='fbeee6',ta=.95,rose='ee8a90',ra_=.30,ombre='d0a0a0',clair='fffaf6',lum=.56,grain=(.0215,1.6830))
T=[(.93,.150,.124,.008),(1.02,.140,.114,.004),(1.10,.130,.108,-.002),(1.19,.134,.106,-.006),(1.29,.148,.116,-.010),(1.41,.160,.114,-.002),(1.48,.146,.092,.010),(1.525,.086,.070,.010),(1.550,.056,.058,.004)]
J=[(1.00,.158,.134,.004,2),(1.10,.152,.130,-.001,1),(1.20,.156,.130,-.006,1),(1.30,.170,.136,-.008,2),(1.40,.182,.134,-.001,5),(1.47,.176,.118,.010,13),(1.520,.128,.100,.022,34),(1.545,.100,.092,.030,56)]
COU=[]; AXE=[]; GUEULE=[]; NR=28; NO=9; LC=.6; LG=1.1
def cou(b):
    """de la gorge a la tete : beaucoup d'anneaux, presque l'un sur l'autre, qui s'ecartent quand il s'etire"""
    P=[V((0,lerp(.010,-.022,k),lerp(1.512,1.672,k))) for k in(i/(NR-1) for i in range(NR))]; AXE[:]=[tuple(p) for p in P]; n0=len(b.v)
    b.loft('cou',[ring(p,.0465+.012*(1-k)**5,.0485+.010*(1-k)**5,12) for p,k in((p,i/(NR-1)) for i,p in enumerate(P))],{'neck':1},caps=(0,0)); COU[:]=[n0,len(b.v)]
def gueule(b):
    n0=len(b.v); zc=1.6660; w,h=.038,.034; S_=lambda x,z,d:F.peau(x,z,d)
    G=[(w*sp(math.cos(a),2.2),zc+h*sp(math.sin(a),2.2)*(.62 if math.sin(a)>0 else 1)) for a in(2*math.pi*i/18 for i in range(18))]
    q=lambda x,z,d:V((x,min(S_(x,max(z,1.640),0).y,HY-.066)-d,z)); b.loft('gueule',[[q(x*k,zc+(z-zc)*k,.004) for x,z in G] for k in(1,.55,.06)],HD,caps=(0,1)); b.tube('levre',[q(x,z,.004) for x,z in G+G[:1]],[(.0052,.0062)]*19,HD,n=6,up=Y)
    for haut in(1,-1):
        for i in range(7): x=(i-3)*.0098; k=1-(abs(i-3)/4.2)**2; z=zc+haut*h*(.60 if haut>0 else .95)*max(.25,k)**.5; l=.017 if haut>0 and i in(1,5) else .0105; b.loft('dent',[[q(x+a*.0046,z,.007+e*.003) for a,e in((-1,-1),(1,-1),(1,1),(-1,1))],[q(x+a*.0040,z-haut*l*.6,.008+e*.0026) for a,e in((-1,-1),(1,-1),(1,1),(-1,1))],[q(x+a*.0008,z-haut*l,.008+e*.0008) for a,e in((-1,-1),(1,-1),(1,1),(-1,1))]],HD)
    GUEULE[:]=[n0,len(b.v)]
def chignon(b):
    """coiffure haute a coques, laquee : bandeau du front, deux ailes, nuque, coque du dessus"""
    couronne(b,F,'hair',[(1.892,.022,0),(1.864,.0235,0),(1.842,.0235,6),(1.822,.0220,26),(1.800,.0200,48),(1.770,.0170,68),(1.742,.0130,80),(1.716,.0100,94),(1.690,.0080,108),(1.668,.0050,120),(1.660,-.004,122)],n=21)
    o=lambda c,r,n=10,m=6:b.loft('hair',[[V(c)+V((r[0]*math.sin(math.pi*i/m)*math.sin(t),-r[1]*math.sin(math.pi*i/m)*math.cos(t),-r[2]*math.cos(math.pi*i/m))) for t in(2*math.pi*j/n for j in range(n))] for i in range(m+1)],HD)
    o((0,HY-.034,1.897),(.074,.062,.046),12); o((0,HY+.092,1.742),(.066,.062,.072)); o((0,HY+.036,1.972),(.098,.052,.044),12)
    for s in(-1,1): o((.090*s,HY+.006,1.792),(.038,.078,.060))
    b.tube('cordon',[(0,HY+.030,1.922),(0,HY+.030,1.938)],[(.050,.044)]*2,HD,n=12,up=X)
    # epingles : deux longues en travers, un peigne, une grappe de fleurs qui pend
    for s in(-1,1): d=V((.92*s,-.18,.34)).normalized(); p=V((.040*s,HY+.024,1.964)); b.tube('peigne',[p,p+d*.150],[(.0030,.0030),(.0042,.0042)],HD,n=5,up=Y); b.ball('corail',p+d*.156,.0125,HD,n=8,m=5)
    b.loft('peigne',[[V((x,HY-.074-.004*k+.03*(x/.05)**2,1.925+z*k)) for x,z in((-.048,.0),(.048,.0),(.040,.024),(.0,.034),(-.040,.024))] for k in(0,1)],HD); b.box('peigne',(0,HY-.080,1.934),(.044,.005,.015),HD,bev=.3)
    c=V((-.108,HY-.050,1.838))
    for i,(dx,dz) in enumerate(((0,0),(-.010,-.026),(.012,-.022))):
        q=c+V((dx,-.010*i,dz)); b.loft('fleur',[[q+V((-.5*u,-u,0))*0+X*r*math.cos(t)*.75+Z*r*math.sin(t)-Y*u for t in(2*math.pi*j/10 for j in range(10)) for r in[k*(1 if int(round(t*10/(2*math.pi)))%2 else .62)]] for k,u in((.004,-.004),(.021,.004),(.020,.008),(.004,.006))],HD); b.ball('peigne',q-Y*.009,.0055,HD,n=6,m=3)
    for i in range(3): p=c+V((-.012+.012*i,-.012,-.044)); b.tube('peigne',[p+Z*.012,p-Z*(.034+.012*(i%2))],[(.0016,.0016)]*2,HD,n=4,up=X); b.ball('corail',p-Z*(.040+.012*(i%2)),.0070,HD,n=6,m=4)
def build(b):
    wT,wS=b.K.wT,b.K.wS; wC=lambda v:wS(v) if v.z<1.03 else wT(v)
    b.torso(T[1:],[(1.48,'juban'),(9,'skin')],n=16)
    # kimono : fourreau jusqu'aux chevilles, le pan gauche croise
    b.loft('kimono',[[V(((a+(.010 if 8<=j<=14 else 0)*(1 if i>2 else .5))*sp(math.sin(t),2.3),y-(q+(.008 if 0<j<5 else 0))*sp(math.cos(t),2.3),z+(.030*(1-math.cos(t))*.5 if i==8 else 0))) for j,t in enumerate(2*math.pi*j/22 for j in range(22))] for i,(z,a,q,y) in enumerate(((1.04,.152,.130,.003),(.98,.166,.140,.008),(.90,.178,.146,.012),(.78,.176,.144,.012),(.62,.166,.142,.010),(.44,.158,.142,.010),(.26,.160,.150,.012),(.125,.172,.164,.016),(.085,.176,.168,.016),(.095,.140,.134,.014)))],wS,caps=(0,0))
    b.loft('juban',[[V((a*sp(math.sin(t),2.3),.014-q*sp(math.cos(t),2.3),z)) for t in(2*math.pi*j/16 for j in range(16))] for z,a,q in((.13,.150,.144),(.062,.156,.150),(.070,.10,.096))],wS,caps=(0,1))
    b.shell('kimono',J,w=wC,n=21); D=draper(b)
    for pid,s,z,l,dx in(('juban',1,.004,.0170,-.012),('juban',-1,.007,.0170,-.012),('bord',1,.011,.0210,.010),('bord',-1,.017,.0210,.010)):
        P=[V((x*s,y,q)) for x,y,q in((0,.128,1.542),(.066,.112,1.552),(.104,.060,1.556),(.112,.000,1.545))]+[plastron(D,x*s,q,z) for x,y,q in((.056+dx,-.4,1.494),(.022+dx,-.4,1.448),(-.006+dx,-.4,1.38),(-.030+dx,-.4,1.29),(-.046+dx,-.4,1.20))]; P=[plastron(D,q.x,q.z,z) if q.y<-.045 else q for q in lisse(P,15)]; ruban(b,pid,P,wT,l,.004,dehors=dehors_col)
    # obi large, son cordon, et le noeud en coussin dans le dos
    b.belt('obi',1.130,.160,.138,h=.082,y=-.002,n=24,th=.012); b.belt('cordon',1.130,.170,.148,h=.010,y=-.002,n=24,th=.008); b.ball('cordon',(0,-.162,1.130),.017,wT,n=8,m=4); b.belt('juban',1.216,.160,.136,h=.012,y=-.003,n=22,th=.008)
    b.box('obi',(0,.182,1.170),(.118,.044,.090),wT,bev=.22); b.box('obi',(0,.186,1.262),(.112,.038,.024),wT,bev=.4); b.box('obi',(0,.176,1.040),(.082,.018,.062),wT,bev=.2)
    # manches : etroites a l'epaule, puis un long pan sous l'avant-bras
    b.arm('kimono',[(-.08,.046,.036),(-.040,.086,.078),(.02,.094,.086),(.12,.090,.078),(.20,.086,.070)],caps=(1,0),n=12)
    sac=lambda t,h,e,d:[b.K.SH+A*t-U*d+U*h*sp(math.cos(a),3.2)+S*e*sp(math.sin(a),2.4) for a in(2*math.pi*(i+.5)/12 for i in range(12))]
    b.loft('kimono',[sac(.17,.088,.068,.002),sac(.215,.150,.062,.060),sac(.24,.180,.056,.092),sac(.40,.184,.054,.098),sac(.436,.180,.052,.098),sac(.434,.166,.040,.098)],b.K.wA,'B',caps=(0,0)); b.loft('cordon',[sac(.425,.170,.042,.098),sac(.444,.172,.046,.098),sac(.442,.150,.030,.098),sac(.30,.12,.024,.07)],b.K.wA,'B',caps=(0,1))
    b.arm('skin',[(.32,.040,.036),(.44,.038,.032),(.50,.034,.028),(.53,.034,.027)],n=10); b.hand('skin',fat=.92)
    jambe(b,'tabi',[(.300,.040,.046,.004),(.18,.040,.048,.003),(.105,.040,.048,.0)]); geta(b,k=.92,L=.96)
    F.visage(b); chignon(b); gueule(b); F.grandir(b); cou(b)
    for q,d in((COU,LC),(GUEULE,LG)):
        for i in range(*q): x,y,z=b.v[i]; b.v[i]=(x,y-d,z)   # peints a l'ecart : ni l'ombre du menton sur le cou, ni celle de la bouche sur le visage
def fini(o):
    for i in range(*COU): o.data.vertices[i].co.y+=LC
    P=[v.co.copy() for v in o.data.vertices]; o.shape_key_add(name='Basis'); k=o.shape_key_add(name='Gueule'); B=o.data.shape_keys.key_blocks['Basis']
    for i in range(*GUEULE): p=P[i]+Y*LG; q=V((p.x*.4,HY-.03+(p.y-HY)*.1,1.66+(p.z-1.66)*.4)); B.data[i].co=q; o.data.vertices[i].co=q; k.data[i].co=p
    for i in range(*COU): B.data[i].co=P[i]; k.data[i].co=P[i]
    k.value=0; o['cou']=COU; o['axe']=[x for p in AXE for x in p]
def langue(rig,o):
    """neuf os cote a cote, de la gorge a la nuque ; chaque anneau suit les deux plus proches (sixieme sens : le premier tient au buste, le dernier a la tete)"""
    a=list(o['axe']); P=[V(a[i:i+3]) for i in range(0,len(a),3)]; n0,n1=o['cou']; bpy.context.view_layer.objects.active=rig; bpy.ops.object.mode_set(mode='EDIT'); E=rig.data.edit_bones; pas=(NR-1)/(NO-1)
    for i in range(NO): t=i*pas; p=P[int(t)].lerp(P[min(int(t)+1,NR-1)],t%1); e=E.new(f'cou{i+1}'); e.head=p; e.tail=p+Z*.05; e.roll=0; e.parent=E['chest']
    bpy.ops.object.mode_set(mode='OBJECT'); G=[o.vertex_groups.new(name=f'cou{i+1}') for i in range(NO)]; m=(n1-n0)//NR
    for g in o.vertex_groups:
        if not g.name.startswith('cou'): g.remove(range(n0,n1))
    for r in range(NR):
        t=r/pas; i=min(NO-2,int(t)); f=t-i; f=f*f*(3-2*f)*.5+f*.5; ids=list(range(n0+r*m,n0+(r+1)*m)); f<1 and G[i].add(ids,1-f,'REPLACE'); f>0 and G[i+1].add(ids,f,'REPLACE')
def detail(c):
    X_,Z_,A_,fv=F.portrait(c); m=c.mix; x,y,z,ax=c.x,c.y,c.z,c.ax; uni(c,MATS,'kimono','bord','juban','obi','cordon','tabi'); g=lambda u,v:np.exp(-u*u-v*v)
    n=c.M('cou'); c.hd|=n; m(n,F.teint,1.); m(n,'b886c0',.70*st(.0016,.0006,np.abs(((z-1.512+.12*(y+.006))%.0230)-.0115))); c.glow[n]=.62; s=c.M('skin'); m(s,F.teint,.8*c.one); c.glow[s]=.66; c.glow[c.M('face')&(Z_>1.800)]=.80
    # kimono : des grues au long cou, en vol, et la brume du bas
    k=c.M('kimono'); arm=k&(ax>.19)&(z>.98); m(k,'7a4a92',.45*st(.7,.1,z)); m(k,'2c1840',.45*st(1.15,1.5,z)); u=np.where(arm,c.tarm*1.0,c.ang*.165); v=np.where(arm,y*1.0+.4,z); P_=.190; r=np.floor(v/P_); a=u/P_+.5*(r%2); i=np.floor(a); uu=(a-i-.5)*P_; vv=(v/P_-r-.5)*P_; e=np.where((i+r)%2>0,1.,-1.); uu=uu*e; al=((v<.88)|(arm&(ax>.24)))*1.; uu=uu*.80; vv=vv*.80
    B_=lambda d,w=.0012:st(w,-w,d); seg=lambda x0,y0,x1,y1,w0,w1:(lambda t:np.hypot(uu-x0-(x1-x0)*t,vv-y0-(y1-y0)*t)-(w0+(w1-w0)*t))(np.clip(((uu-x0)*(x1-x0)+(vv-y0)*(y1-y0))/((x1-x0)**2+(y1-y0)**2),0,1))
    for q,col in((seg(-.010,-.002,.014,.004,.0085,.0055),'f6efe4'),(seg(.014,.004,.046,.020,.0034,.0024),'f6efe4'),(seg(-.004,.002,-.016,.040,.0095,.0010),'f6efe4'),(seg(.002,.002,.012,.040,.0080,.0010),'f6efe4'),(seg(-.016,-.004,-.042,-.012,.0028,.0010),'2a1838'),(seg(-.0165,.036,-.018,.046,.0030,.0006),'2a1838'),(seg(.0125,.036,.014,.046,.0030,.0006),'2a1838'),(seg(.044,.021,.048,.022,.0030,.0022),'d83a3a'),(seg(.049,.021,.058,.017,.0014,.0004),'e2b04a')): m(k,col,.92*B_(q)*al)
    m(k&(z<.18),'e2b04a',.85*(np.abs(z-.150-.006*np.sin(c.ang*12))<.0024)); c.glow[k]=.16
    # obi : ecailles tissees ; dans le dos, « folle de toi », mot a mot « jusqu'au cou »
    o=c.M('obi'); q=z/.030; r=np.floor(q); a=c.ang*.155/.034+.5*(r%2); w=np.abs((a%1)-.5)*2+(q%1); m(o,'a86c1c',.75*st(.10,.03,np.abs(w-1))); m(o,'f6dc90',.35*st(.6,.2,w)); d=o&(y>.215)&(z>1.09)&(z<1.25); m(d,'8a1c2c'); ecrit(c,d,-x,z-1.170,'首ったけ',.062,'f8e4a8',large=.205); m(o&(y>.215)&((np.abs(z-1.094)<.004)|(np.abs(z-1.246)<.004)),'f8e4a8'); c.glow[o]=.2
    m(c.M('bord'),'5a3a78',.5*st(.5,.8,c.n2)); j=c.M('juban'); c.glow[j]=.35; m(c.M('cordon'),'7a1420',.5*(np.abs((c.ang*26+z*50)%1-.5)<.15))
    h=c.M('hair'); m(h,'5a4a78',.75*st(.52,.95,np.sin(Z_*52+x*6)*.25+c.nz*.55+.25)); m(h,'0a080e',.5*st(.45,.2,c.n3)); p=c.M('peigne'); m(p,'fff0b0',.6*st(.5,.95,c.nz)); w=c.M('corail'); m(w,'ffd0c0',.7*st(.5,.9,c.nz)); c.glow[w]=.4; f=c.M('fleur'); m(f,'e87898',.6*st(.9,.2,c.n2)); c.glow[f]=.4
    q=c.M('gueule'); m(q,'1a0408',.9*st(.030,.008,np.hypot(x,(z-1.662)))); m(q,'b03048',.8*g(x/.018,(z-1.644)/.009)); c.glow[c.M('dent')]=.5; c.glow[c.M('levre')]=.35; m(c.M('levre'),'f07a88',.5*st(.3,.9,c.nz)); t=c.M('tabi'); c.glow[t]=.3; m(c.M('bois'),'7a4a30',.4*st(.5,.9,c.nz))
def mine(o,c,t): o.data.shape_keys.key_blocks['Gueule'].value=1 if c=='Stretch' and .5<t<1.4 else 0
