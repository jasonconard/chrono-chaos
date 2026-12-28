"""Createur de personnages, corps « homme » : la garde-robe de la Basse-cour et Cie, memes regles, meme cuisson et memes formats que parts.py.
Blender -b --factory-startup -P parts_menagerie_homme.py -- [piece ...]   -> src/assets/parts/homme/

Les accessoires (bouee, brassards, sifflet, coquille, caisson, quignon, pancarte) viennent de menagerie.py, que chars/ emploie aussi. Leurs coiffes, cornes et tentacules sont dans parts_tete.py.
Becs, museaux, pinces et antennes restent aux six : ils prendraient la place du nez, de la bouche et des mains du createur."""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import parts as P, parts_homme as H, parts_tenues_homme as TH, menagerie as N
from parts_homme import *
from parts_tenues_homme import tenue,boutonner,wR,CUIR1,CUIR2
wT=K.wT; COL={'chest':.7,'neck':.3}
wC=lambda v:wR(v) if v.z<1.03 else wT(v)
def sur(D,x,y,d): return D((x,y,1.60),d,(x*.92,y*.9+.001,1.30))   # pose sur l'epaule, vu du dessus
def bretelles_sac(b,D,pid,l,d):
    for s in(-1,1): ruban(b,pid,lisse([D((.092*s,.2,1.40),d),D((.112*s,.08,1.46),d),sur(D,.126*s,.030,d),sur(D,.126*s,-.030,d),D((.114*s,-.12,1.43),d),D((.104*s,-.2,1.34),d),D((.120*s,-.2,1.24),d),D((.170*s,-.10,1.165),d),D((.186*s,.02,1.14),d),D((.075*s,.2,1.16),d)],15),wT,l,.004)

# ================= Barbotin =================
def polo(b,seul=True):   # polo de sauveteur : sifflet, brassards gonfles, ecusson « baignade interdite »
    i=len(b.v); P.buste_commun(b,'polo',DEHORS if seul else RENTRE[:2]+[(1.10,.170,.134,-.010)]+EPAULE,1.548,wP if seul else None,fond=False)
    if seul: remonter(b,i,.030)
    b.loft('col',[ring((0,y,z),a,c,16) for z,a,c,y in((1.512,.128,.112,.010),(1.516,.142,.124,.009),(1.552,.112,.106,.003),(1.590,.096,.098,-.006),(1.588,.078,.082,-.007))],COL,caps=(0,0)); D=draper(b); F=devant(b)
    for x in(-1,1): b.plate('col',[(.006*x,-.124,1.486),(.060*x,-.122,1.500),(.104*x,-.090,1.540),(.036*x,-.106,1.556)][::x],.008,(.3*x,-1,.5),CH)
    boutonner(b,'bouton',F,0,(1.44,1.40),.0062); b.arm('polo',[(-.08,.054,.049),(-.045,.093,.087),(.02,.102,.096),(.085,.099,.093),(.100,.098,.092),(.098,.070,.064)],caps=(1,0),n=12); b.arm('col',[(.082,.074,.068),(.084,.1030,.0970),(.102,.1020,.0960),(.104,.070,.064)],n=12); b.arm('peau',[(.07,.080,.074),(.13,.076,.071),(.21,.061,.057),(.275,.0555,.0515)],n=10); avant_bras(b,.30); N.brassard(b,t=.166,r=.094,h=.050); N.sifflet(b,D,w=wT,z=1.290)
def ecusson(c,m,cx,cz):
    u,v=c.x-cx,c.z-cz; e=np.hypot(u,v); c.mix(m&(e<.034),'f7f1e2'); c.mix(m&((np.hypot(u/.017,v/.009)<1)|((u>.012)&(u<.023)&(np.abs(v)<(u-.012)*.9))),'2f6fb4'); c.mix(m&(np.abs(e-.0305)<.0042),'d8382e'); c.mix(m&(e<.032)&(np.abs(u+v)<.0055),'d8382e')
