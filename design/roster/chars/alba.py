from tslib import *
from visage import visage,portrait
META=dict(name='Capitaine Alba',short='Alba',era='Âge d’or de la piraterie',role='Reine des corsaires',weapon='flintlock',color='c79a3c')
K=Skel(shx=.166,hip=.082,knee=.130,ank=.160,hand=.94,scale=1.0)
def _ws(v):   # long manteau : les deux jambes l'entrainent en douceur
    if v.z>=1.03: return K.wT(v)
    t=sst(.97,.78,v.z)*.66*(1-.25*sst(.55,.10,v.z)); l=sst(-.16,.16,v.x); return {'hips':1-t,'thigh.L':t*l,'thigh.R':t*(1-l)}
K.wS=_ws
PUSH=(0,-.025,0)
LOOSE=lambda v:.28<v.z<1.02 and (v.y>.135 or abs(v.x)>.25)   # manteau et sabre : ils ne portent pas le corps (glissade, chutes)
STANCE=dict(hz=-.045,slean=2,hroll=4,sroll=-4,hyaw=-8,look=(5,-2,4),fL=(.24,-.16,0,6,0),fR=(.22,.12,0,22,0))
MATS=dict(skin=('eab592','skin'),hair=('c98a45','hair'),coat=('211f29','cloth'),lining=('5e1420','cloth'),trim=('d8a848','cloth'),scale=('3a3a44','leather'),sash=('55535e','leather'),shirt=('e8dcc2','cloth'),pants=('1b1a20','cloth'),boot=('2a211e','leather'),sole=('0f0c0c','plain'),brace=('4a2f20','leather'),gold=('e8b545','metal'),wood=('6e3018','wood'),steel=('8a929e','metal'),bead=('1f9a94','plain'),ruby=('d8203a','glow'))
UVK=dict(hair=1.2,coat=1.12)
def build(b):
    b.torso(TORSO_F,[(1.29,'coat'),(1.41,'shirt'),(9,'skin')])
    # manteau brode, croise sur la poitrine et ouvert sous la ceinture
    J=[(.30,.290,.290,.026,24),(.46,.272,.268,.024,21),(.64,.244,.232,.018,17),(.80,.214,.194,.010,12),(.92,.190,.158,.008,8),(1.02,.166,.128,.006,4),(1.10,.128,.102,-.002,3),(1.19,.134,.106,-.004,3),(1.29,.160,.136,-.014,6),(1.36,.176,.166,-.026,13),(1.42,.178,.140,-.006,25),(1.485,.162,.110,.010,40),(1.532,.102,.086,.008,56)]
    b.shell('coat',J,w=K.wS,n=25); b.shell('lining',[(z+.004,a-.010,c-.010,y,g+1) for z,a,c,y,g in J[:5]],w=K.wS,n=25,lip=False)
    for x in(-1,1):   # galon d'or le long de l'ouverture et au col
        R=[]
        for z,a,c,y,g in J:
            t=math.radians(g); d_=.11 if z<1.0 else .15; R.append([V((x*(a+o)*sp(math.sin(t+d),2.4),y-(c+o)*sp(math.cos(t+d),2.4),z)) for d,o in((-.02,.0),(-.02,.010),(d_,.012),(d_,.0))])
        b.loft('trim',R,K.wS)
        for z,a,c,y,g in((.70,.236,.220,.016,15),(.60,.250,.240,.020,17.5),(.50,.266,.260,.023,20),(.40,.280,.276,.025,22),(1.235,.146,.120,-.008,5),(1.30,.162,.142,-.016,7)):
            t=math.radians(g+(3.5 if z<1 else 5)); b.ball('gold',(x*(a+.012)*sp(math.sin(t),2.4),y-(c+.012)*sp(math.cos(t),2.4),z),.0095,K.wS,n=5,m=3)
    b.loft('trim',[[V((q*x,y-r,z)) for q,r in zip((.20,.23,.23,.20),(0,0,0,0))] for x,y,z in()] or [arc(z,a,c,.026,26,334,25) for z,a,c in((.300,.286,.286),(.299,.300,.300),(.345,.296,.296),(.346,.282,.282))],K.wS,caps=(0,0),closed=False)
    arcs(b,'coat',[(1.515,.112,.094,.010),(1.560,.092,.090,.008),(1.606,.100,.104,.010)],46,314,n=13,w={'chest':.6,'neck':.4},th=.010); arcs(b,'trim',[(1.594,.1015,.1055,.010),(1.612,.1035,.1075,.010)],45,315,n=13,w={'chest':.6,'neck':.4},th=.014)
    # large ceinture de cuir a sangles
    S_=[(1.035,.158,.122,.004),(1.05,.158,.124,.003),(1.10,.139,.113,-.002),(1.16,.139,.112,-.004),(1.215,.149,.121,-.007),(1.222,.140,.112,-.007)]
    b.loft('sash',[ring((0,y,z),a,c,18,e=2.4,ph=.5) for z,a,c,y in S_],K.wT,caps=(0,0))
    for z,a,c,y in((1.075,.151,.121,.0),(1.125,.141,.115,-.003),(1.178,.146,.118,-.005)): b.belt('scale',z,a,c,h=.008,y=y,th=.008); b.box('gold',(.052,y-c-.012,z),(.012,.005,.011),K.wT)
    # pans d'ecailles sur les hanches : quatre rangs qui se recouvrent
    for sgn in(1,-1):
        for i in range(5):
            z=1.030-.072*i; a,c=.182+.0135*i,.146+.0190*i; n=5
            for j in range(n):
                t0=30+(150-30)*j/n+(10 if i%2 else 0); t1=t0+26; q=lambda t,o,zz,k=1:V((sgn*(a+o)*sp(math.sin(math.radians(t)),2.4),.008-(c+o)*sp(math.cos(math.radians(t)),2.4),zz)); m_=(t0+t1)/2
                b.loft('scale',[[q(t0,.004,z+.012),q(t1,.004,z+.012),q(t1,.010,z+.012),q(t0,.010,z+.012)],[q(t0,.014,z-.040),q(t1,.014,z-.040),q(t1,.021,z-.040),q(t0,.021,z-.040)],[q(m_-3,.016,z-.074),q(m_+3,.016,z-.074),q(m_+3,.022,z-.074),q(m_-3,.022,z-.074)]],K.wS)
    b.belt('brace',1.030,.176,.140,h=.017,y=.005,tilt=.06); b.loft('gold',[ring((0,y,1.03),r,r,10,X,Z) for y,r in((-.142,.032),(-.156,.032),(-.160,.022))],HP); b.ball('ruby',(0,-.160,1.03),.014,HP,n=7,m=4,sq=(1,.6,1))
    # bras : epaules brodees, manches a revers, brassards
    b.arm('coat',[(-.075,.044,.040),(-.040,.082,.076),(.015,.090,.084),(.09,.078,.072),(.18,.068,.062),(.275,.066,.060),(.35,.074,.066)],caps=(1,0),n=12); b.arm('coat',[(.335,.058,.052),(.33,.080,.072),(.425,.096,.086),(.428,.088,.078),(.42,.056,.048)],n=12); b.arm('trim',[(.410,.0955,.0855),(.412,.099,.089),(.432,.1005,.0905),(.434,.086,.076)],n=12); b.arm('trim',[(.326,.076,.068),(.328,.0835,.0755),(.342,.0845,.0765),(.344,.078,.070)],n=12)
    for a in(.355,.378,.401): b.ball('gold',b.at(a,.0,-.088-.13*(a-.355)),.0085,K.wA,'B',n=5,m=3)
    b.arm('brace',[(.405,.046,.040),(.41,.054,.047),(.50,.047,.038),(.505,.038,.030)]); b.arm('skin',[(.49,.036,.029),(.53,.035,.028)]); b.hand('skin')
    # pantalon ample, bottes
    b.leg('pants',[(.965,.100,.114),(.86,.112,.124),(.70,.112,.122),(.56,.104,.114),(.44,.102,.114),(.36,.090,.102),(.33,.066,.078)]); b.leg('boot',[(.39,.070,.082),(.40,.088,.102),(.375,.092,.106),(.35,.084,.098),(.24,.070,.084),(.15,.058,.066),(.10,.052,.056)],caps=(0,0)); b.shoe('boot','sole',top=.18,k=.94,heel=.048,toe=.264,ankle=.052); b.leg('brace',[(.17,.056,.064),(.172,.068,.077),(.195,.070,.080),(.197,.058,.067)],caps=(0,0))
    # sabre courbe
    b.tube('wood',[(.196,-.045,1.00),(.262,.055,.86),(.312,.165,.72),(.340,.290,.60),(.345,.395,.525)],[(.024,.013),(.023,.013),(.021,.012),(.019,.011),(.010,.008)],HP,n=6); b.tube('gold',[(.338,.375,.540),(.347,.412,.514)],[(.022,.014),(.012,.010)],HP,n=6); b.tube('gold',[(.182,-.066,1.030),(.196,-.045,1.00)],[(.030,.018),(.030,.018)],HP,n=6); b.tube('brace',[(.182,-.066,1.030),(.168,-.105,1.085),(.160,-.140,1.115)],[(.012,.012),(.012,.012),(.016,.016)],HP,n=6); b.ball('gold',(.158,-.148,1.122),.017,HP,n=7,m=4)
    # tete, boucles, longue criniere ondulee
    visage(b,'alba'); b.tube('gold',[V((-.089-.013*math.cos(t),-.022,1.692+.017*math.sin(t))) for t in(2*math.pi*i/8 for i in range(9))],.0032,HD,n=4,up=Y); b.tube('gold',[V((.089+.013*math.cos(t),-.022,1.692+.017*math.sin(t))) for t in(2*math.pi*i/8 for i in range(9))],.0032,HD,n=4,up=Y)
    b.hair('hair',[(1.872,.080,.106,24,-.002),(1.822,.096,.119,42,.0),(1.760,.104,.126,60,.004),(1.695,.108,.130,76,.008),(1.630,.108,.126,84,.014)],top=1.926,n=17,wav=-.05)
    b.tube('hair',[fc(-.018,.080,1.886),fc(.020,.106,1.862),fc(.058,.100,1.826),fc(.088,.066,1.778),fc(.102,.050,1.710),fc(.100,.056,1.645)],[(.020,.012),(.030,.017),(.028,.016),(.023,.015),(.019,.013),(.006,.005)],HD,n=6); b.tube('hair',[fc(-.020,.080,1.886),fc(-.048,.098,1.858),fc(-.078,.078,1.815),fc(-.098,.050,1.750),fc(-.104,.048,1.680),fc(-.096,.058,1.62)],[(.018,.012),(.026,.016),(.024,.015),(.021,.014),(.017,.012),(.005,.004)],HD,n=6)
    lw=lambda v:HD if v.z>1.66 else {'head':.55,'chest':.45} if v.z>1.585 else {'head':.15,'chest':.85} if v.z>1.52 else CH
    for x in(-1,1):
        for k,(x0,y0,e,p) in enumerate(((.104,-.020,1.40,0),(.120,.018,1.34,1.4))): b.tube('hair',[(x*(x0+.018*math.sin(j*.95+p)+.006*j)*(.72+.28*sst(0,3,j)),y0-(.012*max(0,j-3) if k==0 else 0)+.010*math.cos(j*.95+p),lerp(1.76,e,j/8)) for j in range(9)],[(.014,.012)]+[(.027,.021),(.030,.023),(.029,.022),(.029,.022),(.027,.020),(.023,.017),(.016,.012),(.003,.003)],lw,n=6,up=X)
    b.loft('hair',[[V((a*math.sin(t)*(1+.05*(j%2)),y-c_*math.cos(t)*(1+.07*(j%2)),z-.03*(j%2)*(k==6))) for j,t in enumerate(math.radians(98+(262-98)*q/12) for q in range(13))]+[V((a*.8*math.sin(t),y-c_*.80*math.cos(t),z)) for t in(math.radians(262-(262-98)*q/12) for q in range(13))] for k,(z,a,c_,y) in enumerate(((1.80,.098,.118,HY),(1.70,.110,.132,HY+.004),(1.60,.122,.138,HY+.018),(1.52,.136,.140,HY+.034),(1.44,.140,.142,HY+.044),(1.36,.128,.136,HY+.050),(1.29,.108,.124,HY+.052)))],lw)   # masse de cheveux sous les meches
    for i,x in enumerate((-.096,-.060,-.022,.022,.060,.096)):
        e=1.20+.045*abs(i-2.5)+(.03 if i%2 else 0); m=10; b.tube('hair',[(x*(.7+.45*sst(0,5,j))+.018*math.sin(j*1.05+i*1.9),.082+.074*sst(0,4,j)+.012*math.sin(math.pi*j/m)+(.012 if i%2 else 0)+.008*math.cos(j*1.05+i),lerp(1.82,e,j/m)) for j in range(m+1)],[(.022,.016)]+[(.031+.005*(j%2),.024+.004*(j%2)) for j in range(1,m-1)]+[(.020,.015),(.003,.003)],lw,n=5,up=X)
    # tresse a perles, a gauche ; bandeau
    T=[fc(.084,.074,1.775-.036*k) for k in range(8)]; b.tube('hair',T,[(.007,.007)]+[(.0125,.011),(.009,.008)]*3+[(.003,.003)],lw,n=5,up=X)
    for k,p in((3,'bead'),(5,'gold'),(6,'bead')): b.tube(p,[T[k]+Z*.010,T[k]-Z*.010],[(.0135,.0135)]*2,lw,n=7,up=X)
    b.tube('gold',[(-.052,-.062,1.545),(-.030,-.108,1.485),(0,-.142,1.440),(.030,-.108,1.485),(.052,-.062,1.545)],.0036,CH,n=4,up=X); b.ball('bead',(0,-.150,1.428),.013,CH,n=7,m=5,sq=(1,.7,1.3))
