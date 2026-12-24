"""Createur de personnages, corps « homme » : la garde-robe de la Planete K (Commandant Vrac, Adjudante Grabuge, Broutille), memes regles, meme cuisson et memes formats que parts.py.
Blender -b --factory-startup -P parts_k_homme.py -- [piece ...]   -> src/assets/parts/homme/

Leurs couvre-chefs sont dans parts_tete.py. Les tetes des deux aliens (voiles de Vrac, quatre yeux et antennes de Broutille) restent a eux : le crane, les visages et les coiffures du createur ne les acceptent pas.
Une tenue reprend le haut et les chaussures du meme personnage, plus ce qui ne se melange pas : sac, jambieres, bottes hautes."""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import parts as P, parts_homme as H, parts_tenues_homme as TH
from parts_homme import *
from parts_tenues_homme import brique,dos_main,tenue,le_pied,CUIR1,CUIR2
wT=K.wT; COL={'chest':.7,'neck':.3}
def lames(b,pid,R_,n=11,th=.012,w=None,side='C',**k): arcs(b,pid,R_,0,0,n=n,w=w or wT,th=th)   # plaque courbe : (z,a,c,y,angle,angle)
def sur(D,x,y,d): return D((x,y,1.60),d,(x*.92,y*.9+.001,1.30))   # pose sur l'epaule, vu du dessus
def bague(b,pid,z,h,a,c,o,creux=.014): jambe(b,pid,[(z+h+.003,a-creux,c-creux,o),(z+h,a,c,o),(z-h,a,c,o),(z-h-.003,a-creux,c-creux,o)])

# ================= Commandant Vrac =================
def haut_vol(b,seul=True):   # combinaison violette, harnais de parachute, col arrache d'un cote
    i=len(b.v); P.buste_commun(b,'suit',DEHORS if seul else [(1.02,.158,.123,-.005),(1.10,.170,.134,-.010)]+EPAULE,1.548,wP if seul else None,fond=False)
    if seul: remonter(b,i,.030)
    n=17; R=[]
    for z0,a,c,o in((1.512,.134,.112,.012),(1.560,.114,.108,.008),(1.604,.124,.122,.012)):
        r=[]
        for j in range(n): t=math.radians(46+268*j/(n-1)); h=1 if j<11 else (.62,.80,.36,.55,.24,.14)[j-11]; q=1.512+(z0-1.512)*h; k=(q-1.512)/.092; r.append(V((lerp(.134,.122,k)*sp(math.sin(t),2.2),.012-lerp(.112,.120,k)*sp(math.cos(t),2.2),q)))
        R.append(r)
    b.loft('suit',R+[[p*.95+V((0,0,p.z*.05)) for p in r] for r in R[::-1]],COL,caps=(0,0),closed=False); b.tube('liser',R[-1],[(.0055,.0055)]*n,COL,n=4)
    D=draper(b)
    for x in(-1,1): ruban(b,'sangle',lisse([D((.066*x,.09,1.36),.006),D((.100*x,.08,1.45),.006),sur(D,.122*x,.030,.006),sur(D,.122*x,-.030,.006),D((.106*x,-.09,1.43),.007),D((.080*x,-.2,1.36),.007),D((.052*x,-.2,1.24),.007),D((.070*x,-.2,1.12),.007),D((.104*x,-.16,1.035),.006)],12),wT,.0180,.004)
    ruban(b,'sangle',lisse([D((.180,-.03,1.300),.006),D((.10,-.2,1.262),.012),D((0,-.2,1.250),.014),D((-.10,-.2,1.262),.012),D((-.180,-.03,1.300),.006)],9),wT,.0165,.004)
    p=D((0,-.3,1.250),.012); disc(b,'acier',p,(0,-1,.05),((0,.038),(.011,.038),(.016,.027)),wT,m=10); disc(b,'liser',p-Y*.016,(0,-1,.05),((0,.019),(.005,.014)),wT,m=7)
    ruban(b,'sangle',lisse([D((.066,.2,1.375),.006),D((0,.2,1.36),.008),D((-.066,.2,1.375),.006)],5),wT,.0150,.004)
    if seul: [ruban(b,'sangle',[D((.066*x,.2,1.37),.006),D((.060*x,.2,1.28),.006),D((.075*x,.2,1.17),.006),D((.110*x,.2,1.045),.006)],wT,.0170,.004) for x in(-1,1)]
    F=devant(b); plaque(b,'fond',F,.128,1.392,(.028,.007,.021),CH,.004); plaque(b,'lampe',F,.128,1.396,(.018,.003,.009),CH,.003)   # jauge de poitrine
    longues(b,'suit',1.,.450); b.arm('liser',[(-.046,.078,.074),(-.042,.1010,.0955),(-.018,.1060,.1000),(-.016,.086,.081)],n=11); b.arm('fond',[(.232,.060,.055),(.238,.0820,.0750),(.300,.0800,.0720),(.306,.058,.051)],n=10); b.arm('gant',[(.418,.048,.040),(.421,.0720,.0620),(.440,.0720,.0620),(.488,.0565,.0480),(.490,.042,.034)],n=10)