def peindre_polo(c): c.tissu('polo','col',pli=.14); c.nue('peau'); f=c.M('polo')&(c.y<0)&~bras_(c); ecusson(c,f,-.096,1.365); c.line(f&(c.z>1.37),np.abs(c.x)-.014,.0014,T('tissu1',.6),.8); q=c.M('brassard'); c.mix(q,'ffc08a',.6*st(.5,.95,c.nz)); c.glow[q]=.2
def short_bain(b):
    pantalon(b,'short',BASSIN,FOURCHE,[(.838,.110,.128,.003),(.785,.112,.127,.002),(.72,.114,.126,.0),(.672,.117,.127,-.001),(.650,.118,.128,-.002),(.655,.094,.106,-.002),(.690,.086,.098,-.001)],h=8); cuisse_seule(b)
    i=len(b.v); jambe(b,'lisere',[(.673,.108,.118,-.001),(.671,.1215,.1315,-.001),(.647,.1225,.1325,-.002),(.645,.106,.116,-.002)]); b.w[i:]=[{'thigh.L' if b.v[j][0]>0 else 'thigh.R':1} for j in range(i,len(b.v))]; P.ceinture(b,'lisere',.158,.123,-.006)
    for x in(-1,1): b.tube('lisere',[(.010*x,-.138,1.028),(.024*x,-.148,.985),(.030*x,-.144,.940)],[(.0048,.0048)]*3,wP,n=5,up=X)
def peindre_short_bain(c): c.tissu('short','lisere',pli=.22); s=c.M('short'); c.line(s&(c.z<.99),(np.abs(lateral(c))-1.571)*.115,.0045,T('tissu2'),.95)
def tenue_sauveteur(b):   # la bouee dans le dos, au cas ou
    short_bain(b); polo(b,False); D=draper(b); N.bouee(b,(0,.212,1.275),R=.145,r=.042); bretelles_sac(b,D,'sangle',.0125,.014)
def peindre_sauveteur(c): peindre_short_bain(c); peindre_polo(c)

# ================= Odile Cabriole =================
TAILLEUR=[(.950,.200,.170,-.003,10),(1.000,.190,.161,-.005,6),(1.06,.184,.154,-.008,4),(1.15,.184,.150,-.010,6),(1.25,.200,.156,-.008,13),(1.35,.221,.163,.0,22),(1.43,.226,.159,.010,31),(1.50,.199,.131,.018,38),(1.548,.124,.105,.013,50)]
def lavalliere(b,c=(0,-.112,1.545)):
    c=V(c)
    for s in(-1,1):
        b.loft('laval',[[c+V((s*x,-o+k*.8*t,-d+h*q)) for k,q in((-1,-1),(-1,1),(1,1),(1,-1))] for x,d,h,t,o in((.004,.0,.010,.008,.0),(.034,.004,.024,.012,.010),(.064,.014,.026,.007,.004),(.068,.016,.022,.003,.002))],CH)
        b.tube('laval',[c+V((.006*s,-.010,-.010)),c+V((.022*s,-.034,-.052)),c+V((.030*s,-.044,-.120)),c+V((.040*s,-.050,-.190))],[(.012,.006),(.018,.006),(.022,.005),(.024,.003)],CH,n=6,up=Y,e=3)
    b.box('laval',c+V((0,-.010,0)),(.011,.010,.013),CH)
def tailleur(b):   # veste cintree a carreaux, larges revers, lavalliere
    P.buste_commun(b,'chemise',RENTRE+TORSE+[(1.525,.120,.098,.012),(1.548,.088,.084,.004)],1.548); col_chemise(b,'chemise',.004); b.shell('veste',TAILLEUR,w=wP,n=25); D=draper(b); F=devant(b)
    for x in(-1,1): revers(b,'revers',TAILLEUR,[(1.160,.010),(1.23,.046),(1.31,.084),(1.385,.104),(1.412,.106),(1.418,.062),(1.442,.074),(1.490,.056),(1.530,.030)],K.wT,x,.006); plaque(b,'revers',F,.138*x,1.030,(.044,.005,.013),wT,.003)
    boutonner(b,'bouton',F,-.010,(1.14,1.065),.0115)
    b.arm('veste',[(-.08,.052,.048),(-.045,.094,.088),(.02,.104,.099),(.10,.092,.086),(.20,.081,.075),(.275,.077,.071),(.36,.073,.065),(.462,.073,.064),(.460,.054,.046)],caps=(1,0),n=12); b.arm('revers',[(.424,.062,.054),(.426,.0785,.0690),(.456,.0785,.0690),(.458,.062,.054)],n=12); b.arm('chemise',[(.448,.044,.037),(.450,.0555,.0475),(.490,.0530,.0450),(.492,.041,.034)]); avant_bras(b,.44); lavalliere(b)
