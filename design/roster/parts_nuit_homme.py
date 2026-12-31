"""Createur de personnages, corps « homme » : la garde-robe de Karaoke-cho (la superette, le karaoke, le comptoir a sushis, la mascotte), memes regles, meme cuisson et memes formats que parts.py.
Blender -b --factory-startup -P parts_nuit_homme.py -- [piece ...]   -> src/assets/parts/homme/

Badge, canette, sequins, perles, sandales et textes japonais viennent de nuit.py, que chars/ emploie aussi. Coiffures et couvre-chefs sont dans parts_tete.py, les yeux cernes dans parts_visage.py."""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import parts as P, parts_homme as H, parts_tenues_homme as TH, parts_manoir_homme as MH, nuit as N
from parts_homme import *
from parts_tenues_homme import tenue,wR,CUIR1,CUIR2
wT=K.wT; COL={'chest':.7,'neck':.3}; wV=lambda v:wR(v) if v.z<1.03 else wT(v)
FOURRURE1,FOURRURE2=(t1,'fur'),(t2,'fur')

# ================= la superette =================
NOM=[]   # repere du badge : pose a la construction, repris a la peinture
def badge(b,F,x=.092,z=1.352):
    p,n=F(x,z,.006); NOM[:]=[N.plaque_nom(b,p,n,CH)]
def peindre_badge(c): N.peindre_nom(c,c.M('badge'),NOM[0])
def col_polo(b,pid): col_chemise(b,pid,.004)
def tablier_superette(b,D):
    """bavette et jupe rayees, noeud dans le dos, poche a cafe"""
    i=len(b.v); arcs(b,'tablier',[(.590,.250,.206,-.004,-46,46),(.70,.240,.200,-.004,-50,50),(.84,.226,.190,-.003,-56,56),(.94,.206,.170,-.004,-62,62),(1.03,.184,.152,-.006,-68,68),(1.075,.182,.150,-.008,-66,66)],0,0,n=15,w=wR,th=.016); TH.aisance(b,i)
    arcs(b,'tablier',[(1.070,.183,.151,-.008,-52,52),(1.18,.188,.150,-.009,-46,46),(1.28,.203,.156,-.005,-42,42),(1.375,.217,.162,.004,-36,36)],0,0,n=11,w=wT,th=.008); b.belt('lien',1.078,.186,.154,h=.015,y=-.008,n=22,th=.008); MH.noeud_dos(b,'lien',(0,.148,1.078))
    for x in(1,-1): ruban(b,'lien',[N.longe(D,q.x,q.y,q.z,.007 if q.z>1.37 else -.003) if q.y<.07 or q.z<1.46 else q for q in lisse([D((.098*x,-.3,1.362),.007),D((.112*x,-.12,1.43),.008),MH.sur(D,.122*x,-.035,.007),MH.sur(D,.122*x,.035,.007),D((.100*x,.10,1.45),.008),D((.060*x,.3,1.38),.008),D((.0*x,.3,1.24),.008),D((-.050*x,.3,1.09),.010)],13)],wT,.0135,.0035)
def superette(b):   # Jun : polo, tablier raye, badge de travers, cafe et boulette de riz dans la poche
    bas(b,'pant',[(.838,.101,.119,.003),(.785,.098,.113,.001),(.72,.092,.105,.0),(.62,.083,.095,-.002),(.565,.081,.093,-.004),(.52,.078,.090,-.005),(.47,.075,.088,.0),(.38,.076,.092,.005),(.27,.074,.088,.006),(.17,.073,.087,.004),(.130,.074,.088,.004)]); P.buste_commun(b,'polo',RENTRE+EPAULE,1.548); courtes(b,'polo',1.0,.19,.098); b.arm('lien',[(.166,.072,.067),(.168,.1040,.0975),(.196,.1025,.0960),(.198,.070,.064)],n=12); col_polo(b,'lien'); D=draper(b); tablier_superette(b,D)
    F=devant(b); h=wR(V((0,-.1,.88))); L=lambda x,z,o:F(x,z,o)[0]
    b.loft('poche',[[L(x,z,o) for x in np.linspace(-l,l,9)]+[L(x,z,.002) for x in np.linspace(l,-l,9)] for z,o,l in((.778,.006,.094),(.784,.020,.100),(.82,.027,.104),(.86,.032,.106),(.922,.040,.108),(.930,.034,.108))],wR)
    q=L(.052,.93,.018); N.canette(b,(q.x,q.y+.022,.866),h,d=(.13,-.10,1),r=.029,h=.118); N.onigiri(b,L(-.052,.955,.014),h,n=(-.25,-1,.10),roule=14,k=1.12); badge(b,F)