def peindre_haut_vol(c):
    c.tissu('suit','fond',pli=.18); c.nue('peau'); s=c.M('suit'); br=bras_(c); f=s&~br&(c.y<0)&(c.z<1.51)&(c.z>1.0); d=c.x-.026-.035*(1.40-c.z); c.mix(f,T('tissu1',.45),.9*st(.0062,.0046,np.abs(d))); c.mix(f&(np.abs((c.z*140)%1-.5)<.28),'d8dce4',.95*st(.0038,.0026,np.abs(d)))
    a=s&br; c.mix(a,T('tissu2'),.95*((np.abs(c.tarm-.135)<.011)|(np.abs(c.tarm-.167)<.0055))); c.line(s&~br&(c.z<1.0),c.z-.984-.030*np.exp(-(c.x/.085)**2)*(c.y<0),.0016,T('tissu1',.5),.7)
    for (px,py,pz),r in(((-.105,-.14,1.140),.026),((.150,-.06,1.180),.018),((-.285,-.03,1.345),.024),((.300,.03,1.330),.020)):   # accrocs brules
        q=c.pos-np.array([px,py,pz]); d=np.hypot(np.hypot(q[:,0]*.75,q[:,1]*.5),q[:,2]*1.25)+.012*(c.n2-.5); c.mix(s,T('tissu1',.35),.85*st(r*1.55,r*1.05,d)); c.mix(s,'e8a060',.75*st(r*1.02,r*.90,d)); c.mix(s,T('peau'),st(r*.88,r*.80,d))
    k=c.M('lampe'); c.mix(k,'0a3a44',.9*(np.abs(c.z-1.396-.005*np.sin(c.x*420))<.0016)); g=c.M('gant'); c.mix(g,'b0a07e',.5*st(.5,.75,c.n1)); a=c.M('sangle'); c.mix(a,T('tissu2',.6),.45*st(.6,.8,c.n1)); c.line(a,c.z-1.12,.003,T('tissu2',.45),.7)
def bottes_vol(b):   # la tige s'arrete sous le pantalon
    b.shoe('cuir','sole',top=.160,k=.95,heel=.038,toe=.268,tw=.94,ankle=.052); talon_court(b,0); jambe(b,'cuir',[(.228,.040,.048,.003),(.232,.0540,.0635,.003),(.190,.0540,.0660,.003),(.155,.0535,.0730,.006),(.120,.0520,.0760,.004)])
    jambe(b,'sangle',[(.204,.044,.054,.003),(.202,.0575,.0690,.003),(.180,.0575,.0700,.003),(.178,.044,.054,.003)]); f=lambda t,w,z0,z1:b.foot('',t,w,z0,z1); b.loft('sangle',[f(.068,.0610,.022,.142),f(.070,.0650,.020,.148),f(.090,.0670,.020,.140),f(.092,.0630,.022,.134)],FT,'B',caps=(0,0)); souple(b,0,'sole')
def peindre_bottes_vol(c): b,al,la=pied(c,'cuir'); c.mix(b,T('tissu1',1.6),.32*st(.60,.95,c.nz)*(al>.12)); c.line(b&(c.z<.12),al-.168+la*la*5,.0015,T('tissu1',.45),.8); s=c.M('sangle'); c.mix(s,T('tissu2',.6),.4*st(.6,.8,c.n1))
def tenue_vol(b):   # tout d'un tenant, bottes hautes, sac d'ou la toile deborde
    haut_vol(b,False); bas(b,'suit',[(.838,.102,.120,.003),(.785,.099,.113,.001),(.72,.093,.106,.0),(.62,.083,.095,-.002),(.565,.080,.092,-.005),(.52,.078,.090,-.006),(.47,.075,.087,.0),(.40,.072,.086,.006),(.36,.058,.070,.006)],h=7)
    P.ceinture(b,'sangle',.163,.128,-.006); disc(b,'acier',(0,-.140,1.026),(0,-1,0),((0,.026),(.009,.026),(.013,.018)),wT,m=9)
    for x in(-1,1): ruban(b,'sangle',lisse([V((.120*x,-.112,1.012)),V((.176*x,-.070,.925)),V((.208*x,.030,.880)),V((.150*x,.128,.925)),V((.100*x,.122,1.012))],8),wP,.0155,.004,dehors=lambda p:V((p.x,p.y,0)))
    bague(b,'fond',.530,.052,.0890,.1030,-.005)
    jambe(b,'cuir',[(.398,.066,.080,.006),(.402,.0830,.0980,.006),(.340,.0800,.0950,.007),(.25,.0690,.0830,.006),(.17,.0590,.0710,.004),(.115,.0560,.0770,.004)]); bague(b,'liser',.392,.011,.0880,.1030,.006); bague(b,'sangle',.210,.011,.0690,.0830,.005)
    b.shoe('cuir','sole',top=.150,k=.98,heel=.038,toe=.268,tw=.96,ankle=.052)
    b.box('sangle',(0,.200,1.330),(.112,.052,.118),CH,bev=.18); brique(b,'acier',(0,.254,1.385),(.032,.005,.016),CH); brique(b,'fond',(0,.232,1.215),(.092,.022,.018),CH)
    m=9; R=[]; w=lambda v:wR(v) if v.z<1.03 else wT(v); wR=TH.wR   # toile de parachute, en lambeaux
    for k,(z,a,y) in enumerate(((1.225,.090,.235),(1.110,.130,.262),(.970,.158,.258),(.820,.180,.262))):
        r=[]
        for j in range(m): u=2*j/(m-1)-1; f=.022*math.cos(j*math.pi)*(k/3)**.6; q=(.02,.12,-.03,.16,.03,.10,-.04,.14,.05)[j]*(k==3)+(.0,.03,.0,.04,.0,.02,.0,.04,.0)[j]*(k==2); r.append(V((a*u,y+f-.040*u*u*(k/3),z+q)))
        R.append(r)
    b.loft('toile',R+[[p-Y*.008 for p in r] for r in R[::-1]],w,caps=(0,0),closed=False)