def quadrille(c,*n,k=30.):
    for p in n: g=c.M(p); t=np.where(bras_(c)&(c.z>1.0),c.tarm,c.x)*k; c.mix(g,T('tissu1',1.28,1.32,1.7),.50*(np.abs((t+c.z*k)%1-.5)<.09)); c.mix(g,T('tissu1',.60),.45*(np.abs((t-c.z*k)%1-.5)<.09))
def peindre_tailleur(c): c.tissu('veste','revers','chemise','laval',pli=.14); c.nue('peau'); quadrille(c,'veste'); c.mix(c.M('revers'),T('tissu1',.86),.7); c.line(c.M('veste')&(c.y>0)&(c.z<1.1)&~bras_(c),c.x,.0020,T('tissu1',.5),.8)
def pattes_carreaux(b): bas(b,'pant',[(.838,.101,.119,.003),(.785,.097,.112,.001),(.72,.090,.103,.0),(.62,.079,.091,-.002),(.565,.076,.088,-.005),(.52,.076,.088,-.005),(.47,.077,.090,.0),(.38,.086,.102,.004),(.27,.099,.117,.004),(.17,.113,.133,.004),(.075,.126,.149,.004),(.080,.104,.126,.004)]); ceinture(b,'cuir','laiton')
def peindre_pattes_carreaux(c): c.tissu('pant',pli=.18); quadrille(c,'pant'); c.line(c.M('pant')&(c.z<.88),(np.abs(lateral(c))-1.571)*.1,.0016,T('tissu1',.5),.8)

# ================= Achille Thermidor =================
SPENCER=[(1.075,.194,.160,-.008,40),(1.11,.193,.158,-.009,36),(1.18,.194,.156,-.010,31),(1.29,.211,.161,-.005,27),(1.40,.226,.163,.006,31),(1.480,.203,.137,.016,42),(1.540,.124,.105,.012,58)]
GILET=[(.985,.182,.153,-.004,1),(1.04,.180,.151,-.006,.6),(1.12,.180,.146,-.009,3),(1.21,.182,.142,-.009,9),(1.30,.197,.147,-.004,16),(1.39,.212,.151,.005,25)]
def spencer(b):   # veste de maitre d'hotel : courte, pointe dans le dos ; un plat raye sur le menu
    P.buste_commun(b,'chemise',RENTRE+TORSE+[(1.525,.120,.098,.012),(1.548,.088,.084,.004)],1.548); col_chemise(b,'chemise',.002); N.coque(b,'gilet',GILET,w=wP,n=21,dz=lambda k,j,n:-.024*max(0,1-min(j,n-1-j)/3) if k==0 else 0); E=draper(b); F=devant(b); boutonner(b,'bouton',F,0,(1.215,1.155,1.095),.0068)
    p=E((-.092,-.3,1.075),.008); n=V((-.42,-1,.04)).normalized(); b.box('carte',p+Z*.008,(.044,.004,.060),wT,ax=n.cross(Z).normalized(),ay=n,az=Z,bev=.04)
    b.shell('veste',SPENCER,w=wT,n=21,dz=lambda k,j,n:-.050*max(0,1-abs(j-(n-1)/2)/4)*(k==0)); D=draper(b)
    for x in(-1,1): revers(b,'satin',SPENCER,[(1.115,.008),(1.18,.028),(1.27,.048),(1.36,.058),(1.435,.054),(1.50,.034),(1.530,.020)],wT,x,.010); [b.ball('laiton',D((x*(.158+(z-1.14)*.10),-.12,z),.003),.0095,wT,n=6,m=4) for z in(1.14,1.205,1.27)]
    N.noeud_pap(b,(0,-.126,1.545),'satin',COL,1.15); b.arm('veste',[(-.08,.052,.048),(-.045,.094,.088),(.02,.104,.099),(.10,.092,.086),(.20,.081,.075),(.275,.077,.071),(.36,.073,.065),(.468,.068,.059),(.466,.052,.044)],caps=(1,0),n=12); b.arm('chemise',[(.448,.044,.037),(.450,.0575,.0495),(.492,.0550,.0470),(.494,.041,.034)]); avant_bras(b,.44)
