"""Createur de personnages, corps « homme » : la garde-robe des morts-vivants de la Villa Sepulcre, memes regles, meme cuisson et memes formats que parts.py.
Blender -b --factory-startup -P parts_manoir_homme.py -- [piece ...]   -> src/assets/parts/homme/

Les accessoires (plumeau, cles, louche, saucisses, champignons, bras de mutant) viennent de manoir.py, que chars/ emploie aussi. Leurs coiffes sont dans parts_tete.py, les plaies du visage dans parts_visage.py.
« lambeaux », « bras-mutant » et « champignons » font du personnage un mort-vivant dans le jeu : la liste est dans src/app/sim/look.ts (GRAVE)."""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import parts as P, parts_homme as H, parts_tenues_homme as TH, manoir as M
from parts_homme import *
from parts_tenues_homme import brique,tenue,robe,bras_long,boutonner,wR,ROBE,CUIR1,CUIR2,FOND,DESSOUS
wT=K.wT; COL={'chest':.7,'neck':.3}; rad=math.radians
def sur(D,x,y,d): return D((x,y,1.60),d,(x*.92,y*.9+.001,1.30))   # pose sur l'epaule, vu du dessus

# ================= outils =================
def pan(b,pid,S,rows,m,n=28,d=.017,e=.024,k=.0,bas=.545):
    """tablier pose sur une jupe de n points (rows : ses rangs) : 2m points devant, sur les memes sommets qu'elle, sinon la jupe repliee le traverse ; e : l envers passe sous la jupe, qui le cache ; bas : ourlet, mordu de k"""
    R=[]; Z_=[1.045]+[r[0] for r in TH.rangs(rows) if bas+.02<r[0]<1.03]+[bas]; T_=[2*math.pi*(j+.5)/n for j in range(-m,m)]
    cle=lambda p:(round(p[0],5),round(p[1],5),round(p[2],5)); sous={}   # chaque point prend les poids de la jupe juste dessous
    for i,z in enumerate(Z_):
        o=[S(z,t%(2*math.pi),d+.004*(i==len(Z_)-1)) for t in T_]; q=[S(z,t%(2*math.pi),d-e) for t in T_]
        if i==len(Z_)-1:
            for j in range(2*m): h=k*((j*3%5)/4-.5); o[j]=o[j]+Z*h; q[j]=q[j]+Z*h
        for a,p_,t in zip(o,q,T_): sous[cle(a)]=sous[cle(p_)]=wR(S(a.z,t%(2*math.pi)))
        R.append(o+q[::-1])
    b.loft(pid,R,lambda v:sous.get(cle(v)) or wR(v))
    # jupe et doublure reculent derriere le tablier, sinon elles le percent quand la cuisse se leve
    a=2*math.pi*(m-1)/n
    for i in {i for f,p in zip(b.f,b.p) if b.pids[p] in('robe','fond','dessous') for i in f}:
        x,y,z=b.v[i]
        if y<0 and abs(math.atan2(x,-y))<a: b.v[i]=(x,y+.024*sst(1.04,.96,z)*sst(bas+.02,bas+.07,z),z)
def bretelles(b,pid,D,l=.019,z=1.07): [ruban(b,pid,lisse([D((.100*x,-.3,1.360),.007),D((.114*x,-.12,1.43),.008),sur(D,.126*x,-.035,.007),sur(D,.126*x,.035,.007),D((.106*x,.10,1.45),.008),D((.078*x,.3,1.40),.008),D((.048*x,.3,1.26),.008),D((.022*x,.3,z),.010)],13),wT,l,.004) for x in(-1,1)]
def noeud_dos(b,pid,c,k=1.0,bouts=.30):
    c=V(c)
    for s in(-1,1):
        b.loft(pid,[[c+V((s*x,.012*math.sin(min(1,x/.09)*2.7)+y_,dz+h_))*k for y_,h_ in((-t,-h),(-t,h),(t,h),(t,-h))] for x,h,t,dz in((.005,.012,.008,0),(.050,.036,.012,.012),(.092,.034,.010,.002),(.100,.022,.004,-.004))],wT)
        b.tube(pid,[c+V((.010*s,.004,-.010)),c+V((.030*s,.034,-bouts*.38)),c+V((.052*s,.058,-bouts*.85)),c+V((.056*s,.062,-bouts))],[(.012,.004),(.024,.004),(.030,.004),(.018,.003)],lambda v:wR(V((v.x,v.y,max(v.z,.80)))),n=6,up=Y,e=3)
    b.ball(pid,c+V((0,.008,0)),.017*k,wT,n=8,m=4)
def en_lambeaux(b,i0,z1,k,axe=None):
    """dents irregulieres sur tout ce qui est sous z1 depuis i0 ; axe(z) : milieu d'une jambe"""
    for i in range(i0,len(b.v)):
        x,y,z=b.v[i]
        if z<z1:
            g=axe(z) if axe else V((0,0,0)); a=math.atan2((abs(x) if axe else x)-g.x,-(y-g.y)); q=.5+.5*math.sin(a*5+1.1*(x>0 if axe else 0))*math.cos(a*3+.7+(2 if axe and x>0 else 0)); b.v[i]=(x,y,z+k*q)
def manche_dechiree(b,pid,cote,rows,k=.034,n=12):
    """manche arrachee : bord en dents, et l'envers de l'etoffe"""
    R=[ring(K.SH+A*t,a,c,n,U,S,2.0,.5) for t,a,c in rows]; R[-1]=[p+A*(k*((j*5%7)/6-.4)) for j,p in enumerate(R[-1])]; axe=lambda p:K.SH+A*(p-K.SH).dot(A)
    R.append([axe(p)+(p-axe(p))*.86 for p in R[-1]]); b.loft(pid,R,K.wA,cote,caps=(1,0))
def cousu(c,m,u,v,L,k=1.0,canal='peau'):
    M.couture(c,m,u,v,L,w=.0020*k,pas=.016*k,l=.011*k,plaie=T('peau',.70,.44,.46) if canal=='peau' else T(canal,.62),fil='2e1a1e')
