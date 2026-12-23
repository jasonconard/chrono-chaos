"""Les 18 armes de la deuxieme troupe, une par epoque. Meme repere que weapons.py : a = avant, u = haut, s = travers, origine = centre de la poignee.
Armes de corps a corps : le manche suit u, la lame monte, le tranchant regarde l'avant.
Blender -b --factory-startup -P arms2.py          ecrit weapons2.blend, weapons2.glb, web/weapons2.js, renders/armes2.png"""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from tslib import *
ARMS2=dict(
 shinai=dict(label='Sabre de bambou',hold='wand',melee=1,muzzle=(0,.95,0)),
 khopesh=dict(label='Khépesh',hold='wand',melee=1,muzzle=(.1,.55,0)),
 trident=dict(label='Trident',hold='wand',melee=1,muzzle=(0,1.0,0)),
 axe=dict(label='Hache viking',hold='wand',melee=1,muzzle=(.1,.55,0)),
 katana=dict(label='Katana',hold='wand',melee=1,muzzle=(-.05,.85,0)),
 crossbow=dict(label='Arbalète',hold='rifle',fore=('under',.27,.035),muzzle=(.52,.095,0)),
 blowgun=dict(label='Sarbacane',hold='rifle',fore=('under',.30,.045),muzzle=(.95,.075,0)),
 blunder=dict(label='Tromblon',hold='rifle',fore=('under',.26,.045),muzzle=(.60,.085,0)),
 umbrella=dict(label='Parapluie-fusil',hold='rifle',fore=('under',.30,.040),muzzle=(.82,.075,0)),
 broom=dict(label='Pistolet d’aviateur',hold='pistol',muzzle=(.33,.085,0)),
 dynamite=dict(label='Dynamite',hold='potion',muzzle=(0,.2,0)),
 sten=dict(label='Mitraillette',hold='rifle',fore=('under',.27,.045),muzzle=(.56,.085,0)),
 bat=dict(label='Batte de baseball',hold='wand',melee=1,muzzle=(0,.72,0)),
 guitar=dict(label='Guitare électrique',hold='wand',melee=1,muzzle=(0,.75,0)),
 pan=dict(label='Poêle à frire',hold='wand',melee=1,muzzle=(0,.42,0)),
 raygun=dict(label='Pistolet à rayons',hold='pistol',muzzle=(.36,.085,0)),
 sawed=dict(label='Fusil à pompe',hold='rifle',fore=('under',.30,.030),muzzle=(.60,.09,0)),
 hammer=dict(label='Marteau à plasma',hold='wand',melee=1,muzzle=(.1,.62,0)))