def peindre_tenue_vol(c):
    peindre_haut_vol(c); s=c.M('suit'); l=s&(c.z<.86); c.mix(l,T('tissu2'),.95*(np.abs(np.abs(lateral(c))-1.45)<.10)); peindre_bottes_vol(c); t=c.M('toile'); g=((c.x/(.09+np.clip(1.225-c.z,0,1)*.23))*2.5+20.25)%1; c.mix(t,'e2492f',.95*(g<.5)); c.mix(t,'3a2a24',.75*st(.97,.86,c.z+.08*(c.n2-.5)))

# ================= Adjudante Grabuge =================
MATRICULE=np.array([[int(q) for q in r] for r in('100100000011110','101000000000010','110001111000100','101000000001000','100100000001000')])   # K-7, au pochoir
def cuirasse(b,seul=True):   # deux coques, lames d'abdomen, epaulieres depareillees, cheche
    i=len(b.v); P.buste_commun(b,'combi',(DEHORS[:3]+[DEHORS[3]]+[EPAULE[0],EPAULE[2]]+EPAULE[3:]) if seul else [(1.02,.158,.123,-.005),(1.10,.170,.134,-.010),EPAULE[0]]+EPAULE[2:],1.548,wP if seul else None,fond=False)
    if seul: remonter(b,i,.030)
    b.loft('plaque',[ring((0,y,z),a,c,20,e=2.4,ph=.5) for z,a,c,y in((1.238,.176,.134,-.008),(1.235,.196,.156,-.008),(1.262,.205,.163,-.008),(1.34,.217,.168,-.003),(1.42,.224,.162,.008),(1.480,.202,.140,.016),(1.504,.166,.120,.015),(1.500,.140,.105,.013))],wT,caps=(0,0))
    for k,(z,a,c) in enumerate(((1.182,.188,.148),(1.130,.186,.148),(1.078,.190,.153))): lames(b,'plaque2' if k%2==0 else 'plaque',[(z-.003,a-.008,c-.008,-.008,-60,60),(z,a+.004,c+.004,-.008,-62,62),(z+.042,a+.002,c+.002,-.008,-62,62),(z+.047,a-.008,c-.008,-.008,-60,60)],7,.010)
    F=devant(b); plaque(b,'joint',F,-.088,1.392,(.036,.007,.024),CH,.003); [plaque(b,'acier',F,-.088,1.392+.013*k,(.028,.003,.0032),CH,.002) for k in(-1,0,1)]; p,_=F(-.140,1.350,.004); b.ball('voyant',p,.0095,CH,n=6,m=3)
    b.loft('plaque2',[ring((0,.004,z),a,c,16) for z,a,c in((1.492,.132,.116),(1.502,.150,.134),(1.546,.134,.126),(1.552,.120,.114))],COL,caps=(0,0)); b.loft('cheche',[ring((0,y,z),a,c,14) for z,a,c,y in((1.540,.090,.090,.002),(1.548,.114,.114,.0),(1.572,.116,.118,-.003),(1.594,.098,.102,-.008),(1.594,.078,.082,-.009))],{'chest':.5,'neck':.5},caps=(0,0))
    longues(b,'combi',.96,.470)
    b.arm('plaque',[(-.090,.060,.055),(-.074,.110,.104),(-.020,.130,.124),(.030,.128,.121),(.040,.106,.100)],'L',caps=(1,0),n=9); b.arm('plaque2',[(.028,.106,.100),(.034,.122,.115),(.088,.116,.109),(.092,.094,.088)],'L',n=9); b.arm('plaque',[(.080,.094,.088),(.086,.110,.103),(.134,.104,.096),(.138,.082,.076)],'L',n=9); b.arm('rouille',[(-.056,.106,.100),(-.052,.1280,.1220),(-.030,.1330,.1270),(-.026,.112,.106)],'L',n=9)
    b.arm('rouille',[(-.080,.056,.052),(-.064,.104,.098),(-.010,.119,.113),(.056,.112,.106),(.062,.090,.084)],'R',caps=(1,0),n=9)
    b.arm('joint',[(.232,.060,.055),(.238,.0850,.0780),(.300,.0830,.0750),(.306,.060,.053)],n=10); b.arm('plaque',[(.322,.060,.053),(.327,.0860,.0770),(.395,.0820,.0720),(.452,.0720,.0620),(.456,.052,.044)],n=9); b.arm('rouille',[(.436,.056,.048),(.438,.0775,.0675),(.456,.0755,.0650),(.458,.056,.048)],n=9); b.arm('gant',[(.462,.045,.038),(.464,.0590,.0510),(.488,.0570,.0485),(.490,.043,.035)],n=9)