def trou(c,m,u,v,r,canal='tissu1'):
    """accroc : la peau dessous, un bord effiloche"""
    d=np.hypot(u,v)/r+.45*(c.n2-.5)+.10*np.sin(np.arctan2(v,u)*9); k=m&(d<1.); c.mix(m,T(canal,.45),.8*st(1.22,1.02,d)); c.mix(k,T('peau',.90,.86,.84)); c.glow[k]=.36; c.hd[k]=True; return k
def terre(c,*n,z0=.05,z1=.75,a=.55): M.crasse(c,*[q for q in n if q in c.pids],z0=z0,z1=z1,a=a)
def motif_pyjama(c,pid):
    g=c.M(pid); br=bras_(c); jb=~br&(c.z<.95); u=np.where(br,tour_bras(c)*6/6.2832,np.where(jb,lateral(c)*6/6.2832,c.ang*10/6.2832)); v=np.where(br,c.tarm/.115+.3,c.z/.115); M.nuages(c,g,u,v,'f7f1de',T('tissu2'),1.05)

# ================= Mademoiselle Suaire =================
def gouvernante(b):   # robe noire, tablier amidonne, camee, trousseau de cles et plumeau
    buste_montant(b,'robe',[RENTRE[1],RENTRE[2]]+ROBE[1:5]); J=[(1.056,.164,.131,-.006),(1.00,.182,.148,-.004),(.90,.204,.174,.0),(.74,.224,.196,.003),(.55,.244,.218,.006),(.40,.260,.236,.008)]; s=robe(b,'robe',J,n=28)
    pan(b,'blanc',s,J,5,k=.030); arcs(b,'blanc',[(1.055,.171,.138,-.006,-50,50),(1.19,.177,.139,-.009,-44,44),(1.29,.199,.148,-.004,-40,40),(1.375,.214,.154,.005,-36,36)],0,0,n=11,w=wT,th=.007); b.belt('blanc',1.052,.170,.137,h=.020,y=-.006,n=22,th=.010)
    D=draper(b); bretelles(b,'blanc',D); noeud_dos(b,'blanc',(0,.140,1.056)); bras_long(b,'robe','blanc')
    b.loft('blanc',[ring((0,y,z),a,c,16) for z,a,c,y in((1.556,.080,.082,-.001),(1.560,.0930,.0960,-.001),(1.604,.0790,.0850,-.013),(1.611,.0815,.0880,-.014),(1.607,.0670,.0730,-.014))],{'chest':.5,'neck':.5},caps=(0,0))
    disc(b,'laiton',(0,-.099,1.562),(0,-1,.2),((-.004,.0205),(.004,.0205),(.006,.0160)),COL,m=12); disc(b,'camee',(0,-.1035,1.563),(0,-1,.2),((-.002,.0160),(.004,.0145),(.006,.006)),COL,m=10)
    M.trousseau(b,s(1.030,rad(-40),.020),wR(V((-.12,-.1,.95))),n=(-.65,-1,0),k=1.4); M.plumeau(b,s(1.010,rad(112),.018),(.30,.26,1),wT(V((0,0,1.10))),k=.92)
def peindre_gouvernante(c):
    c.tissu('robe','blanc','fond',pli=.18); c.nue('peau'); k=c.M('blanc'); c.glow[k]=.16; c.line(k&(c.y<0)&(c.z<.90),np.abs(c.x)-.020,.0014,T('tissu2',.72),.6); c.mix(k&(c.z>.62)&(c.z<.640)&(c.y<0),T('tissu2',.80),.8); r=c.M('robe'); c.line(r&bras_(c),c.tarm-.430,.002,T('tissu1',1.8),.6)
    q=c.M('camee'); c.mix(q&(np.hypot(c.x,(c.z-1.565)*.8)<.007),'f0e4d6',.95)

# ================= Pere Compost =================
def chemise_carreaux(b,seul=True):   # manches retroussees ; seule, elle se porte dehors
    i=len(b.v)
    if seul: P.buste_commun(b,'chemise',DEHORS,1.548,wP,fond=False); remonter(b,i,.030)
    else: P.buste_commun(b,'chemise',RENTRE[1:]+EPAULE,1.548)
    col_chemise(b,'chemise',.008); F=devant(b)
    if seul: boutonner(b,'bouton',F,0,(1.04,1.13,1.22,1.31,1.40),.0068)
    b.arm('chemise',[(-.07,.050,.046),(-.035,.090,.085),(.02,.101,.095),(.10,.093,.087),(.17,.086,.080),(.215,.082,.075)],caps=(1,0),n=11); b.arm('chemise',[(.198,.062,.056),(.196,.0880,.0810),(.250,.0880,.0810),(.254,.058,.052)],n=11); avant_bras(b,.24)
def carreaux(c,m,canal='tissu2'):
    u,v=np.where(c.tarm>.03,c.tarm,c.x),np.where(c.tarm>.03,(c.ax+c.z)*.7,c.z)
    for q in(u,v): c.mix(m&(np.abs((q*16)%1-.5)<.17),T(canal),.45); c.mix(m&(np.abs((q*16+.5)%1-.5)<.05),T('tissu1',.35),.6)