if __name__=='__main__':
    sc=reset(); W={}; g0={}
    def q(a,u,s=0): return V((s,-a,u))
    class G(Build):
        def rod(s,p,secs,n=8,caps=(1,1),e=2.0): s.loft(p,[ring(q(a,u),*(r if isinstance(r,tuple) else (r,r)),n,X,Z,e,.5) for a,u,r in secs],g0,caps=caps)
        def up(s,p,secs,n=8,caps=(1,1),e=2.0,a=0,c=0):
            """le long du manche : (u, rayon) ou (u, (travers, avant)[, decalage avant])"""
            s.loft(p,[ring(q(a+(t[2] if len(t)>2 else 0),t[0],c),*(t[1] if isinstance(t[1],tuple) else (t[1],t[1])),n,X,Y,e,.5) for t in secs],g0,caps=caps)
        def prof(s,p,pts,w): s.loft(p,[[q(a,u,x) for a,u in pts] for x in(-w,w)],g0)
        def edge(s,p,pts,w,t=.35):
            """lame : le contour est aminci, le coeur garde l'epaisseur w"""
            ca=sum(a for a,_ in pts)/len(pts); cu=sum(u for _,u in pts)/len(pts); k=lambda f,x:[q(ca+(a-ca)*f,cu+(u-cu)*(1-(1-f)*.3),x) for a,u in pts]
            s.loft(p,[k(1-t,-w),k(1,-w*.12),k(1,w*.12),k(1-t,w)],g0)
        def blade(s,p,rows,w):
            """lame montante : (u, dos, tranchant), en losange"""
            s.loft(p,[[q(b,u,0),q((b+f)/2,u,w*k),q(f,u,0),q((b+f)/2,u,-w*k)] for u,b,f,k in((*r,1) if len(r)<4 else r for r in rows)],g0)
        def pipe(s,p,pts,r,n=5): s.loft(p,chain([q(*t) for t in pts],r,n,X),g0)
        def grip(s,p='wood',k=1.0): s.loft(p,[ring(q(a,u),x*k,r*k,8,X,V((0,-.97,.24)),2.5,.5) for a,u,r,x in((.004,.045,.020,.0145),(.001,.030,.019,.0165),(-.005,-.005,.020,.0175),(-.015,-.045,.023,.019),(-.020,-.070,.025,.019),(-.022,-.078,.018,.013))],g0)
        def guard(s,p='gun',a0=.027,a1=.093,u0=.045,d=.042): s.pipe(p,[(a0,u0),(a0+.006,u0-d*.7),((a0+a1)/2,u0-d),(a1-.010,u0-d*.7),(a1,u0)],[(.005,.004)]*5,4); m=(a0+a1)/2; s.pipe(p,[(m,u0),(m-.006,u0-.017),(m-.001,u0-.030)],.004,4)
        def bore(s,a,u,r): s.rod('dark',[(a+.001,u,r),(a-.02,u,r*.6)])
        def stock(s,p,rows): s.loft(p,[ring(q(a,u),w,h,8,X,Z,2.8,.5) for a,u,w,h in rows],g0)
        def wrap(s,p,u0,u1,r,n,h=.006):
            for i in range(n): u=lerp(u0,u1,(i+.5)/n); s.up(p,[(u-h,r*.96),(u-h*.6,r*1.07),(u+h*.6,r*1.07),(u+h,r*.96)],caps=(0,0))
    # shinai : lattes de bambou, garde ronde, lien et capuchon de cuir
    g=W['shinai']=G(); g.up('hide',[(-.17,.013),(-.165,.017),(.085,.017),(.09,.015)]); g.up('red',[(.088,.030),(.090,.044),(.100,.044),(.102,.030)],12); g.wrap('white',-.15,.07,.0165,5,.004)
    g.up('bamboo',[(.10,.0165),(.30,.0175),(.60,.0165),(.90,.0145)],8); [g.up('bamboo2',[(u-.004,.0168),(u,.0192),(u+.004,.0168)],caps=(0,0)) for u in(.24,.42,.60,.78)]; g.up('hide',[(.62,.0180),(.625,.0195),(.655,.0195),(.66,.0175)],caps=(0,0)); g.up('hide',[(.885,.0165),(.89,.0180),(.945,.0170),(.955,.010)]); g.pipe('yellow2',[(-.018,.11),(-.0205,.62),(-.018,.90)],.0025,4)
    # khepesh : bronze, lame en faucille
    g=W['khopesh']=G(); g.up('blue2',[(-.10,.014),(-.09,.018),(.0,.0155),(.075,.017)]); g.up('gold',[(-.125,.012),(-.12,.024),(-.105,.025),(-.098,.014)]); g.up('gold',[(.070,(.018,.024)),(.075,(.022,.036)),(.092,(.022,.036)),(.10,(.014,.022))]); g.wrap('gold',-.08,.06,.0165,4,.0035)
    c=[(.095,-.012,.014,.9),(.17,-.012,.015,1),(.25,-.010,.020,1),(.31,.010,.052,1),(.37,.050,.105,1),(.44,.075,.142,1),(.50,.072,.142,.9),(.555,.045,.108,.7),(.585,.022,.050,.4)]; g.blade('bronze',c,.0085); g.blade('gold',[(u,b+.004,b+(f-b)*.42,k) for u,b,f,k in c[1:-2]],.0098)
    # trident
    g=W['trident']=G(); g.up('wood',[(-.52,.012),(-.50,.0155),(.58,.0145)],8); g.up('bronze',[(-.56,.004),(-.52,.018),(-.49,.017)]); g.wrap('hide',-.06,.06,.0155,6,.009); g.up('bronze',[(.56,.018),(.57,.024),(.60,.024),(.62,.016)]); g.up('red',[(.545,.020),(.55,.030),(.50,.034),(.505,.018)][::-1],7,caps=(0,0))
    g.pipe('bronze',[(-.105,.74),(-.098,.67),(-.05,.635),(0,.63),(.05,.635),(.098,.67),(.105,.74)],[(.010,.010)]*7,6); [g.blade('bronze',[(.70+d,a-.010,a+.010),(.80+d,a-.008,a+.008),(.84+d,a-.024,a+.024),(.93+d,a-.001,a+.001)],.007) for a,d in((-.105,0),(0,.05),(.105,0))]; g.up('bronze',[(.61,.014),(.76,.010)])
    # hache viking
    g=W['axe']=G(); g.up('wood',[(-.22,(.012,.017)),(-.20,(.016,.022)),(.0,(.014,.018)),(.52,(.012,.016)),(.54,(.010,.013))],8); g.wrap('hide',-.17,.06,.0185,7,.010); g.up('iron2',[(.40,(.018,.024)),(.405,(.021,.030)),(.515,(.021,.030)),(.52,(.018,.024))])
    g.edge('steel',[(.02,.425),(.075,.40),(.135,.335),(.165,.33),(.180,.42),(.178,.51),(.160,.575),(.125,.565),(.075,.52),(.02,.50)],.013,.45); g.edge('steel',[(-.02,.43),(-.055,.44),(-.062,.475),(-.02,.49)],.014,.3); g.prof('gold',[(.045,.445),(.080,.43),(.095,.465),(.080,.50),(.045,.482)],.0142)
    # katana
    g=W['katana']=G(); g.up('black2',[(-.19,(.010,.015)),(-.185,(.013,.018)),(.075,(.012,.017)),(.08,(.010,.015))],8); g.up('gold',[(-.200,(.010,.014)),(-.195,(.014,.0195)),(-.180,(.014,.0195)),(-.175,(.010,.014))])
    for i in range(8): u=-.165+i*.031; g.loft('red',[[q(a,u+o*.010+k,s) for a,k in((-.0185,-.004),(.0185,.004),(.0185,.012),(-.0185,.004))] for s,o in((-.0145,-1),(.0145,1))],g0)
    g.up('gold',[(.080,(.030,.034)),(.082,(.036,.042)),(.090,(.036,.042)),(.092,(.030,.034))],12,e=2.6); g.up('gold',[(.09,(.007,.016)),(.115,(.006,.015))]); c=[(.11+.70*t,-.015-.075*t*t,.015-.070*t*t,1-.2*t) for t in(0,.2,.4,.6,.8,.95)]; g.blade('steel',c+[(.845,-.102,-.096,.3)],.0048); g.blade('white',[(u,b+(f-b)*.62,f+.0006,.35) for u,b,f,_ in c],.0048)
    # arbalete
    g=W['crossbow']=G(); g.grip('wood2'); g.guard('iron2',a1=.10); g.stock('wood',[(-.34,-.020,.020,.055),(-.33,-.018,.024,.060),(-.20,.022,.021,.038),(-.05,.058,.020,.026),(.10,.062,.021,.026),(.42,.066,.018,.020),(.43,.066,.014,.016)]); g.prof('gold',[(-.347,-.075),(-.335,-.078),(-.335,.040),(-.347,.034)],.0245)
    for x in(-1,1): g.pipe('steel',[(.40,.078,0),(.405,.080,.08*x),(.375,.080,.18*x),(.315,.080,.265*x),(.30,.080,.285*x)],[(.013,.016),(.012,.015),(.010,.012),(.007,.009),(.009,.010)],6); g.pipe('white',[(.310,.082,.272*x),(.085,.094,.010*x)],.0032,4)
    g.pipe('hide',[(.40,.040,.02),(.42,.075,.024),(.40,.10,.02),(.38,.075,.024),(.40,.040,.02)],.006,4); g.pipe('hide',[(.40,.040,-.02),(.42,.075,-.024),(.40,.10,-.02),(.38,.075,-.024),(.40,.040,-.02)],.006,4); g.rod('wood2',[(.09,.100,.0055),(.47,.100,.0055)],6); g.rod('steel',[(.46,.100,.009),(.475,.100,.012),(.525,.100,.001)],4)
    for t in(0,2.1,4.2): g.loft('red',[[q(a,.100+math.cos(t)*r,math.sin(t)*r) for a,r in((.095+k,.005),(.17,.005),(.16,.020),(.10,.020))] for k in(0,.001)],g0)
    g.pipe('iron2',[(.40,.05,.0),(.49,.05,.0),(.53,.065,.03),(.55,.085,0),(.53,.065,-.03),(.49,.05,0)],.006,5); g.up('iron2',[(.085,.012),(.105,.012)],a=.08)
    # sarbacane
    g=W['blowgun']=G(); g.rod('bamboo',[(-.42,.075,.016),(-.40,.075,.0145),(.94,.075,.0125)],8); g.bore(.941,.075,.009); [g.rod('bamboo2',[(a-.005,.075,.0135),(a,.075,.0165),(a+.005,.075,.0135)],8,(0,0)) for a in(-.22,.12,.46,.74)]; g.rod('wood2',[(-.46,.075,.020),(-.455,.075,.026),(-.42,.075,.022),(-.41,.075,.015)]); g.up('wood2',[(-.075,.012),(-.07,.019),(.0,.0165),(.05,.018),(.062,.015)],8)
    for a,m in((.02,'red'),(.05,'teal'),(.08,'yellow2'),(.27,'red'),(.31,'teal'),(.35,'yellow2')): g.rod(m,[(a-.012,.075,.0155),(a-.010,.075,.0180),(a+.010,.075,.0180),(a+.012,.075,.0155)],8,(0,0))
    for i,(s,m) in enumerate(((-.02,'red'),(0,'teal'),(.02,'yellow2'))): g.loft(m,[[q(.60-k*.5,.062-k,s*(1+3*k)-w),q(.60-k*.5-.004,.062-k,s*(1+3*k)),q(.60-k*.5,.062-k,s*(1+3*k)+w)] for k,w in((0,.003),(.05,.011),(.12,.010),(.16,.001))],g0)
    # tromblon : canon evase de laiton
    g=W['blunder']=G(); g.stock('wood',[(-.33,-.035,.022,.066),(-.32,-.034,.025,.070),(-.22,-.008,.022,.050),(-.10,.034,.019,.032),(-.02,.058,.021,.026),(.10,.060,.023,.026),(.34,.062,.019,.020)]); g.loft('wood',[ring(q(a,u),.0165,r,8,X,V((0,-.9,.4)),2.5,.5) for a,u,r in((.012,.050,.021),(.0,.010,.020),(-.010,-.030,.021),(-.016,-.062,.022),(-.018,-.070,.014))],g0); g.guard('gold')
    g.rod('gold',[(.02,.085,.024),(.10,.085,.024),(.11,.085,.020),(.36,.085,.021),(.46,.085,.028),(.55,.085,.046),(.60,.085,.062),(.605,.085,.066),(.612,.085,.062)],12); g.rod('dark',[(.6125,.085,.056),(.50,.085,.022)],12); [g.rod('iron2',[(a-.008,.085,r),(a-.006,.085,r+.004),(a+.006,.085,r+.004),(a+.008,.085,r)],12,(0,0)) for a,r in((.14,.0205),(.34,.022))]
    g.prof('gold',[(-.338,-.105),(-.325,-.110),(-.325,.036),(-.338,.028)],.0255); g.prof('steel',[(.0,.055),(.09,.058),(.09,.084),(.02,.088)],.0265); g.loft('steel',[[q(a,u,s) for a,u in((.02,.080),(.034,.118),(.062,.134),(.066,.124),(.050,.110),(.042,.080))] for s in(-.034,-.024)],g0); g.loft('steel',[[q(a,u,s) for a,u in((.078,.082),(.098,.082),(.090,.126),(.082,.126))] for s in(-.036,-.020)],g0)
    # parapluie-fusil : poignee courbe en crosse, toile roulee
    g=W['umbrella']=G(); g.pipe('wood2',[(.0,.065),(-.10,.066),(-.20,.055),(-.27,.020),(-.30,-.035),(-.28,-.085),(-.235,-.10)],[(.015,.015),(.016,.016),(.018,.018),(.020,.020),(.020,.020),(.019,.019),(.014,.014)],8); g.grip('wood2'); g.guard('gold'); g.rod('gold',[(-.015,.070,.018),(-.01,.070,.022),(.10,.070,.022),(.105,.070,.017)],8)
    fold=lambda a,r,tw:[q(a,.075+r*(1 if i%2 else .72)*math.sin(2*math.pi*i/14+tw),r*(1 if i%2 else .72)*math.cos(2*math.pi*i/14+tw)) for i in range(14)]; g.loft('black2',[fold(a,r,t) for a,r,t in((.12,.018,0),(.15,.040,.1),(.28,.044,.5),(.46,.036,.95),(.62,.026,1.3),(.70,.016,1.5))],g0); g.rod('red',[(.335,.075,.043),(.338,.075,.046),(.36,.075,.045),(.363,.075,.041)],10,(0,0)); g.rod('steel',[(.68,.075,.012),(.80,.075,.010),(.803,.075,.013),(.82,.075,.013)],8); g.bore(.821,.075,.008); g.rod('gold',[(.68,.075,.016),(.70,.075,.018),(.715,.075,.014)],8)
    # pistolet d'aviateur : chargeur devant la detente, manche rond
    g=W['broom']=G(); g.loft('wood',[ring(q(a,u),x,r,10,X,V((0,-.97,.24)),2.0,.5) for a,u,r,x in((.004,.046,.015,.014),(-.002,.02,.017,.016),(-.012,-.03,.021,.019),(-.022,-.066,.027,.022),(-.028,-.080,.024,.019))],g0); g.guard('gun',a0=.022,a1=.080); g.prof('gun',[(-.03,.046),(.135,.046),(.150,.070),(.150,.100),(-.035,.104),(-.045,.075)],.0145); g.prof('gun',[(.082,.046),(.132,.046),(.134,-.012),(.086,-.012)],.0135)
    g.rod('gun',[(.14,.085,.013),(.165,.085,.012),(.31,.085,.0085),(.312,.085,.011),(.33,.085,.011)],8); g.bore(.331,.085,.006); g.prof('gun',[(-.045,.09),(-.030,.088),(-.040,.128),(-.056,.126)],.006); g.prof('gun',[(.012,.102),(.040,.102),(.036,.116),(.018,.116)],.007); g.prof('gun',[(.315,.094),(.327,.094),(.323,.110),(.318,.110)],.0025); g.prof('gold',[(.0,.055),(.07,.055),(.07,.090),(.0,.092)],.0150)
    # dynamite : trois batons ficeles, meche allumee
    g=W['dynamite']=G()
    for t in(0,2.094,4.189): c,s_=.0235*math.cos(t+.5),.0235*math.sin(t+.5); g.up('red',[(-.115,.018),(-.112,.022),(.112,.022),(.115,.018)],8,a=c,c=s_); g.up('paper',[(-.1155,.0165),(-.1158,.0165)],8,a=c,c=s_); g.up('paper',[(.1152,.0165),(.1158,.0165)],8,a=c,c=s_)
    for u in(-.062,.062): g.up('rope2',[(u-.012,.043),(u-.010,.0475),(u+.010,.0475),(u+.012,.043)],10,caps=(0,0))
    g.pipe('rope2',[(0,.11,0),(.005,.15,.004),(-.008,.185,.012),(.012,.215,.006)],.0045,5); g.ball('spark',q(.012,.222,.006),.013,g0,n=6,m=4)
    # mitraillette : tube perce, chargeur sur le cote gauche, crosse de fil
    g=W['sten']=G(); g.grip('gun'); g.guard('gun'); g.rod('gun',[(-.10,.085,.017),(-.095,.085,.0205),(.30,.085,.0205),(.305,.085,.017)],10); g.rod('gun',[(.30,.085,.0165),(.50,.085,.0165)],10); [g.rod('dark',[(a-.006,.085,.0170),(a+.006,.085,.0170)],6,(0,0)) for a in(.33,.37,.41,.45)]; g.rod('steel',[(.49,.085,.010),(.56,.085,.010)],8); g.bore(.561,.085,.007)
    g.loft('mag',[ring(q(.17,.085,s),r,.012,8,q(1,0)*1,Z,3,.5) for s,r in((.018,.022),(.045,.022),(.20,.018),(.205,.015))],g0); g.loft('gun',[ring(q(.17,.085,s),.027,.018,8,q(1,0)*1,Z,3,.5) for s in(.015,.050)],g0); g.pipe('gun',[(-.09,.085),(-.20,.080),(-.33,.045),(-.345,-.065)],[(.008,.008)]*4,6); g.pipe('gun',[(-.02,.055),(-.15,.022),(-.31,-.055),(-.345,-.065)],[(.007,.007)]*4,6); g.prof('gun',[(-.352,-.075),(-.338,-.075),(-.326,.045),(-.340,.048)],.014); g.pipe('steel',[(.08,.10,-.02),(.08,.105,-.045)],[(.005,.005),(.007,.007)],5); g.prof('gun',[(.485,.10),(.497,.10),(.494,.122),(.488,.122)],.003); g.prof('wood',[(.02,.030),(.03,.060),(-.02,.062),(-.02,.03)],.018)
    # batte
    g=W['bat']=G(); g.up('wood3',[(-.17,.016),(-.165,.024),(-.150,.024),(-.142,.015),(.10,.0155),(.30,.022),(.48,.034),(.66,.037),(.71,.034),(.735,.020)],10); g.wrap('red',-.13,.07,.0165,10,.0105); g.up('red',[(.50,.0350),(.502,.0362),(.514,.0366),(.516,.0356)],10,caps=(0,0)); g.up('red',[(.60,.0366),(.602,.0378),(.614,.0378),(.616,.0366)],10,caps=(0,0))
    # guitare : tenue par le manche, la caisse en l'air
    g=W['guitar']=G(); g.prof('wood',[(-.024,-.24),(.022,-.26),(.030,-.17),(.016,-.13),(-.018,-.13),(-.030,-.16)],.011); g.up('wood3',[(-.14,(.011,.020)),(.34,(.012,.024))],8,e=3); g.prof('black2',[(-.0205,-.13),(.0205,-.13),(.024,.40),(-.024,.40)],.0145)
    B=[(-.03,.32),(-.075,.27),(-.115,.28),(-.120,.34),(-.095,.41),(-.105,.48),(-.150,.56),(-.140,.66),(-.06,.72),(.06,.72),(.145,.67),(.160,.57),(.110,.48),(.090,.41),(.125,.33),(.135,.25),(.105,.225),(.060,.29),(.03,.33)]
    g.prof('pink',B,.022); g.prof('white',[(-.05,.42),(.05,.42),(.095,.52),(.10,.62),(.03,.655),(-.06,.60),(-.08,.52)],.0238); [g.prof('steel',[(-.034,u),(.034,u),(.034,u+.022),(-.034,u+.022)],.028) for u in(.455,.52)]; g.prof('gold',[(-.040,.60),(.040,.60),(.040,.622),(-.040,.622)],.030)
    for i in range(5): g.pipe('steel',[(-.014+.007*i,-.16,.0165),(-.014+.007*i,.61,.0305)],.0013,3)
    for i in range(3): [g.pipe('steel',[(-.026+0*i,-.155-.03*i,0),(-.046,-.155-.03*i,0)],[(.004,.004),(.008,.006)],5),g.pipe('steel',[(.026,-.165-.03*i,0),(.046,-.165-.03*i,0)],[(.004,.004),(.008,.006)],5)]
    # poele en fonte, le fond vers l'avant
    g=W['pan']=G(); g.up('black2',[(-.14,(.010,.006)),(-.13,(.017,.010)),(.0,(.013,.009)),(.14,(.016,.009)),(.17,(.022,.010))],8,e=2.6); c=q(0,.31); D=lambda a,r:[c+q(a,0)+V((r*math.cos(t),0,r*math.sin(t))) for t in(2*math.pi*(i+.5)/16 for i in range(16))]; g.loft('black2',[D(.030,.112),D(.032,.120),D(-.010,.150),D(-.018,.152),D(-.018,.143),D(.020,.114)],g0,caps=(1,0)); g.loft('iron2',[D(.0195,.115),D(.0205,.113)],g0,caps=(1,1)); g.loft('egg',[[p+V((.02*math.sin(3*i),0,.012*math.cos(2*i))) for i,p in enumerate(D(.0185,.062))],D(.0150,.050)][::-1],g0); g.ball('yolk',c+q(.012,.0),.024,g0,n=8,m=4,sq=(1,.6,1))
    # pistolet a rayons des annees 60
    g=W['raygun']=G(); g.grip('red'); g.guard('chrome'); g.rod('chrome',[(-.06,.085,.008),(-.055,.085,.022),(-.02,.085,.040),(.06,.085,.044),(.13,.085,.034),(.16,.085,.018)],12); g.rod('red',[(-.085,.085,.004),(-.07,.085,.014),(-.055,.085,.016),(-.05,.085,.008)],8); [g.rod('red',[(a-.004,.085,r*.8),(a-.003,.085,r),(a+.003,.085,r),(a+.004,.085,r*.8)],12) for a,r in((.185,.040),(.215,.034),(.245,.028))]; g.rod('glow3',[(.155,.085,.012),(.30,.085,.010)],8); g.rod('chrome',[(.295,.085,.012),(.30,.085,.018),(.32,.085,.012)],8); g.ball('glow3',q(.342,.085),.020,g0,n=8,m=6)
    g.prof('red',[(-.055,.105),(.06,.125),(.02,.128),(-.075,.170),(-.085,.165)],.006); [g.loft('yellow2',[ring(q(.02,.085,x*s),r,r,10,q(1,0)*1,Z) for s,r in((.040,.020),(.0475,.018))],g0) for x in(-1,1)]
    # fusil a pompe raccourci, rafistole
    g=W['sawed']=G(); g.grip('wood'); g.guard('gun'); g.prof('gun',[(-.06,.048),(.17,.048),(.17,.110),(-.03,.112),(-.06,.090)],.0205); g.stock('wood',[(-.26,.005,.019,.044),(-.25,.006,.022,.048),(-.16,.034,.020,.034),(-.05,.068,.019,.024)]); g.rod('gun',[(.16,.094,.0165),(.60,.094,.0165)],10); g.bore(.601,.094,.0125); g.rod('gun',[(.16,.058,.0145),(.54,.058,.0145),(.545,.058,.011)],10)
    g.stock('wood',[(.21,.050,.020,.018),(.22,.048,.027,.026),(.38,.048,.027,.026),(.39,.050,.020,.018)]); [g.rod('dark',[(a-.004,.048,(.0275,.0265)),(a+.004,.048,(.0275,.0265))],8,(0,0),2.8) for a in(.25,.28,.31,.34)]; g.stock('tape',[(-.215,.018,.0235,.043),(-.185,.026,.0225,.040)]); g.rod('tape',[(.47,.076,(.0205,.037)),(.505,.076,(.0205,.037))],10); [g.rod('red',[(.0+.032*i,.081,(.0,.0)),(.0+.032*i,.081,(.0,.0))],3) if 0 else g.loft('red',[ring(q(-.01+.028*i,u,.029),.0095,.0095,7,X,Y) for u in(.060,.105)],g0) for i in range(5)]; [g.loft('gold',[ring(q(-.01+.028*i,u,.029),.0100,.0100,7,X,Y) for u in(.050,.062)],g0) for i in range(5)]; g.prof('red',[(.585,.110),(.597,.110),(.595,.120),(.588,.120)],.004)
    # marteau a plasma
    g=W['hammer']=G(); g.up('poly',[(-.24,.013),(-.235,.018),(.50,.0165)],8); g.wrap('neon3',-.20,.08,.0165,4,.004); g.up('chrome',[(-.265,.010),(-.26,.022),(-.235,.022),(-.23,.014)]); R=lambda a,r:[q(a,.56+r*sp(math.sin(t),5),r*.82*sp(math.cos(t),5)) for t in(2*math.pi*(i+.5)/12 for i in range(12))]
    g.loft('white2',[R(-.13,.060),R(-.12,.074),R(-.055,.074),R(-.045,.058)],g0); g.loft('white2',[R(.045,.058),R(.055,.074),R(.12,.074),R(.13,.060)],g0); g.loft('neon3',[R(-.05,.050),R(.05,.050)],g0); g.loft('neon3',[R(.128,.048),R(.136,.044)],g0); g.loft('neon3',[R(-.136,.044),R(-.128,.048)],g0); g.up('poly',[(.45,(.030,.034)),(.47,(.042,.044)),(.505,(.042,.044))],8,e=4); [g.prof('poly',[(-.05,.62+.0*i),(.05,.62),(.035,.65),(-.035,.65)],.03) for i in(0,)]; g.pipe('poly',[(-.09,.49,.0),(-.05,.44,.0),(0,.40,.0)],.008,5); g.pipe('poly',[(.09,.49,.0),(.05,.44,.0),(0,.40,.0)],.008,5)
    mats=dict(steel=('aab4c2','metal'),wood=('7a3a1e','wood'),wood2=('54301c','wood'),wood3=('d8a562','wood'),dark=('08080a','plain'),hide=('7a4a2a','leather'),gold=('e2a83e','metal'),red=('c02a22','cloth'),bronze=('b87a34','metal'),bamboo=('dcb868','wood'),bamboo2=('a87c34','plain'),white=('f2ecdc','plain'),white2=('eef0f4','plain'),blue2=('2458a0','plain'),yellow2=('f0c040','plain'),teal=('1fa08c','plain'),black2=('26242a','leather'),iron2=('4c4f58','metal'),gun=('3c4149','metal'),mag=('33363e','metal'),paper=('eadbb0','plain'),rope2=('c9a86a','plain'),spark=('ffd24a','glow'),pink=('f0408f','plain'),egg=('fbf6ea','plain'),yolk=('ffb52a','plain'),chrome=('c4d0dc','metal'),glow3=('7dff5a','glow'),tape=('9aa0a8','plain'),poly=('2b2f3c','plain'),neon3=('35e8ff','glow'))
    def det(c):
        m=c.mix; m(c.M('red'),'e85a40',.4*st(.4,1,c.nz)); m(c.M('steel','bronze'),'ffffff',.25*st(.5,.8,c.n1)); m(c.M('tape'),'5a6068',.7*(((c.y*60)%1)<.12)); p=c.M('pink'); m(p,'ff9ad0',.6*st(.62,.70,c.z)); m(p,'a01a6a',.7*st(.36,.26,c.z)); m(c.M('white2'),'35e8ff',.9*(np.abs(((c.z*9)%1)-.5)<.03)); m(c.M('bamboo'),'b08a3c',.6*(np.abs(((np.arctan2(c.x,c.y)*4/np.pi)%1)-.5)>.44)); m(c.M('iron2','gun'),'8a909c',.35*st(.6,.9,c.n1))
    names=list(ARMS2); objs,img=bake_paint([W[n] for n in names],['W_'+n for n in names],mats,det,os.path.join(OUT,'weapons2_albedo.png'),weapon=True)
    for n,o in zip(names,objs): print('ARME',n,tris(o))
    glb(objs,os.path.join(OUT,'weapons2.glb')); t=os.path.join(bpy.app.tempdir,'w.glb'); glb(objs,t,False)
    open(os.path.join(OUT,'web','weapons2.js'),'w').write('window.ARMS2='+json.dumps(dict(meta=ARMS2,tex=jpg(img),glb=base64.b64encode(open(t,'rb').read()).decode()),ensure_ascii=False)+';\n')
    cam=studio(); bpy.data.objects['Floor'].hide_render=True
    for i,o in enumerate(objs): r,c=divmod(i,6); o.rotation_euler=(0,0,math.radians(-90)); o.location=(c*1.35-(.3 if 'fore' in ARMS2[names[i]] else -.1),0,-r*1.45-(.35 if 'melee' in ARMS2[names[i]] else 0))
    shot(os.path.join(OUT,'renders','armes2.png'),(3.3,-13,-1.3),(3.3,0,-1.5),52,(1500,860))
    for o in objs: o.rotation_euler=(0,0,0); o.location=(0,0,0)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT,'weapons2.blend'))