def peindre_superette(c):
    c.tissu('polo','lien','pant',pli=.14); c.nue('peau'); x,z=c.x,c.z; t=c.M('tablier'); u=np.arctan2(x,-c.y)*np.where(z>1.06,.190,.190+.08*(1.06-z)); N.rayures(c,t,u,T('tissu1'),T('tissu2'),pas=.056); f=t&(c.y<0)
    e=np.maximum(np.abs(x)-.062,0); g=np.maximum(np.abs(z-1.245)-.028,0); d=np.hypot(e,g)-.020; c.mix(f,T('tissu2'),st(.0010,-.0010,d-.006)); c.mix(f,'fdf8ea',st(.0010,-.0010,d)); N.ecrit(c,f,x,z-1.263,'いつも',.037,T('tissu1',.9)); N.ecrit(c,f,x,z-1.223,'いる',.035,T('tissu2',.9)); c.mix(t&(np.abs(z-.618)<.006),T('tissu2'),.9)
    k=c.M('poche'); c.mix(k,T('tissu1'),1.); c.line(k,np.abs(x)-.003,.0018,T('tissu1',.55),.8); c.mix(k,'fbf4e2',.9*(np.abs(z-.911)<.004)); s=c.M('canette'); c.mix(s,'f3e2be',1.*(z<.930)); N.ecrit(c,s&(c.ny<-.2),x-.062,z-.957,'珈琲',.027,'f6d68a'); c.glow[s]=.25; c.glow[c.M('riz')]=.55; peindre_badge(c)
def blouse(b):   # l'autre tenue du magasin : blouse zippee, bandes en travers, stylos
    i=len(b.v); P.buste_commun(b,'blouse',DEHORS,1.548,wP,fond=False); remonter(b,i,.030); courtes(b,'blouse',1.04,.205,.103); b.arm('bord',[(.178,.074,.069),(.180,.1080,.1015),(.210,.1070,.1005),(.212,.072,.066)],n=12); col_polo(b,'bord'); F=devant(b); D=draper(b)
    b.tube('fil',[D((0,-.3,z),.002) for z in(1.520,1.42,1.32,1.22,1.12,1.02)],[(.0050,.0035)]*6,wT,n=4,up=X); q=D((0,-.3,1.470),.008); b.box('fil',q,(.006,.004,.013),CH,bev=.2)
    p,n,u=plaque(b,'poche',F,-.094,1.330,(.042,.004,.044),CH,.001,.08); v=n.cross(u).normalized(); v=v if v.z>0 else -v; [b.tube(k,[p+n*.007+u*o+v*.020,p+n*.009+u*o+v*.062],[(.0045,.0045)]*2,CH,n=6,up=X) for k,o in(('bord',-.014),('noir',.004))]; badge(b,F,.094,1.340)
    for s in(-1,1): plaque(b,'poche',F,.106*s,1.070,(.052,.004,.052),wT,.001,.08)
