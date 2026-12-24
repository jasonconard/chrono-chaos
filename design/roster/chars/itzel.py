from kit import *
from visage import visage,portrait
META=dict(name='Itzel',era='Empire aztèque',role='Éclaireuse de la jungle',weapon='blowgun',color='1fa08c')
K=Skel(shx=.158,hip=.080,knee=.128,ank=.150,hand=.92,scale=.97)
PUSH=(0,-.02,0)
STANCE=dict(hz=-.060,slean=5,hroll=3,sroll=-2,look=(3,2,3),fL=(.22,-.16,0,8,0),fR=(.24,.14,0,24,0))
MATS=dict(skin=('b06c42','skin'),hair=('18121a','hair'),linen=('f0e2c0','cloth'),jag=('e0a040','fur'),teal=('1fa08c','plain'),red=('d0362a','plain'),gold=('ecb844','metal'),leather=('6a4022','leather'),sole=('3c2412','plain'),fe1=('20a07c','plain'),fe2=('2468b8','plain'),fe3=('d8382c','plain'))
UVK=dict(hair=1.2)
def build(b):
    b.torso(FEM,[(1.50,'linen'),(9,'skin')]); gown(b,'linen',[(1.04,.142,.108,.004),(.94,.178,.146,.006),(.80,.202,.176,.008),(.66,.216,.192,.008)],n=22,wav=.06,k=8)
    b.loft('red',[[V((x*k,y,z)) for x,z in((-.055,1.04),(.055,1.04),(.068,.70),(0,.62),(-.068,.70))] for k,y in((1,-.150),(1,-.196),(.9,-.202))],b.K.wS); b.belt('teal',1.035,.142,.110,h=.022); disc(b,'gold',(0,-.120,1.035),(0,-1,0),((0,.036),(.012,.036),(.018,.020)),HP)
    # peau de jaguar sur une epaule, collier de turquoise et d'or
    b.tube('jag',[(.120,-.050,1.535),(.095,-.140,1.42),(.010,-.160,1.28),(-.110,-.100,1.13),(-.130,.040,1.10),(-.03,.115,1.22),(.090,.120,1.40),(.130,.030,1.530)],[(.052,.010)]*8,b.K.wT,n=6,up=X)
    for z,a,c,p in((1.535,.098,.086,'gold'),(1.505,.126,.106,'teal'),(1.470,.150,.124,'gold')): b.loft(p,[[V((q*sp(math.sin(t),2.3)*a/(a),.004-(c+d)*sp(math.cos(t),2.3),z+h)) for t in(2*math.pi*j/18 for j in range(18)) for q in((a+d),)] for d,h in((-.030,.012),(.002,.012),(.010,-.012),(-.010,-.018))],CH,caps=(0,0))
    bare(b,'skin',True); cuff(b,'gold',.130,.068,.030); cuff(b,'teal',.165,.064,.022); cuff(b,'gold',.455,.046,.070); cuff(b,'red',.455,.050,.018); b.hand('skin')
    for i in range(5): feather(b,('fe1','fe2','fe1','fe3','fe1')[i],b.at(.13,.050-.012*i,-.055-.006*i),A*.35-U*.2-S*(.5+.12*i)+Z*(-.5+.14*i),.12,.016,K.wA,'B')
    b.leg('skin',[(.80,.086,.098),(.66,.074,.084),(.58,.066,.074),(.46,.060,.074),(.35,.064,.078),(.20,.046,.054),(.10,.040,.044)]); b.leg('leather',[(.36,.060,.072),(.35,.074,.088),(.20,.058,.068),(.12,.052,.058)],caps=(0,0)); b.leg('teal',[(.375,.060,.072),(.370,.080,.094),(.345,.080,.094),(.340,.060,.072)],caps=(0,0)); [cuff for _ in()]
    b.shoe('skin','sole',top=.115,k=.86,heel=.022,toe=.242); [b.loft('leather',[b.foot('',t+q,.058,.03,(.142 if t<.05 else .152-.36*t)) for q in(-.012,.012)],FT,'B',caps=(0,0)) for t in(.02,.10)]
    visage(b,'itzel',w=1.02); b.hair('hair',[(1.880,.080,.104,32,.0),(1.825,.096,.116,40,.0),(1.765,.099,.122,66,.0),(1.69,.098,.124,86,.006),(1.62,.092,.122,100,.014)],top=1.925,n=17)
    b.tube('hair',[(0,.085,1.72),(0,.120,1.62),(0,.128,1.48),(0,.130,1.34),(0,.128,1.22)],[(.060,.034),(.044,.032),(.036,.028),(.030,.022),(.010,.008)],lambda v:HD if v.z>1.66 else CH,n=7,up=X); [b.tube('red',[(0,.129,z+.010),(0,.129,z-.010)],[(.042,.034)]*2,CH,n=7,up=X) for z in(1.47,1.34)]
    # coiffe : bandeau d'or, disques de turquoise, eventail de plumes
    b.loft('gold',[ring((0,HY,z),a,c,18) for z,a,c in((1.838,.094,.114),(1.838,.106,.126),(1.872,.102,.122),(1.872,.090,.110))],HD,caps=(0,0)); disc(b,'teal',fc(0,.124,1.856),(0,-1,0),((0,.024),(.010,.022),(.016,.010)),HD,m=8)
    for i in range(9): t=math.radians(-72+18*i); L=.27-.055*abs(i-4)/4; feather(b,('fe3','fe1','fe2')[i%3],(.085*math.sin(t),HY-.020+.012*(i%2),1.862+.035*math.cos(t)),(math.sin(t),.30,math.cos(t)),L,.030,HD)
    for x in(-1,1): disc(b,'teal',(.096*x,HY+.006,1.735),(x,-.2,0),((0,.022),(.012,.022),(.016,.010)),HD,m=8); b.tube('gold',[(.103*x,HY,1.714),(.104*x,HY,1.670)],[(.007,.007),(.011,.009)],HD,n=5)
def detail(c):
    portrait(c,'itzel',iris='5a3418',lid='2a1410',lip='a04a3a',brow='1a1012',lines=0,blush='c06a44'); m=c.mix; f=c.hd&(c.y<-.03); m(f&(np.abs(c.z-1.728)<.0065)&(c.ax>.020),'c8342a',.92); m(f&(np.abs(c.z-1.712)<.0022)&(c.ax>.028),'1fa08c'); m(f&(c.ax<.004)&(c.z<1.668)&(c.z>1.630),'1fa08c')
    j=c.M('jag'); g=noise(c.pos,34,9); m(j,'2a1810',.95*((g>.60)&(g<.72))); m(j,'8a4a18',.8*(g>=.72)); l=c.M('linen'); q=l&(c.z<.74)&(c.z>.68); m(q,'1fa08c'); m(q&((np.abs(((c.ang*7)%1)-.5)*2*.06)>np.abs(c.z-.68)),'d0362a'); r=c.M('red')&(c.z<1.0)&(c.z>.6); a=np.maximum(np.abs(c.x),np.abs(c.z-.84)); m(r&(a<.045)&(((a*70)%1)<.5),'ecb844')