def peindre_carreaux(c): c.tissu('chemise',pli=.18); c.nue('peau'); m=c.M('chemise'); carreaux(c,m); c.line(m&(c.y<0)&(c.z>1.0)&~bras_(c),c.x-.016,.0014,T('tissu1',.5),.7)
def jardinier(b):   # tablier de toile, poche pleine, une bretelle remplacee par une ficelle
    TH.bottes_pantalon(b,'pant'); chemise_carreaux(b,False); P.ceinture(b,'pant',.160,.125,-.006); i=len(b.v)
    arcs(b,'tablier',[(.560,.250,.206,-.004,-46,46),(.70,.240,.200,-.004,-50,50),(.84,.226,.190,-.003,-56,56),(.94,.206,.170,-.004,-62,62),(1.03,.184,.152,-.006,-68,68),(1.075,.182,.150,-.008,-66,66)],0,0,n=15,w=wR,th=.008); en_lambeaux(b,i,.58,.045); TH.aisance(b,i)
    arcs(b,'tablier',[(1.070,.183,.151,-.008,-52,52),(1.18,.188,.150,-.009,-46,46),(1.28,.203,.156,-.005,-42,42),(1.365,.217,.162,.004,-38,38)],0,0,n=11,w=wT,th=.008); b.belt('tablier',1.078,.186,.154,h=.019,y=-.008,n=22,th=.008)
    j=len(b.v); arcs(b,'poche',[(.800,.236,.202,-.004,-36,36),(.875,.234,.202,-.004,-38,38),(.935,.226,.198,-.004,-40,40)],0,0,n=9,w=wR,th=.014); TH.aisance(b,j); D=draper(b)
    for x in(1,-1): ruban(b,'tablier' if x>0 else 'bois',lisse([D((.100*x,-.3,1.350),.007),D((.114*x,-.12,1.43),.008),sur(D,.126*x,-.035,.007),sur(D,.126*x,.035,.007),D((.106*x,.10,1.45),.008),D((.078*x,.3,1.40),.008),D((.048*x,.3,1.26),.008),D((.022*x,.3,1.08),.010)],13),wT,.018 if x>0 else .0065,.004); disc(b,'laiton',D((.096*x,-.3,1.342),.008),(.3*x,-1,0),((0,.013),(.006,.013),(.008,.008)),wT,m=8)
    h=wR(V((-.08,-.18,.90))); q=D((-.085,-.3,.940),.006); b.tube('carotte',[q-Z*.05,q+Z*.010,q+Z*.052],[(.008,.008),(.022,.022),(.020,.020)],h,n=8,up=X); [b.tube('tige',[q+Z*.048,q+V((dx*.5,-.006,.086)),q+V((dx,-.014+dy,.120))],[(.005,.005),(.006,.004),(.002,.002)],h,n=4,up=X) for dx,dy in((-.030,0),(.0,-.014),(.028,.004))]
    h=wR(V((.08,-.18,.90))); q=D((.085,-.3,.940),.006); b.tube('acier',[q-Z*.05,q+Z*.012],[(.008,.008)]*2,h,n=6,up=X); b.tube('bois',[q+Z*.010,q+V((.008,-.010,.105))],[(.013,.013),(.015,.015)],h,n=7,up=X); b.ball('bois',q+V((.008,-.010,.108)),.016,h,n=7,m=4)
def peindre_jardinier(c):
    c.tissu('chemise','tablier','poche','pant',pli=.20); c.nue('peau'); m=c.M('chemise'); u,v=np.where(c.tarm>.03,c.tarm,c.x),np.where(c.tarm>.03,(c.ax+c.z)*.7,c.z)
    for q in(u,v): c.mix(m&(np.abs((q*16)%1-.5)<.17),'d8c08a',.42); c.mix(m&(np.abs((q*16+.5)%1-.5)<.05),'2c2a24',.6)
    t=c.M('tablier'); f=t&(c.y<0); cousu(c,f,c.x,c.z,[(.10,1.28),(.075,1.20),(.090,1.12)],1.1,'tissu1'); c.mix(f&(np.hypot(c.x+.09,c.z-.72)<.036*(.6+.8*c.n2)),T('tissu1',.45),.8); p=c.M('poche'); c.line(p,c.z-.918,.0016,T('tissu1',1.9),.8); c.line(p,c.x,.0016,T('tissu1',.45),.8); terre(c,'tablier','poche','pant',z0=.15,z1=.95,a=.60); g=c.M('carotte'); c.mix(g,'b8551a',.7*(np.abs((c.z*70+c.n2)%1-.5)<.10))
def bottes_caoutchouc(b):
    b.shoe('cuir','sole',top=.160,k=1.00,heel=.038,toe=.262,tw=1.10,ankle=.052); talon_court(b,0); jambe(b,'cuir',[(.238,.040,.048,.003),(.234,.0540,.0635,.003),(.190,.0540,.0660,.003),(.155,.0535,.0730,.006),(.120,.0520,.0760,.004)]); jambe(b,'bord',[(.222,.044,.054,.003),(.220,.0580,.0685,.003),(.242,.0580,.0685,.003),(.244,.044,.053,.003)]); souple(b,0,'sole')
def peindre_caoutchouc(c): b,al,la=pied(c,'cuir'); c.mix(b,T('tissu1',1.7),.42*st(.55,.95,c.nz)); c.line(b&(c.z<.115),al-.160+la*la*5,.0018,T('tissu1',.5),.8); c.mix(b,'4a3c2c',.65*st(.10,.03,c.z+.05*(c.n2-.5))); s=c.M('sole'); c.mix(s,'0a0a0c',.7*(np.abs(((al*55)%1)-.5)<.22)*(c.z<.022))

# ================= Monsieur Canape =================
SMOKING=[(.955,.197,.167,-.003,9),(1.000,.190,.161,-.005,6),(1.06,.186,.156,-.008,5),(1.15,.186,.152,-.010,8),(1.25,.201,.157,-.008,15),(1.35,.221,.163,.0,23),(1.43,.226,.159,.010,31),(1.50,.199,.131,.018,38),(1.548,.124,.105,.013,50)]
def cocktail(b):   # veste blanche tachee de vin, noeud defait, olive piquee a la boutonniere
    P.buste_commun(b,'chemise',RENTRE+TORSE+[(1.525,.120,.098,.012),(1.548,.088,.084,.004)],1.548); col_chemise(b,'chemise',.004); b.belt('ceinture',1.080,.153,.120,h=.034,y=-.008,n=20,th=.008); b.shell('veste',SMOKING,w=wP,n=25); D=draper(b); F=devant(b)
    for x in(-1,1): revers(b,'revers',SMOKING,[(1.075,.010),(1.17,.042),(1.28,.066),(1.38,.074),(1.45,.066),(1.500,.050),(1.535,.032)],K.wT,x,.006)
    boutonner(b,'bouton',F,0,(1.36,1.27,1.18),.0072); M.noeud_pap(b,(.004,-.128,1.545),k=1.12,defait=.8,w=COL)
    p=D((-.128,-.25,1.345),.006); n=V((-.42,-1,.05)).normalized(); b.plate('noeud',[p+n*.004+V((x,0,z)) for x,z in((-.024,-.012),(.022,-.012),(.026,.022),(.008,.006),(-.006,.028),(-.018,.008),(-.030,.018))],.006,n,CH); M.olive(b,D((.128,-.25,1.370),.016),(.55,-.25,.85),k=1.1)
    b.arm('veste',[(-.08,.052,.048),(-.045,.094,.088),(.02,.104,.099),(.10,.092,.086),(.20,.081,.075),(.275,.077,.071),(.36,.073,.065),(.468,.066,.057),(.466,.050,.042)],caps=(1,0),n=12); b.arm('chemise',[(.448,.044,.037),(.450,.0555,.0475),(.490,.0530,.0450),(.492,.041,.034)]); avant_bras(b,.44)