def usure(c,*n):   # peinture ecaillee, apprets rouille, poussiere en bas
    g=noise(c.pos,52,51)*.6+noise(c.pos,19,53)*.4
    for k in n: s=c.M(k); c.mix(s,T('tissu1',1.35),.40*st(.2,.9,c.nz)); c.mix(s,T('tissu1',.55),.35*st(.52,.75,c.n1)); c.mix(s,T('tissu2',1.1),.85*st(.640,.665,g)); c.mix(s,T('tissu2',.5),.75*st(.685,.71,g))
    r=c.M('rouille'); c.mix(r,T('tissu2',1.35),.5*st(.52,.72,c.n2)); c.mix(r,T('tissu2',.5),.6*st(.44,.24,c.n1))
def peindre_cuirasse(c):
    c.nue('peau'); c.tissu('cheche',pli=.18); usure(c,'plaque','plaque2'); o=c.M('combi'); c.mix(o,'5a5650',.45*(np.abs(((c.z+c.ax*.6)*34)%1-.5)<.09)); q=c.M('cheche'); c.mix(q,'e2c090',.55*((np.abs((c.z*52+c.x*9)%1-.5)<.10)|(np.abs((c.x*52-c.z*9)%1-.5)<.10)))
    p=c.M('plaque'); f=p&(c.y<-.08)&~bras_(c); u=(c.x-.024)/.0074; v=(1.420-c.z)/.0094; c.mix(f&(np.abs(c.x-.0795)<.066)&(np.abs(c.z-1.3965)<.034),T('tissu1',1.12),.92); ok=f&(u>=0)&(u<15)&(v>=0)&(v<5); c.mix(ok&(MATRICULE[np.clip(v.astype(int),0,4),np.clip(u.astype(int),0,14)]>0),'3a2a22',.92)
    c.mix(f&(c.z>1.262)&(c.z<1.300)&((((c.x+c.z)*17)%1)<.5),T('tissu2'),.92); c.line(p&~bras_(c)&(c.z>1.23)&(c.ax>.15),c.y-.004,.0022,T('tissu1',.4),.8)
def genou_plaque(b): c=[(K.legc(z)+V((.004,-.104,0)),h) for z,h in((.562,.034),(.506,.024))]; [b.box(q,o,(.054,.018,h),{'thigh.L':.5,'shin.L':.5} if q=='rouille' else K.wL,'B',bev=.3) for (o,h),q in zip(c,('rouille','plaque'))]
def bas_plaques(b,seul=True):   # combinaison, plaque sur chaque cuisse, genou articule
    bas(b,'combi',[(.838,.104,.122,.003),(.785,.101,.116,.002),(.72,.096,.109,.0),(.62,.088,.101,-.002),(.565,.086,.099,-.004),(.52,.083,.096,-.005),(.47,.080,.093,.0),(.38,.080,.096,.005)]+([(.27,.077,.092,.005),(.17,.075,.090,.004),(.120,.076,.091,.004),(.124,.060,.075,.004)] if seul else [(.30,.066,.080,.005)]),h=7)
    jambe(b,'plaque',[(.806,.090,.104,.002),(.802,.1120,.1270,.002),(.74,.1090,.1230,.001),(.664,.1015,.1145,-.001),(.660,.082,.094,-.001)]); bague(b,'sangle',.736,.012,.1135,.1275,.001,.016); jambe(b,'joint',[(.608,.078,.090,-.002),(.604,.0970,.1100,-.002),(.478,.0920,.1060,-.001),(.474,.074,.086,.0)]); genou_plaque(b)
    P.ceinture(b,'sangle',.160,.125,-.006); b.box('acier',(0,-.140,1.026),(.032,.007,.021),wT); brique(b,'rouille',(0,-.147,1.026),(.016,.004,.011),wT)