def peindre_blouse(c):
    c.tissu('blouse','bord','poche',pli=.15); c.nue('peau'); v=c.M('blouse'); b=bras_(c); w=v&~b
    for z,h,k in((1.435,.016,T('tissu2')),(1.405,.008,'fbf4e2'),(1.205,.016,T('tissu2')),(1.175,.008,'fbf4e2')): c.mix(w,k,st(.0010,-.0010,np.abs(c.z-z)-h))
    p=c.M('poche'); c.line(p,np.abs(c.z-1.364),.0014,T('tissu1',.55),.8); c.line(p,np.abs(c.z-1.108),.0014,T('tissu1',.55),.8); c.mix(c.M('fil'),'6a707a',.7*(np.abs((c.z*120)%1-.5)<.22)); d=w&(c.y>.03); N.ecrit(c,d,-c.x,c.z-1.310,'年中無休',.054,'fbf4e2'); peindre_badge(c)

# ================= le karaoke =================
VESTE=[(.930,.198,.168,-.002,17),(.985,.190,.162,-.005,15),(1.05,.186,.157,-.008,13),(1.14,.187,.154,-.010,13),(1.24,.201,.159,-.008,17),(1.34,.222,.165,-.001,22),(1.43,.228,.161,.010,29),(1.50,.200,.133,.018,40),(1.548,.124,.105,.013,52)]
def scene(b):   # Reiko : veste a sequins, revers de satin, perles et pendentif
    P.buste_commun(b,'haut',RENTRE+TORSE+[(1.500,.153,.1078,.0143),(1.525,.120,.096,.012),(1.548,.088,.084,.004)],1.485); b.shell('veste',VESTE,w=wP,n=23,dz=lambda k,j,n:.026*max(0,math.cos(2*math.pi*j/(n-1))) if k==0 else 0); D=draper(b)
    for x in(-1,1): revers(b,'revers',VESTE,[(.945,.014),(1.05,.018),(1.17,.034),(1.29,.058),(1.385,.078),(1.394,.050),(1.440,.056),(1.525,.032)],K.wT,x,.006)
    arcs(b,'revers',[(1.530,.112,.100,.010),(1.562,.096,.094,.006),(1.600,.100,.102,.010),(1.602,.090,.092,.010)],58,302,n=13,w=COL)
    b.arm('veste',[(-.08,.054,.050),(-.045,.098,.092),(.02,.108,.103),(.10,.095,.089),(.20,.083,.077),(.30,.077,.070),(.42,.070,.061),(.458,.069,.060),(.456,.050,.042)],caps=(1,0),n=12); b.arm('or_',[(.440,.056,.047),(.442,.0725,.0635),(.462,.0715,.0625),(.463,.054,.046)],n=11); avant_bras(b,.44); D=draper(b)
    N.perles(b,D,'perle',[(-.078,-.05,1.545),(-.082,-.3,1.490),(-.052,-.3,1.450),(0,-.3,1.434),(.052,-.3,1.450),(.082,-.3,1.490),(.078,-.05,1.545)],.0135,wT,10); q=N.longe(D,0,-.3,1.372,.008); disc(b,'or_',q,(0,-1,.12),[(-.004,.026),(.005,.027),(.010,.019)],wT,m=9); b.ball('gemme',q+V((0,-.010,.001)),.0165,wT,n=8,m=4,sq=(1,.6,1))
def sequins(c,m,u,v,pas=.0135): N.paillettes(c,m,u,v,T('tissu1',.45),T('tissu1',1.65),T('tissu1',3.0,2.6,2.8),pas=pas,lueur=.8)
def peindre_scene(c):
    c.tissu('revers','haut',pli=.12); c.nue('peau'); v=c.M('veste'); b=bras_(c)&(c.z>1.0); c.mix(v,T('tissu1'),1.); sequins(c,v,np.where(b,tour_bras(c)*.090,c.ang*.19),np.where(b,c.tarm,c.z)); d=v&~b&(c.y>.04)
    [N.ecrit(c,d,-c.x+o,c.z-1.330+q,'さよなら',.072,T('tissu1',.22)) for o in(-.005,.005) for q in(-.005,.005)]; N.ecrit(c,d,-c.x,c.z-1.330,'さよなら',.072,'ffd35a'); [N.ecrit(c,d,-c.x+o,c.z-1.215+q,'六回目',.080,T('tissu1',.22)) for o in(-.005,.005) for q in(-.005,.005)]; N.ecrit(c,d,-c.x,c.z-1.215,'六回目',.080,'fff0c0')
    c.mix(c.M('revers'),T('tissu2',2.0),.35*st(.5,.85,np.sin(c.z*30+c.x*20)*.5+.5)); c.glow[c.M('perle')]=.45; c.mix(c.M('perle'),'d8b8c8',.5*st(.2,-.6,c.nz)); g=c.M('gemme'); c.mix(g,'0c6a88',.7*st(.2,-.5,c.nz)); c.glow[g]=.5