def peindre_spencer(c):
    c.tissu('veste','satin','gilet','chemise','carte',pli=.14); c.nue('peau'); s=c.M('satin'); c.mix(s,T('tissu2',1.9),.45*st(.5,.9,c.n1)); g=c.M('gilet'); c.stripes(g,c.x*70,.10,'d0c6ae',.7); c.line(g&(c.y<0)&(c.z<1.24),c.x-.012,.0012,'a89c82',.8)
    q=c.M('carte'); u,v=c.x+.090,c.z-1.083; c.mix(q&(np.abs(np.abs(u)-.034)<.0016),'b8924a'); c.mix(q&(np.abs(v-.036)<.0055)&(np.abs(u)<.020),T('tissu1')); [c.mix(q&(np.abs(v-.010+.014*i)<.0021)&(np.abs(u)<.023-.004*(i%2)),'5a5048',.8) for i in range(4)]; c.mix(q&(np.abs(v+.004-.35*u)<.0028)&(np.abs(u)<.030),'e0281c')

# ================= Anatole Piquant =================
def poncho(b):   # court, pointes devant et derriere ; pancarte dans le dos
    P.buste_commun(b,'chemise',DEHORS[1:3]+EPAULE[:1]+EPAULE[2:],1.548,wP,fond=False); n=28; w=lambda v:wC(v) if v.z>1.03 else wP(v)
    def g(z0,z1,a,c,y,e=2.3,d=0): return [V(((a+d)*sp(math.sin(t),e),y-(c+d)*sp(math.cos(t),e),lerp(z0,z1,abs(math.sin(t))**1.3))) for t in(2*math.pi*i/n for i in range(n))]
    R=[(1.578,1.578,.096,.094,-.002),(1.586,1.586,.110,.108,-.002),(1.552,1.556,.132,.118,.004),(1.502,1.512,.200,.144,.014),(1.420,1.440,.231,.168,.009),(1.320,1.345,.233,.178,-.002),(1.200,1.250,.222,.181,-.006),(1.090,1.170,.214,.183,-.007),(1.015,1.125,.212,.185,-.006)]
    b.loft('poncho',[g(*r) for r in R]+[g(*R[-1],d=-.010),g(1.10,1.19,.212,.183,-.006,d=-.014)],w,caps=(0,0))
    b.arm('poncho',[(-.085,.064,.060),(-.050,.110,.104),(.0,.130,.124),(.08,.139,.132),(.17,.149,.141),(.205,.155,.147),(.203,.145,.137),(.10,.117,.111)],caps=(1,0),n=14)
    L=g(*R[-1])
    for p in L: q=(p-V((0,0,p.z))).normalized(); t=X*(-q.y)+Y*q.x; b.part('frange',[p+t*.013+Z*.006,p-t*.013+Z*.006,p-Z*.034+q*.003,p-q*.006],[[0,1,2],[1,0,3],[0,2,3],[2,1,3]],w)
    longues(b,'chemise',.98,.455); N.pancarte(b,draper(b),c=(0,.206,1.300))
def peindre_poncho(c):
    c.tissu('poncho','frange','chemise',pli=.14); c.nue('peau'); m=c.mix; x,y,z,ax=c.x,c.y,c.z,c.ax; q=c.M('poncho'); hem=1.015+.110*np.abs(np.sin(np.arctan2(x/.212,-y/.185)))**1.3
    corps=q&(np.hypot(x/.245,y/.200)<1.02)&~((c.tarm>.05)&(ax>.230))
    for s,u,v in((corps,np.arctan2(x,-y)*.8,z-hem),(q&~corps,np.arctan2(y-.012,(ax-.200)*s2+(z-1.445)*s2)*.6,.205-c.tarm)):
        k=np.abs(((u*14)%1)-.5)*.030; m(s,'c8482f',.95*(np.abs(v-.045)<.017)); m(s,T('tissu2'),.95*(np.abs(v-.078-k+.007)<.0058)); m(s,'f3e6cc',.95*(np.abs(v-.108)<.0055)); m(s,T('tissu2'),.95*(np.abs(v-.0215)<.0045))
    N.ecrire(c,c.M('bois')&(y>0),-x,z-1.296,'CALINS/GRATUITS',.034,'4a1c14')