def peindre_plaques(c): usure(c,'plaque'); o=c.M('combi'); c.mix(o,'5a5650',.45*(np.abs(((c.z+c.ax*.6)*34)%1-.5)<.09)); c.mix(o,T('tissu1',.75),.35*st(.35,.10,c.z)); c.line(o&(c.z<.90),(np.abs(lateral(c))-1.571)*.09,.0022,'24221f',.7)
def bottes_desert(b):   # bout ferre, plaque de cou-de-pied
    b.shoe('cuir','sole',top=.162,k=.97,heel=.038,toe=.262,tw=1.02,ankle=.052); talon_court(b,0); jambe(b,'cuir',[(.226,.040,.048,.003),(.230,.0540,.0640,.003),(.190,.0540,.0660,.003),(.158,.0535,.0730,.006),(.120,.0520,.0760,.004)]); f=lambda t,w,z0,z1:b.foot('',t,w,z0,z1)
    b.loft('plaque',[f(.150,.0630,.022,.112),f(.153,.0700,.018,.122),f(.205,.0620,.018,.106),f(.262,.0350,.024,.084),f(.272,.0180,.034,.066)],FT,'B',caps=(0,1)); b.loft('plaque',[f(.066,.0600,.060,.150),f(.070,.0650,.056,.158),f(.128,.0690,.050,.132),f(.131,.0640,.054,.124)],FT,'B',caps=(0,0)); souple(b,0,'sole')
def peindre_bottes_desert(c): b,al,la=pied(c,'cuir'); c.mix(b,T('tissu1',1.6),.28*st(.6,.95,c.nz)); p=c.M('plaque'); g=noise(c.pos,52,51); c.mix(p,T('tissu2',.55),.35*st(.52,.75,c.n1)); c.mix(p,'b8622c',.8*st(.64,.67,g)); c.mix(p,T('tissu2',1.3),.4*st(.3,.9,c.nz)); s=c.M('sole'); c.mix(s,'0a0a0c',.7*(np.abs(((al*60)%1)-.5)<.22)*(c.z<.020))
def tenue_desert(b):   # l'armure entiere : tassettes, jambieres, radio, thermos de cafe
    cuirasse(b,False); bas_plaques(b,False); wR=TH.wR
    for s in(1,-1): lames(b,'plaque',[(1.006,.180,.146,.0,*sorted((50*s,112*s))),(.990,.200,.166,.002,*sorted((47*s,115*s))),(.905,.222,.180,.003,*sorted((52*s,110*s))),(.872,.217,.176,.003,*sorted((58*s,104*s)))],5,.012,wR)
    jambe(b,'plaque',[(.448,.072,.086,.002),(.444,.0930,.1080,.002),(.36,.0930,.1090,.006),(.26,.0800,.0950,.006),(.200,.0730,.0880,.005),(.196,.056,.068,.004)]); bague(b,'rouille',.238,.010,.0830,.0980,.006)
    jambe(b,'cuir',[(.226,.050,.060,.003),(.222,.0640,.0750,.003),(.16,.0600,.0760,.005),(.115,.0560,.0780,.004)]); b.shoe('cuir','sole',top=.150,k=1.02,heel=.042,toe=.262,tw=1.02,ankle=.053); f=lambda t,w,z0,z1:b.foot('',t,w,z0,z1); b.loft('plaque',[f(.150,.0660,.022,.112),f(.153,.0740,.018,.124),f(.205,.0660,.018,.108),f(.262,.0370,.024,.086),f(.272,.0190,.034,.068)],FT,'B',caps=(0,1))
    b.box('plaque2',(0,.214,1.330),(.106,.052,.098),CH,bev=.16); brique(b,'joint',(0,.267,1.358),(.074,.005,.030),CH); brique(b,'rouille',(0,.267,1.275),(.088,.005,.015),CH); b.tube('acier',[(-.086,.222,1.41),(-.092,.234,1.50),(-.096,.250,1.60)],[(.007,.007),(.0045,.0045),(.0025,.0025)],CH,n=4,up=X)
    o=V((-.246,.030,.910)); g={'thigh.R':1}; b.loft('thermos',[ring((o.x,o.y,z),r,r,8) for z,r in((.850,.025),(.856,.034),(.968,.034),(.974,.028))],g); b.loft('acier',[ring((o.x,o.y,z),r,r,8) for z,r in((.972,.030),(.976,.034),(1.010,.031),(1.014,.022))],g)
def peindre_tenue_desert(c):
    peindre_cuirasse(c); o=c.M('combi'); c.mix(o&(c.z<.95),T('tissu1',.75),.30*st(.45,.20,c.z)); h=c.M('thermos'); a=np.arctan2(c.x+.246,-(c.y-.030)); c.mix(h&(np.abs(c.z-.915)<.021)&(np.abs(a+1.1)<.6),'f2ead8'); c.mix(h&(np.abs(c.z-.915)<.009)&(np.abs(a+1.1)<.3),'8a4a24'); c.mix(c.M('cuir','sole'),T('tissu1',.8),.45*st(.14,.03,c.z)*st(.3,.7,c.n2+.2))