def bas_scene(b):   # pattes d'elephant a sequins, galon et grosse boucle
    bas(b,'pant',[(.838,.101,.119,.003),(.785,.097,.112,.001),(.72,.090,.103,.0),(.62,.079,.091,-.002),(.565,.076,.088,-.005),(.52,.076,.088,-.005),(.47,.077,.090,.0),(.38,.086,.102,.004),(.27,.099,.117,.004),(.17,.113,.133,.004),(.075,.126,.149,.004),(.080,.104,.126,.004)]); ceinture(b,'galon'); disc(b,'or_',(0,-.136,1.026),(0,-1,0),[(0,.030),(.008,.030),(.012,.021)],wT,m=9); b.ball('gemme',(0,-.146,1.026),.015,wT,n=8,m=3,sq=(1,.5,1))
def peindre_bas_scene(c):
    c.tissu('galon',pli=.10); p=c.M('pant'); c.mix(p,T('tissu1'),1.); a=lateral(c); sequins(c,p,a*.095,c.z,.0145); l=np.abs(np.abs(a)-1.571); m=p&(c.z<.965)&(c.nx*np.sign(c.x)>0); c.mix(m,T('tissu2'),st(.19,.16,l)); c.mix(m,T('tissu2',1.8),.8*st(.06,.03,l)); c.glow[m&(l<.17)]=.3; g=c.M('gemme'); c.mix(g,'0c6a88',.7*st(.2,-.5,c.nz)); c.glow[g]=.5
def plateformes(b): jambe(b,'chaussette',[(.215,.0370,.0450,.004),(.213,.0475,.0570,.004),(.150,.0440,.0530,.001),(.09,.0420,.0500,.0)]); soulier(b,'cuir','sole',k=1.04,L=1.10,top=.128,p=.048,talon=.030,bout=1.0)
def peindre_plateformes(c): c.tissu('chaussette',pli=.06); b,al,la=pied(c,'cuir'); sequins(c,b,np.where(np.abs(la)>.03,al,la),c.z+al*.4,.012); s=c.M('sole'); c.mix(s,T('tissu2'),1.); c.mix(s,T('tissu2',1.7),.8*(np.abs((c.z*70)%1-.5)<.20))

# ================= le comptoir a sushis =================
def croisee(b,pid,col,R=DEHORS):
    """veste croisee de cuisinier : corps ferme, pan gauche par-dessus"""
    i=len(b.v); P.buste_commun(b,pid,R,1.548,wP,fond=False); remonter(b,i,.026); D=draper(b)
    for s,z in((1,.011),(-1,.016)):
        Q=lisse([V((x*s,y,q)) for x,y,q in((0,.106,1.556),(.068,.082,1.558),(.098,.030,1.556),(.104,-.030,1.538))]+[N.plastron(D,x*s,q,z) for x,y,q in((.090,-.4,1.480),(.066,-.4,1.40),(.036,-.4,1.31),(.004,-.4,1.22),(-.040,-.4,1.12),(-.066,-.4,1.05))],18); ruban(b,col,[N.plastron(D,q.x,q.z,z) if q.y<-.045 else q for q in Q],wT,.0215,.0045,dehors=N.dehors_col)
    b.arm(pid,[(-.08,.054,.050),(-.045,.098,.092),(.02,.110,.104),(.10,.107,.101),(.20,.105,.098),(.315,.104,.096),(.340,.104,.096),(.338,.082,.075)],caps=(1,0),n=12); b.arm(col,[(.316,.084,.077),(.318,.1075,.0995),(.343,.1075,.0995),(.345,.084,.077)],n=12); b.arm('peau',[(.322,.0600,.0520),(.34,.0635,.0545),(.42,.0520,.0440)],n=10); avant_bras(b,.44)