def peindre_cocktail(c):
    c.tissu('veste','revers','chemise','noeud','ceinture',pli=.16); c.nue('peau'); k=c.M('veste','revers'); f=k&(c.y<0)&~bras_(c); c.mix(c.M('revers'),T('tissu1',.86),.6); c.mix(f&(np.hypot(c.x+.12,(c.z-1.16)*.9)<.036*(.55+.9*c.n2)),'9c2f44',.75); c.mix(f&(np.hypot(c.x+.105,(c.z-1.075)*.45)<.011),'9c2f44',.7); h=c.M('chemise')&~bras_(c)&(c.y<0); c.line(h,np.abs(c.x)-.030,.0014,'c4c0b6',.7); c.line(h,np.abs(c.x)-.018,.0010,'c4c0b6',.5); o=c.M('olive'); c.mix(o,'c8d870',.5*st(.4,.9,c.nz))
def vernis(b): socquette(b,'chaussette',.236); soulier(b,'cuir','sole',k=1.06,L=1.16,top=.106,p=.012,talon=.016); lacets(b,'cuir',((.054,.117),(.072,.111)),.022,.0035)
def peindre_vernis(c): b,al,la=pied(c,'cuir'); c.mix(b,T('tissu1',3.4),.55*st(.70,.97,c.nz)*(al>.10)); c.mix(b,'f4f4fa',.55*st(.0055,.0030,np.hypot(al-.178,(la+.012)*1.6))); c.line(b&(c.z<.115),al-.150,.0016,T('tissu1',.4),.8); c.tissu('chaussette'); s=c.M('chaussette'); c.glow[s]=.2; c.mix(s,T('tissu2',.7),.45*(np.abs(((np.arctan2(c.ax-K.ank,-c.y)*7)%1)-.5)<.16))

# ================= Berthe Rogaton =================
def cuisiniere(b):   # robe a pois, tablier tache, collier de saucisses, louche et cuillere
    P.buste_commun(b,'robe',[RENTRE[1],RENTRE[2]]+EPAULE,1.548); J=[(1.056,.164,.131,-.006),(1.00,.190,.156,-.004),(.90,.216,.186,.0),(.74,.236,.208,.003),(.600,.250,.222,.005),(.500,.258,.230,.006)]; s=robe(b,'robe',J,n=28)
    pan(b,'tablier',s,J,6,k=.026,bas=.590); arcs(b,'tablier',[(1.055,.171,.138,-.006,-56,56),(1.19,.182,.142,-.009,-48,48),(1.29,.202,.150,-.004,-42,42),(1.385,.217,.156,.005,-38,38)],0,0,n=11,w=wT,th=.007); b.belt('tablier',1.052,.170,.137,h=.020,y=-.006,n=22,th=.010)
    D=draper(b); bretelles(b,'tablier',D); noeud_dos(b,'tablier',(0,.140,1.056),1.,.20)
    b.arm('robe',[(-.08,.056,.052),(-.045,.108,.101),(.02,.122,.115),(.09,.114,.106),(.14,.098,.090),(.138,.074,.066)],caps=(1,0),n=12); b.arm('col',[(.124,.080,.072),(.126,.1010,.0930),(.156,.1010,.0930),(.158,.074,.066)],n=12); avant_bras(b,.10); b.arm('peau',[(.10,.076,.070),(.16,.073,.067),(.22,.060,.056),(.26,.054,.050)],n=10)
    b.loft('col',[[V((0,.006,1.556))+V((math.sin(t)*r*(1.04 if j%2 else .98),-math.cos(t)*r*.94*(1.04 if j%2 else .98),h)) for j,t in enumerate(2*math.pi*i/20 for i in range(20))] for r,h in((.082,.010),(.098,.014),(.140,-.022),(.138,-.030),(.096,.002))],CH,caps=(0,0))
    M.louche(b,s(1.000,rad(-58),.020),(-.10,.02,1),wT(V((0,0,1.07))),k=.9); q=s(1.000,rad(52),.020); b.tube('bois',[q-Z*.05,q+V((.010,-.010,.09)),q+V((.014,-.014,.135))],[(.008,.008),(.008,.008),(.007,.007)],wT(V((0,0,1.05))),n=6,up=Y); b.ball('bois',q+V((.017,-.016,.160)),.023,wT(V((0,0,1.05))),n=8,m=4,sq=(1,.4,1.4))
    L=[]
    for i in range(10): t=rad(-128+256*i/9); u=math.cos(t); z=1.496-.150*max(0,u)**1.3+.020*(u<0)*-u; L.append(D((.24*math.sin(t),-.30*u+.02,z),.024,(0,0,z)))
    M.saucisses(b,L,{'chest':.9,'neck':.1})