# ================= Broutille =================
def maillot(b,seul=True):   # rayures larges, manches roulees au-dessus du coude
    i=len(b.v); P.buste_commun(b,'maillot',(DEHORS if seul else [(1.02,.158,.123,-.005),(1.10,.170,.134,-.010)]+EPAULE)[:-3]+[(1.500,.155,.1085,.0143),(1.525,.120,.096,.012),(1.548,.088,.084,.004)],1.512,wP if seul else None,fond=False)
    if seul: remonter(b,i,.028)
    col_rond(b,'bord',1.512); b.arm('maillot',[(-.07,.052,.047),(-.035,.090,.085),(.02,.100,.094),(.10,.094,.088),(.186,.090,.083)],caps=(1,0),n=11); b.arm('maillot',[(.182,.070,.064),(.184,.0980,.0910),(.208,.1020,.0950),(.234,.0980,.0910),(.236,.064,.058)],n=11); avant_bras(b,.20)
def peindre_maillot(c):
    c.tissu('maillot','bord',pli=.16); c.nue('peau'); k=c.M('maillot'); br=bras_(c); c.mix(k&~br,T('tissu2'),.95*st(.27,.23,np.abs(((c.z*16)%1)-.5))*(c.z<1.505)); c.mix(k&br,T('tissu2'),.95*st(.27,.23,np.abs(((c.tarm*16)%1)-.5))); c.mix(k,T('tissu1',.55),.35*st(.62,.80,c.n1))
GRAND=[(.838,.113,.131,.003),(.785,.114,.128,.002),(.72,.111,.123,.0),(.62,.103,.116,-.002),(.565,.099,.112,-.004),(.52,.096,.109,-.005),(.47,.093,.106,.0),(.38,.091,.107,.005),(.27,.088,.103,.005),(.17,.084,.099,.004)]
def pantalon_atelier(b):
    bas(b,'salop',GRAND+[(.130,.084,.099,.004)],h=8); tour_jambe(b,'revers',[(.108,.068,.082,.004),(.105,.090,.106,.004),(.156,.092,.108,.004),(.159,.076,.091,.004)])
def outils(b):   # d'un bloc, chaque cote sur sa cuisse : poches et outils, sous le bord d'un haut porte dehors
    CG,CD={'thigh.L':1},{'thigh.R':1}
    def poche(a,w,h=.046,l=.036): t=math.radians(a); o=V((.214*sp(math.sin(t),2.4),-.164*sp(math.cos(t),2.4),.905)); n=V((math.sin(t),-math.cos(t),0)); u=n.cross(Z).normalized(); b.box('cuir',o,(l,.022,h),w,ax=u,ay=n,az=Z); return o,n,u
    o,n,u=poche(62,CG); q=o+Z*.030; b.tube('acier',[q,q+Z*.040],[(.010,.006)]*2,CG,n=5,up=n); b.loft('acier',[[q+Z*.052+u*x+Z*z+n*d for x,z in((-.022,.018),(-.024,-.006),(-.010,-.020),(.010,-.020),(.024,-.006),(.022,.018),(.009,.018),(.008,.002),(-.008,.002),(-.009,.018))] for d in(-.005,.005)],CG)
    o,n,u=poche(-58,CD); [b.tube(m,[o+u*k+Z*.036,o+u*k+Z*(.036+h)],[(.0100,.0100),(.0085,.0085)],CD,n=6,up=n) for k,m,h in((-.016,'rouge',.044),(.012,'laiton',.034))]
    c=V((-.214,.046,.880)); b.loft('ruban_',[[c+X*d+(Y*math.cos(t)+Z*math.sin(t))*r for t in(2*math.pi*i/12 for i in range(12))] for d,r in((-.013,.024),(-.013,.046),(.013,.046),(.013,.024),(-.013,.024))],CD,caps=(0,0)); q=V((.214,.052,.930)); b.tube('cuir',[q,q-Z*.130],[(.0105,.0105),(.0120,.0120)],CG,n=5,up=Y); b.box('acier',q+Z*.012,(.018,.046,.016),CG,bev=.2)
def bas_atelier(b):   # jambes larges, pieces aux genoux, ceinture a outils
    pantalon_atelier(b); P.ceinture(b,'cuir',.160,.125,-.006); b.box('laiton',(0,-.140,1.026),(.030,.007,.021),wT); brique(b,'cuir',(0,-.147,1.026),(.018,.003,.011),wT); outils(b)