def sushi(b): croisee(b,'veste','col')
def peindre_sushi(c,col='col'):
    c.tissu('veste','col',pli=.13); c.nue('peau'); v=c.M('veste'); d=v&(c.y>.04)&(c.ax<.17)&~bras_(c); r=np.hypot(c.x,c.z-1.315); c.mix(d,T('tissu2'),st(.105,.103,r)); c.mix(d,T('tissu1'),st(.095,.093,r)); N.ecrit(c,d,-c.x,c.z-1.315,'寿司',.084,'b3302a'); k=c.M('col'); c.mix(k,T('tissu2',1.5),.35*st(.5,.8,c.n1))
def comptoir(b):   # Maitre Wasabi : la veste, le grand tablier noue devant, torchon et natte de bambou
    bas(b,'pant',[(.838,.104,.122,.003),(.72,.098,.113,.0),(.60,.092,.106,-.002),(.47,.087,.103,.0),(.33,.083,.100,.006),(.240,.080,.097,.006),(.232,.066,.080,.006)]); jambe(b,'peau',[(.27,.0480,.0590,.007),(.215,.0420,.0515,.004),(CHEVILLE[0],CHEVILLE[1],CHEVILLE[2],.001)],caps=(1,0)); croisee(b,'veste','col',RENTRE+EPAULE)
    i=len(b.v); arcs(b,'tablier',[(1.030,.190,.158,-.006,-74,74),(.94,.210,.176,-.004,-74,74),(.84,.228,.194,-.003,-70,70),(.70,.242,.202,-.004,-62,62),(.540,.252,.208,-.004,-56,56)],0,0,n=15,w=wR,th=.008); TH.aisance(b,i); b.belt('cordon',1.036,.188,.156,h=.018,y=-.006,n=22,th=.009)
    for s in(-1,1): b.tube('cordon',[(.010*s,-.176,1.036),(.048*s,-.190,1.052),(.058*s,-.186,1.022),(.012*s,-.178,1.030)],[(.007,.005),(.013,.006),(.013,.006),(.006,.004)],wT,n=6,up=Y); b.tube('cordon',[(.008*s,-.178,1.030),(.022*s,-.200,.985),(.028*s,-.206,.940)],[(.007,.003),(.012,.003),(.013,.003)],wR,n=4,up=Y,e=3)
    b.ball('cordon',(0,-.178,1.036),.013,wT,n=7,m=3); b.tube('torchon',[(-.178,-.080,1.046),(-.214,-.100,.98),(-.232,-.104,.88),(-.240,-.104,.80)],[(.024,.012),(.038,.016),(.044,.014),(.046,.010)],wR,n=6,up=Y,e=3)
    b.tube('natte',[(-.110,.178,1.045),(.110,.178,1.045)],[(.030,.030)]*2,wT,n=10); [b.tube('lien',[(x-.007,.178,1.045),(x+.007,.178,1.045)],[(.0325,.0325)]*2,wT,n=8) for x in(-.058,.058)]
def peindre_comptoir(c):
    peindre_sushi(c); c.tissu('pant','torchon',pli=.14); x,z=c.x,c.z; t=c.M('tablier','cordon'); c.mix(t,'3f7f3a',1.); c.mix(c.M('cordon'),'2c5c2a',1.); f=c.M('tablier')&(c.y<0); N.ecrit(c,f,x,z-.755,'わさび',.245,'f3f6e4',vertical=True); q=c.M('tablier'); c.mix(q&(np.abs(z-.567)<.008),'f3f6e4',.9); c.mix(q&(np.abs(z-.590)<.003),'f3f6e4',.9)
    n=c.M('natte'); c.mix(n,'8a6a30',.8*(np.abs(((np.arctan2(c.y-.178,z-1.045)*10/np.pi)%1)-.5)<.18)); c.mix(c.M('torchon'),T('tissu2',1.6),.9*(np.abs((z*26)%1-.5)<.10))