def peindre_cuisiniere(c):
    c.tissu('robe','tablier','col','fond',pli=.18); c.nue('peau'); r=c.M('robe'); c.mix(r&(np.hypot((c.x*22+.5*(np.floor(c.z*22)%2))%1-.5,(c.z*22)%1-.5)<.17),T('tissu2'),.85); t=c.M('tablier')&(c.y<0)
    for x0,z0,k,h in((.11,.86,.048,'8c3a30'),(-.09,.78,.036,'7a5a28'),(.03,.93,.028,'a8842c'),(-.13,.92,.028,'5c7a34'),(.05,1.24,.032,'8c3a30'),(-.06,1.18,.022,'7a5a28')): c.mix(t&(np.hypot(c.x-x0,(c.z-z0)*1.15)<k*(.55+.9*c.n2)),h,.72)
    cousu(c,t,c.x,c.z,[(-.115,1.32),(-.085,1.27),(-.09,1.20)],1.1,'tissu2'); g=c.M('saucisse'); c.mix(g,'e08a70',.6*st(.35,.95,c.nz))

# ================= Professeur Demesure =================
LABO=[*TH.rangs([(.440,.282,.256,.010,24),(.62,.260,.228,.004,22),(.82,.236,.202,.003,18),(.95,.210,.176,.000,12),(1.045,.188,.155,-.006,6),(1.14,.188,.152,-.009,6),(1.25,.201,.156,-.007,12),(1.35,.219,.161,-.001,20),(1.43,.224,.158,.009,28),(1.495,.199,.131,.017,36),(1.546,.124,.107,.013,48)],(.60,.52))]
def labo(b):   # blouse longue, eprouvettes qui luisent, stylo qui fuit
    TH.bottes_pantalon(b,'pant'); P.buste_commun(b,'chemise',RENTRE+TORSE+[(1.525,.120,.098,.012),(1.548,.088,.084,.004)],1.548); col_chemise(b,'chemise',.004); P.ceinture(b,'cuir',.158,.123,-.006); M.noeud_pap(b,(.0,-.128,1.545),k=.95,defait=.4,w=COL)
    i=len(b.v); b.shell('blouse',LABO,w=wR,n=27); TH.aisance(b,i); D=draper(b); F=devant(b)
    for x in(-1,1): revers(b,'revers',LABO,[(1.150,.010),(1.22,.045),(1.31,.070),(1.39,.082),(1.412,.050),(1.440,.060),(1.490,.050),(1.530,.030)],K.wT,x,.006); plaque(b,'revers',F,.150*x,.920,(.046,.005,.012),wR,.003)
    boutonner(b,'bouton',F,.052,(1.09,.97,.85),.0095,wR); p,n,u=plaque(b,'revers',F,.130,1.300,(.040,.006,.042),wT,.003)
    for o,h_,q in((-.022,.040,'stylo'),(.0,.046,'cuivre')): b.tube(q,[p+u*o+n*.004+Z*.01,p+u*o+n*.004+Z*(.03+h_)],[(.0048,.0048)]*2,wT,n=6,up=X)
    h=wR(V((-.13,-.12,.95)))
    for x,y in((-.165,-.160),(-.125,-.190),(-.085,-.205)): q=D((x,y,1.00),.014); b.tube('verre',[q-Z*.005,q+Z*.058],[(.0125,.0125)]*2,h,n=8,up=X); b.tube('potion',[q-Z*.062,q-Z*.052,q-Z*.006],[(.004,.004),(.0125,.0125),(.0125,.0125)],h,n=8,up=X); b.tube('cuivre',[q-Z*.030,q-Z*.016],[(.0142,.0142)]*2,h,n=8,up=X)
    b.arm('blouse',[(-.08,.054,.050),(-.045,.096,.090),(.02,.106,.101),(.10,.096,.090),(.20,.085,.079),(.30,.080,.073),(.40,.078,.069),(.462,.079,.070),(.460,.062,.054)],caps=(1,0),n=12); b.arm('chemise',[(.446,.044,.037),(.448,.0570,.0490),(.490,.0540,.0460),(.492,.041,.034)]); avant_bras(b,.44)
def taches_labo(c,k):
    for x0,z0,r,h in((-.12,1.12,.034,'7ac84a'),(-.09,.99,.020,'7ac84a'),(.13,.80,.042,'6a4a7a'),(-.15,.66,.028,'c8862c')): c.mix(k&(c.y<0)&~bras_(c)&(np.hypot(c.x-x0,(c.z-z0)*.9)<r*(.55+.9*c.n2)),h,.7)
def peindre_labo(c):
    c.tissu('blouse','revers','chemise','noeud','pant',pli=.16); c.nue('peau'); k=c.M('blouse'); taches_labo(c,c.M('blouse','revers')); c.mix(c.M('revers'),T('tissu1',.88),.6); c.line(k&(c.y>0)&(c.z<1.42)&~bras_(c),c.x,.0020,T('tissu1',.62),.8); c.line(k&(c.y>0)&~bras_(c),c.z-1.075,.0040,T('tissu1',.72),.8); c.mix(k&(c.y<0)&(np.hypot(c.x-.108,(c.z-1.272)*.6)<.011),'3a4a9c',.8); h=c.M('chemise'); 

# ================= Girolle =================
def pyjama(b,mou=True):   # veste de pyjama d'enfant trop petite : lunes et nuages, col rond, boutons depareilles
    i=len(b.v); P.buste_commun(b,'pyjama',DEHORS,1.548,wP,fond=False); remonter(b,i,.028); b.loft('bord',[[V((0,.004,1.552))+V((math.sin(t)*r,-math.cos(t)*r*.96,h-(.012*k_ if abs(math.sin(t/2))>.12 else -.004*k_))) for t in(2*math.pi*i/24 for i in range(24))] for r,h,k_ in((.080,.018,0),(.094,.020,0),(.142,-.016,1),(.140,-.026,1),(.094,.006,0))],CH,caps=(0,0)); F=devant(b)
    boutonner(b,'bouton',F,0,(1.44,1.33,1.22,1.11),.0175)
    if mou: bras_nus(b); b.arm('pyjama',[(-.08,.056,.052),(-.045,.100,.094),(.02,.112,.106),(.10,.110,.103),(.185,.110,.102),(.187,.096,.088)],caps=(1,0),n=13); b.arm('bord',[(.166,.088,.080),(.168,.1145,.1065),(.196,.1150,.1070),(.198,.088,.080)],n=13)