PIECE=('d88a34','cloth')
def peindre_atelier(c):
    c.tissu('salop','revers',pli=.18); s=c.M('salop','revers'); c.mix(s,T('tissu1',1.5),.30*st(.58,.80,c.n2)*st(.3,.7,c.n1)); c.mix(s,T('tissu1',.3),.45*st(.74,.86,noise(c.pos,13,75))); q=c.M('salop'); u=np.abs(lateral(c)); j=T('tissu1',2.2,1.9,1.2); c.line(q&(c.z<.88),(u-1.571-.05)*.1,.0014,j,.8); c.line(q&(c.z<.88),(u-1.571+.05)*.1,.0014,j,.8); c.line(q&(c.y<0)&(c.z>.90)&(c.z<1.0),c.x-.010,.0014,j,.7)
    c.mix(c.M('revers'),T('tissu1',.72),.7)
    v=lateral(c)*.105; k=np.maximum(np.abs(v)-.050,np.abs(c.z-.540)-.056)+.004*(c.n2-.5)   # pieces cousues aux genoux, l'une de cuir
    for g,f,o in((q&(c.x>0),PIECE[0] if 'maillot' in c.pids else T('tissu2'),'f6d08a'),(q&(c.x<0),'6a4226','c8a06a')): c.mix(g,f,st(.0012,-.0012,k)); c.mix(g,o,.85*st(.0018,.0009,np.abs(k+.007))*((((v+c.z)*85)%1)<.6))
    c.mix(c.M('acier'),'8a4a28',.35*st(.62,.78,c.n1))
def bottes_atelier(b):   # grosses chaussures a coque
    b.shoe('cuir','sole',top=.165,k=.98,heel=.040,toe=.262,tw=1.10,ankle=.051); talon_court(b,0); jambe(b,'cuir',[(.222,.040,.048,.003),(.226,.0540,.0640,.003),(.190,.0540,.0660,.003),(.158,.0535,.0730,.006),(.120,.0520,.0760,.004)]); f=lambda t,w,z0,z1:b.foot('',t,w,z0,z1)
    b.loft('coque',[f(.166,.0650,.024,.108),f(.169,.0735,.020,.118),f(.212,.0660,.020,.108),f(.258,.0400,.024,.088),f(.274,.0200,.034,.068)],FT,'B',caps=(0,1)); lacets(b,'lacet',((.044,.203),(.056,.184),(.074,.170),(.096,.158)),.031); souple(b,0,'sole')
def peindre_bottes_atelier(c): b,al,la=pied(c,'cuir'); c.mix(b,T('tissu1',1.6),.30*st(.55,.95,c.nz)); c.mix(b&(c.z>.208),T('tissu1',.55),.8); c.line(b&(c.z<.21)&(al<.09),np.abs(la)-.0345,.0014,T('tissu1',.45),.7); k=c.M('coque'); c.mix(k,'8a4a28',.4*st(.62,.78,c.n1)); s=c.M('sole'); c.mix(s,'0a0a0c',.7*(np.abs(((al*55)%1)-.5)<.22)*(c.z<.022))
def tenue_salopette(b):   # bavette, une bretelle defaite, moteur de rechange sur le dos
    maillot(b,False); pantalon_atelier(b)
    lames(b,'salop',[(1.035,.172,.140,-.006,-180,180),(1.10,.184,.148,-.010,-180,180),(1.15,.184,.146,-.010,-180,180)],23,.010)
    lames(b,'salop',[(1.14,.184,.146,-.010,-74,74),(1.24,.196,.154,-.008,-60,60),(1.375,.215,.164,.0,-38,38),(1.386,.210,.158,.001,-36,36)],9,.010); lames(b,'salop',[(1.14,.184,.146,-.010,112,248),(1.24,.196,.154,-.008,128,232),(1.36,.214,.158,.004,154,206)],7,.010); D=draper(b)
    ruban(b,'revers',lisse([D((.098,-.3,1.360),.008),D((.112,-.12,1.43),.010),sur(D,.124,-.035,.010),sur(D,.124,.035,.010),D((.106,.10,1.45),.012),D((.080,.3,1.42),.012),D((.050,.3,1.33),.010)],10),wT,.021,.005); ruban(b,'revers',lisse([D((-.050,.3,1.33),.010),D((-.120,.3,1.28),.010),D((-.184,.10,1.18),.012),V((-.212,.02,1.06)),V((-.226,-.010,.985))],8),lambda v:wT(v) if v.z>1.03 else wP(v),.021,.005)
    for x in(-1,1): disc(b,'laiton',D((.094*x,-.3,1.350),.010),(.3*x,-1,.1),((0,.017),(.006,.013)),CH,m=7)
    F=devant(b); p,n,u=plaque(b,'revers',F,0,1.262,(.064,.007,.042),wT,.004); [b.tube(m,[p+V((x,-.008,.020)),p+V((x*1.1,-.012,.034+h))],[(.0075,.0075),(.0065,.0065)],wT,n=5) for x,m,h in((-.034,'rouge',.044),(-.012,'acier',.034),(.014,'laiton',.048))]; plaque(b,'piece',F,-.108,1.185,(.032,.005,.028),wT,.003)
    b.belt('cuir',1.030,.172,.142,h=.024,y=-.006,n=20,th=.012); b.box('laiton',(0,-.162,1.030),(.034,.007,.026),wT); brique(b,'cuir',(0,-.170,1.030),(.020,.003,.014),wT); outils(b)
    b.box('revers',(0,.208,1.320),(.116,.050,.108),CH,bev=.18); brique(b,'laiton',(0,.258,1.378),(.078,.010,.026),CH); r_=.060; b.tube('rouge',[V((r_*math.cos(t),.268,1.285+r_*math.sin(t))) for t in(2*math.pi*i/11 for i in range(12))],[(.011,.011)]*12,CH,n=5,up=Y)
