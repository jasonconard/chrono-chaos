from kit import *
from visage import visage,portrait
META=dict(name='Nefret',era='Égypte antique',role='Gardienne du temple',weapon='khopesh',color='2458a0')
K=Skel(shx=.162,hip=.080,knee=.118,ank=.140,hand=.93,scale=1.0)
STANCE=dict(hz=-.040,slean=0,hroll=-4,sroll=3,look=(-3,-6,-2),fL=(.18,-.14,0,8,0),fR=(.20,.10,0,20,0))
MATS=dict(skin=('a8693e','skin'),linen=('f2ead6','cloth'),nemes=('2458a0','cloth'),gold=('e8b444','metal'),blue=('1f6fb0','plain'),red=('c23a2a','plain'),teal=('1f9a8c','plain'),hair=('15121a','hair'),sandal=('8a5a2c','leather'),sole=('4a2c14','plain'))
def build(b):
    b.torso(FEM,[(1.50,'linen'),(9,'skin')]); gown(b,'linen',[(1.03,.148,.112,.004),(.94,.172,.140,.006),(.80,.186,.158,.006),(.60,.190,.164,.006),(.40,.196,.170,.008),(.24,.204,.178,.010)],n=24,wav=.05,k=12)
    b.belt('gold',1.035,.146,.112,h=.020); b.loft('gold',[[V((x*k,y,z)) for x,z in((-.040,1.05),(.040,1.05),(.050,.70),(0,.62),(-.050,.70))] for k,y in((1,-.150),(1,-.176),(.86,-.182))],b.K.wS); b.loft('blue',[[V((x,y,z)) for x,z in((-.018,1.0),(.018,1.0),(.024,.74),(0,.70),(-.024,.74))] for y in(-.180,-.186)],b.K.wS)
    # grand collier : quatre rangs
    for i,(z,a,c,y,p) in enumerate(((1.545,.082,.076,.004,'gold'),(1.525,.112,.094,.004,'teal'),(1.495,.140,.112,.002,'red'),(1.455,.158,.130,-.004,'blue'),(1.415,.166,.142,-.010,'gold'))): b.loft(p,[[V(((a+d)*sp(math.sin(t),2.3),y-(c+d)*sp(math.cos(t),2.3),z+h)) for t in(2*math.pi*j/20 for j in range(20))] for d,h in((-.030,.012),(.004,.012),(.012,-.012),(-.010,-.018))],CH,caps=(0,0))
    bare(b,'skin',True); cuff(b,'gold',.115,.070,.045); cuff(b,'blue',.115,.073,.014); cuff(b,'gold',.455,.046,.085); cuff(b,'blue',.455,.050,.022); b.hand('skin')
    b.leg('skin',[(.60,.066,.076),(.44,.062,.076),(.34,.064,.078),(.20,.046,.054),(.10,.040,.044)]); b.shoe('skin','sandal',top=.115,k=.84,heel=.020,toe=.245); [b.loft('gold',[b.foot('',t+q,.058,.03,(.140 if t<.05 else .150-.36*t)) for q in(-.009,.009)],FT,'B',caps=(0,0)) for t in(.03,.12)]; b.leg('gold',[(.150,.040,.046),(.148,.052,.060),(.118,.052,.060),(.116,.040,.046)],caps=(0,0))
    # nemes raye : calotte, pans devant, queue derriere
    visage(b,'nefret'); b.hair('nemes',[(1.885,.082,.108,30,.0),(1.840,.102,.122,38,.0),(1.780,.116,.130,60,.002),(1.700,.134,.136,72,.006),(1.620,.146,.134,78,.010),(1.565,.140,.124,82,.012)],top=1.930,n=19)
    for x in(-1,1): b.loft('nemes',[[V((x*(a+o),y-t,z)) for o,t in((-w,0),(-w*.9,.022),(w*.9,.018),(w,0))] for z,a,w,y in((1.60,.108,.034,-.060),(1.52,.108,.040,-.110),(1.42,.104,.044,-.135),(1.33,.098,.044,-.140))],lambda v:CH if v.z<1.5 else {'head':.5,'chest':.5})
    b.tube('nemes',[(0,.100,1.62),(0,.150,1.52),(0,.160,1.38),(0,.150,1.24)],[(.050,.026),(.040,.026),(.030,.022),(.022,.016)],lambda v:CH if v.z<1.5 else {'head':.5,'chest':.5},n=7,up=X); [b.tube('gold',[(0,.150,z+.012),(0,.150,z-.012)],[(.042,.034)]*2,CH,n=7,up=X) for z in(1.36,1.28)]
    b.loft('gold',[[V((r*math.sin(t),HY-(r+.020)*math.cos(t),z)) for t in(math.radians(-74+148*i/10) for i in range(11))] for r,z in((.092,1.848),(.103,1.846),(.103,1.822),(.093,1.820))],HD,caps=(0,0),closed=False)
    b.tube('gold',[fc(0,.104,1.836),fc(0,.132,1.850),fc(0,.128,1.885),fc(0,.142,1.915),fc(0,.158,1.905)],[(.010,.010),(.011,.010),(.016,.007),(.010,.009),(.003,.003)],HD,n=6); b.ball('red',fc(0,.134,1.888),.006,HD,n=5,m=3)
def detail(c):
    portrait(c,'nefret',iris='3a7a5a',lid='101018',lip='9a3a34',brow='141018',shadow='1f7a9a',lines=0,blush='b86a40',lash=1.5); m=c.mix
    f=c.hd&(c.y<-.03); m(f&(c.ax>.052)&(c.ax<.082)&(np.abs(c.z-1.764-.12*(c.ax-.052))<.0022),'101018'); m(f&(np.abs(c.ax-.040-.35*(1.75-c.z))<.0016)&(c.z<1.750)&(c.z>1.722),'101018')
    n=c.M('nemes'); c.stripes(n,np.where(c.z>1.62,c.z*26+c.ax*8,c.z*34),.5,'f0bc48',1.0); l=c.M('linen'); m(l,'c8b890',.45*(np.cos(c.ang*12)<-.5)*(c.z<1.0)); c.line(l,c.z-.275,.010,'2458a0'); c.line(l,c.z-.305,.004,'e8b444')
