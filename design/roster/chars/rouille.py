from kit import *
from visage import visage,portrait
META=dict(name='Rouille',era='Post-apocalypse',role='Pilleuse du désert',weapon='sawed',color='b0562a')
K=Skel(shx=.168,hip=.082,knee=.140,ank=.168,hand=.98,scale=1.01)
PUSH=(0,-.03,0)
STANCE=dict(hz=-.065,slean=6,hroll=4,sroll=-3,look=(2,2,4),fL=(.24,-.16,0,10,0),fR=(.26,.14,0,26,0))
MATS=dict(skin=('d89a72','skin'),hair=('c8442a','hair'),leather=('4a3022','leather'),rag=('b89a6c','cloth'),shirt=('6a6250','cloth'),pants=('54483a','cloth'),rust=('a8542a','metal'),iron=('6e6a68','metal'),tire=('22222a','plain'),strap=('2e1e16','leather'),boot=('3a2a20','leather'),sole=('14100e','plain'),lens=('ff9a30','glow'),red=('c03a28','plain'),gold=('d8a040','metal'))
UVK=dict(hair=1.3)
def build(b):
    b.torso([(z,a*1.03,c*1.02,y) for z,a,c,y in FEM],[(1.02,'pants'),(1.50,'shirt'),(9,'skin')]); arcs(b,'leather',[(1.09,.144,.112,.0,34,326),(1.18,.142,.112,-.004,32,328),(1.28,.158,.130,-.010,30,330),(1.38,.174,.144,-.012,32,328),(1.46,.168,.118,.008,40,320),(1.51,.136,.098,.012,50,310)],0,0,n=17)
    b.belt('strap',1.015,.168,.130,h=.026,tilt=.05); b.box('rust',(0,-.146,1.015),(.034,.008,.028),HP); [b.box('leather',(x,y,.955),(.036,.026,.050),HP) for x,y in((-.150,-.075),(.155,-.060))]; gown(b,'rag',[(1.02,.158,.120,.004),(.90,.200,.172,.020),(.72,.224,.214,.034)],n=18,wav=.12,k=6) if 0 else arcs(b,'rag',[(1.02,.176,.142,.006,70,290),(.86,.212,.196,.020,80,280),(.64,.232,.236,.034,96,272)],0,0,n=13,w=K.wS)
    # bandouliere de cartouches, echarpe-chale
    P=[(-.128,-.02,1.53),(-.095,-.150,1.40),(.0,-.166,1.24),(.135,-.085,1.08),(.12,.09,1.10),(-.02,.135,1.28),(-.120,.085,1.46)]; b.tube('strap',P,[(.024,.006)]*7,K.wT,n=5,up=X)
    for i in range(7): t=i/6; p=V(P[1]).lerp(V(P[2]),t*2) if t<.5 else V(P[2]).lerp(V(P[3]),t*2-1); d=V((.55,0,.8)).normalized(); q=p+V((0,-.012,0)); b.tube('red',[q-d*.022,q+d*.014],[(.010,.010)]*2,K.wT,n=6); b.tube('gold',[q-d*.030,q-d*.020],[(.011,.011)]*2,K.wT,n=6)
    scarf(b,'rag',1.550,.092,(([(-.04,-.110,1.52),(-.070,-.165,1.44),(-.062,-.176,1.34)],.036),))
    # epauliere en pneu et plaque rouillee
    b.arm('tire',[(-.08,.07,.065),(-.065,.112,.106),(-.03,.124,.118),(.05,.122,.116),(.085,.108,.102),(.09,.08,.075)],'L',caps=(1,0),n=12); [b.spikes('iron',[(b.at(-.02+.045*i,.108,-.02),b.at(-.02+.045*i,.165,-.03),.013)],{'upper_arm.L':.8,'clavicle.L':.2},'L') for i in range(3)]; b.arm('rust',[(-.07,.05,.045),(-.055,.094,.088),(.02,.100,.094),(.06,.090,.084),(.055,.07,.065)],'R',caps=(1,0),n=9)
    bare(b,'skin',True); b.arm('rag',[(.30,.044,.038),(.295,.060,.052),(.40,.056,.047),(.50,.046,.038),(.505,.034,.028)]); [b.arm('strap',[(t-.008,.046,.038),(t-.006,.064-.03*(t-.3)*2,.055-.03*(t-.3)*2),(t+.006,.064-.03*(t-.3)*2,.055-.03*(t-.3)*2),(t+.008,.046,.038)]) for t in(.33,.42)]; b.hand('skin')
    legs(b,'pants',.26,.98); b.leg('rust',[(.62,.06,.07),(.615,.090,.104),(.56,.098,.114),(.50,.088,.104),(.495,.06,.07)],'L',caps=(0,0)); b.leg('rag',[(.60,.06,.07),(.595,.088,.102),(.50,.084,.098),(.495,.06,.07)],'R',caps=(0,0)); boots(b,'boot','sole',.34,1.0,None,.050,.262,1.04); [b.leg('strap',[(z-.012,.052,.062),(z-.010,.086,.100),(z+.010,.086,.100),(z+.012,.052,.062)],caps=(0,0)) for z in(.31,.24)]
    # crete rousse, cotes ras, lunettes de soudeur sur le front
    visage(b,'rouille',w=1.02); n=9
    for i in range(n): t=math.radians(28+20*i); p=V((0,HY-math.cos(t)*.098,1.815+math.sin(t)*.098)); d=V((0,-math.cos(t)*.75+.25,math.sin(t)+.15)).normalized(); L=.105+.055*math.sin(math.pi*i/(n-1)); b.loft('hair',chain([p-d*.02,p+d*L*.5,p+d*L],[(.026,.030),(.022,.030),(.003,.004)],6,X),HD)
    b.tube('hair',[(0,HY+.105,1.76),(0,HY+.150,1.66),(.01,HY+.170,1.54),(.0,HY+.165,1.42)],[(.026,.022),(.022,.018),(.018,.014),(.003,.003)],lambda v:HD if v.z>1.64 else CH,n=6,up=X)
    b.loft('strap',[ring((0,HY,z),a,c,18) for z,a,c in((1.812,.088,.106),(1.814,.102,.120),(1.836,.100,.118),(1.838,.086,.104))],HD,caps=(0,0)); [(disc(b,'rust',fc(.038*x,.110,1.830),(.30*x,-1,.25),((-.006,.033),(.026,.031),(.027,.024)),HD,m=10),disc(b,'lens',fc(.042*x,.136,1.836),(.30*x,-1,.25),((0,.025),(.003,.020)),HD,m=10)) for x in(-1,1)]; b.tube('iron',[(.098,HY+.004,1.718),(.106,HY-.004,1.700),(.098,HY-.004,1.690)],.004,HD,n=4)
def detail(c):
    portrait(c,'rouille',iris='8a9a4a',lid='3a1c16',lip='a8503e',brow='7a2a18',shadow='3a2a28',lines=.4,blush='c06a48'); m=c.mix; f=c.hd; m(f&(c.z>1.81-.1*0)&(c.ax>.045)&(c.z>1.80),'8a3422',.55); m(f&(c.y>-.02)&(c.z>1.70),'8a3422',.55); m(f&(c.y<-.03)&(np.abs(c.z-1.757)<.013),'2a1c1c',.42); m(f&(c.y<-.03)&(c.x<0)&(np.abs(c.ax-.050-.25*(1.72-c.z))<.0022)&(c.z<1.745)&(c.z>1.69),'9a4a3a')
    for k in('rust','iron'): q=c.M(k); m(q,'d8803a',.7*st(.52,.70,c.n2)); m(q,'4a2418',.7*st(.45,.25,c.n1))
    r=c.M('rag','pants','shirt'); m(r,'3a2e22',.5*st(.45,.22,c.n1)); t=c.M('tire'); m(t,'0c0c10',.8*((((c.tarm*30)+np.abs(c.y)*22)%1)<.35))
