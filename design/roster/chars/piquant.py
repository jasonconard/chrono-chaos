from menagerie import *
META=dict(name='Anatole Piquant',era='Far West',role='Cherche un câlin depuis 1871',weapon='revolver',color='4f8a4a')
K=Skel(shx=.186,hip=.086,knee=.140,ank=.168,hand=1.10,scale=1.02)
PUSH=(0,-.030,0); GAP=.03
STANCE=dict(hz=-.045,slean=5,hroll=-3,sroll=4,look=(-3,3,-7),fL=(.24,-.11,0,14,0),fR=(.24,.11,0,24,0))
MATS=dict(vert=('4f8f4c','plain'),creux=('3a7040','plain'),oeil=('fff6e0','plain'),paup=('5fa058','plain'),epine=('fbf0c8','plain'),petale=('f0428a','plain'),coeur=('ffd23a','plain'),poncho=('35406e','cloth'),frange=('e8b04a','cloth'),chemise=('d8c4a0','cloth'),pant=('7a5234','cloth'),cuir=('5a3420','leather'),botte=('8a4a28','leather'),sole=('1c1410','plain'),laiton=('e0aa48','metal'),acier=('b0b4ba','metal'),bois=('b98a58','wood'),corde=('d8c8a0','plain'))
UVK=dict(oeil=2.4,vert=1.2,epine=.3,petale=1.0,sole=.5,laiton=.7,acier=.6,bois=1.3,corde=.4)
C_,Q_,R_=(.0430,-.1060,1.7800),(.30,-1,.0),.0300
T=[(.90,.10,.085,.005),(.955,.158,.118,.005),(1.03,.153,.114,.0),(1.10,.146,.110,-.004),(1.20,.160,.116,-.004),(1.31,.184,.132,.0),(1.41,.192,.132,.010),(1.485,.168,.110,.018),(1.535,.100,.085,.012),(1.56,.070,.070,.0)]
def tete(b):
    """un cierge de Virginie : colonne cannelee, deux moignons de bras a la place des oreilles"""
    n=24; R=[ring((0,y,z),a,c,n,e=2.1) for z,a,c,y in((1.515,.070,.070,.0),(1.560,.074,.074,-.002),(1.605,.082,.082,-.010),(1.655,.093,.095,-.020),(1.715,.098,.101,-.026),(1.775,.099,.102,-.028),(1.830,.093,.096,-.026),(1.872,.076,.080,-.022),(1.898,.048,.052,-.018),(1.908,.016,.018,-.016))]; b.loft('vert',cotes_(R,n,.045),cou_tete,caps=(0,1))
    for s,z0,h in((1,1.735,.105),(-1,1.690,.078)): P=lisse([V((.076*s,-.012,z0)),V((.128*s,-.012,z0+.004)),V((.150*s,-.012,z0+.040)),V((.152*s,-.012,z0+h))],7); b.loft('vert',cotes_(chain(P+[P[-1]+Z*.020],[(.030,.030),(.032,.032),(.034,.034),(.035,.035),(.035,.035),(.034,.034),(.028,.028),(.008,.008)],12,Y),12,.06),HD)
    oeil(b,C_,Q_,R_,.032,.46,.30); b.ball('vert',(0,-.128,1.738),.0165,HD,n=8,m=5,sq=(1.15,.9,1))
    # sourcils d'aiguilles, inquiets ; piquants sur les cotes
    L=[((.016+.013*i,-.132+.003*i+.0020*i*i,1.832-.0028*i*i),(.35+.18*i,-.75,.62-.22*i),.026) for i in range(5)]; epines(b,'epine',L,HD,'B',.0032)
    I=[]
    for k in range(12):
        t=2*math.pi*k/12
        for j,z in enumerate((1.640,1.700,1.760,1.820,1.866)):
            f=-math.cos(t); 
            if f<-.55 and z<1.85: continue
            z+=.022*(k%2); a=float(np.interp(z,(1.605,1.655,1.715,1.775,1.830,1.872,1.898),(.084,.096,.101,.102,.096,.080,.050))); d=V((math.sin(t),-math.cos(t),.25+(z>1.85)*.6)); I.append(((a*math.sin(t),-.026-a*math.cos(t),z),d,.028))
    epines(b,'epine',I,HD)
    epines(b,'epine',[((.152*s+dx*.030,-.012+dy*.030,z),(dx,dy,.3),.024) for s,z in((1,1.80),(1,1.835),(-1,1.735),(-1,1.765)) for dx,dy in((1,0),(-1,0),(0,-1),(0,1))],HD); fleur_cactus(b,(.012,-.020,1.900),k=1.12,d=(.10,-.16,1))