def boutons_depareilles(c): q=c.M('bouton'); [c.mix(q&(np.abs(c.z-z)<.04),k,1.) for z,k in((1.44,'d8574a'),(1.33,'4a86b8'),(1.22,'e9b43c'),(1.11,'8a5fa0'))]
def peindre_pyjama(c): c.tissu('pyjama','bord',pli=.16); c.nue('peau'); motif_pyjama(c,'pyjama'); g=c.M('pyjama'); c.line(g&(c.y<0)&~bras_(c),c.x-.018,.0016,T('tissu1',.5),.7); boutons_depareilles(c)
def pyjama_bas(b): bas(b,'pyjama',[(.838,.110,.128,.003),(.785,.111,.125,.002),(.72,.108,.120,.0),(.62,.100,.113,-.002),(.565,.096,.109,-.004),(.52,.093,.106,-.005),(.47,.090,.103,.0),(.38,.088,.104,.005),(.27,.086,.101,.005),(.17,.084,.099,.004),(.118,.083,.098,.004),(.122,.068,.082,.004)]); P.ceinture(b,'bord',.160,.125,-.006); [b.tube('cordon',[(.008*x,-.140,1.026),(.024*x,-.150,.985),(.030*x,-.146,.930)],[(.0050,.0050)]*3,wP,n=5,up=X) for x in(-1,1)]
def peindre_pyjama_bas(c): c.tissu('pyjama','bord',pli=.18); motif_pyjama(c,'pyjama'); g=c.M('pyjama'); c.line(g&(c.y<0)&(c.z>.90),c.x-.008,.0014,T('tissu1',.5),.6)

# ================= mort-vivant : lambeaux, bras de mutant, dos de champignons =================
def lambeaux(b):   # chemise en loques : une manche arrachee a l'epaule, l'autre au coude
    i=len(b.v); P.buste_commun(b,'chemise',DEHORS,1.548,wP,fond=False); en_lambeaux(b,i,.985,.055); col_chemise(b,'chemise',.016); F=devant(b); boutonner(b,'bouton',F,0,(1.40,1.22,1.13),.0066); bras_nus(b)
    manche_dechiree(b,'chemise','L',[(-.07,.052,.047),(-.035,.092,.087),(.02,.102,.096),(.060,.103,.097),(.090,.105,.099)],.045); manche_dechiree(b,'chemise','R',[(-.07,.052,.047),(-.035,.092,.087),(.02,.102,.096),(.10,.094,.088),(.20,.084,.077),(.300,.086,.078)],.045)
    b.arm('bande',[(.330,.054,.047),(.331,.0720,.0620),(.352,.0710,.0610),(.353,.0690,.0590),(.374,.0670,.0580),(.375,.0690,.0600),(.396,.0650,.0560),(.397,.050,.043)],side='L',n=10)
def peindre_lambeaux(c):
    c.tissu('chemise','bande',pli=.20); c.nue('peau'); s=c.M('chemise'); f=s&~bras_(c); br=c.M('peau')&bras_(c)
    a=trou(c,f&(c.y<0),c.x-.085,(c.z-1.235)*1.35,.046); trou(c,f&(c.y<0),c.x+.105,(c.z-1.09)*1.2,.030); trou(c,f&(c.y>0),c.x+.05,(c.z-1.33)*1.5,.052); trou(c,f&(c.y>0),c.x-.09,(c.z-1.14)*1.2,.030)
    cousu(c,a,c.x,c.z,[(.050,1.222),(.080,1.240),(.122,1.234)],.9); cousu(c,f&(c.y>0),c.x,c.z,[(.02,1.45),(.055,1.36),(.050,1.24)],1.2,'tissu1')
    cousu(c,br&(c.x>0),c.tarm,c.y,[(.17,-.045),(.23,-.030),(.29,-.050)],.9); cousu(c,br&(c.x<0),c.tarm,c.y,[(.36,-.045),(.42,-.030),(.47,-.036)],.8); c.mix(c.M('peau'),T('peau',.68,.78,.58),.40*st(.54,.74,noise(c.pos,28,5))); terre(c,'chemise',z0=.90,z1=1.35,a=.40); c.mix(s&bras_(c),T('tissu1',.6),.5*st(.27,.33,c.tarm)); q=c.M('bande'); c.mix(q,T('tissu2',.7),.5*(np.abs(((c.tarm*52+c.z*14)%1)-.5)<.10))
def lambeaux_bas(b):   # un genou d'un cote, le mollet de l'autre
    i=len(b.v); bas(b,'pant',[(.838,.106,.124,.003),(.785,.104,.119,.002),(.72,.099,.112,.0),(.62,.091,.104,-.002),(.565,.088,.101,-.004),(.52,.086,.099,-.005),(.47,.085,.098,.0),(.40,.086,.101,.005),(.345,.088,.104,.006),(.350,.074,.089,.006),(.42,.069,.082,.004)])
    for j in range(i,len(b.v)):   # la jambe gauche s'arrete plus haut
        x,y,z=b.v[j]
        if x>0 and z<.56: b.v[j]=(x,y,z+(.56-z)*.42)
    en_lambeaux(b,i,.372,.060,K.legc); L=[j for j in range(i,len(b.v)) if b.v[j][0]>0 and b.v[j][2]<.487]
    for j in L: x,y,z=b.v[j]; g=K.legc(z); a=math.atan2(x-g.x,-(y-g.y)); b.v[j]=(x,y,z+.050*(.5+.5*math.sin(a*5+.6)*math.cos(a*3)))
    P.ceinture(b,'corde',.160,.125,-.006); [b.tube('corde',[(.006*x,-.140,1.026),(.030*x,-.152,.995),(.040*x,-.150,.930)],[(.0070,.0070),(.0070,.0070),(.0085,.0085)],wP,n=5,up=X) for x in(-1,1)]
