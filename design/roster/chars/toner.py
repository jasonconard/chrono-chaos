from machines import *
META=dict(name='Toner de Brest',era='Années 90',role='Photocopieuse du 12e étage : bourrage papier depuis 1994',weapon='tommy',color='8fa0a8')
K=Skel(shx=.236,hip=.112,knee=.150,ank=.176,hand=1.10,scale=1.03)
PUSH=(-.050,-.075,.02)
_1=dict(G=(-.27,-.26,1.16),F=(.16,-1,.02),one=True)
HOLD={w:_1 for w in('musket','steam','tommy','kalash','laser','acid')}
STANCE=dict(hz=-.055,hlean=3,slean=9,hyaw=-5,look=(4,4,-4),fL=(.27,-.13,0,10,0),fR=(.27,.13,0,20,0))
MATS=dict(capot=('d9d4c4','plain'),gris=('8d979d','plain'),bleu=('3f6c86','plain'),noir=('26282e','plain'),verre=('8effc0','glow'),oeil=('0f2a22','plain'),papier=('fdfbf2','cloth'),acier=('b4bac2','metal'),gomme=('2c2d33','leather'),rouge=('ff3a28','glow'),touche=('f2efe2','plain'),badge=('fdfbf2','cloth'))
UVK=dict(oeil=2.2,verre=.5,gomme=.5,noir=.6,acier=.6,papier=1.0,touche=.6,rouge=.5,badge=1.8)
ZE=1.742
def tete(b):
    """le bloc du scanner : ecran furieux, fente qui mache une feuille, capot ouvert sur la vitre allumee"""
    b.loft('gomme',[ring((0,-.012,z),r,r,10) for z,r in((1.535,.062),(1.560,.072),(1.590,.060),(1.615,.070),(1.640,.058))],cou_tete,caps=(0,0))
    caisson(b,'capot',[(1.622,.112,.092,-.026),(1.632,.128,.106,-.026),(1.680,.134,.112,-.026),(1.790,.138,.114,-.026),(1.806,.130,.106,-.026)],HD,n=20,e=5); caisson(b,'gris',[(1.798,.140,.116,-.026),(1.806,.146,.122,-.026),(1.822,.146,.122,-.026),(1.828,.138,.114,-.026)],HD,n=20,e=5.5); caisson(b,'verre',[(1.826,.114,.088,-.026),(1.8315,.112,.086,-.026)],HD,n=16,e=6)
    b.loft('oeil',[[V((x*k,-.138-d,ZE+z*k)) for x,z in((-.106,-.030),(-.098,-.038),(.098,-.038),(.106,-.030),(.106,.030),(.098,.038),(-.098,.038),(-.106,.030))] for d,k in((-.004,1.06),(.010,1.06),(.011,.97),(.007,.95))],HD,caps=(0,1))
    b.box('noir',(0,-.139,1.664),(.090,.006,.012),HD,bev=.2); papiers(b,(.020,-.140,1.664),(.12,-1,-.55),HD,l=.052,n=4,k=.95,pli=.012,larg=(1,.1,-.10))
    # capot : charniere derriere, releve, coince par une boulette
    a=math.radians(34); o=V((0,.088,1.838)); D_=V((0,-math.cos(a),math.sin(a))); N_=V((0,math.sin(a),math.cos(a))); g=lambda k,d:[o+D_*(.115+y*k)+X*x*k+N_*d for x,y in((-.142,-.108),(-.132,-.118),(.132,-.118),(.142,-.108),(.142,.108),(.132,.118),(-.132,.118),(-.142,.108))]
    b.loft('papier',[g(.90,-.001),g(.90,.004)],HD); b.loft('capot',[g(.96,.002),g(1.0,.005),g(1.0,.022),g(.94,.030)],HD); b.tube('gris',[(-.120,.092,1.832),(.120,.092,1.832)],[(.012,.012)]*2,HD,n=8,up=Z); boulette(b,'papier',(.074,-.050,1.862),.030,HD); b.loft('papier',[[V((-.030+x,-.135-t*.040,1.842+.024*t+z)) for x,z in((-.050,0),(.034,.004),(.034,.007),(-.050,.003))] for t in(-1.2,0,1.0,1.8)],HD)
    gyrophare(b,(-.118,.030,1.826),HD,'noir','rouge',.62)