def bottes_eperons(b):   # tige sous le pantalon, eperon et sa molette
    santiags(b); f=lambda t,w,z0,z1:b.foot('',t,w,z0,z1); b.loft('sangle',[f(.048,.0560,.030,.150),f(.050,.0615,.026,.156),f(.070,.0630,.026,.148),f(.072,.0580,.030,.142)],FT,'B',caps=(0,0)); c=K.fb-K.fd*.092+Z*.085
    b.box('acier',c-K.fd*.016,(.007,.028,.006),FT,'B',ax=K.fs,ay=K.fd); N.gear(b,'acier',c-K.fd*.052,.023,K.fs,FT,'B',t=6,th=.006)
def peindre_eperons(c): peindre_santiags(c)

# ================= Honore Ramier =================
IMPER=[*P.tours([(.560,.258,.240,.018,5),(.72,.248,.232,.018,4),(.88,.232,.214,.016,3),(.96,.214,.190,.007,2),(1.045,.193,.161,-.006,2),(1.085,.193,.160,-.007,2),(1.17,.198,.160,-.009,4),(1.29,.215,.166,-.006,8),(1.40,.230,.168,.005,14),(1.485,.206,.138,.016,30),(1.540,.130,.112,.013,50)])]
def imper(b):   # impermeable de detective : col releve, ceinture nouee, quignon pour les indics
    TH.bottes_pantalon(b,'pant'); P.buste_commun(b,'chemise',RENTRE+TORSE+[(1.525,.120,.098,.012),(1.548,.088,.084,.004)],1.548); col_chemise(b,'chemise',.004)
    i=len(b.v); b.shell('imper',IMPER,w=P.wM,n=27); P.fendre(b,i); TH.aisance(b,i,.046); D=draper(b); F=devant(b)
    b.belt('ceint',1.062,.197,.165,h=.021,y=-.006,n=22,th=.007); b.box('acier',(.026,-.184,1.062),(.022,.006,.026),wT); b.box('ceint',(.026,-.188,1.062),(.012,.005,.015),wT); b.tube('ceint',[(.050,-.182,1.062),(.088,-.192,1.034),(.098,-.206,.975),(.104,-.216,.915)],[(.018,.004)]*4,wC,n=4,up=Y,e=5)
    for x in(-1,1): revers(b,'revers',IMPER,[(1.250,.012),(1.320,.050),(1.395,.088),(1.416,.090),(1.422,.050),(1.445,.066),(1.490,.050),(1.525,.030)],wT,x,.006); ruban(b,'revers',[sur(D,x*q,y,.007) for q,y in((.140,.006),(.166,.010),(.190,.012))],CH,.017,.004,dehors=lambda p:V((x*.35,0,1)))
    arcs(b,'imper',[(1.515,.134,.120,.010,50,310),(1.560,.126,.118,.004,50,310),(1.604,.136,.128,.002,54,306),(1.622,.146,.138,.006,60,300)],0,0,n=17,w={'chest':.75,'neck':.25},e=2.2,th=.010); arcs(b,'revers',[(1.300,.224,.176,-.004,112,248),(1.400,.236,.178,.006,108,252),(1.480,.212,.148,.016,106,254)],0,0,n=11,w=wT,th=.012)
    [boutonner(b,'bouton',F,x*(1.1 if z>1 else 1),(z,),.0100,wC) for z in(1.225,1.145,.965,.870) for x in(-.062,.062)]
    b.arm('imper',[(-.08,.054,.050),(-.045,.096,.090),(.02,.106,.101),(.10,.096,.090),(.20,.085,.079),(.30,.080,.073),(.40,.078,.069),(.466,.078,.069),(.464,.060,.052)],caps=(1,0),n=12); b.arm('ceint',[(.408,.070,.062),(.410,.0840,.0750),(.432,.0840,.0750),(.434,.070,.062)],n=12); avant_bras(b,.44)
    for x in(-1,1): plaque(b,'revers',F,.150*x,.930,(.050,.006,.015),wR,.003)
    p,n_,_=plaque(b,'revers',F,.150,.930,(.030,.006,.010),wR,.004); h=wR(p); c=p+n_*.018+Z*.004; N.baguette(b,c,(.10,-.10,1),h,L=.115,r=.0220); b.loft('papier',[[c+V(((.036+k)*math.cos(t),(.025+k)*math.sin(t),z+(.012 if i%2 else -.006)*(z>.05))) for i,t in enumerate(2*math.pi*i/12 for i in range(12))] for z,k in((.000,-.004),(.030,.0),(.058,.006),(.058,.001))],h,caps=(1,0))