def bras_cactus(b,t0=.02):
    n=14; R=[ring(b.K.SH+A*t,a,c,n,U,S,2.0) for t,a,c in((t0,.070,.066),(.12,.066,.062),(.21,.060,.055),(.275,.060,.054),(.35,.062,.055),(.43,.056,.048),(.495,.048,.040),(.53,.044,.036))]; b.loft('vert',cotes_(R,n,.06),b.K.wA,'B',caps=(0,0))
    epines(b,'epine',[(b.at(t,u*.060,q*.054),U*u+S*q+A*.25,.022) for t in(.26,.32,.38,.44) for u,q in((1,0),(-.7,-.7),(.6,-.8),(-1,.1))],b.K.wA,'B')
def poncho(b,fr=True):
    """poncho court : pointes devant et derriere, echancre sur les cotes, deux manches larges ; les bras restent libres"""
    n=28; wT,wS=b.K.wT,b.K.wS; w=lambda v:wT(v) if v.z>1.03 else {'hips':1}
    def g(z0,z1,a,c,y,e=2.3,d=0): return [V(((a+d)*sp(math.sin(t),e),y-(c+d)*sp(math.cos(t),e),lerp(z0,z1,abs(math.sin(t))**1.3))) for t in(2*math.pi*i/n for i in range(n))]
    rows=[(1.578,1.578,.088,.084,.0),(1.584,1.584,.100,.096,.0),(1.548,1.552,.122,.108,.004),(1.500,1.512,.184,.134,.012),(1.420,1.440,.214,.156,.008),(1.320,1.345,.216,.166,.0),(1.200,1.250,.206,.170,-.004),(1.080,1.170,.198,.172,-.004),(1.000,1.120,.196,.174,-.002)]
    b.loft('poncho',[g(*r) for r in rows]+[g(*rows[-1][:2],*rows[-1][2:],d=-.010),g(1.10,1.19,.196,.170,-.004,d=-.014)],w,caps=(0,0))
    b.arm('poncho',[(-.085,.060,.056),(-.050,.104,.098),(.0,.122,.116),(.08,.130,.124),(.17,.140,.132),(.205,.146,.138),(.203,.136,.128),(.10,.110,.104)],caps=(1,0),n=14)
    if fr:   # frange au bord
        for i in range(n): p=g(*rows[-1])[i]; q=(p-V((0,0,p.z))).normalized(); t=X*(-q.y)+Y*q.x; b.part('frange',[p+t*.013+Z*.006,p-t*.013+Z*.006,p-Z*.034+q*.003,p-q*.006],[[0,1,2],[1,0,3],[0,2,3],[2,1,3]],w)