def buste(b):
    caisson(b,'gris',[(.900,.110,.096,.004),(.912,.160,.128,.004),(.985,.170,.138,.004),(.992,.160,.128,.004)],HP,n=18,e=4.5); caisson(b,'capot',[(.996,.156,.124,.004),(1.000,.166,.134,.004),(1.040,.166,.134,.004),(1.046,.150,.118,.004)],HP,n=18,e=4.5); b.box('noir',(0,-.134,1.020),(.060,.006,.009),HP); b.box('noir',(0,-.130,.952),(.060,.010,.009),HP); accordeon(b,'gomme',1.036,1.130,3,.120,.100)
    w=lambda v:{'spine':1} if v.z<1.19 else CH; caisson(b,'gris',[(1.110,.150,.110,-.004),(1.122,.196,.146,-.004),(1.160,.208,.156,-.006),(1.166,.196,.146,-.006)],w,n=20,e=5); caisson(b,'capot',[(1.164,.204,.152,-.006),(1.172,.216,.162,-.006),(1.330,.226,.168,-.004),(1.440,.228,.166,.002),(1.452,.218,.156,.002)],w,n=20,e=8); caisson(b,'gris',[(1.446,.232,.170,.002),(1.454,.240,.178,.002),(1.490,.236,.172,.004),(1.520,.190,.130,.008),(1.530,.130,.090,.006)],CH,n=20,e=7)
    # pupitre incline, triangle d'alerte ; fente et son bourrage
    q=V((0,-1,.55)).normalized(); c=V((-.070,-.176,1.440)); u=q.cross(Z).normalized(); v=u.cross(q); b.box('noir',c,(.112,.010,.036),CH,ax=u,ay=q,az=v,bev=.12); b.box('bleu',c-u*-.045+q*.009,(.046,.004,.024),CH,ax=u,ay=q,az=v,bev=.1)
    for i in range(3):
        for j in range(3): b.box('rouge' if i==2 and j==0 else 'touche',c+u*(.034+.026*i)+v*(.018-.018*j)+q*.011,(.0090,.004,.0062),CH,ax=u,ay=q,az=v,bev=.2)
    b.box('noir',(.010,-.166,1.330),(.128,.010,.016),CH,bev=.2); papiers(b,(.006,-.168,1.330),(-.10,-1,-.42),CH,l=.104,n=7,k=1.25,pli=.022,larg=(1,-.10,.04)); boulette(b,'papier',(-.140,-.170,1.268),.030,CH); boulette(b,'papier',(-.080,-.172,1.232),.022,CH,g=2)
    b.box('badge',(.140,-.171,1.250),(.034,.004,.024),CH,bev=.06); b.box('acier',(.140,-.170,1.282),(.010,.007,.010),CH,bev=.2)
    # bac de sortie sur le flanc, piles de feuilles ; bidon de toner et grilles au dos
    b.loft('gris',[[V((.222+d,y,z+d*.32)) for y,z in((-.090,1.240),(.100,1.240),(.100,1.252),(-.090,1.252))] for d in(0,.100)],CH); [b.loft('papier',[[V((.226+d,y+.006*i,1.256+.010*i+d*.32+z)) for y,z in((-.074,0),(.080,0),(.080,.006),(-.074,.006))] for d in(0,.086+.006*(i%2))],CH) for i in range(3)]
    caisson(b,'bleu',[(1.200,.060,.030,.186),(1.206,.074,.042,.186),(1.400,.074,.042,.186),(1.408,.060,.030,.186)],CH,n=14,e=3.5,x=-.070); [b.box('noir',(.100,.166,1.215+.026*i),(.066,.005,.007),CH) for i in range(8)]; b.tube('gomme',lisse([(-.070,.200,1.200),(-.075,.225,1.130),(-.020,.215,1.060),(.030,.150,1.000)],7),[(.012,.012)]*7,lambda v:CH if v.z>1.17 else {'spine':1} if v.z>1.08 else HP,n=6,up=X)
def bras(b):
    b.arm('gomme',annele(-.05,.265,8,.046,.054),n=9); c=K.SH+V((.020,0,.012)); b.box('capot',c,(.078,.092,.078),EP,'B',bev=.16); b.box('gris',c+V((.004,0,-.052)),(.080,.094,.014),EP,'B',bev=.2); b.box('bleu',c+V((.006,-.092,.012)),(.044,.005,.034),EP,'B')
    rotule(b,'gris',K.EL,.054,.062,{'upper_arm.L':.5,'forearm.L':.5},'B',S); b.arm('capot',[(.305,.044,.040),(.311,.070,.064),(.400,.080,.072),(.462,.076,.066),(.468,.052,.044)],n=14,caps=(1,1)); b.arm('noir',[(.352,.060,.054),(.354,.0790,.0715),(.372,.0810,.0730),(.374,.060,.054)],n=14); b.arm('acier',[(.462,.050,.042),(.530,.044,.036)],n=10); b.hand('gomme',fat=1.10); b.box('gris',b.h(.050,.0,-.036),(.040,.046,.009),HN,'B',ax=A,ay=U,az=S,bev=.2)
