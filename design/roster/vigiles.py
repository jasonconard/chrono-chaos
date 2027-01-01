"""Le service de securite de l'hotel capsule (Karaoke-cho, l'infiltration) : uniforme, lampe, talkie et coiffes communs aux trois.
La coiffe est a part (coiffes.py), car un casque saute a la premiere balle : le jeu prend la tete nue, TETE=nue build.py ;
TETE=casquette (d'origine) ou casque, pour les planches."""
from nuit import *
from machines import trousseau_porte
COIFFE=os.environ.get('TETE','casquette')
MATS=dict(skin=('e6ba94','skin'),face=('e6ba94','skin'),cil=('17120f','plain'),sourcil=('1c1716','hair'),hair=('1f1b20','hair'),chemise=('9fbdd6','cloth'),gilet=('26345a','cloth'),pant=('25304e','cloth'),cravate=('14808a','cloth'),ceinture=('1a1a20','leather'),poche=('1d2846','cloth'),shoe=('1b1a1f','leather'),sole=('3a3a40','plain'),noir=('1e2026','plain'),lampe=('fff06a','glow'),alu=('b4bcc6','metal'),laiton=('e0b04a','metal'),badge=('fdfaf0','plain'),voyant=('ff5a3a','glow'),gant=('f2f0ea','cloth'),
    toile=('26345a','cloth'),tour=('14808a','cloth'),visiere=('17181d','plain'),coque=('eef1f2','plain'),bande_=('26345a','plain'),joint=('1e2026','plain'),sangle=('1e2026','leather'))
UVK=dict(face=5.,cil=.4,sourcil=1.4,badge=3.6,sole=.5,lampe=1.2,voyant=.4,noir=.7,alu=.6,laiton=.8,gilet=2.0,coque=1.5,visiere=.6,joint=.4,sangle=.5,tour=1.2)
BANDE='d9f25a'

# ================= coiffes =================
def casquette(b,tilt=(-3,-4)):
    """casquette plate de vigile : tour turquoise, ecusson, visiere vernie"""
    i0=len(b.v); y0=HY+.004; n=26; q=lambda a,c,z,h=0:[V((a*math.sin(t),y0-c*math.cos(t),z+h*math.cos(t))) for t in(2*math.pi*i/n for i in range(n))]
    b.loft('tour',[q(.092,.110,1.806,.006),q(.1005,.1185,1.805,.006),q(.1015,.1195,1.840,.008)],HD,caps=(0,0))
    b.loft('toile',[q(.0995,.1175,1.839,.008),q(.1085,.1265,1.848,.012),q(.1260,.1460,1.880,.022),q(.1265,.1465,1.889,.023),q(.1180,.1360,1.908,.022),q(.0650,.0750,1.922,.010),q(.004,.005,1.924,0)],HD,caps=(0,1))
    b.loft('visiere',[q(.1012,.1192,1.838,.008),q(.1040,.1220,1.839,.008),q(.1040,.1220,1.846,.009),q(.1012,.1192,1.847,.009)],HD,caps=(0,0))
    R=[]
    for k in range(13):
        t=math.radians(-60+120*k/12); u=k/6-1; L=.060*math.sqrt(max(0,1-abs(u)**2.6)); a=V((.1000*math.sin(t),y0-.1180*math.cos(t),1.815+.006*math.cos(t))); d=V((math.sin(t)*.30,-1,-.42)).normalized(); R.append([a+Z*.001,a+d*L*.5+Z*.004,a+d*L,a+d*(L+.001)-Z*.006,a+d*L*.5-Z*.004,a-Z*.007])
    b.loft('visiere',R,HD)
    disc(b,'laiton',(0,y0-.1225,1.862),(0,-1,.30),((-.006,.021),(.004,.021),(.007,.013)),HD,m=8); b.ball('tour',(0,y0-.1305,1.864),.0085,HD,n=7,m=3,sq=(1,.5,1))
    pencher(b,i0,Rx(tilt[0])@Ry(tilt[1]),(0,0,0),1.83)
def casque(b,coque='coque',bande='bande_'):
    """casque d'intervention : bol clair, ecusson, bande reflechissante, jugulaire"""
    a,c,z=.1185,.1370,1.752; casque_scooter(b,coque,bande,a=a,c=c,z=z); y=HY+.006
    disc(b,'laiton',(0,y-c*.985,1.858),(0,-1,.42),((-.006,.021),(.004,.021),(.007,.013)),HD,m=8); b.ball(bande,(0,y-c*.985-.0065,1.861),.0085,HD,n=7,m=3,sq=(1,.5,1))
    for s in(-1,1): disc(b,'joint',(s*.1135,y+.004,1.800),(s,0,.10),((-.006,.016),(.006,.016),(.009,.009)),HD,m=9)