def peindre_imper(c):
    c.tissu('imper','revers','ceint','chemise','pant',pli=.14); c.nue('peau'); c.mix(c.M('revers'),T('tissu1',.88),.5); k=c.M('imper')&~bras_(c); c.line(k&(c.y>0)&(c.z<.95),c.x,.0024,T('tissu1',.45),.8); c.line(k,c.z-.590,.0030,T('tissu1',.6),.7); b=c.M('croute'); c.mix(b,'8a5222',.65*st(.5,.8,c.n1)); c.mix(b,'f0cf90',.75*(np.abs(((c.z+c.x*.8)*34)%1-.5)<.14)); c.glow[c.M('croute','mie')]=.25

# ================= Fulgence Cagouille =================
def coursier(b,seul=True):   # veste de livraison : empiecement fonce, bandes reflechissantes
    i=len(b.v); P.buste_commun(b,'veste',DEHORS if seul else RENTRE[:2]+[(1.10,.170,.134,-.010)]+EPAULE,1.548,wP if seul else None,fond=False)
    if seul: remonter(b,i,.030)
    b.loft('empiec',[ring((0,y,z),a,c,16) for z,a,c,y in((1.510,.130,.112,.012),(1.514,.142,.122,.011),(1.556,.112,.106,.003),(1.602,.100,.104,-.010),(1.602,.080,.086,-.011))],COL,caps=(0,0)); D=draper(b); ruban(b,'zip',lisse([D((0,-.3,z),.003) for z in((1.54,1.45,1.35,1.25,1.15,1.05,1.00) if seul else (1.54,1.45,1.35,1.25,1.15,1.07))],9),wT,.0055,.003)
    b.arm('empiec',[(-.08,.056,.052),(-.045,.098,.092),(.02,.107,.101),(.082,.100,.094)],caps=(1,0),n=12); b.arm('veste',[(.080,.099,.093),(.12,.092,.086),(.20,.082,.076),(.275,.078,.071),(.36,.075,.067),(.455,.069,.060),(.452,.050,.042)],n=12); b.arm('reflet',[(.150,.074,.068),(.152,.0945,.0885),(.176,.0915,.0855),(.178,.070,.064)],n=12); b.arm('empiec',[(.432,.058,.050),(.434,.0740,.0650),(.462,.0730,.0640),(.464,.048,.040)],n=12); avant_bras(b,.44); return D   # avant les manches : une sangle s'y accrocherait
def peindre_coursier(c): c.tissu('veste','empiec',pli=.12); c.nue('peau'); v=c.M('veste')&~bras_(c); c.mix(v,T('tissu2'),.97*st(1.329,1.332,c.z)); c.mix(v,'e8f060',.95*(np.abs(c.z-1.205)<.014)); c.mix(v&(c.y>0),'e8f060',.95*(np.abs(c.z-1.335)<.006)); c.line(v&(c.y<0),np.abs(c.x)-.013,.0014,T('tissu1',.55),.7); c.glow[c.M('reflet')]=.4
def doublure(b):   # colle a la peau, memes tours et memes points qu'elle : aucune silhouette ne la perce
    b.loft('dessous',[[V((max(p.x,.003),p.y,p.z)) for p in ring(K.legc(z)+Y*o,a+.006,c+.006,12,e=2.1,ph=.5)] for z,a,c,o in TH.JAMBE_ if z>.63],K.wL,'B',caps=(1,0))
