"""La femme-araignee (jorogumo) : de face, une dame en kimono noir ; dans son dos, un cocon de soie ou des mains poussent encore, et pour pattes six immenses doigts crochus.
Le corps, le visage et le kimono viennent de filandre_corps.py ; ici, les doigts, le cocon et la ceinture. Les doigts auront leurs propres os (« pattes » sur l'objet)."""
import filandre_corps as f_
from filandre_corps import *
MATS={**f_.MATS,'doigt':('e6d2c8','skin'),'ongle':('5a0c1c','plain'),'bague':('e4bc4a','metal'),'abdo':('b9b4bc','plain'),'filiere':('8e8a98','plain'),'lacet':('a01c30','cloth'),'obi':('7a1226','cloth'),'cordon':('e4bc4a','cloth')}
UVK={**f_.UVK,'doigt':1.15,'ongle':1.0,'bague':.6}
# base, grosse articulation, derniere articulation, bout : les phalanges raccourcissent, la derniere revient vers elle
DOIGTS=[((.085,.140,1.365),(.440,-.150,1.860),(.860,-.700,1.060),(.690,-.530,.190)),((.100,.165,1.280),(.620,.190,1.840),(1.180,.280,1.020),(.930,.245,.190)),((.085,.175,1.195),(.440,.620,1.720),(.820,1.230,.980),(.650,1.000,.190))]
def doigts(b):
    for s in(-1,1):
        for k,q in enumerate(DOIGTS):
            a,g,c,e=(V((p[0]*s,p[1],p[2])) for p in q); n0=len(b.v); out=V((e.x-a.x,e.y-a.y,0)).normalized(); P=[]; R=[]; m=[1.28,1.42,1.28][k]
            # (dos du doigt : bombe entre deux articulations, replie net sur elles)
            for i,(p0,p1,T_,creux) in enumerate(((a,g,((.0,.048),(.14,.056),(.34,.054),(.58,.046),(.80,.048),(.92,.058)),.030),(g,c,((.0,.064),(.09,.057),(.28,.045),(.52,.043),(.77,.041),(.91,.050)),.040),(c,e,((.0,.055),(.10,.049),(.30,.039),(.55,.040),(.78,.042),(.92,.033),(.985,.018),(1.0,.006)),.085))):
                d=(p1-p0).normalized(); u=(out-d*out.dot(d)).normalized() if i else (Z-d*d.z).normalized()
                for t,r in T_: P.append(p0.lerp(p1,t)+u*creux*math.sin(math.pi*t)*(1 if i!=1 else .8)); R.append((r*m,r*m*1.06))
            b.tube('doigt',P,R,CH,n=10,up=out.cross(Z))
            # l'ongle : long, courbe, plante sur le dos de la derniere phalange, sa pointe griffe le sol
            d=(e-c).normalized(); u=(out-d*out.dot(d)).normalized(); w=d.cross(u).normalized(); L=[]
            for t,l,h,o in((-.165,.014,.004,.056),(-.145,.032,.006,.061),(-.070,.037,.008,.060),(.010,.035,.009,.046),(.080,.027,.009,.022),(.140,.015,.008,-.018),(.185,.002,.002,-.064)):
                p=e+d*t+u*o; L.append([p+w*l*m*x+u*(h*y-.010*abs(x)*l/.022) for x,y in((-1,-.6),(-.55,.55),(0,1),(.55,.55),(1,-.6),(0,-.5))])
            b.loft('ongle',L,CH)
            if (k==1 and s>0) or (k==0 and s<0):   # deux bagues : elle a ete mariee, au moins deux fois
                p=a.lerp(g,.55); d=(g-a).normalized(); uu=(Z-d*d.z).normalized(); p=p+uu*.029; b.tube('bague',[p-d*.013,p-d*.009,p+d*.009,p+d*.013],[(.040*m,)*2,(.056*m,)*2,(.056*m,)*2,(.040*m,)*2],CH,n=12,up=out.cross(Z)); b.ball('yeux',p+uu*.060*m,.016,CH,n=8,m=5)
            # un repli du kimono dont le doigt sort
            d=(g-a).normalized(); b.tube('rouge',[a+d*.015,a+d*.060,a+d*.070],[(.052*m,)*2,(.070*m,)*2,(.058*m,)*2],CH,n=10,up=out.cross(Z))
            OS.append((n0,0,0,len(b.v),*a,*g,*c,*e))
