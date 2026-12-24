from kit import *
from visage import visage,portrait
META=dict(name='Sigrun',era='Ère viking',role='Terreur du fjord',weapon='axe',color='3f7a86')
K=Skel(shx=.176,hip=.084,knee=.140,ank=.168,hand=.98,scale=1.03)
PUSH=(0,-.02,0)
STANCE=dict(hz=-.055,slean=5,hroll=4,sroll=-4,look=(2,1,4),fL=(.24,-.16,0,8,0),fR=(.25,.14,0,22,0))
MATS=dict(skin=('f0c6a4','skin'),hair=('d8722c','hair'),tunic=('3f7a86','cloth'),fur=('8a7058','fur'),leather=('5a3620','leather'),strap=('3a2214','leather'),iron=('8a909a','metal'),gold=('e0a83e','metal'),pants=('5a5040','cloth'),wrap=('cbb890','cloth'),boot=('4a2e1c','leather'),sole=('22160e','plain'),cape=('8a2a24','cloth'))
UVK=dict(hair=1.3)
def build(b):
    b.torso([(z,a*1.05,c*1.03,y) for z,a,c,y in FEM],[(1.52,'tunic'),(9,'skin')]); gown(b,'tunic',[(1.03,.162,.122,.004),(.92,.196,.160,.006),(.76,.222,.190,.008)],n=20,wav=.07,k=7)
    arcs(b,'leather',[(1.05,.160,.122,.0),(1.10,.140,.110,-.004),(1.20,.142,.110,-.006),(1.32,.166,.144,-.016),(1.42,.168,.134,-.004),(1.47,.150,.110,.006)],0,360,n=17); b.belt('strap',1.045,.166,.128,h=.024); disc(b,'gold',(0,-.134,1.045),(0,-1,0),((0,.034),(.012,.034),(.018,.018)),HP); b.box('leather',(-.150,-.06,.97),(.034,.040,.050),HP); b.box('gold',(-.150,-.102,.97),(.008,.004,.010),HP)
    # col de fourrure, cape courte, fibules
    b.loft('fur',[[V((a*(1+.07*(j%2))*sp(math.sin(t),2.2),y-c*(1+.07*(j%2))*sp(math.cos(t),2.2),z)) for j,t in enumerate(2*math.pi*j/22 for j in range(22))] for z,a,c,y in((1.485,.130,.100,.012),(1.475,.205,.150,.014),(1.525,.214,.160,.018),(1.575,.160,.130,.018),(1.580,.090,.084,.010))],CH,caps=(0,0)); arcs(b,'cape',[(1.50,.200,.150,.012,96,264),(1.30,.216,.180,.012,102,258),(1.0,.236,.224,.014,106,254),(.74,.262,.270,.020,110,250)],0,0,n=11,w=K.wS)
    for x in(-1,1): disc(b,'gold',(.100*x,-.140,1.46),(.2*x,-1,.2),((0,.028),(.010,.028),(.016,.012)),CH,m=10)
    b.tube('iron',[(.100,-.152,1.455),(.05,-.162,1.41),(0,-.166,1.395),(-.05,-.162,1.41),(-.100,-.152,1.455)],.005,CH,n=4,up=X)
    sleeve(b,'tunic',.27,.92); bare(b,'skin',True,.22); b.arm('leather',[(.345,.046,.040),(.34,.060,.052),(.47,.050,.042),(.475,.038,.031)]); [cuff(b,'iron',t,.060-.05*(t-.36),.014) for t in(.365,.445)]; b.hand('skin')
    legs(b,'pants',.30,.96); boots(b,'boot','sole',.36,.98,'fur'); [b.leg('wrap',[(z-.012,.074,.088),(z-.010,.090,.106),(z+.010,.090,.106),(z+.012,.074,.088)],caps=(0,0)) for z in(.44,.50,.56)]
    # tete : casque a nasal, deux longues tresses
    visage(b,'sigrun',w=1.02); b.hair('hair',[(1.80,.098,.120,62,.0),(1.74,.100,.124,74,.002),(1.67,.098,.122,82,.006),(1.61,.090,.110,92,.012)],n=13,wav=-.04)
    b.hair('iron',[(1.900,.062,.080,0,.0),(1.862,.092,.112,0,.0),(1.812,.108,.126,0,.0),(1.798,.110,.128,0,.0)],top=1.960,n=17); b.loft('gold',[ring((0,HY,z),a,c,18) for z,a,c in((1.794,.106,.124),(1.794,.116,.134),(1.822,.115,.133),(1.822,.104,.122))],HD,caps=(0,0)); b.plate('gold',[fc(-.010,.134,1.815),fc(.010,.134,1.815),fc(.012,.136,1.752),fc(0,.138,1.738),fc(-.012,.136,1.752)],.008,(0,-1,0),HD); b.tube('gold',[(0,HY-.128,1.82),(0,HY-.080,1.915),(0,HY,1.966),(0,HY+.080,1.915),(0,HY+.128,1.82)],[(.010,.007)]*5,HD,n=5,up=X)
    lw=lambda v:HD if v.z>1.64 else {'head':.4,'chest':.6} if v.z>1.55 else CH
    for x in(-1,1): b.tube('hair',[(x*(.094+.028*sst(0,4,k)),-.040-.018*k if k<6 else -.148+.002*k,1.745-.047*k) for k in range(11)],[(.014,.014)]+[(.026,.024) if k%2 else (.017,.016) for k in range(1,9)]+[(.016,.014),(.004,.004)],lw,n=6,up=X); b.tube('gold',[(x*.122,-.132,1.318),(x*.122,-.130,1.292)],[(.022,.020)]*2,CH,n=7,up=X)
def detail(c):
    portrait(c,'sigrun',iris='3a8a9a',lid='4a2418',lip='c0584a',brow='b05a20',lines=.3,blush='e08a68'); m=c.mix; f=c.hd&(c.y<-.03)
    [m(f&(np.abs(c.z-z)<.004)&(c.ax>.034)&(c.ax<.078)&(c.x>0),'2a5a86',.9) for z in(1.735,1.722)]; t=c.M('tunic'); k=t&(np.abs(c.z-.80)<.016)|(t&(c.tarm>.235)&(c.tarm<.265)&(c.ax>.25)); m(k,'e0a83e',.9); m(k&(np.abs((((c.ang*8+c.tarm*0)%1)-.5))<.2),'8a2a24'); fu=c.M('fur'); m(fu,'c8b498',.6*st(.5,.75,c.n3)); m(fu,'4a3828',.6*st(.5,.25,c.n3))