def cuissard(b): pantalon(b,'short',BASSIN,FOURCHE,[(.838,.101,.119,.003),(.785,.097,.112,.001),(.72,.092,.105,.0),(.655,.094,.108,-.001),(.612,.094,.108,-.002),(.590,.093,.107,-.003),(.595,.076,.089,-.003),(.625,.070,.082,-.002)],h=8); cuisse_seule(b); doublure(b); P.ceinture(b,'reflet',.158,.123,-.006)
def peindre_cuissard(c): c.tissu('short','dessous',pli=.10); s=c.M('short'); c.mix(s,T('tissu2'),.95*(np.abs(c.z-.622)<.010)); u=(np.abs(lateral(c))-1.571)*.1; c.line(s&(c.z<.98),u,.0030,T('tissu2'),.9); c.mix(s,T('tissu1',2.0),.3*st(.55,.95,c.nz))
def baskets_coursier(b): jambe(b,'chaussette',[(.300,.052,.062,.009),(.298,.0615,.0735,.009),(.268,.0585,.0705,.008),(.216,.0470,.0565,.003),(.160,.0475,.0565,.002),(.115,.0450,.0530,.0),(.075,.042,.050,.0)]); soulier(b,'basket','sole',k=1.12,L=1.14,top=.124,p=.030,bout=1.12,cou=1.06); lacets(b,'lacet',((.052,.147),(.072,.139),(.092,.129),(.112,.118)),.033); souple(b,0,'sole')
def peindre_baskets_coursier(c): b,al,la=pied(c,'basket'); c.tissu('basket','chaussette',pli=.06); c.mix(b,T('tissu2'),.9*(np.abs(((c.z+al*.7)*26)%1-.5)<.14)*(al<.15)*(c.z>.045)*(np.abs(c.nz)<.8)); c.glow[b]=.25; s=c.M('chaussette'); c.glow[s]=.25; [c.mix(s,T('tissu2'),.9*(np.abs(c.z-z)<.0055)) for z in(.288,.268)]; c.mix(c.M('sole'),'ff9a4a',.6*(np.abs(c.z-.026)<.0045))
def tenue_livreur(b):   # tout le chargement : la coquille et son caisson
    cuissard(b); D=coursier(b,False); N.coquille(b,'coquille',(0,.208,1.230),R=.208); b.loft('fond_',[ring((0,.150,1.230),.110,.110,14,X,Z),ring((0,.204,1.230),.130,.130,14,X,Z)],CH,caps=(0,0)); N.boite(b,(0,.292,1.455),h=(.104,.060,.046),R_=Rx(-14)); bretelles_sac(b,D,'sangle',.0150,.014)
def peindre_livreur(c):
    peindre_cuissard(c); peindre_coursier(c); k=c.M('coquille'); x,z=c.x,c.z-1.230; r=np.hypot(x,z); a=np.arctan2(z,x); c.mix(k,'6a3a1c',.85*st(.10,.03,np.abs(((a*3.5/np.pi+np.log(np.clip(r,.02,1))*2.2+.25*c.n1)%1)-.5)-.10)); c.mix(k,'f0c890',.55*st(.55,.95,c.ny)*st(.35,.7,c.n1)); c.glow[k]=.12; b=c.M('caisse'); N.ecrire(c,b&(c.y>.31),-c.x,c.z-1.448,'EXPRESS',.030,'fbf6ea')