_abdomen=f_.abdomen
def abdomen(b):
    """un cocon de soie, ficele par le cordon de sa ceinture ; ce qu'il contient bouge encore"""
    _abdomen(b); A0,A1=V((0,.150,1.130)),V((0,.800,1.010)); d=(A1-A0).normalized(); u=X.cross(d)*-1; u=u if u.z>0 else -u; w={'hips':.35,'spine':.65}
    T_=(0,.07,.12,.20,.32,.46,.60,.74,.86,.94,1.); R_=(.040,.048,.090,.150,.200,.222,.214,.176,.118,.066,.034); ray=lambda t:float(np.interp(t,T_,R_))
    axe=lambda t:A0.lerp(A1,t)+u*.05*math.sin(math.pi*t)
    def tour(t0,pente,r=.0085,n=22):   # un lien qui fait le tour, plus ou moins penche
        P=[]
        for i in range(n+1): q=2*math.pi*i/n; t=t0+pente*math.sin(q+.6); k=ray(t)*.985+.004; P.append(axe(t)+X*k*1.04*math.cos(q)+u*k*.95*math.sin(q))
        b.tube('lacet',P,[(r,r)]*(n+1),w,n=5,up=d)
    tour(.27,.05); tour(.50,-.13); tour(.50,.13); tour(.75,.04)
    c=axe(.50)+u*(ray(.5)*.95+.012); b.ball('lacet',c,.022,w,n=8,m=5)
    for s_ in(-1,1): b.tube('lacet',lisse([c,c+X*.060*s_+u*.034-d*.01,c+X*.092*s_+u*.004+d*.01,c+X*.050*s_-u*.004+d*.012,c],11),[(.0075,.0075)]*11,w,n=5,up=u); b.tube('lacet',[c,c+X*.030*s_+d*.07+u*.004,c+X*.058*s_+d*.135-u*.024],[(.0075,.0075),(.0080,.0080),(.0105,.0105)],w,n=5,up=u)
    b.tube('filiere',[axe(1)-d*.03,axe(1)+d*.03,axe(1)+d*.085-Z*.012,axe(1)+d*.150-Z*.050],[(.036,.036),(.020,.020),(.012,.012),(.0015,.0015)],w,n=7,up=X)   # la soie se tord et s'effile