def peindre_lambeaux_bas(c):
    c.tissu('pant','corde',pli=.24); p=c.M('pant'); u=lateral(c); terre(c,'pant',z0=.25,z1=.95,a=.55); cousu(c,p&(c.x<0)&(c.y<0),u*.095,c.z,[(-.035,.76),(.0,.70),(-.012,.62)],1.3,'tissu1'); cousu(c,p&(c.x>0)&(c.y<0),u*.095,c.z,[(.035,.88),(.02,.80)],1.2,'tissu1')
    k=np.maximum(np.abs(u*.105)-.046,np.abs(c.z-.545)-.050)+.004*(c.n2-.5); g=p&(c.x<0); c.mix(g,T('tissu2'),st(.0012,-.0012,k)); c.mix(g,'e0d0a0',.85*st(.0018,.0009,np.abs(k+.007))*((((u*.105+c.z)*85)%1)<.6)); q=c.M('corde'); c.mix(q,T('tissu2',.6),.6*(np.abs(((c.z*60+c.ang*9)%1)-.5)<.16))
def bras_mutant(b):   # blouse eclatee sur un bras enorme
    P.buste_commun(b,'chemise',RENTRE+TORSE+[(1.525,.120,.098,.012),(1.548,.088,.084,.004)],1.548); col_chemise(b,'chemise',.012); J=[(max(z,.957),*r) for z,*r in LABO if z>.94]; i=len(b.v); b.shell('blouse',J,w=wP,n=25,dz=lambda k,j,n:.045*((j*5%7)/6) if k==0 else 0); D=draper(b); F=devant(b)
    for x in(-1,1): revers(b,'revers',J,[(1.150,.010),(1.22,.045),(1.31,.070),(1.39,.082),(1.412,.050),(1.440,.060),(1.490,.050),(1.530,.030)],K.wT,x,.006)
    boutonner(b,'bouton',F,0,(1.36,1.24,1.14),.0066)
    b.arm('blouse',[(-.08,.054,.050),(-.045,.096,.090),(.02,.106,.101),(.10,.096,.090),(.20,.085,.079),(.30,.080,.073),(.40,.078,.069),(.462,.079,.070),(.460,.062,.054)],side='R',caps=(1,0),n=12); b.arm('chemise',[(.446,.044,.037),(.448,.0570,.0490),(.490,.0540,.0460),(.492,.041,.034)],side='R'); avant_bras(b,.44)
    M.bras_geant(b,'mutant','ongle','L',k=.92,main=1.42); n=14; R=[ring(K.SH+A*t,a,c,n,U,S,2.0,.5) for t,a,c in((-.09,.058,.054),(-.055,.116,.109),(-.01,.140,.132),(.05,.153,.145),(.085,.157,.148))]; R[-1]=[p+A*(.055*((j*5%7)/6-.45)) for j,p in enumerate(R[-1])]; axe=lambda p:K.SH+A*(p-K.SH).dot(A); R.append([axe(p)+(p-axe(p))*.93 for p in R[-1]]); b.loft('blouse',R,K.wA,'L',caps=(1,0))
def peindre_bras_mutant(c):
    c.tissu('blouse','revers','chemise',pli=.16); c.nue('peau'); k=c.M('blouse'); taches_labo(c,k); c.mix(c.M('revers'),T('tissu1',.88),.6); g=c.M('mutant'); q=np.arctan2((c.ax-K.SH.x)*s2+(c.z-1.445)*s2,.012-c.y); c.glow[g]=.40; c.hd[g]=True
    c.mix(g,T('peau',.50,.72,.36),.55*st(.52,.74,noise(c.pos,16,9))); c.mix(g,T('peau',1.05,1.25,.80),.40*st(.52,.74,noise(c.pos,30,4))); M.veines(c,g,c.tarm*1.0,q*.10,'5a4680',.60); cousu(c,g,c.tarm,q*.13,[(.14,-.02),(.24,.05),(.34,.03),(.42,.09)],1.3); cousu(c,k&(c.y>0),c.x,c.z,[(.08,1.40),(.0,1.30),(-.05,1.10)],1.3,'tissu1')
def dos_champignons(b):   # le pyjama a nuages, et son jardin
    pyjama(b); D=draper(b)
    def pousse(p,c0,r,h,pal='chapeau',w=CH,tilt=.35,n=10): c0=V(c0); p=D(p,-.012,c0); d=(p-c0).normalized(); M.champignon(b,p,(d+Z*tilt).normalized(),r,h,pal,'lame','pied',w,n)
    for x,z,r,h,q in((.030,1.44,.084,.122,'chapeau'),(-.108,1.39,.062,.092,'chapeau'),(.130,1.35,.054,.078,'chapeau'),(-.030,1.31,.054,.074,'bleu'),(.080,1.24,.040,.058,'chapeau'),(-.115,1.26,.036,.054,'bleu'),(.010,1.18,.032,.046,'chapeau')): pousse((x*1.1,.5,z),(x*1.0,0,z-.02),r,h,q)
    for s,L in((1,((.190,.02,1.62,.050,.074,'chapeau'),(.238,.05,1.58,.032,.048,'bleu'))),(-1,((-.200,.03,1.62,.040,.060,'chapeau'),))): [pousse((x,y,z),(.15*s,.02,1.42),r,h,q,{'clavicle.L' if s>0 else 'clavicle.R':.6,'chest':.4},.2) for x,y,z,r,h,q in L]
    fa={'forearm.L':1}; M.champignon(b,b.at(.33,.02,-.050),-S+U*.3,.030,.046,'bleu','lame','pied',fa,8); M.champignon(b,b.at(.385,.03,-.036),-S+U*.7,.020,.034,'chapeau','lame','pied',fa,7)
def peindre_champignons(c):
    peindre_pyjama(c); g=c.M('pyjama'); c.mix(g&(c.y>0),T('tissu1',.50,.62,.34),.65*st(.42,.62,noise(c.pos,20,11))*st(1.05,1.20,c.z)); terre(c,'pyjama',z0=.90,z1=1.30,a=.35); c.mix(c.M('peau'),T('peau',.68,.78,.58),.40*st(.54,.74,noise(c.pos,28,5))); q=c.M('chapeau'); c.mix(q,'b85a14',.6*st(.75,.1,c.nz)); c.mix(q,'ffd07a',.55*st(.55,.95,c.nz)); c.glow[q]=.38; q=c.M('bleu'); c.mix(q,'eafff2',.95*st(.66,.74,noise(c.pos,95,6))); c.mix(q,'1f9aa8',.55*st(.5,.0,c.nz)); c.glow[c.M('pied')]=.30