def coiffer(b): {'casque':casque,'casquette':casquette}.get(COIFFE,lambda b:0)(b)
def peindre_coiffe(c,X_,Z_,trait='26345a',coque='coque'):
    m=c.mix; k=c.M(coque); y=c.y; m(k,'f2f4f4',.8); q=k&(np.abs(X_)<.026)&(Z_>1.84)&(y<HY+.045); m(q,trait); q&=np.abs(X_)>.016; m(q,'f2f4f4'); q=k&(np.abs(np.abs(X_)-.022)<.0035)&(Z_>1.84)&(y<HY+.045); m(q,trait)
    a=np.arctan2(X_,-(y-HY)); t=k&(np.abs(Z_-1.822)<.011)&(np.abs(a)>.95); m(t,BANDE); c.glow[t]=.75
    d=k&(y>HY+.05); ecrit(c,d,-X_,Z_-1.786,'警備',.046,'26345a'); m(k,'9aa4ac',.5*st(.62,.80,c.n1))
    k=c.M('toile'); m(k,'16203c',.5*st(.2,-.6,c.nz)); k=c.M('tour'); m(k,'0c5a62',.4*st(.5,.8,c.n1)); k=c.M('visiere'); m(k,'8a94a4',.6*st(.75,.98,c.nz))

# ================= equipement =================
def lampe(b,D,x=.108,z=1.400,w=CH,pid='noir'):
    """lampe torche coudee, pincee a l'epaule : le faisceau part de la, les mains restent libres"""
    p=longe(D,x,-.3,z,.016); d=V((.02,-1,-.10)).normalized(); b.tube(pid,[p-Z*.062+Y*.002,p-Z*.010,p+Z*.012],[(.0165,.0165),(.0165,.0165),(.0175,.0175)],w,n=9,up=Y)
    disc(b,pid,p+Z*.012-d*.014,d,((0,.016),(.012,.0225),(.046,.0225),(.050,.0265),(.062,.0265)),w,m=12); disc(b,'alu',p+Z*.012+d*.047,d,((0,.0255),(.0025,.0275),(.005,.0230)),w,m=12); disc(b,'lampe',p+Z*.012+d*.0485,d,((0,.0215),(.002,.0200),(.004,.006)),w,m=12)
def talkie(b,D,x=-.100,z=1.325,w=CH):
    """talkie-walkie sur la poitrine, antenne et fil tortille jusqu'a l'epaule"""
    p=longe(D,x,-.3,z,.019); b.box('noir',p,(.0265,.0160,.044),w,bev=.16); b.tube('noir',[p+V((-.016,0,.040)),p+V((-.017,.002,.090)),p+V((-.018,.006,.132))],[(.0070,.0070),(.0060,.0060),(.0042,.0042)],w,n=6,up=X); b.ball('voyant',p+V((.014,-.013,.046)),.0055,w,n=6,m=3); b.box('alu',p+V((.0,-.0165,.018)),(.0165,.0016,.0105),w,bev=.1)
    for i in range(3): b.box('alu',p+V((0,-.0165,-.008-.010*i)),(.0160,.0014,.0024),w,bev=.0)
def ceinturon(b,a,c,y,z=1.045,n=20):
    """ceinture, boucle, pochette, matraque et trousseau : les cles s'entendent avant le garde"""
    w=b.K.wT; b.belt('ceinture',z,a,c,h=.020,y=y,n=n,th=.010); b.box('laiton',(0,y-c-.012,z),(.023,.005,.018),w,bev=.15); D=draper(b)
    p=longe(D,.100,-.3,z-.010,.014); b.box('ceinture',p,(.028,.016,.032),w,bev=.16); b.ball('laiton',p+V((.003,-.018,.008)),.005,w,n=6,m=3)
    p=D((-.20,.02,z),.016); b.tube('noir',[p+V((.0,0,.050)),p+V((-.004,.004,-.05)),p+V((-.018,.016,-.215))],[(.0150,.0150),(.0140,.0140),(.0125,.0125)],b.K.wS if z<.9 else {'hips':.75,'thigh.R':.25},n=8,up=Y)
