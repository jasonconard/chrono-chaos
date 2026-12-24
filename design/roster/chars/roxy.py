from kit import *
from visage import visage,portrait
META=dict(name='Roxy Tonnerre',short='Roxy',era='Années 80',role='Guitariste de hard rock',weapon='guitar',color='f0408f')
K=Skel(shx=.164,hip=.080,knee=.146,ank=.178,hand=.95,scale=1.0)
STANCE=dict(hz=-.055,slean=-1,hyaw=-6,hroll=5,sroll=-4,look=(4,-4,-4),fL=(.26,-.14,0,12,0),fR=(.26,.12,0,28,0))
MATS=dict(skin=('f2c6a8','skin'),hair=('ffd860','hair'),jacket=('e0408a','leather'),tee=('22202a','cloth'),tight=('2a2440','cloth'),boot=('f0f0f4','leather'),sole=('22202a','plain'),steel=('c8d0dc','metal'),belt=('1c1a22','leather'),glove=('1c1a22','leather'),yellow=('ffe040','plain'),cyan=('30d0e8','plain'),band=('30b8e0','cloth'))
UVK=dict(hair=1.2)
def build(b):
    b.torso(FEM,[(1.03,'tight'),(1.50,'tee'),(9,'skin')]); gown(b,'tee',[(1.10,.124,.096,-.002),(1.02,.164,.128,.006),(.94,.180,.146,.008)],n=20,wav=.04,k=6)
    arcs(b,'jacket',[(1.12,.150,.116,.0,46,314),(1.16,.146,.114,-.002,44,316),(1.26,.156,.128,-.006,42,318),(1.36,.176,.144,-.010,40,320),(1.45,.180,.128,.006,38,322),(1.52,.146,.100,.012,40,320)],0,0,n=17); arcs(b,'jacket',[(1.515,.116,.096,.012),(1.555,.112,.102,.016),(1.605,.128,.112,.024),(1.607,.116,.100,.022)],62,298,n=11,w={'chest':.7,'neck':.3})
    b.belt('belt',1.0,.170,.136,h=.022,tilt=.12); b.belt('belt',.965,.180,.146,h=.016,tilt=-.10); disc(b,'steel',(0,-.150,1.0),(0,-1,0),((0,.034),(.010,.034),(.014,.018)),HP); [b.ball('steel',(.172*math.sin(t),.003-.140*math.cos(t),1.0+.12*.17*math.sin(t)),.009,HP,n=5,m=3) for t in(math.radians(28+30.4*i) for i in range(11))]
    # epaules larges et franges
    b.arm('jacket',[(-.07,.045,.04),(-.05,.094,.088),(.0,.112,.104),(.05,.100,.094),(.14,.080,.074),(.24,.070,.064),(.36,.064,.056),(.37,.046,.040)],caps=(1,0)); [b.tube('jacket',[b.at(.06+.050*i,-.070+.002*i,.010),b.at(.075+.050*i,-.120,.020),b.at(.09+.050*i,-.175,.026)],[(.010,.004),(.010,.004),(.006,.003)],K.wA,'B',n=4) for i in range(6)]
    [b.spikes('steel',[(b.at(-.03+.030*i,.085,-.045+.0*i),b.at(-.03+.030*i,.135,-.070),.012)],{'upper_arm.L':.8,'clavicle.L':.2},'B') for i in range(4)]
    b.arm('skin',[(.35,.050,.043),(.44,.040,.034),(.50,.036,.029)]); b.arm('glove',[(.44,.038,.032),(.445,.050,.044),(.505,.047,.039),(.53,.036,.029)]); b.hand('skin'); [b.ball('steel',b.at(.475,.050*math.cos(t),.044*math.sin(t)),.008,K.wA,'B',n=4,m=3) for t in(0,1.05,2.1,3.14,4.2,5.25)]
    legs(b,'tight',.30,.86); boots(b,'boot','sole',.36,.92,None,.055,.255); [b.leg('belt',[(z-.010,.052,.062),(z-.008,.080,.094),(z+.008,.080,.094),(z+.010,.052,.062)],caps=(0,0)) for z in(.33,.20)]; b.leg('band',[(.555,.060,.070),(.55,.082,.094),(.515,.080,.092),(.51,.060,.070)],'L',caps=(0,0))
    # criniere : grosses meches en pics
    visage(b,'roxy'); b.hair('hair',[(1.890,.092,.112,30,.0),(1.835,.120,.136,42,.0),(1.770,.132,.150,58,.004),(1.700,.142,.160,66,.010),(1.620,.146,.164,72,.018),(1.540,.130,.150,82,.026),(1.47,.100,.120,96,.034)],top=1.965,n=19,wav=-.09)
    for i in range(13): t=math.radians(-156+26*i); r=.075; h=1.0-.25*abs(math.cos(t*.5+1.57)); p=V((r*math.sin(t),HY-r*math.cos(t),1.905)); d=V((math.sin(t)*.9,-math.cos(t)*.6+.15,1.0)).normalized(); b.tube('hair',[p-d*.03,p+d*.05,p+d*.115*h+Z*.01],[(.030,.022),(.026,.018),(.003,.003)],HD,n=5,up=X)
    for x in(-1,1): b.tube('hair',[(.100*x,HY-.040,1.72),(.140*x,HY-.050,1.62),(.135*x,HY-.075,1.50),(.120*x,HY-.095,1.40)],[(.026,.018),(.034,.022),(.028,.018),(.004,.004)],lambda v:HD if v.z>1.62 else CH,n=5,up=X)
    b.tube('hair',[fc(-.040,.080,1.90),fc(-.010,.124,1.868),fc(.030,.120,1.830),fc(.056,.100,1.80)],[(.016,.014),(.022,.015),(.016,.012),(.003,.003)],HD); b.loft('band',[ring((0,HY,z),a,c,18) for z,a,c in((1.812,.092,.110),(1.814,.108,.124),(1.842,.106,.122),(1.844,.090,.108))],HD,caps=(0,0)); [b.tube('yellow',[(.112*x,HY-.018,1.700),(.116*x,HY-.018,1.670),(.108*x,HY-.018,1.655),(.116*x,HY-.018,1.625)],[(.006,.004),(.012,.004),(.012,.004),(.002,.002)],HD,n=4) for x in(-1,1)]
def detail(c):
    portrait(c,'roxy',iris='2a9ad0',lid='2a1420',lip='e8287a',brow='8a6a20',shadow='30a8d0',lines=0,blush='f0609a'); m=c.mix; f=c.hd&(c.y<-.03)&(c.x>0); u=c.ax-.040; z=c.z; zig=np.abs(((z-1.66)*22)%1-.5)*.030; m(f&(z<1.835)&(z>1.690)&(np.abs(u-zig+.004)<.0075)&~((np.abs(z-1.760)<.012)&(c.ax<.056)),'30d0e8',.92); c.line(f&(z<1.835)&(z>1.690),np.abs(u-zig+.004)-.0085,.0014,'e8287a')
    t=c.M('tight'); g=((np.arctan2(c.ax-.1,-c.y)*2+z*9)%1); m(t,'ffe040',.9*(g<.10)); m(t,'30d0e8',.9*((g>.5)&(g<.60))); e=c.M('tee')&(c.y<0)&(z>1.10); a=np.arctan2(c.x,z-1.27); m(e&(np.hypot(c.x,z-1.27)<.055*(.6+.4*np.cos(a*5))),'ffe040'); m(c.M('hair'),'f08aa8',.7*st(1.56,1.44,z)); m(c.M('hair'),'fff4c0',.5*st(.5,.9,c.nz))