# ================= la liste =================
BOUTON=('f2efe2','plain'); JARDIN=dict(chapeau=('ec8f2a','plain'),lame=('f6dca0','glow'),pied=('f0e4c4','plain'),bleu=('4fd8d0','glow')); PYJ=dict(pyjama=C1,bord=(T('tissu2',.86),'cloth'),bouton=BOUTON,peau=PEAU)
BLOUSE=dict(blouse=C1,revers=C1,chemise=C2,bouton=('b8b4a4','plain'),peau=PEAU); BOIS=('8a5a34','wood')
PIECES={
 'tenue-gouvernante':tenue(gouvernante,peindre_gouvernante,'Robe de service','suaire',('2b2a35','e9e6da'),dict(robe=C1,blanc=C2,fond=FOND,dessous=DESSOUS,laiton=LAITON,camee=('9c4a56','plain'),manche=('5a3a24','wood'),plume=('6a5f86','fur'),lien=('1b191d','leather'),peau=PEAU),jambes=True,uvk=dict(camee=1.4,laiton=.7,manche=.6,plume=.7)),
 'tenue-jardinier':tenue(jardinier,peindre_jardinier,'Tablier de jardinier','compost',('3f6b43','5c4a38'),dict(tablier=C1,poche=(T('tissu1',.84),'cloth'),pant=C2,chemise=('8c4632','cloth'),carotte=('ec7f28','plain'),tige=('5c8a3a','plain'),acier=ACIER,bois=('7a5230','wood'),laiton=LAITON,peau=PEAU),uvk=dict(carotte=1.2,tige=.5,laiton=.6,acier=.7,bois=.6)),
 'tenue-cuisiniere':tenue(cuisiniere,peindre_cuisiniere,'Robe à pois et saucisses','rogaton',('6f8fa0','ece4cc'),dict(robe=C1,tablier=C2,col=C2,fond=FOND,dessous=DESSOUS,acier=('b2b8bc','metal'),saucisse=('b85a48','leather'),bois=BOIS,peau=PEAU),jambes=True,uvk=dict(saucisse=1.1,bois=.7)),
 'tenue-labo':tenue(labo,peindre_labo,'Blouse de laboratoire','demesure',('eceae0','8aa6b4'),dict(blouse=C1,revers=C1,chemise=C2,noeud=('5a3a6a','cloth'),pant=('4a4438','cloth'),cuir=('2c2018','leather'),bouton=('b8b4a4','plain'),stylo=('b83228','plain'),cuivre=('8a5a2c','metal'),verre=('cfe4dc','plain'),potion=('6ee85a','glow'),peau=PEAU),uvk=dict(stylo=.5,potion=.6,verre=.5,cuivre=.6)),
 'haut-carreaux':habit('haut',chemise_carreaux,peindre_carreaux,'Chemise à carreaux','compost',('8c4632','d8c08a'),dict(chemise=C1,bouton=BOUTON,peau=PEAU)),
 'haut-cocktail':habit('haut',cocktail,peindre_cocktail,'Veste de cocktail','canape',('e8dfc8','9c2236'),dict(veste=C1,revers=C1,ceinture=C2,noeud=C2,chemise=BLANC,bouton=('141317','plain'),olive=('8fa838','plain'),piment=('d8382c','plain'),pique=('d8b070','wood'),peau=PEAU),uvk=dict(olive=1.4,piment=.6,pique=.4)),
 'haut-pyjama':habit('haut',pyjama,peindre_pyjama,'Pyjama à nuages','girolle',('a4d3c0','f3dd9a'),PYJ,uvk=dict(bouton=.9)),
 'haut-lambeaux':habit('haut',lambeaux,peindre_lambeaux,'Chemise en lambeaux','canape',('b9b29a','c8bca4'),dict(chemise=C1,bande=C2,bouton=BOUTON,peau=PEAU)),
 'haut-bras-mutant':habit('haut',bras_mutant,peindre_bras_mutant,'Bras de mutant','demesure',('eceae0','8aa6b4'),dict(BLOUSE,mutant=(T('peau',.80,.96,.66),'skin'),ongle=('d8cc98','plain')),uvk=dict(ongle=.6,mutant=.9)),
 'haut-champignons':habit('haut',dos_champignons,peindre_champignons,'Dos de champignons','girolle',('a4d3c0','f3dd9a'),dict(PYJ,**JARDIN),uvk=dict(bouton=.9,lame=.4,pied=.5,chapeau=.9)),
 'bas-pyjama':habit('bas',pyjama_bas,peindre_pyjama_bas,'Pantalon de pyjama','girolle',('a4d3c0','f3dd9a'),dict(pyjama=C1,bord=(T('tissu2',.86),'cloth'),cordon=BOUTON)),
 'bas-lambeaux':habit('bas',lambeaux_bas,peindre_lambeaux_bas,'Pantalon en lambeaux','compost',('5c5648','8a7a5a'),dict(pant=C1,corde=C2),regles=dict(jambes=True)),
 'chaussures-caoutchouc':habit('chaussures',bottes_caoutchouc,peindre_caoutchouc,'Bottes de caoutchouc','compost',('6f7d3a','d8cf9a'),dict(cuir=CUIR1,bord=(t2,'plain'),sole=SEMELLE),uvk=dict(sole=.6)),
 'chaussures-vernies':habit('chaussures',vernis,peindre_vernis,'Souliers vernis','canape',('1a1920','8a2436'),dict(cuir=CUIR1,chaussette=C2,sole=SEMELLE),uvk=dict(sole=.6,chaussette=.7)),
}
if __name__=='__main__':
    P.PIECES={**TH.HM,**TH.PIECES,**PIECES}
    for n in (sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []) or list(PIECES): P.ranger({n:P.fabriquer(n)})   # a la fin de leur famille : la premiere piece sert par defaut