def col(b,pid='chemise',z=1.522,k=1.0):
    b.loft(pid,[ring((0,y,z+h),r*k,r*1.06*k,16) for h,r,y in((0,.080,.006),(.010,.092,.006),(.034,.080,.0),(.060,.0735,-.005),(.059,.062,-.005))],{'chest':.7,'neck':.3},caps=(0,0))
    for x in(-1,1): b.plate(pid,[(.005*x*k,-.088*k,z+.034),(.050*x*k,-.070*k,z+.062),(.082*x*k,-.074*k,z+.018),(.046*x*k,-.118*k,z-.024)][::x],.007,(.3*x,-1,.4),CH)
def cravate(b,D,bas=1.20,d=.006,larg=1.0,z=1.522):
    P=[D((0,-.3,q),d) for q in np.linspace(z-.022,bas,6)]; b.ball('cravate',D((0,-.3,z-.010),d+.006),.0165*larg,CH,n=7,m=4,sq=(1,.7,1)); ruban_large(b,'cravate',P,[l*larg for l in(.010,.0155,.019,.022,.024,.003)],b.K.wT,.003)
def epaulettes(b,D,pid='poche',or_='laiton'):
    for s in(-1,1): q=[D((x*s,y,1.53),.006,(x*s*.8,0,1.36)) for x,y in((.095,.004),(.135,.004),(.172,.006))]; ruban(b,pid,q,CH,.0190,.0035,dehors=lambda p:Z); b.ball(or_,q[0]+Z*.006,.0062,CH,n=6,m=3)
def peindre_uniforme(c,dos='警備',bandes=(1.130,),h=.185,zt=1.262,gilet='gilet',lat=.108,galon='14808a'):
    """bandes reflechissantes et mot dans le dos ; elles luisent un peu : on voit le garde de loin dans le noir"""
    m=c.mix; x,y,z,ax=c.x,c.y,c.z,c.ax; g=c.M(gilet)
    for q in bandes: k=g&(np.abs(z-q)<.0165); m(k,'8a9a30'); k=g&(np.abs(z-q)<.0145); m(k,BANDE); k2=g&(np.abs(z-q)<.0050); m(k2,'f2f6ee'); c.glow[k]=.75
    k=g&(np.abs(ax-lat)<.0125)&(z>bandes[0]+.016); m(k,BANDE); c.glow[k]=.75; m(g&(np.abs(ax-lat)<.0042)&(z>bandes[0]+.016),'f2f6ee')
    d=g&(y>.03)&(ax<lat-.012); ecrit(c,d,-x,z-zt,dos,h,'f4f6f0',vertical=True); c.glow[d]=np.maximum(c.glow[d],.3)
    p=c.M('pant'); lg=np.interp(z,[0,.12,.53,.965],[c.kx[0],c.kx[0],c.kx[1],c.kx[2]]); s_=np.abs(np.arctan2(ax-lg,-y)-1.57); m(p&(z<.96),galon,st(.17,.13,s_)); m(p,'141c32',.4*(np.abs(np.arctan2(ax-lg,-y))<.035)*(z<.90)*(y<0))
    c.glow[c.M('lampe')]=1.; k=c.M('shoe'); m(k,'7a8290',.5*st(.70,.97,c.nz)); k=c.M('sole'); m(k,'1a1a1e',.6*st(.5,.7,c.n1))
def jambieres(K): return (K.ank,K.knee,K.hipx+.012)
def luire(o,cote=256,force=.8):
    """ce qui reflechit (bandes, verre de la lampe) brille dans le noir : une petite image emissive, tiree de la peinture"""
    nt=o.data.materials[0].node_tree; im=next(n.image for n in nt.nodes if n.type=='TEX_IMAGE'); w,h=im.size; a=np.empty(w*h*4,np.float32); im.pixels.foreach_get(a); a=a.reshape(h,w,4)[:,:,:3]
    k=st(.40,.48,np.minimum(a[:,:,0],a[:,:,1])-a[:,:,2])[:,:,None]; q=w//cote; e=(a*k).reshape(cote,q,cote,q,3).mean((1,3)); i=bpy.data.images.new('lueur_'+o.name,cote,cote,alpha=False); i.pixels.foreach_set(np.concatenate([e,np.ones((cote,cote,1))],2).astype(np.float32).ravel()); i.pack()
    t=nt.nodes.new('ShaderNodeTexImage'); t.image=i; b=nt.nodes['Principled BSDF']; nt.links.new(t.outputs[0],b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value=force; print('LUEUR',o.name,round(float((k>.5).mean())*100,1),'% de la peinture')
