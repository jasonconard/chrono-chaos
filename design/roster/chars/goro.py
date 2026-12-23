from kit import *
META=dict(name='Goro',era='Japon féodal',role='Samouraï à la retraite',weapon='katana',color='8a1f2a')
K=Skel(shx=.200,hip=.092,knee=.150,ank=.180,hand=1.0,scale=.99)
STANCE=dict(hz=-.075,slean=3,hyaw=-6,look=(2,0,0),fL=(.28,-.16,0,10,0),fR=(.28,.14,0,26,0))
MATS=dict(skin=('d8a478','skin'),plate=('8a1f2a','metal'),black=('24222a','metal'),lace=('e8b444','cloth'),cloth=('2c3a5a','cloth'),hak=('3a3f4e','cloth'),gold=('ecbc4a','metal'),hair=('d8d4cc','hair'),sock=('efe8da','cloth'),straw=('c8a464','plain'),sash=('d8c8a0','cloth'))
def build(b):
    b.torso(TORSO,[(1.545,'cloth'),(9,'skin')]); T=[(1.03,.168,.130,.0),(1.10,.170,.130,-.002),(1.20,.182,.138,-.004),(1.31,.204,.154,-.002),(1.42,.206,.150,.008),(1.475,.180,.122,.014)]
    for (z0,a0,c0,y0),(z1,a1,c1,y1) in zip(T,T[1:]): arcs(b,'plate',[(z0+.004,a0+.004,c0+.004,y0),(z0+.008,a0+.016,c0+.016,y0),(z1-.004,a1+.012,c1+.012,y1),(z1+.004,a1,c1,y1)],0,360,n=19,th=.02)
    # tassettes et epaulieres en lames
    for i in range(7):
        t=2*math.pi*i/7
        for k in range(4): z=.985-.066*k; r=.182+.026*k; e=V((math.sin(t),-math.cos(t)*.84,0)); s=V((math.cos(t),math.sin(t)*.84,0)); b.loft('plate' if k%2==0 else 'black',[[e*(r+d)+s*x*(.070+.008*k)+Z*(z+h) for x,d in((-1,-.006),(-1,.006),(1,.006),(1,-.006))] for h in(-.032,.032)],b.K.wS)
    b.belt('sash',1.035,.182,.144,h=.030); b.box('sash',(.03,-.158,1.03),(.030,.018,.030),HP)
    sleeve(b,'cloth',.40,1.04); b.arm('black',[(.33,.060,.050),(.325,.074,.064),(.47,.058,.050),(.475,.042,.034)]); b.hand('skin')
    for k in range(5): t=-.075+.062*k; b.loft('plate' if k%2==0 else 'black',[[K.SH+A*(t+h)+U*(u*.100)+S*(-.098-.006*k+.045*u*u-d) for u,d in((-1,0),(-.5,0),(.5,0),(1,0),(1,.012),(.5,.012),(-.5,.012),(-1,.012))] for h in(-.030,.030)],{'upper_arm.L':.7,'clavicle.L':.3},'B')
    # hakama large, guetres, sandales de paille
    legs(b,'hak',.26,1,[(.965,.112,.128),(.86,.128,.140),(.70,.140,.152),(.52,.146,.160),(.36,.152,.168),(.24,.156,.172)]); b.leg('black',[(.34,.066,.078),(.33,.074,.086),(.20,.062,.072),(.11,.052,.058)],caps=(0,0)); b.shoe('sock','straw',top=.13,k=.98,heel=.026,toe=.250); [b.loft('straw',[b.foot('',t+q,.068,.03,.150-.30*t) for q in(-.010,.010)],FT,'B',caps=(0,0)) for t in(.06,.14)]
    b.head(jaw=1.05,nose=(1.1,1.0,1.0),neckr=1.05); b.brows('hair',1.1,-.004,1.9); moustache(b,'hair',1.1,.050); beard(b,'hair',[(1.640,.026,.026,.088),(1.610,.024,.024,.090),(1.560,.014,.016,.092),(1.500,.003,.003,.090)],7)
    # kabuto : bol, visiere, couvre-nuque en lames, croissant
    b.hair('black',[(1.895,.074,.092,0,.0),(1.860,.100,.120,0,.0),(1.815,.114,.134,0,.0),(1.805,.116,.136,0,.0)],top=1.945,n=17); b.ball('gold',(0,HY,1.946),.016,HD,n=8,m=4); b.loft('plate',[[V((a*math.sin(t),HY-c*math.cos(t),z)) for t in(math.radians(-72+144*i/10) for i in range(11))] for a,c,z in((.112,.134,1.812),(.116,.138,1.820),(.140,.190,1.800),(.138,.186,1.794))],HD,caps=(0,0),closed=False)
    for i,(z,a,c) in enumerate(((1.790,.126,.142),(1.735,.146,.158),(1.680,.166,.174))): arcs(b,'plate' if i%2 else 'black',[(z-.030,a+.014,c+.014,HY+.004,64,296),(z+.026,a,c,HY+.004,64,296)],0,0,n=15,w=HD,th=.010,e=2.0)
    P=[(math.radians(d),r0,r1) for d,r0,r1 in((-62,.150,.152),(-40,.118,.152),(-15,.108,.150),(0,.106,.150),(15,.108,.150),(40,.118,.152),(62,.150,.152))]; b.loft('gold',[[V((r*1.05*math.sin(t),HY-.150-d,2.010-r*math.cos(t))) for t,_,r in P]+[V((r*1.05*math.sin(t),HY-.150-d,2.010-r*.98*math.cos(t))) for t,r,_ in P[::-1]] for d in(0,.008)],HD); disc(b,'gold',fc(0,.136,1.848),(0,-1,.2),((0,.020),(.016,.018),(.020,.006)),HD,m=8)
    b.tube('lace',[(-.092,HY-.030,1.74),(-.070,HY-.070,1.640),(0,HY-.088,1.602),(.070,HY-.070,1.640),(.092,HY-.030,1.74)],.007,HD,n=5,up=X)
def detail(c):
    c.face(iris='3a2a1a',lid='5a3420',lip='a0604a',lines=2.0,half=.14); m=c.mix
    for k in('plate','black'): q=c.M(k)&(c.z<1.62); m(q,'e8b444',.85*(np.abs(((c.z*1.0)*30+.5)%1-.5)<.10)*(np.abs(((c.ang*13)%1)-.5)<.28)*(c.ax<.24)); p=q&(c.ax>.23); m(p,'e8b444',.8*(np.abs(((c.y*34)%1)-.5)<.2)*(np.abs(((c.tarm*16)%1)-.5)<.12))
    h=c.M('hak'); m(h,'22252e',.7*(np.cos(np.arctan2(c.ax-.12,-c.y)*7)<-.5)); s=c.M('cloth'); g=np.hypot((c.tarm*16)%1-.5,(np.arctan2(c.y,c.ax-.2)*3)%1-.5); m(s&(c.ax>.2)&(np.abs(g-.3)<.06),'8a9ac0',.8)