def geta(b): jambe(b,'tabi',[(.217,.0370,.0450,.004),(.215,.0475,.0570,.004),(.150,.0440,.0530,.001),(.105,.0420,.0500,.0)]); N.geta(b,k=1.08,L=1.05)
def peindre_geta(c): c.tissu('tabi','lien',pli=.08); w=c.M('bois'); c.mix(w,'5a3a1e',.55*(np.abs((c.y*34+c.n1*2.2)%1-.5)<.10)); c.mix(w,'5a3a1e',.5*(c.z<.010)); b,al,la=pied(c,'tabi'); c.line(b&(al>.125),la-.016,.0016,T('tissu1',.55),.85); c.glow[c.M('tabi')]=.2

# ================= la mascotte =================
PELUCHE=[(.905,.176,.150,.0),(.93,.214,.190,-.002),(1.01,.232,.212,-.010),(1.12,.234,.216,-.014),(1.24,.232,.204,-.010),(1.35,.234,.186,.0),(1.43,.226,.164,.010),(1.500,.190,.128,.014),(1.545,.120,.100,.008),(1.550,.096,.088,.006)]
def peluche(b):   # Ponpon : costume de peluche, chemise et cravate dessous, fermeture dans le dos, queue en pompon
    P.buste_commun(b,'chemise',[(1.41,.180,.120,.008),(1.485,.160,.105,.016),(1.525,.120,.098,.012),(1.548,.088,.084,.004)],1.548); col_chemise(b,'chemise',.004)
    b.loft('poil',[ring((0,y,z),a,c,20,e=2.3,ph=.5) for z,a,c,y in PELUCHE],wV,caps=(1,0)); jambe(b,'poil',[(.93,.100,.116,.004),(.84,.114,.134,.004),(.70,.112,.128,.0),(.55,.104,.118,-.004),(.40,.101,.117,.004),(.26,.102,.119,.005),(.170,.104,.121,.004),(.150,.088,.104,.004)],caps=(1,1)); jambe(b,'laine',[(.190,.084,.100,.004),(.186,.112,.130,.004),(.166,.120,.138,.004),(.146,.112,.130,.004),(.142,.078,.094,.004)])
    b.arm('poil',[(-.09,.058,.054),(-.05,.106,.100),(.02,.120,.114),(.12,.112,.106),(.24,.100,.094),(.36,.092,.083),(.440,.086,.076),(.448,.060,.052)],caps=(1,1),n=12); b.arm('laine',[(.424,.060,.052),(.428,.094,.083),(.444,.103,.091),(.462,.103,.091),(.477,.090,.079),(.480,.050,.042)],n=12); avant_bras(b,.44); D=draper(b)
    b.loft('ventre',[[N.longe(D,.140*k*sp(math.sin(t),2.2),-.4,1.135+.170*k*sp(math.cos(t),2.2),d) for t in(2*math.pi*i/18 for i in range(18))] for k,d in((1.0,-.006),(1.0,.009),(.88,.015),(.64,.016),(.38,.016),(.12,.016))],wV,caps=(0,1)); D=draper(b)
    b.box('cravate',(0,-.112,1.552),(.019,.014,.018),COL,taper=.8); Q=lisse([V((.002,-.122,1.540)),N.longe(D,.010,-.4,1.47,.010),N.longe(D,.034,-.4,1.38,.012),N.longe(D,.052,-.4,1.27,.020),N.longe(D,.050,-.4,1.18,.026)],8); N.ruban_large(b,'cravate',Q,[.013,.019,.025,.030,.034,.037,.034,.003],wT)
    ruban(b,'zip_',[N.longe(D,0,.4,z,.007) for z in np.linspace(1.500,1.03,15)],wV,.018,.005); q=N.longe(D,0,.4,1.450,.013); b.box('zip_',q,(.015,.006,.019),wT,bev=.1); b.box('zip_',q+V((.012,.010,-.040)),(.009,.004,.028),wT,ax=V((1,0,.3)),ay=Y,az=V((-.3,0,1)).normalized(),bev=.1)
    N.ponpon(b,'laine',(0,.222,.985),.060,wT)