def peindre_salopette(c):
    c.tissu('maillot','bord',pli=.16); c.nue('peau'); k=c.M('maillot'); br=bras_(c); c.mix(k&~br,T('tissu2'),.95*st(.27,.23,np.abs(((c.z*16)%1)-.5))*(c.z<1.505)); c.mix(k&br,T('tissu2'),.95*st(.27,.23,np.abs(((c.tarm*16)%1)-.5))); peindre_atelier(c); q=c.M('salop'); c.line(q&(c.y<0)&(c.z>1.2),c.z-1.366,.0016,T('tissu1',2.2,1.9,1.2),.8)

# ================= la liste =================
COMBI=('3b3a38','cloth'); JOINT=('24221f','leather'); CLAIR=('ece2cc','leather'); OUTILS=dict(cuir=('6a4226','leather'),laiton=LAITON,acier=ACIER,rouge=('d0402c','plain'),ruban_=('f08a28','plain')); PLAQUES=dict(plaque=(t1,'plain'),plaque2=(T('tissu1',.84),'plain'),rouille=(t2,'plain'),combi=COMBI,joint=JOINT,acier=ACIER)
VOL=dict(suit=C1,fond=(T('tissu1',.45),'cloth'),sangle=CUIR2,liser=(t2,'plain'),acier=ACIER,lampe=('7af0ff','glow'),gant=CLAIR,peau=PEAU); SABLE=dict(**PLAQUES,cheche=('9c3a22','cloth'),voyant=('ffd24a','glow'),gant=('34302c','leather'),peau=PEAU)
PIECES={
 'haut-vol':habit('haut',haut_vol,peindre_haut_vol,'Haut de vol et harnais','vrac',('5a3480','ecb434'),VOL),
 'haut-cuirasse':habit('haut',cuirasse,peindre_cuirasse,'Cuirasse du désert','grabuge',('d6b47c','b04e24'),SABLE),
 'haut-maillot-raye':habit('haut',maillot,peindre_maillot,'Maillot rayé, manches roulées','broutille',('e8e0cc','d0402c'),dict(maillot=C1,bord=C2,peau=PEAU)),
 'bas-plaques':habit('bas',bas_plaques,peindre_plaques,'Pantalon à plaques','grabuge',('d6b47c','b04e24'),dict(**PLAQUES,sangle=('5c4630','leather'))),
 'bas-atelier':habit('bas',bas_atelier,peindre_atelier,"Pantalon d'atelier et outils",'broutille',('2f6f7c','d88a34'),dict(salop=C1,revers=C1,**OUTILS)),
 'chaussures-vol':habit('chaussures',bottes_vol,peindre_bottes_vol,'Bottes de vol','vrac',('3a2a56','ecb434'),dict(cuir=CUIR1,sangle=CUIR2,sole=SEMELLE),uvk=dict(sole=.6)),
 'chaussures-desert':habit('chaussures',bottes_desert,peindre_bottes_desert,'Bottes à plaques','grabuge',('4a3a2c','d6b47c'),dict(cuir=CUIR1,plaque=(t2,'plain'),sole=SEMELLE),uvk=dict(sole=.6)),
 'chaussures-atelier':habit('chaussures',bottes_atelier,peindre_bottes_atelier,'Grosses chaussures à coque','broutille',('4c3424','a8b0b8'),dict(cuir=CUIR1,coque=(t2,'metal'),lacet=('d8c8a0','plain'),sole=SEMELLE),uvk=dict(sole=.6)),
 'tenue-vol':tenue(tenue_vol,peindre_tenue_vol,'Combinaison de vol','vrac',('5a3480','ecb434'),dict(VOL,cuir=(T('tissu1',.62),'leather'),toile=('f4ecdc','cloth'),sole=SEMELLE),couvre=['chaussures'],uvk=dict(sole=.6)),
 'tenue-desert':tenue(tenue_desert,peindre_tenue_desert,'Armure du désert','grabuge',('d6b47c','b04e24'),dict(SABLE,sangle=('5c4630','leather'),cuir=('4a3a2c','leather'),thermos=('4f6a4a','metal'),sole=SEMELLE),couvre=['chaussures'],uvk=dict(sole=.6,joint=.7)),
 'tenue-salopette':tenue(tenue_salopette,peindre_salopette,"Salopette d'atelier",'broutille',('2f6f7c','d0402c'),dict(salop=C1,revers=(T('tissu1',.80),'cloth'),piece=PIECE,maillot=('e8e0cc','cloth'),bord=C2,**OUTILS,peau=PEAU)),
}
if __name__=='__main__':
    P.PIECES={**TH.HM,**TH.PIECES,**PIECES}
    for n in (sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []) or list(PIECES): P.ranger({n:P.fabriquer(n)})   # a la fin de leur famille : la premiere piece sert par defaut