def detail(c):
    nk=c.M('skin')&(c.z>1.50)&(c.z<1.66)&(c.ax<.075); 
    portrait(c,'alba',iris='3f8f6a',lid='4a2418',lip='b04a44',brow='7a4a22',shadow='6a4438',lines=0,blush='dc7a58',half=.10); c.hd=c.hd|nk; m=c.mix; g='e4b654'; dk='8a6424'
    f=c.hd&(c.z<1.745)&(c.z>1.700)&(c.ax<.066)&(c.y<-.09); m(f&(c.n4>.74),'b06a48',.55)   # taches de rousseur
    k=c.M('coat'); lo=k&(c.ax<.40)&(c.z<1.0); arm=k&(c.ax>.215)&(c.z>1.02); up=k&~arm&(c.z>=1.2)
    def scroll(q,u,v,r,a=1,w=.10):   # volute : spirale d'or bordee de points
        d=np.hypot(u,v)/r; t=np.arctan2(v,u*a)/(2*np.pi); s=np.abs(((d*2.1-t)%1)-.5); m(q&(d<1)&(d>.10),g,st(w*1.7,w,s)); m(q&(d<.16),g); p=(np.arctan2(v,u)*12/(2*np.pi))%1-.5; m(q&(np.abs(d-1.16)<.075)&(np.abs(p)<.24),g)
    ang=np.arctan2(c.x,-(c.y-.02))
    # bas du manteau : arabesques au-dessus de l'ourlet, rinceaux montants
    n=9; w=2*np.pi/n; a=((ang/w)%1-.5)*w*.285; scroll(lo,a,c.z-.425,.050); s=np.where(((ang/w)%1)>.5,1,-1)
    c.line(lo&(c.z>.485)&(c.z<.64),np.abs(a)-.020-.016*np.sin((c.z-.485)*38),.0042,g); m(lo&(np.hypot(a,c.z-.655)<.012),g); c.line(lo,c.z-.366-.006*np.sin(ang*60),.0040,g)
    # dos : medaillon et volutes
    bk=k&(c.y>.02)&~arm&(c.z>1.05); scroll(bk,c.x,c.z-1.385,.050); scroll(bk,c.ax-.092,c.z-1.40,.034,np.sign(c.x)); c.line(bk&(c.z<1.33)&(c.z>1.22),c.ax-.014-.010*np.sin((c.z-1.22)*60),.0038,g)
    fr=up&(c.ny<.2)&(c.y<0); scroll(fr,c.ax-.118,c.z-1.375,.032,np.sign(c.x)); c.line(fr&(c.z<1.33),c.ax-.086-.010*np.sin(c.z*70),.0036,g)
    # manches : grande volute a l'epaule, chevrons, revers brodes
    v_=(c.pos-np.array([0,.012,0]))[:,1]; t=c.tarm; o=np.arctan2(-v_,1e-6+np.abs((c.ax-.166)*s2+(c.z-1.445)*s2)); sh=arm|(k&(c.ax>.17)&(c.z>1.33)); scroll(sh&(t<.13),v_,t-.050,.050); c.line(sh&(t>.10)&(t<.24),np.abs(v_)-.026*(1-(t-.10)/.14)-.004,.0044,g); c.line(sh&(t>.25)&(t<.32),((t*46)%1)-.5+np.abs(v_)*6,.12,g,.8); q=arm&(t>.345)&(t<.41); c.line(q,((np.arctan2(v_,(c.ax-.166)*s2+(c.z-1.445)*s2)*7/np.pi)%1)-.5,.12,g,.85)
    tr=c.M('trim'); m(tr,dk,.55*st(.55,.25,np.abs(((c.z*44+ang*3)%1)-.5)*2)); m(tr,'ffe39a',.5*st(.6,.9,c.n3))
    s=c.M('scale'); m(s,'14141a',.55*st(.4,-.4,c.nz)); m(s,'7c7e8c',.45*st(.62,.85,c.n2)); s=c.M('sash'); c.stripes(s,ang*11+c.z*4,.10,'2c2b33',.8); m(c.M('lining'),'8a2030',.4*st(.5,.8,c.n1))
    h=c.M('hair'); m(h,'e8b868',.55*st(.35,.9,c.n3)); m(h,'8a4f22',.45*st(1.60,1.72,c.z)*st(.3,.7,c.n1)); m(h&(c.z<1.40),'edc27a',.5)