def build(b):
    b.torso(T,[(1.03,'pant'),(9,'chemise')],n=16); poncho(b); D=draper(b); bras_cactus(b); b.hand('vert',fingers=((.013,1.06),(-.031,1.0)),fat=1.12); epines(b,'epine',[(b.h(a,u,-.028),-S+U*u*8,.020) for a,u in((.05,.02),(.09,-.02),(.04,-.03))],HN,'B')
    culotte(b,'pant',[(1.040,.160,.122,.0),(.985,.168,.128,.004),(.935,.174,.132,.004),(.885,.180,.128,.004)],((.052,.845),(.0,.840),(-.046,.845)),[(.830,.102,.118,.002),(.76,.099,.114,.001),(.66,.092,.104,-.002),(.56,.086,.098,-.005),(.46,.084,.096,.0),(.36,.080,.094,.004),(.30,.078,.092,.004)],h=9)
    b.leg('botte',[(.366,.062,.074),(.370,.0820,.0980),(.27,.0770,.0920),(.18,.0660,.0790),(.10,.0600,.0760)],caps=(0,0)); b.shoe('botte','sole',top=.150,k=1.0,heel=.052,toe=.272,tw=.94,ankle=.052); b.leg('cuir',[(.315,.080,.096),(.317,.092,.108),(.382,.098,.114),(.384,.076,.092)],caps=(0,0)); b.belt('cuir',1.020,.166,.128,h=.022,y=.0,n=18,th=.010); b.box('laiton',(0,-.142,1.020),(.030,.007,.022),HP)
    c=b.K.fb-b.K.fd*.105+Z*.085; b.box('acier',c-b.K.fd*.020,(.007,.028,.006),FT,'B',ax=b.K.fs,ay=b.K.fd); gear(b,'acier',c-b.K.fd*.056,.024,b.K.fs,FT,'B',t=6,th=.006)
    pancarte(b,D,c=(0,.196,1.300)); tete(b)
def bandes(c,s,u,v,t2='e8b04a',t3='c8482f',t4='f3e6cc'):
    """motif du poncho : bandes et chevrons ; v descend depuis le bord"""
    z_=np.abs(((u*14)%1)-.5)*.030; m=c.mix; m(s,t3,.95*(np.abs(v-.045)<.017)); m(s,t2,.95*(np.abs(v-.078-z_+.007)<.0058)); m(s,t4,.95*(np.abs(v-.108)<.0055)); m(s,t2,.95*((np.abs(v-.0215)<.0045)))
def detail(c):
    m=c.mix; x,y,z,ax=c.x,c.y,c.z,c.ax; uni(c,MATS,'poncho','frange','chemise','pant'); regard(c,C_,Q_,R_,iris='6a3a1a',ri=.54,rp=.34,dy=.06)
    g=c.M('vert','paup'); c.glow[g]=.22; m(g,'2f6a3c',.55*st(.30,-.60,c.nz)); m(g,'8cc070',.45*st(.60,.85,c.n1)); m(g,'2c5f38',.35*st(.62,.8,noise(c.pos,24,31))); f=g&(y<-.09)&(z>1.6)&(z<1.75)
    zz=z-1.690+(ax**2)*5.5; m(f,'1c3a24',.95*st(.0044,.0026,np.abs(zz+.004*np.sin(x*150)))*st(.040,.036,ax)); m(f,'2c5f38',.6*st(.0035,.0015,np.abs(z-1.668))*st(.014,.009,ax)); m(g&(y<-.05),'f08a8a',.40*st(.022,.006,np.hypot(ax-.066,z-1.728)))
    p=c.M('petale'); r=np.hypot(x-.012,y+.020); m(p,'ffd0e0',.75*st(.035,.012,r)); m(p,'b81e62',.5*st(.055,.095,r)); c.glow[c.M('petale','coeur')]=.35
    q=c.M('poncho'); man=(c.tarm>-.01)&(ax>.17)&(np.abs(c.nx)+np.abs(c.nz)>.0)&(((ax-.186)*s2-(z-1.445)*s2)>.0)&(np.hypot(y-.012,(ax-.186)*s2+(z-1.445)*s2)>.10); bas=np.where(True,0,0); hem=1.000+(1.120-1.000)*np.abs(np.sin(np.arctan2(x/.196,-y/.174)))**1.3
    corps=q&(np.hypot(x/.23,y/.185)<1.02)&~((c.tarm>.05)&(ax>.215)); bandes(c,corps,np.arctan2(x,-y)*.8,z-hem); bandes(c,q&~corps,np.arctan2(y-.012,(ax-.186)*s2+(z-1.445)*s2)*.6,.205-c.tarm)
    b=c.M('bois')&(y>0); ecrire(c,b,-x,z-1.296,'CALINS/GRATUITS',.034,'4a1c14'); l=np.arctan2(ax-.125,-y); m(c.M('pant')&(z<.8)&(np.abs(np.abs(l)-1.5)<.04),'4a3020',.7)