def poil(c,*n):
    m=c.M(*n); q=noise(c.pos*np.array([1,1,.32]),120,4); c.mix(m,T('tissu1'),.8); c.mix(m,T('tissu1',.62),.42*st(.48,.72,q)); c.mix(m,T('tissu1',1.45),.42*st(.50,.28,q)); c.glow[m]=.16; return m
def laine(c,n='laine'): s=c.M(n); q=noise(c.pos,95,6); c.mix(s,T('tissu2'),.6); c.mix(s,T('tissu2',.65),.65*st(.46,.74,q)); c.mix(s,T('tissu2',1.6),.5*st(.5,.25,q))
def peindre_peluche(c):
    c.tissu('chemise',pli=.10); c.nue('peau'); p=poil(c,'poil'); laine(c); x,z=c.x,c.z; R=lambda m,s,u:c.mix(m,T('tissu1',.55),.70*st(.12,.07,np.abs((u*s)%1-.5))); R(p&(z<.80)&(z>.16),8.2,z); R(p&bras_(c)&(c.tarm>.10),8.2,c.tarm)
    v=c.M('ventre'); q=noise(c.pos*np.array([1,1,.32]),120,4); c.mix(v,'d8c090',.22*st(.5,.8,q)); r=np.hypot(x/.140,(z-1.135)/.170); c.mix(v&(np.abs(r-.93)<.012)&((np.arctan2(x,z-1.135)*14%1)<.6),'a8845a',.9)
    f=v&(c.y<0); [N.ecrit(c,f,x+o,z-1.088,'ぽんぽん',.047,'d8344a',gras='rond') for o in(-.0016,.0016)]; N.ecrit(c,f,x,z-1.028,'商店街',.034,T('tissu1',.45)); w=c.M('cravate'); a=(x*.55+z)*30; c.mix(w,'9cc4e8',.9*(np.abs(a%1-.5)<.07)); c.mix(w,'16284a',.6*(np.abs((a+.22)%1-.5)<.10)); e=c.M('zip_'); c.mix(e,'4a4e58',.85*(np.abs((z*70)%1-.5)<.22)*(c.ax<.010))
def pattes(b):   # grosses pattes de peluche, coussinets dessous
    q=lambda t,w,z0,z1:b.foot('',t,w,z0,z1); b.loft('poil',[q(-.112,.040,.030,.070),q(-.100,.058,.020,.092),q(-.03,.068,.018,.112),q(.045,.076,.018,.118),q(.100,.092,.018,.136),q(.165,.092,.018,.128),q(.215,.068,.022,.100),q(.240,.030,.034,.070)],FT,'B'); jambe(b,'poil',[(.17,.052,.062,.003),(.10,.056,.068,.003)],caps=(1,1))
    b.loft('coussin',[[K.fb+K.fd*t*r+K.fs*x*r+Z*h for t,x in((-.110,-.036),(-.110,.036),(0,.074),(.12,.086),(.205,.062),(.232,0),(.205,-.062),(.12,-.086),(0,-.074))] for h,r in((.0,.98),(.026,1.0))],FT,'B')
    for x in(-1,0,1): b.tube('laine',[K.fb+K.fd*.198+K.fs*.052*x+Z*.060,K.fb+K.fd*.232+K.fs*.050*x+Z*.050],[(.034,.034),(.026,.026)],FT,'B',n=8)
def peindre_pattes(c): poil(c,'poil'); laine(c); c.mix(c.M('coussin'),'a88a58',.5*st(.5,.8,c.n1))