f_.abdomen=abdomen; f_.pattes=doigts; build=f_.build; fini=f_.fini
def detail(c):
    f_.detail(c); m=c.mix; k=c.M('doigt'); c.hd|=k; m(k,'ecd9d0',.7*c.one); n=noise(c.pos,30,5); m(k,'b8a0a8',.35*st(.52,.74,n)); m(k,'8a90a8',.40*st(.035,.0,np.abs(noise(c.pos*np.array([1,1,.45]),20,9)-.5)))
    for q in OS:
        a,g,e,f=(np.array(q[i:i+3]) for i in(4,7,10,13)); u=np.array([f[0]-a[0],f[1]-a[1],0]); u/=np.linalg.norm(u)
        for p,d0,r in((g,e-a,.105),(e,f-g,.092)):   # articulations rougies, plis en travers sur le dos
            d=d0/np.linalg.norm(d0); v=c.pos-p; h=v@d; near=k&(np.linalg.norm(v,axis=1)<r*2.6); m(near,'c07078',.55*np.exp(-(h/(r*.85))**2)); dos=st(-.2,.5,c.nx*u[0]+c.ny*u[1]+c.nz*.8)
            for o,am in((-.034,.5),(-.020,.75),(-.007,.9),(.007,.9),(.020,.75),(.034,.5)): m(near,'6a3a44',am*st(.0042,.0014,np.abs(h-o*r/.062-.0025*np.sin(noise(c.pos,40,2)*9)))*dos)
        d=(f-e)/np.linalg.norm(f-e); h=(c.pos-e)@d/np.linalg.norm(f-e); near=k&(np.linalg.norm(c.pos-e-np.clip(h,0,1)[:,None]*(f-e),axis=1)<.11); m(near,'c88088',.45*st(.62,.95,h)); w=np.linalg.norm(c.pos-f,axis=1); m(near,'a05060',.5*st(.24,.19,w)*st(.12,.16,w)*st(0,.5,c.nx*u[0]+c.ny*u[1]))
    c.glow[k]=.30; k=c.M('ongle'); m(k,'16080e',.9*st(.20,.03,c.z)); m(k,'e05068',.55*st(.55,.95,np.maximum(c.nz,np.hypot(c.nx,c.ny)*.8)*(.6+.4*c.n2))*(c.z>.12)); c.glow[k]=.25; c.glow[c.M('bague')]=.25
    # le cocon : des fils enroules en tous sens ; de l'interieur, des mains poussent
    k=c.M('abdo','filiere'); x,y,z=c.x,c.y,c.z; t=(y-.15)/.65; q=np.arctan2(x,z-1.13+.12*t); m(k,'c4bfc6'); m(k,'8a8494',.55*st(.40,.72,noise(c.pos,11,4)))
    for a_,f,col,am in((.55,34,'6e687c',.60),(-.75,29,'dcd8e0',.65),(.18,46,'7a7488',.45),(-.25,38,'eae6ec',.45)):   # chaque nappe a sa pente
        w=np.abs(((t+a_*q/np.pi*.5+.010*noise(c.pos,18,int(f)))*f)%1-.5); m(k,col,am*st(.17,.06,w)*st(.30,.55,noise(c.pos,9,int(f)+1)))
    m(k,'4a4456',.70*st(.24,.06,t)); m(k,'4a4456',.45*st(.86,1.08,t))
    for s_,cy,cz,a,g_ in((1,.40,1.115,.5,1.25),(-1,.47,1.110,-.45,1.3),(1,.61,1.045,1.0,1.05),(-1,.33,1.060,2.6,1.05),(-1,.64,1.030,-1.3,.95),(1,.33,1.010,-2.2,1.)):   # paume et cinq doigts
        U=((y-cy)*math.cos(a)+(z-cz)*math.sin(a))/g_; h=(-(y-cy)*math.sin(a)+(z-cz)*math.cos(a))/g_; d=np.hypot(U,h*.92)-.029
        for g,l in((-1.0,.054),(-.40,.078),(-.07,.085),(.26,.079),(.60,.063)): X1,Y1=math.sin(g)*l,math.cos(g)*l; e=np.clip((U*X1+h*Y1)/(l*l),0,1); d=np.minimum(d,np.hypot(U-X1*e,h-Y1*e)-.0098)
        i=k&(x*s_>.03); m(i,'4a4256',.62*st(.022,.0,np.abs(d-.004))); m(i,'e6e0e6',.55*st(.001,-.013,d))
    c.glow[k]=.22; k=c.M('lacet'); m(k,'5a0c18',.6*(np.abs(((x+z)*70+y*50)%1-.5)<.16)); c.glow[k]=.15
    # la ceinture : laque sombre, ecailles et filets d'or
    o=c.M('obi'); m(o,'7a1226'); q=z/.030; r_=np.floor(q); w=np.abs(((c.ang*.155/.034+.5*(r_%2))%1)-.5)*2+(q%1); m(o,'e4bc4a',.60*st(.075,.025,np.abs(w-1))*(y<.16)); m(o&(y<.16)&((np.abs(z-1.192)<.004)|(np.abs(z-1.068)<.004)),'e4bc4a'); m(o&(y>.165)&(z<.755)&(z>.742),'e4bc4a'); ecrit(c,o&(y>.19)&(x>.05)&(z<1.0),-(x-.118),z-.865,'糸しい',.170,'f0d080',vertical=True); ecrit(c,o&(y>.19)&(x<-.05)&(z<1.0),-(x+.118),z-.865,'人',.050,'f0d080'); m(c.M('bord'),'e4bc4a')
VUES=f_.VUES[:2]+[({},f_._H(f_._BAS,f_._INV),(-1.7,2.7,1.75),(-.05,.42,1.08),58,(900,960),''),f_.VUES[3]]
import doigts as d_
def langue(rig,o): d_.os_(rig,o)
def mine(o,c,t):
    """pour les planches : les yeux, puis les doigts"""
    rig=o.parent
    if 'doigt1a' not in rig.data.bones: langue(rig,o)
    o.data.shape_keys.key_blocks['Eveil'].value=1 if c=='Weave' and .15<t<1.4 or c=='Plunge' and .6<t<1.6 or c=='Flop' else 0; d_.poser(rig,o,c,t)
