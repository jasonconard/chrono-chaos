"""Les deux armes de Karaoke-cho : le micro et le lance-peluches, et les quatre lots qu'il tire. Meme repere que weapons.py et arms2.py a arms4.py :
a = avant, u = haut, s = travers, origine = centre de la poignee. Projectiles P_* : centres, le visage vers l'avant.
Blender -b --factory-startup -P arms5.py          ecrit weapons5.blend, weapons5_albedo.png, renders/armes5_*.png (PLANCHE=<dossier> : les images ailleurs)"""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from tslib import *
ARMS5=dict(
 mic=dict(label='Micro de karaoké',hold='melee',muzzle=(0,.2,0)),
 plush=dict(label='Lance-peluches',hold='rifle',fore=('under',.30,.02),muzzle=(.60,.10,0)))
SHOTS5=('P_pieuvre','P_onigiri','P_radis','P_lapin')
if __name__=='__main__':
    sc=reset(); W={}; g0={}
    def q(a,u,s=0): return V((s,-a,u))
    class G(Build):
        def rod(s,p,secs,n=8,caps=(1,1),e=2.0,c=0): s.loft(p,[ring(q(a,u,c),*(r if isinstance(r,tuple) else (r,r)),n,X,Z,e,.5) for a,u,r in secs],g0,caps=caps)
        def up(s,p,secs,n=8,caps=(1,1),e=2.0,a=0,c=0): s.loft(p,[ring(q(a,u,c),*(r if isinstance(r,tuple) else (r,r)),n,X,Y,e,.5) for u,r in secs],g0,caps=caps)
        def prof(s,p,pts,w,c=0): s.loft(p,[[q(a,u,c+x) for a,u in pts] for x in(-w,w)],g0)
        def bev(s,p,pts,w,k=.93,t=.72,c=0):
            ca=sum(a for a,_ in pts)/len(pts); cu=sum(u for _,u in pts)/len(pts); f=lambda k,x:[q(ca+(a-ca)*(1-(1-k)*.35),cu+(u-cu)*k,c+x) for a,u in pts]; s.loft(p,[f(k,-w),f(1,-w*t),f(1,w*t),f(k,w)],g0)
        def pipe(s,p,pts,r,n=5): s.loft(p,chain([q(*t) for t in pts],r,n,X),g0)
        def grip(s,p='grip',k=1.0): s.loft(p,[ring(q(a,u),x*k,r*k,8,X,V((0,-.97,.24)),2.5,.5) for a,u,r,x in((.004,.045,.020,.0145),(.001,.030,.019,.0165),(-.005,-.005,.020,.0175),(-.015,-.045,.023,.019),(-.020,-.070,.025,.019),(-.022,-.078,.018,.013))],g0)
        def guard(s,p='chrome',a0=.027,a1=.093,u0=.045,d=.042): s.pipe(p,[(a0,u0),(a0+.006,u0-d*.7),((a0+a1)/2,u0-d),(a1-.010,u0-d*.7),(a1,u0)],[(.005,.004)]*5,4); m=(a0+a1)/2; s.pipe(p,[(m,u0),(m-.006,u0-.017),(m-.001,u0-.030)],.004,4)
        def face(s,a,u,w,r=.011,rosy=True):
            """deux yeux ronds, leur reflet, une petite bouche et des joues, sur l'avant"""
            for x in(-1,1):
                s.ball('ink',q(a,u,w*x),r,g0,n=8,m=5); s.ball('white',q(a+r*.75,u+r*.45,w*x+r*.3),r*.36,g0,n=5,m=3)
                if rosy: s.ball('blush',q(a-r*.25,u-r*1.5,w*1.55*x),r*.85,g0,n=7,m=4)
            s.pipe('ink',[(a+r*.4,u-r*.9,-r*.8),(a+r*.6,u-r*1.6,-r*.4),(a+r*.7,u-r*.9,0),(a+r*.6,u-r*1.6,r*.4),(a+r*.4,u-r*.9,r*.8)],r*.2,4)
    # ---- le micro : gros, brillant, un fil coupe net ; la paillette de Reiko, un coeur en bouton
    g=W['mic']=G()
    g.up('chrome',[(-.092,.0145),(-.088,.0170),(-.078,.0170)],10); g.up('glitter',[(-.079,.0165),(-.02,.0185),(.045,.0215),(.082,.0265)],12,(0,0)); g.up('gold',[(.080,.0270),(.084,.0300),(.096,.0300),(.100,.0270)],12); g.up('chrome',[(.099,.0310),(.112,.0360)],12,(0,0))
    g.up('mesh',[(.110,.0360),(.124,.0450),(.146,.0490),(.170,.0440),(.188,.0300),(.196,.0120)],14,(1,1)); g.up('chrome',[(.142,.0496),(.146,.0512),(.150,.0496)],14,(0,0)); g.up('gold',[(-.022,.0195),(-.018,.0200),(-.012,.0200)],10,(0,0))
    g.prof('dark',[(.0205,.024),(.0245,.026),(.0245,.052),(.0215,.054)],.0075); g.ball('red',q(.0245,.044),.0052,g0,n=7,m=4); g.ball('green',q(.0240,.031),.0036,g0,n=6,m=4)
    g.pipe('dark',[(0,-.090),(-.004,-.112),(-.020,-.136),(-.016,-.162),(.006,-.170),(.016,-.152)],[(.0060,.0060),(.0048,.0048),(.0042,.0042),(.0042,.0042),(.0042,.0042),(.0036,.0036)],6); [g.pipe('gold',[(.016,-.152),(.020+.004*i,-.141),(.016+.010*i,-.133)],.0013,4) for i in(-1,0,1)]
    # ---- le lance-peluches : une pince de fete foraine montee en canon ; une vitrine pleine de lots sur le dos, un bocal a jetons, une crosse rose
    g=W['plush']=G(); g.grip('dark',1.05); g.guard('chrome',a1=.092); B=.10
    g.bev('pink',[(-.090,.050),(-.060,.040),(.180,.040),(.205,.058),(.205,.140),(.180,.152),(-.070,.152),(-.090,.130)],.036,.90,.70); g.prof('cream',[(-.060,.066),(.120,.066),(.120,.080),(-.060,.080)],.0366); g.prof('cyan',[(-.060,.086),(.120,.086),(.120,.092),(-.060,.092)],.0366)
    g.bev('pink',[(-.345,-.050),(-.300,-.042),(-.250,.018),(-.085,.056),(-.085,.125),(-.262,.112),(-.345,.104)],.0235,.92,.62); g.prof('cream',[(-.318,-.012),(-.296,-.004),(-.262,.044),(-.262,.076),(-.318,.072)],.0241); g.prof('dark',[(-.362,-.054),(-.343,-.054),(-.343,.108),(-.358,.108)],.0242)
    # le tube, large, raye, et sa bouche evasee avec une couronne d'ampoules
    g.rod('chrome',[(.195,B,.0500),(.206,B,.0540),(.222,B,.0540),(.230,B,.0480)],14); 
    for i in range(6): a=.228+i*.050; g.rod(('white','red')[i%2],[(a,B,.0465),(a+.050,B,.0465)],14,(0,0))
    g.rod('chrome',[(.522,B,.0475),(.532,B,.0560),(.560,B,.0690),(.596,B,.0730),(.602,B,.0690)],16,(1,0)); g.rod('dark',[(.6015,B,.0690),(.585,B,.0560),(.565,B,.0440)],16,(0,1)); g.rod('pink',[(.572,B,.0725),(.577,B,.0765),(.588,B,.0780),(.592,B,.0755)],16,(0,0))
    for i in range(8): t=2*math.pi*i/8+.2; g.ball(('bulb','cyan')[i%2],q(.596,B+.0745*math.sin(t),.0745*math.cos(t)),.0085,g0,n=7,m=4)
    g.rod('dark',[(.258,.030,(.024,.017)),(.266,.026,(.029,.022)),(.372,.026,(.029,.022)),(.380,.030,(.024,.017))],8,(1,1),2.8); [g.rod('chrome',[(a-.005,.048,(.012,.016)),(a+.005,.048,(.012,.016))],6) for a in(.275,.362)]
    # la vitrine : trois lots qui attendent, le cadre et son toit
    g.bev('purple',[(-.040,.146),(.130,.146),(.130,.156),(-.040,.156)],.027,.96); [g.up('chrome',[(.154,.0022),(.218,.0022)],4,a=a,c=c) for a in(-.035,.125) for c in(-.024,.024)]; g.bev('purple',[(-.043,.216),(.133,.216),(.127,.230),(-.037,.230)],.029,.92); g.prof('bulb',[(-.026,.219),(.116,.219),(.116,.226),(-.026,.226)],.0297)
    for a,c,m in((-.008,0,'red'),(.045,0,'white'),(.098,0,'yellow')):
        g.ball(m,q(a,.177,c),.0215,g0,n=10,m=7)
        for x in(-1,1): g.ball(m,q(a,.1985,.0125*x),.0076,g0,n=6,m=4); g.ball('ink',q(a-.010,.180,.0190*x),.0030,g0,n=5,m=3); g.ball('ink',q(a+.007,.180,.0198*x),.0030,g0,n=5,m=3); g.ball('blush',q(a-.0015,.173,.0205*x),.0031,g0,n=5,m=3)
    # la pince qui pend dedans, la manette rouge et la fente a jeton
    g.up('chrome',[(.206,.0030),(.218,.0030)],6,a=.045); [g.pipe('chrome',[(.045,.208),(.045+.013*x,.204),(.045+.016*x,.197)],.0021,4) for x in(-1,1)]
    g.pipe('chrome',[(-.030,.145,.036),(-.034,.150,.048),(-.036,.164,.052)],.0040,5); g.ball('red',q(-.037,.171,.053),.0110,g0,n=9,m=6); g.prof('gold',[(.150,.100),(.176,.100),(.176,.136),(.150,.136)],.0375); g.prof('dark',[(.1615,.108),(.1655,.108),(.1655,.128),(.1615,.128)],.0382)
    # ---- les lots
    g=W['P_pieuvre']=G(); g.up('red',[(-.030,.050),(-.010,.066),(.022,.074),(.056,.066),(.082,.042),(.092,.014)],12); g.face(.060,.020,.026); g.rod('blush',[(.062,-.006,.0150),(.082,-.006,.0125)],9)
    for i in range(8): t=2*math.pi*(i+.5)/8; c_,s_=math.cos(t),math.sin(t); g.pipe('red',[(.040*c_,-.020,.040*s_),(.066*c_,-.048,.066*s_),(.088*c_,-.046,.088*s_)],[(.0190,.0190),(.0165,.0165),(.0100,.0100)],6)
    g.loft('white',[ring(q(0,.058),.0665,.0665,12,X,Y,2,.5),ring(q(0,.070),.0560,.0560,12,X,Y,2,.5)],g0,caps=(0,0)); g.pipe('white',[(-.055,.062),(-.078,.074,.012),(-.086,.052,.018)],[(.012,.004)]*3,5)
    g=W['P_onigiri']=G(); T=[(math.sin(t)*.074*(1+.10*math.cos(3*t)),math.cos(t)*.074*(1+.10*math.cos(3*t))) for t in(2*math.pi*i/18 for i in range(18))]
    g.loft('white',[[q(a_,u*k,s*k) for s,u in T] for a_,k in((-.038,.70),(-.030,.92),(0,1.0),(.030,.92),(.038,.70))],g0); g.bev('ink',[(-.0405,-.072),(.0405,-.072),(.0405,-.020),(-.0405,-.020)],.036,.98,.94); g.face(.036,.014,.022,.0095); [g.pipe('white',[(0,-.02,.066*x),(.014,-.012,.086*x),(.020,.004,.096*x)],[(.014,.014),(.012,.012),(.008,.008)],6) for x in(-1,1)]
    g=W['P_radis']=G(); g.up('white',[(-.088,.012),(-.074,.034),(-.040,.046),(.020,.052),(.052,.044),(.066,.022)],12); g.face(.046,.008,.020,.0095)
    for i in range(5): t=2*math.pi*i/5; g.pipe('green',[(.004*math.cos(t),.060,.004*math.sin(t)),(.026*math.cos(t),.092,.026*math.sin(t)),(.050*math.cos(t),.104,.050*math.sin(t))],[(.009,.006),(.018,.007),(.006,.003)],6)
    for x in(-1,1): g.pipe('white',[(.004,-.010,.044*x),(.016,-.022,.066*x)],[(.0125,.0125),(.0095,.0095)],6); g.pipe('white',[(.004,-.074,.020*x),(.022,-.094,.026*x)],[(.0150,.0150),(.0115,.0115)],6)
    g=W['P_lapin']=G(); g.ball('yellow',q(0,.006),.060,g0,n=12,m=8); g.face(.050,.012,.022,.0100); g.ball('cream',q(.018,-.026),.042,g0,n=10,m=6)
    for x in(-1,1): g.pipe('yellow',[(0,.050,.022*x),(-.006,.092,.030*x),(.012 if x>0 else -.012,.118,.040*x),(.030 if x>0 else -.016,.104,.056*x) if x>0 else (-.016,.142,.034*x)],[(.0155,.0110),(.0190,.0110),(.0165,.0100),(.0070,.0060)],7); g.ball('yellow',q(.026,-.050,.030*x),.0180,g0,n=7,m=5); g.ball('yellow',q(.026,-.014,.054*x),.0145,g0,n=7,m=5)
    g.ball('white',q(-.060,-.020),.0200,g0,n=8,m=5); g.up('red',[(-.0330,.0455),(-.0270,.0480)],12,(0,0)); g.pipe('red',[(.044,-.030,0),(.052,-.030,.020),(.050,-.042,.024),(.046,-.030,0)],[(.004,.004)]*4,5)
    mats=dict(chrome=('b8c4d2','metal'),gold=('e8b440','metal'),glitter=('c43a9a','plain'),mesh=('7a828e','metal'),dark=('17161c','plain'),grip=('2a2730','plain'),ink=('17131a','plain'),white=('f8f4ec','plain'),red=('e0383c','plain'),green=('58c06a','plain'),pink=('f05aa4','plain'),cream=('fbe9c8','plain'),cyan=('40c8e8','plain'),purple=('6a3cb4','plain'),yellow=('ffd24a','plain'),blush=('ff9aa8','plain'),bulb=('fff0a0','glow'))
    def det(c):
        m=c.mix; a=-c.y; w=noise(c.pos,90,3); s_=c.M('glitter'); m(s_,'ff9ae0',.9*(noise(c.pos,420,8)>.62)); m(s_,'6a1a5a',.6*(noise(c.pos,380,5)<.32)); m(s_,'fff0ff',1.0*(noise(c.pos,520,2)>.80))
        k=c.M('mesh'); m(k,'2a2e36',.75*((np.abs(((c.z*230)%1)-.5)<.18)|(np.abs(((np.arctan2(c.x,c.y)*7)%1)-.5)<.18))); m(k,'e8f0f8',.4*st(.4,1,c.nz)); p=c.M('pink'); m(p,'b8327a',.35*st(-.2,-.9,c.nz)); m(p,'ffa0d0',.4*st(.5,1,c.nz)); m(p,'8a2058',.35*st(.66,.74,w))
        # (de la peluche : un grain de tissu, plus clair dessus)
        for n,l,d in(('red','ff7a6a','a81c2a'),('white','ffffff','c8c0b8'),('yellow','fff09a','d0902a')): z=c.M(n); m(z,d,.30*st(.50,.62,noise(c.pos,260,4))); m(z,l,.35*st(.2,1,c.nz)); m(z,d,.35*st(-.3,-1,c.nz))
        m(c.M('chrome'),'6a7484',.4*st(-.1,-.9,c.nz)); m(c.M('gold'),'fff0b0',.5*st(.4,1,c.nz))
    names=list(W); objs,img=bake_paint([W[n] for n in names],[n if n[:2]=='P_' else 'W_'+n for n in names],mats,det,os.path.join(OUT,'weapons5_albedo.png'),weapon=True)
    for n,o in zip(names,objs): P=[v.co for v in o.data.vertices]; print('ARME',n,tris(o),'long',round(max(v.y for v in P)-min(v.y for v in P),3),'haut',round(max(v.z for v in P)-min(v.z for v in P),3))
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT,'weapons5.blend'))
    cam=studio(); bpy.data.objects['Floor'].hide_render=True; dst=os.environ.get('PLANCHE') or os.path.join(OUT,'renders'); fs=[]
    for n,o in zip(names,objs):
        for x in objs: x.hide_render=x is not o
        P=[v.co for v in o.data.vertices]; c=(V([min(p[i] for p in P) for i in range(3)])+V([max(p[i] for p in P) for i in range(3)]))/2; L=max(max(v[i] for v in P)-min(v[i] for v in P) for i in range(3))
        for f,d in(('droite',(-1,0,.05)),('avant',(-.75,-.8,.35)))[1 if n[:2]=='P_' else 0:]: cam.data.type='ORTHO'; cam.data.ortho_scale=L*1.15; p=os.path.join(dst,f'armes5_{n}_{f}.png'); shot(p,c+V(d).normalized()*4,c,52,(600,600)); fs.append(p)
    sheet(fs[:4],os.path.join(dst,'armes5_1.png')); sheet(fs[4:],os.path.join(dst,'armes5_2.png'))