# ================= la liste =================
NAGE=dict(polo=C1,col=C2,bouton=('f7f1e2','plain'),brassard=('ff7a2a','plain'),valve=('f7f1e2','plain'),cordon=C2,sifflet=('c8ccd4','metal'),peau=PEAU); FLUO=('e8f060','plain'); COURSE=dict(veste=C1,empiec=C2,reflet=FLUO,zip=('f7f1e2','plain'),peau=PEAU)
PIECES={
 'tenue-sauveteur':tenue(tenue_sauveteur,peindre_sauveteur,'Maître-nageur et bouée','barbotin',('f2c53a','d8382e'),dict(NAGE,short=C2,lisere=('f7f1e2','cloth'),bouee=('f7f1e2','plain'),rouge=C2,corde=('d8c8a0','plain'),sangle=('f7f1e2','cloth')),jambes=True,uvk=dict(corde=.4,cordon=.5,sangle=.6,sifflet=.9,bouton=.5)),
 'tenue-detective':tenue(imper,peindre_imper,'Imper de détective','ramier',('7d8a52','5a4632'),dict(imper=C1,revers=C1,ceint=C1,chemise=('e8e0cc','cloth'),pant=C2,acier=ACIER,bouton=('3a2e22','plain'),croute=('c8863a','plain'),mie=('f6e6bc','plain'),papier=('cdb48a','cloth'),peau=PEAU),uvk=dict(acier=.6,bouton=.6,croute=1.0,papier=.8)),
 'tenue-livreur':tenue(tenue_livreur,peindre_livreur,'Coursier à coquille','cagouille',('2fa49c','1f3a4a'),dict(COURSE,short=C2,dessous=C2,coquille=('b0703c','plain'),fond_=('8a5a34','plain'),caisse=C1,sangle=('1c2028','cloth')),jambes=True,uvk=dict(zip=.5,sangle=.6,caisse=1.1,reflet=.4)),
 'haut-sauveteur':habit('haut',polo,peindre_polo,'Polo, sifflet et brassards','barbotin',('f2c53a','d8382e'),NAGE,uvk=dict(cordon=.5,sifflet=.9,bouton=.5)),
 'haut-lavalliere':habit('haut',tailleur,peindre_tailleur,'Veste à carreaux et lavallière','cabriole',('c98a2c','7a2f4a'),dict(veste=C1,revers=C1,chemise=('f3e6cc','cloth'),laval=C2,bouton=('6a3a1c','plain'),peau=PEAU)),
 'haut-spencer':habit('haut',spencer,peindre_spencer,'Spencer de maître d’hôtel','thermidor',('7c1f34','221c26'),dict(veste=C1,satin=C2,gilet=('f3eee0','cloth'),chemise=BLANC,bouton=LAITON,laiton=LAITON,carte=('fbf3dc','cloth'),peau=PEAU),uvk=dict(carte=2.0,bouton=.6,laiton=.6)),
 'haut-poncho':habit('haut',poncho,peindre_poncho,'Poncho et pancarte','piquant',('35406e','e8b04a'),dict(poncho=C1,frange=C2,chemise=('d8c4a0','cloth'),bois=('b98a58','wood'),corde=('d8c8a0','plain'),peau=PEAU),uvk=dict(bois=3.0,corde=.4,frange=.6)),
 'haut-coursier':habit('haut',coursier,peindre_coursier,'Veste de coursier','cagouille',('2fa49c','1f3a4a'),COURSE,uvk=dict(zip=.5,reflet=.5)),
 'bas-bain':habit('bas',short_bain,peindre_short_bain,'Short de bain','barbotin',('e8452f','f7f1e2'),dict(short=C1,lisere=C2),regles=dict(jambes=True)),
 'bas-carreaux':habit('bas',pattes_carreaux,peindre_pattes_carreaux,"Pattes d'éléphant à carreaux",'cabriole',('c98a2c','6a3c22'),dict(pant=C1,cuir=CUIR2,laiton=LAITON)),
 'bas-cuissard':habit('bas',cuissard,peindre_cuissard,'Cuissard','cagouille',('22262e','e8f060'),dict(short=C1,dessous=C1,reflet=C2),regles=dict(jambes=True)),
 'chaussures-eperons':habit('chaussures',bottes_eperons,peindre_eperons,'Bottes à éperons','piquant',('8a4a28','e0aa48'),dict(cuir=CUIR1,sangle=('4a2a1a','leather'),acier=ACIER,sole=SEMELLE),uvk=dict(sole=.6,acier=.6,sangle=.6)),
 'chaussures-coursier':habit('chaussures',baskets_coursier,peindre_baskets_coursier,'Baskets de coursier','cagouille',('f4f1ea','2fa49c'),dict(basket=C1,chaussette=C1,lacet=C2,sole=('e8763a','plain')),uvk=dict(sole=.6,chaussette=.8,lacet=.5)),
}
if __name__=='__main__':
    P.PIECES={**TH.HM,**TH.PIECES,**PIECES}
    for n in (sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []) or list(PIECES): P.ranger({n:P.fabriquer(n)})   # a la fin de leur famille : la premiere piece sert par defaut