# ================= la liste =================
CREME=('fbf4e2','cloth'); NOIR=('26262c','plain'); ALU=('c2c8d0','metal'); OR=('e9b84a','metal'); BADGE=('fdfaf0','plain')
PIECES={
 'tenue-superette':tenue(superette,peindre_superette,'Caissier de nuit','jun',('ef7a1e','1f8a4c'),dict(tablier=CREME,lien=C2,polo=('f2ecdc','cloth'),pant=('343b4c','cloth'),poche=C1,badge=BADGE,alu=ALU,canette=('5a3420','plain'),riz=('fbfaf4','plain'),algue=('1d2a20','plain'),peau=PEAU),uvk=dict(badge=3.2,canette=2.,alu=.6,riz=.9,algue=.6,tablier=1.35)),
 'tenue-comptoir':tenue(comptoir,peindre_comptoir,'Chef de comptoir','wasabi',('f6f3ea','24365c'),dict(veste=C1,col=C2,pant=('3a4256','cloth'),tablier=('3f7f3a','cloth'),cordon=('2c5c2a','cloth'),torchon=('f4f1ea','cloth'),natte=('d2b066','wood'),lien=('b3302a','cloth'),peau=PEAU),uvk=dict(tablier=1.3,natte=.9,lien=.6)),
 'tenue-peluche':tenue(peluche,peindre_peluche,'Costume de mascotte','ponpon',('74c9a9','ffc93c'),dict(poil=FOURRURE1,laine=FOURRURE2,ventre=('f7ecd0','fur'),chemise=('f4f2ea','cloth'),cravate=('27406e','cloth'),zip_=('b9c0ca','metal'),peau=PEAU),uvk=dict(ventre=1.3,cravate=1.2,laine=.7,zip_=.8)),
 'haut-blouse':habit('haut',blouse,peindre_blouse,'Blouse de supérette','jun',('2f8f6a','ef7a1e'),dict(blouse=C1,bord=C2,poche=C1,fil=ALU,alu=ALU,noir=NOIR,badge=BADGE,peau=PEAU),uvk=dict(badge=3.2,fil=.6,noir=.4)),
 'haut-paillettes':habit('haut',scene,peindre_scene,'Veste à sequins','reiko',('d0287e','1d1722'),dict(veste=C1,revers=C2,haut=('1fa6a0','cloth'),or_=OR,perle=('fbf3ea','plain'),gemme=('38c6d8','plain'),peau=PEAU),uvk=dict(veste=1.3,perle=.6,gemme=.7,revers=.8)),
 'haut-sushi':habit('haut',sushi,peindre_sushi,'Veste croisée de chef','wasabi',('f6f3ea','24365c'),dict(veste=C1,col=C2,peau=PEAU)),
 'bas-paillettes':habit('bas',bas_scene,peindre_bas_scene,"Pattes d'éléphant à sequins",'reiko',('3a2a5a','e9b84a'),dict(pant=C1,galon=C2,or_=OR,gemme=('38c6d8','plain')),uvk=dict(gemme=.7)),
 'chaussures-geta':habit('chaussures',geta,peindre_geta,'Sandales de bois','wasabi',('f4f1ea','b3302a'),dict(tabi=C1,lien=C2,bois=('c08a50','wood')),uvk=dict(bois=.8,lien=.7)),
 'chaussures-plateformes':habit('chaussures',plateformes,peindre_plateformes,'Plateformes à sequins','reiko',('e9b84a','8a2a5c'),dict(cuir=(t1,'leather'),sole=(t2,'plain'),chaussette=C2),uvk=dict(sole=.7)),
 'chaussures-peluche':habit('chaussures',pattes,peindre_pattes,'Grosses pattes','ponpon',('74c9a9','ffc93c'),dict(poil=FOURRURE1,laine=FOURRURE2,coussin=('f2dcb0','cloth')),uvk=dict(coussin=.5)),
}
if __name__=='__main__':
    P.PIECES={**TH.HM,**TH.PIECES,**PIECES}
    for n in (sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []) or list(PIECES): P.ranger({n:P.fabriquer(n)})   # a la fin de leur famille : la premiere piece sert par defaut