def jambes(b):
    L=K.legc; b.leg('gomme',[(.96,.074,.080),(.84,.066,.070)],n=10); b.leg('capot',[(.890,.060,.064),(.884,.086,.094),(.700,.078,.086),(.640,.074,.082),(.634,.050,.056)],n=14,e=3.4); b.leg('acier',[(.64,.040,.042),(.42,.040,.042)],n=9); rotule(b,'gris',L(.540),.064,.070,GENOU,'B'); rotule(b,'noir',L(.540),.034,.076,GENOU,'B',n=9)
    b.leg('gris',[(.462,.050,.054),(.456,.072,.080),(.260,.084,.094),(.180,.078,.088),(.174,.050,.056)],n=14,e=3.4); b.leg('bleu',[(.360,.060,.068),(.357,.0820,.0915),(.330,.0835,.0930),(.327,.060,.068)],n=14,e=3.4); b.leg('acier',[(.182,.034,.036),(.095,.034,.036)],n=9); roulettes(b,'gomme','acier',1.06,'capot')
def build(b): buste(b); bras(b); jambes(b); tete(b)
def ecran(c,k,x,z):
    """deux yeux de cristaux liquides, tres en colere, et la mention qui clignote"""
    m=c.mix; ax=np.abs(x); m(k,'10382c'); m(k,'1f5a44',.5*(np.abs((z*520)%1-.5)<.22)); bord=.010+.42*(ax-.030); o=k&(ax>.022)&(ax<.082)&(z<bord-.007)&(z>-.026); m(o,'8effc0'); m(o&(np.abs(ax-.042)<.011)&(z<.0),'0c2a20'); m(k&(ax>.014)&(ax<.088)&(np.abs(z-(.014+.42*(ax-.046)))<.0050),'8effc0'); c.glow[k]=.75
def detail(c):
    m=c.mix; x,y,z,ax=c.x,c.y,c.z,c.ax; uni(c,MATS,'papier','badge',pli=.05); ecran(c,c.M('oeil'),x,z-ZE); p=c.M('papier'); c.glow[p]=.22
    m(p&(z<1.45)&(z>1.2)&(y<-.17),'8a8d92',.7*(np.abs((x*46+z*8)%1-.5)<.10)*(noise(c.pos,40,3)>.45)); m(p&(z<1.45),'4a5058',.45*st(.66,.74,noise(c.pos,30,8))); m(p&(z>1.6),'5a6068',.6*(np.abs((y*70+z*50)%1-.5)<.12)*(ax<.04))
    for k in('capot','gris','bleu'): q=c.M(k); c.glow[q]=.08; m(q,'ffffff',.22*st(.6,.98,c.nz)); m(q,'6a6458',.22*st(.60,.85,noise(c.pos,20,13)))
    s=c.M('capot')&(z>1.17)&(z<1.44)&(y<-.12); [m(s&(np.hypot(x-a,z-h)<r),'2c2a2e',.75) for a,h,r in((.165,1.365,.013),(.186,1.340,.007),(-.180,1.385,.008))]; e=c.M('bleu')&(y<-.1)&(z>1.38); ecrire(c,e,x+.025,(z-1.4405)/.87,'BOURRAGE',.018,'c8f4ff'); c.glow[e]=.5
    for i,t in enumerate(('22a8d8','d8327a','f2c21e')): m(c.M('capot')&(ax>.26)&(np.abs(z-1.470+.016*i)<.0062)&(z>1.2)&(y<.2),t); m(c.M('capot')&(z<.9)&(z>.5)&(np.abs(z-.690+.020*i)<.0075),t); m(c.M('capot')&(z>1.17)&(z<1.44)&(np.abs(z-1.232+.018*i)<.0066)&((np.abs(c.nx)>.6)|(y>0)),t); m(c.M('capot')&(z>1.62)&(z<1.80)&(np.abs(z-1.688+.012*i)<.0045)&(c.ny>-.6),t)
    k=c.M('badge'); ecrire(c,k,x-.140,z-1.244,'TONER',.018,'2c2a2e'); m(k&(z>1.260),'d8382e'); m(c.M('verre'),'eafff2',.9*(np.abs(y+.052)<.010)); m(c.M('capot')&(z>1.17)&(z<1.19),'7a7468',.6); g=c.M('gris')&(z<.99)&(z>.89); m(g&(np.abs(z-.958)<.0014),'4a5258',.8)
