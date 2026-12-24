"""Les deux armes de la Planete K : le fusil a rayon du bunker et le pistolet vivant du vaisseau. Meme repere que weapons.py, arms2.py et arms3.py :
a = avant, u = haut, s = travers, origine = centre de la poignee. La bille du pistolet est dessinee par le jeu (src/app/render/plasma-view.ts).
Blender -b --factory-startup -P arms4.py          ecrit weapons4.blend, weapons4_albedo.png, renders/armes4_*.png (PLANCHE=<dossier> : les images ailleurs)"""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from tslib import *
ARMS4=dict(
 beam=dict(label='Fusil cafteur',hold='rifle',fore=('under',.30,.045),muzzle=(.92,.090,0)),
 ricochet=dict(label='Postillonneur',hold='pistol',muzzle=(.27,.085,0)))
if __name__=='__main__':
    sc=reset(); W={}; g0={}
    def q(a,u,s=0): return V((s,-a,u))
    class G(Build):
        def rod(s,p,secs,n=8,caps=(1,1),e=2.0,c=0): s.loft(p,[ring(q(a,u,c),*(r if isinstance(r,tuple) else (r,r)),n,X,Z,e,.5) for a,u,r in secs],g0,caps=caps)
        def up(s,p,secs,n=8,caps=(1,1),e=2.0,a=0,c=0): s.loft(p,[ring(q(a,u,c),r,r,n,X,Y,e,.5) for u,r in secs],g0,caps=caps)
        def prof(s,p,pts,w,c=0): s.loft(p,[[q(a,u,c+x) for a,u in pts] for x in(-w,w)],g0)
        def bev(s,p,pts,w,k=.93,t=.72,c=0):
            """profil aux flancs chanfreines"""
            ca=sum(a for a,_ in pts)/len(pts); cu=sum(u for _,u in pts)/len(pts); f=lambda k,x:[q(ca+(a-ca)*(1-(1-k)*.35),cu+(u-cu)*k,c+x) for a,u in pts]; s.loft(p,[f(k,-w),f(1,-w*t),f(1,w*t),f(k,w)],g0)
        def pipe(s,p,pts,r,n=5): s.loft(p,chain([q(*t) for t in pts],r,n,X),g0)
        def grip(s,p='grip',k=1.0): s.loft(p,[ring(q(a,u),x*k,r*k,8,X,V((0,-.97,.24)),2.5,.5) for a,u,r,x in((.004,.045,.020,.0145),(.001,.030,.019,.0165),(-.005,-.005,.020,.0175),(-.015,-.045,.023,.019),(-.020,-.070,.025,.019),(-.022,-.078,.018,.013))],g0)
        def guard(s,p='gun',a0=.027,a1=.093,u0=.045,d=.042): s.pipe(p,[(a0,u0),(a0+.006,u0-d*.7),((a0+a1)/2,u0-d),(a1-.010,u0-d*.7),(a1,u0)],[(.005,.004)]*5,4); m=(a0+a1)/2; s.pipe(p,[(m,u0),(m-.006,u0-.017),(m-.001,u0-.030)],.004,4)
        def stock(s,p,rows,n=8): s.loft(p,[ring(q(a,u),w,h,n,X,Z,2.8,.5) for a,u,w,h in rows],g0)
    # fusil a rayon : boitier emaille kaki, tube lumineux tenu par trois tiges et des bagues, pile a hublot, grosse lunette ronde ; un gyrophare, puisqu'il denonce son tireur
    g=W['beam']=G(); g.grip(); g.guard('gun',a1=.090); B=.090
    g.bev('khaki',[(-.075,.052),(-.060,.044),(.165,.044),(.188,.060),(.188,.112),(.168,.126),(-.050,.126),(-.075,.108)],.027,.90,.66); g.prof('cream',[(-.040,.078),(.090,.078),(.090,.088),(-.040,.088)],.0276); [g.prof('dark',[(a,.060),(a+.010,.060),(a+.016,.074),(a+.006,.074)],.0276) for a in(-.040,-.020,.0)]
    g.bev('khaki',[(-.352,-.062),(-.300,-.050),(-.268,.010),(-.250,.060),(-.250,.112),(-.352,.118)],.0225,.92,.62); g.prof('dark',[(-.325,-.010),(-.298,.0),(-.280,.050),(-.280,.078),(-.325,.078)],.0230); g.prof('rubber',[(-.370,-.066),(-.350,-.066),(-.350,.120),(-.366,.120)],.0230)
    g.rod('gun',[(-.060,.100,.0135),(-.262,.096,.0135)],7); g.pipe('gun',[(-.050,.056),(-.150,.030),(-.275,.0)],[(.0085,.0085)]*3,5); g.stock('leather',[(-.232,.112,.014,.012),(-.222,.113,.019,.017),(-.118,.115,.019,.017),(-.108,.114,.014,.012)])
    # la pile, son hublot et sa poignee
    g.bev('gun',[(.103,.048),(.168,.048),(.174,-.030),(.110,-.030)],.019,.94); g.prof('ray',[(.120,.028),(.152,.028),(.156,-.014),(.124,-.014)],.0197); [g.prof('gun',[(.119+.004*(i>0),u),(.156,u),(.156,u+.005),(.119,u+.005)],.0203) for i,u in enumerate((.016,.002))]; g.bev('yellow',[(.106,-.029),(.178,-.029),(.180,-.044),(.108,-.044)],.021,.94)
    # le tube, ses tiges, ses bagues de refroidissement, et le nez evase
    g.rod('gun',[(.184,B,.0290),(.200,B,.0300),(.214,B,.0220)],10); g.rod('ray',[(.205,B,.0145),(.820,B,.0145)],8,(0,0))
    for t in(90,210,330): c_,s_=math.cos(math.radians(t)),math.sin(math.radians(t)); g.rod('steel',[(.205,B+.0225*s_,.0048),(.815,B+.0225*s_,.0048)],5,(0,0),c=.0225*c_)
    [g.rod('gun',[(a-.007,B,.0235),(a-.005,B,.0275),(a+.005,B,.0275),(a+.007,B,.0235)],10) for a in(.430,.500,.570)]; [g.rod('cream',[(a-.006,B,.0240),(a-.004,B,.0280),(a+.004,B,.0280),(a+.006,B,.0240)],10) for a in(.665,.740)]
    g.rod('gun',[(.795,B,.0180),(.800,B,.0260),(.830,B,.0275),(.870,B,.0360),(.912,B,.0370),(.920,B,.0320)],12); g.rod('cream',[(.880,B,.0376),(.884,B,.0385),(.900,B,.0385),(.904,B,.0376)],12,(0,0)); g.rod('dark',[(.9205,B,.0300),(.914,B,.022)],12); g.rod('ray',[(.921,B,.0190),(.9235,B,.0120)],10,(0,1))
    g.stock('khaki',[(.208,.050,.018,.014),(.218,.046,.0265,.022),(.395,.046,.0265,.022),(.405,.050,.018,.014)]); [g.stock('rubber',[(a-.005,.0455,.0275,.0230),(a+.005,.0455,.0275,.0230)]) for a in(.250,.280,.310,.340,.370)]
    # la lunette : un gros oeil rond, un tube court, deux colliers
    S=.172; g.rod('gun',[(-.012,S,.0200),(.0,S,.0215),(.018,S,.0215),(.026,S,.0165),(.110,S,.0165),(.140,S,.0300),(.212,S,.0330),(.220,S,.0295)],12); g.rod('rubber',[(-.026,S,.0185),(-.024,S,.0225),(-.008,S,.0225)],10); g.rod('lens',[(-.0265,S,.0165),(-.022,S,.012)],8); g.rod('lens',[(.2205,S,.0275),(.2255,S,.0140)],10); g.rod('cream',[(.196,S,.0329),(.198,S,.0336),(.206,S,.0336),(.208,S,.0329)],12,(0,0))
    [g.bev('gun',[(a-.010,.122),(a+.010,.122),(a+.008,.190),(a-.008,.190)],.0140,.92) for a in(.040,.095)]; g.up('gun',[(.186,.0090),(.203,.0090),(.205,.0070)],7,a=.068); g.bev('gun',[(.030,.156),(.090,.156),(.090,.182),(.030,.182)],.0110,c=-.027)
    # le gyrophare du cafteur, et son antenne
    g.up('gun',[(.122,.0155),(.133,.0155),(.135,.0125)],8,a=-.052); g.up('siren',[(.134,.0120),(.150,.0120),(.157,.0085),(.160,.0030)],8,a=-.052); g.up('steel',[(.120,.0035),(.128,.0022),(.225,.0014)],4,a=.150,c=.018); g.ball('siren',q(.150,.229,.018),.0055,g0,n=6,m=4)
    # pistolet vivant : une bestiole qui fait la moue, des noyaux qui luisent sous la peau du dos, une queue pour poignee
    g=W['ricochet']=G(); T=V((0,-.97,.24))
    g.loft('hide',[ring(q(a,u),x,r,9,X,T,2.2,.5) for a,u,x,r in((.010,.066,.021,.028),(.004,.040,.0170,.0205),(-.002,.010,.0170,.0190),(-.010,-.025,.0185,.0205),(-.018,-.058,.0175,.0195),(-.030,-.084,.0125,.0135))],g0); g.pipe('hide',[(-.028,-.078),(-.044,-.100),(-.064,-.104),(-.076,-.092),(-.072,-.080)],[(.0125,.0115),(.0098,.0098),(.0072,.0072),(.0050,.0050),(.0020,.0020)],6)
    [g.loft('belly',[ring(q(a+.0035,u+d),.0125*k,.0205*k,8,X,T,2.2,.5) for d,k in((-.006,.92),(.0,1.03),(.006,.92))],g0) for a,u in((.006,.026),(.001,.004),(-.005,-.018),(-.010,-.040))]
    g.rod('hide',[(-.118,.112,.0025),(-.098,.106,(.012,.013)),(-.062,.098,(.027,.027)),(-.010,.090,(.036,.034)),(.045,.086,(.038,.035)),(.100,.085,(.031,.030)),(.145,.085,(.0255,.0240)),(.185,.085,(.0250,.0215)),(.220,.085,(.0320,.0230)),(.243,.085,(.0385,.0265))],12,(1,1)); g.rod('belly',[(-.030,.066,(.012,.010)),(.010,.060,(.024,.014)),(.060,.058,(.026,.015)),(.110,.064,(.018,.012)),(.150,.071,(.008,.008))],8)
    # la moue : deux grosses levres larges autour d'une gorge qui luit, et deux dents du bas
    for z,h,r in((1,.0200,.0112),(-1,.0190,.0142)): g.loft('lip',chain([q(.250+.006*math.sin(t),.085+z*h*math.sin(t),.0370*math.cos(t)) for t in(math.pi*i/8 for i in range(9))],[(r*(.62+.38*math.sin(math.pi*i/8)),)*2 for i in range(9)],7,V((0,-1,0))),g0)
    g.rod('dark',[(.2440,.085,(.0345,.0215)),(.2400,.085,(.0300,.0180))],12,(1,1)); g.rod('plasma',[(.2450,.085,(.0215,.0120)),(.2470,.085,(.0130,.0065))],10,(1,1)); g.spikes('horn',[(q(.2490,.0690,.0140*x),q(.2520,.0865,.0145*x),.0052) for x in(-1,1)],g0,n=5)
    # les noyaux, cernes de peau
    for a,u,r in((.030,.125,.0290),(-.030,.121,.0220),(.082,.116,.0190)): g.ball('plasma',q(a,u),r,g0,n=10,m=7); g.up('hide2',[(u-r*.62,r*1.02),(u-r*.12,r*1.10),(u+r*.10,r*1.00)],10,(0,0),a=a)
    # l'oeil a moitie ferme, de chaque cote ; trois petites antennes ; la queue de detente
    for x in(-1,1):
        g.ball('eye',q(.142,.104,.0165*x),.0135,g0,n=9,m=6); g.ball('dark',q(.1490,.1045,.0255*x),.0055,g0,n=6,m=4); g.ball('hide2',q(.1395,.1090,.0165*x),.0142,g0,n=9,m=5)
        g.pipe('hide2',[(.118,.106,.018*x),(.104,.138,.034*x),(.082,.152,.045*x)],[(.0055,.0055),(.0030,.0030),(.0022,.0022)],5); g.ball('plasma',q(.080,.153,.046*x),.0060,g0,n=6,m=4)
        [g.pipe('hide2',[(a,.092,.030*x),(a-.014,.088,.041*x),(a-.034,.080,.043*x)],[(.0065,.0065),(.0042,.0042),(.0012,.0012)],5) for a in(-.030,.005,.040)]
    g.pipe('hide2',[(.030,.052),(.036,.022),(.055,.006),(.080,.014),(.096,.036),(.098,.062)],[(.0065,.0055),(.0055,.0050),(.0050,.0045),(.0050,.0045),(.0055,.0050),(.0075,.0065)],6); g.pipe('lip',[(.062,.052),(.055,.034),(.061,.020)],[(.0060,.0060),(.0046,.0046),(.0028,.0028)],5); g.spikes('horn',[(q(-.062,.118),q(-.092,.146),.0085),(q(-.086,.110),q(-.114,.128),.0065)],g0,n=5)
    mats=dict(khaki=('93905a','plain'),cream=('e8dcb4','plain'),gun=('3a3f49','metal'),steel=('a4aebb','metal'),dark=('08080a','plain'),rubber=('1c1b20','plain'),grip=('3d3f49','plain'),leather=('6b4424','leather'),yellow=('f2c230','plain'),ray=('36c8ff','glow'),lens=('2a8cff','glow'),siren=('ff7a1c','glow'),hide=('1f7f86','chitin'),hide2=('13525e','chitin'),belly=('d9b27c','plain'),lip=('9a4fb0','plain'),plasma=('ff8a2a','glow'),eye=('fff3cf','plain'),horn=('efe0bc','plain'))
    def det(c):
        m=c.mix; a=-c.y; k=c.M('khaki'); m(k,'5c5c3a',.45*st(.52,.75,c.n1)); m(k,'c8c284',.45*st(.6,.95,c.nz)); m(k,'4a4a30',.5*st(.60,.66,noise(c.pos,24,5))); y=c.M('yellow'); m(y,'17171a',1.0*(((a*.7+c.z*.7)*52%1)<.5)*(np.abs(c.nx)>.5))
        r=c.M('ray'); m(r,'e6fbff',.75*st(.35,1,np.abs(c.nz))); m(c.M('lens'),'d8f6ff',.9*st(.3,.9,c.n2)*(c.nz>-.2)); m(c.M('siren'),'ffd890',.8*st(.4,1,c.nz)); m(c.M('gun'),'8a909c',.35*st(.6,.9,c.n1)); m(c.M('cream'),'a8946a',.45*st(.55,.8,c.n1)); g_=c.M('grip'); m(g_,'6c6e7a',.45*((np.abs(((a*110+c.z*110)%1)-.5)<.16)|(np.abs(((a*110-c.z*110)%1)-.5)<.16)))
        h=c.M('hide'); s_=noise(c.pos,60,7); m(h,'0f4a58',.7*st(.54,.62,s_)); m(h,'58c8b0',.55*st(.62,.70,noise(c.pos,46,9))); m(h,'7fe0c0',.35*st(.5,1,c.nz)); m(h,'d9b27c',.55*st(-.45,-.95,c.nz)); m(c.M('hide2'),'3fa89c',.5*st(.45,.95,c.nz)); b=c.M('belly'); m(b,'9a6c48',.5*((np.abs(((a*80)%1)-.5)<.12))); l=c.M('lip'); m(l,'e0a0f0',.6*st(.35,.9,c.nz)); m(l,'4c2068',.6*st(-.2,-.9,c.nz))
        p=c.M('plasma'); m(p,'ffe9a0',.85*st(.30,.95,c.nz)); m(p,'e0481c',.6*st(-.1,-.8,c.nz)); m(p,'ffcf6a',.5*st(.55,.68,noise(c.pos,55,3)))
    names=list(W); objs,img=bake_paint([W[n] for n in names],['W_'+n for n in names],mats,det,os.path.join(OUT,'weapons4_albedo.png'),weapon=True)
    for n,o in zip(names,objs): P=[v.co for v in o.data.vertices]; print('ARME',n,tris(o),'long',round(max(v.y for v in P)-min(v.y for v in P),3),'haut',round(max(v.z for v in P)-min(v.z for v in P),3),'avant',round(-min(v.y for v in P),3))
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT,'weapons4.blend'))
    cam=studio(); bpy.data.objects['Floor'].hide_render=True; dst=os.environ.get('PLANCHE') or os.path.join(OUT,'renders')
    for n,o in zip(names,objs):
        for x in objs: x.hide_render=x is not o
        P=[v.co for v in o.data.vertices]; c=(V([min(p[i] for p in P) for i in range(3)])+V([max(p[i] for p in P) for i in range(3)]))/2; L=max(v.y for v in P)-min(v.y for v in P); fs=[]
        for f,d in(('droite',(-1,0,.05)),('avant',(-.75,-.8,.35)),('arriere',(.55,.9,.55)),('gauche',(1,-.15,.2))):
            cam.data.type='ORTHO'; cam.data.ortho_scale=L*1.12; p=os.path.join(dst,f'armes4_{n}_{f}.png'); shot(p,c+V(d).normalized()*4,c,52,(900,620)); fs.append(p)
        sheet(fs[:2],os.path.join(dst,f'armes4_{n}_1.png')); sheet(fs[2:],os.path.join(dst,f'armes4_{n}_2.png'))
