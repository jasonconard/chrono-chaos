"""Planches de la Planete K, peintes ici. python3 atlas.py ecrit :
atlas.png (1024 x 1024) : en haut 80 matieres de 64 x 64 (2 m x 2 m, 32 texels par metre) ; en dessous, affiches, panneaux et ecrans, ranges tout seuls.
sand.png (4 m x 4 m) et rock.png (4 m de large, 8 m de haut) : le jeu les repete sur tout le relief ; les strates suivent donc la hauteur, d'un bout a l'autre de la carte.
planet.py lit CELLS et SIGNS ; HIGH sert a town/part.py et castle/skin.py."""
import os,random,math
HERE=os.path.dirname(os.path.abspath(__file__)); HIGH=1024
CELLS='''hull hull2 scale rib bone membrane flesh plasma eye cable scorch comb vault lip horn pearl
concrete concrete2 inner floorc roofc olive olive2 rust steel sandbag wood ammo canvas blanket white black
rubber hazard lamp lens paper tin grate screen red cream orange brass tongue tongue2 stem trunk
cap under crystal crystal2 moss soot ember glass fur skin violet teal khaki dirt net rope
cloth1 cloth2 cloth3 flag cards beans blue green dark bulbr bulbg membrane2 seat pillow iron plate'''.split()
def cell(n): i=CELLS.index(n); return (i%16*64,i//16*64)
# nom : (largeur, hauteur) en points
WANT=dict(number=(176,56),tourism=(112,150),tourism2=(112,150),days=(128,72),menu=(128,120),neighbour=(150,72),turret=(150,56),guard=(128,104),lost=(80,96),rent=(120,72),exit=(112,28),ravine=(112,28),here=(150,110),feed=(128,56),helmet=(112,72),
    ration=(80,36),fragile=(80,36),tally=(96,48),arch=(150,56),sandsale=(150,56),brake=(128,36),glyph1=(128,40),glyph2=(64,64),glyph3=(96,96),radar=(64,64),scope=(96,48),dials=(96,32),alienmap=(128,96),porthole=(64,64),photo=(48,40),letter=(48,56),bootsign=(96,40),mine=(112,56),roofsign=(150,40),shower=(112,40),bunk=(96,28),
    distrib=(96,96),concours=(150,40),trou=(120,72),eau=(112,40),velo=(128,40),strategie=(150,40),roger=(96,112),premier=(40,36))
SIGNS={}
def _pack():
    x,y,row=0,324,0
    for n,(w,h) in sorted(WANT.items(),key=lambda e:(-e[1][1],-e[1][0],e[0])):
        if x+w>1024: x,y,row=0,y+row+2,0
        SIGNS[n]=(x,y,w,h); x+=w+2; row=max(row,h)
    assert y+row<=HIGH,y+row
_pack()
if __name__=='__main__':
    from PIL import Image,ImageDraw,ImageFont
    random.seed(12); im=Image.new('RGB',(1024,HIGH),'#2a2630'); px=im.load(); R=random.random; pi=math.pi
    def h(c): return tuple(int(c[i:i+2],16) for i in(1,3,5)) if isinstance(c,str) else c
    def mul(c,k): return tuple(max(0,min(255,int(v*k))) for v in h(c))
    def mixc(a,b,k): k=max(0,min(1,k)); return tuple(int(p+(q-p)*k) for p,q in zip(h(a),h(b)))
    noise=[[R() for _ in range(128)] for _ in range(256)]; N=lambda x,y,s=1:noise[int(y//s)%256][int(x//s)%128]
    def soft(x,y,s,w=64):
        """bruit doux, qui se referme sur lui-meme au bout de w points"""
        a,b=x/s,y/s; i,j=int(a//1),int(b//1); u,v=a-i,b-j; u=u*u*(3-2*u); v=v*v*(3-2*v); m=max(1,round(w/s)); g=lambda i,j:noise[(j%m)*3+int(s)][(i%m)*5+int(s)]
        return (g(i,j)*(1-u)+g(i+1,j)*u)*(1-v)+(g(i,j+1)*(1-u)+g(i+1,j+1)*u)*v
    def paint(n,f):
        X,Y=cell(n)
        for y in range(64):
            for x in range(64): px[X+x,Y+y]=h(f(x,y))
    def plain(c,amp=.12,s=2): return lambda x,y:mul(c,1-amp/2+amp*N(x,y,s))
    # ---- le vaisseau : une peau turquoise ternie, des os, des membranes
    def tarnish(c,rim,amount): return lambda x,y:mixc(mul(c,.80+.30*soft(x,y,8)+.10*N(x,y,2)),rim,(soft(x,y,16)*.6+soft(x+9,y+5,6)*.4-(1-amount))*4)
    paint('hull',tarnish('#5b8e98','#94805e',.40)); paint('hull2',tarnish('#44707e','#6a6256',.40))
    def scales(x,y):
        r=y//11; u=(x+(r%2)*8)%16-8; v=y-r*11; d=math.hypot(u,v*.8)
        return mul('#4a7a88',(1.28 if 6.2<d<7.6 and v>2 else .62 if d>=7.6 else .86+.2*N(x,y,2))*(.86+.24*soft(x,y,16)))
    paint('scale',scales); paint('teal',plain('#6ba8ac',.2,3))
    paint('rib',lambda x,y:mul('#c9ab7c',(.74+.34*soft(x,y,5)+.08*N(x,y))*(.78 if y%16<1 else 1))); paint('bone',lambda x,y:mul('#d9cba6',(.80+.24*soft(x,y,7)+.08*N(x,y))*(.72 if N(x,y,3)>.965 else 1)))
    vein=lambda x,y,s=32:min(abs(((x+6*math.sin(y*pi/32)+2.5*math.sin(y*pi/8+1))%s)-s/2),abs(((y+5*math.sin(x*pi/32+1)+2*math.sin(x*pi/8))%s)-s*.7))
    paint('membrane',lambda x,y:mul('#8f5a96' if vein(x,y)<.7 else '#6f4274',.80+.30*soft(x,y,9)+.06*N(x,y))); paint('membrane2',lambda x,y:mul('#b57f66' if vein(x+20,y)<.7 else '#8a5a5e',.80+.30*soft(x,y,9)+.06*N(x,y)))
    paint('flesh',lambda x,y:mul('#6a4560',.7+.6*soft(x,y,6)+.1*N(x,y))); paint('plasma',lambda x,y:mixc('#4fe0b0','#e8fff0',soft(x,y,8)*1.3-.25)); paint('eye',lambda x,y:mixc('#103a3e','#3fb8a8',soft(x,y,10)))
    paint('cable',lambda x,y:mul('#4a3a4e',.62 if x%8<1 else .80+.3*abs(math.sin(x*pi/8))+.12*N(x,y,3))); paint('scorch',lambda x,y:mixc(mul('#3a4a4a',.8+.3*N(x,y,2)),'#17141a',soft(x,y,12)*1.6-.3))
    def comb(x,y):
        q=min((math.hypot(min(abs(x-a),64-abs(x-a)),min(abs(y-b),64-abs(y-b))),i) for i,(a,b) in enumerate((i*16+(j%2)*8,j*12.8+6) for j in range(5) for i in range(4)))
        return mul('#4f666c',.50 if q[0]>7.2 else 1.18 if q[0]>6.1 else .82+.22*noise[q[1]][3]+.10*N(x,y,2))
    paint('comb',comb); paint('vault',lambda x,y:mul('#5c6a74',(.75+.4*soft(x,y,12)+.08*N(x,y))*(.72 if y%32<2 else 1)))
    paint('lip',lambda x,y:mul('#9a4fb0',.78+.35*soft(x,y,8))); paint('horn',lambda x,y:mixc('#e2cf9c','#7a5a48',y/64+.2*N(x,y,3)-.1)); paint('pearl',lambda x,y:mixc('#b8d8c8','#c8a8c8',soft(x,y,14))); paint('violet',plain('#7a4a86',.2,3)); paint('seat',lambda x,y:mul('#7a3a5a',.75+.4*abs(math.sin(x*pi/10))))
    # ---- le bunker
    conc=lambda c:lambda x,y:mul(c,(.88+.16*soft(x,y,12)+.07*N(x,y))*(.80 if N(x,y,2)>.975 else 1))
    def formed(x,y):
        q=(.88+.14*soft(x,y,12)+.07*N(x,y))*(.76 if y%16==0 else 1.06 if y%16==1 else 1); c=mul('#a89a84',q)
        c=mixc(c,'#6f5a48',(soft(x,y//5,6)-.62)*2.2*(1-(y%32)/40)); return mul(c,.6) if (x%32,y%32) in((6,8),(7,8),(6,9),(26,24),(27,24),(26,25)) else c
    paint('concrete',conc('#a39783')); paint('concrete2',formed); paint('inner',lambda x,y:mul('#c9c3ae',(.90+.10*soft(x,y,10)+.05*N(x,y))*(.7 if N(x,y,3)>.985 else 1))); paint('olive',lambda x,y:mul('#6f7a52',(.90+.12*soft(x,y,9)+.05*N(x,y))*(.62 if N(x,y,2)>.985 else 1))); paint('olive2',lambda x,y:mul('#59633f',(.84+.16*N(x,y,3)+(.25 if y%32==0 else 0))))
    paint('floorc',lambda x,y:mixc(mul('#8a8174',(.70 if x%32==0 or y%32==0 else .90+.14*N(x,y,4))),'#c89a5a',(soft(x,y,16)-.60)*.8)); paint('roofc',lambda x,y:mixc(mul('#8f8574',(.84+.16*N(x,y,3))*(.72 if x%64<1 or y%32<1 else 1)),'#d8a662',(soft(x,y,16)-.55)*.9))
    paint('rust',lambda x,y:mixc(mul('#6a4a3a',.9+.2*N(x,y,3)),'#a85a34',soft(x,y,6)*1.6-.4)); paint('steel',lambda x,y:mul('#8f97a0',.84+.12*N(x//12,y)+(.2 if x%21==4 else 0))); paint('iron',lambda x,y:mul('#474a52',.86+.2*N(x,y,4))); paint('plate',lambda x,y:mul('#6a7076',1.28 if (x%8,y%8) in((2,2),(3,3),(6,6),(5,7)) else .9+.1*N(x,y,3)))
    paint('sandbag',lambda x,y:mul('#b89a66',(.78+.14*((x+y)%2)+.18*soft(x,y,8))*(.7 if x%64<2 else 1))); paint('canvas',lambda x,y:mul('#8a8a5c',.84+.12*((x+y)%2)+.12*soft(x,y,9))); paint('khaki',lambda x,y:mul('#a89c6c',.86+.10*((x//2+y//2)%2)+.08*N(x,y,4)))
    boards=lambda c,w=8,seam=.5,amp=.24:lambda x,y:mul(c,seam if y%w==0 or (x+(y//w)*23)%64==0 else 1-amp/2+amp*N(x//6,y)*.7+amp*.5*N(y//w,3))
    paint('wood',boards('#a07a50')); paint('ammo',boards('#76804f',8,.62,.16)); paint('dark',boards('#4f3a30')); paint('trunk',lambda x,y:mul('#8a5a62',.62 if (x+int(2*math.sin(y/5.)))%9<1 else .82+.3*soft(x,y,6)))
    paint('blanket',lambda x,y:mul('#8a4438' if (y//8)%4 else '#d8c49a',.86+.10*((x+y)%2)+.08*N(x,y,4))); paint('pillow',plain('#d8d0ba',.12,3)); paint('hazard',lambda x,y:mul('#e0ac34' if (x+y)%32<16 else '#26232a',.9+.12*N(x,y,2))); paint('lamp',plain('#fff0c4',.06,3)); paint('lens',lambda x,y:mixc('#1c2c3a','#7ab8c8',(x+y)%64/64*.7)); paint('paper',lambda x,y:mul('#ded2b2',.72 if y%5==3 and 4<x%32<28 and N(x,y)>.25 else .95))
    paint('tin',lambda x,y:mul('#a8a49a',(.82+.3*abs(math.sin(x*pi/8)))*(.9+.12*N(x,y,3)))); paint('grate',lambda x,y:'#1e1c22' if x%8>1 and y%8>1 else mul('#6a6c70',.9+.2*N(x,y))); paint('screen',lambda x,y:mul('#4fd88a',.35 if y%3==0 else .55+.5*soft(x,y,8))); paint('brass',lambda x,y:mul('#c8963c',.75+.45*abs(math.sin(x*pi/6)))); paint('beans',lambda x,y:mul('#b8442e' if 14<y%32<28 else '#cfc6b4',.92+.12*N(x,y,2)) if not(18<y%32<24 and x%16 in(4,5,6,7,8,9,10)) else '#f0e2b8')
    for n,c in(('red','#a83a30'),('cream','#e0d4b4'),('orange','#c8702c'),('white','#dcdad0'),('black','#201e24'),('rubber','#2a282c'),('blue','#3a5a7a'),('green','#4a7a52')): paint(n,plain(c,.14,2))
    paint('bulbr',plain('#ff6a4a',.1,3)); paint('bulbg','x' and plain('#9affc0',.1,3)); paint('glass',lambda x,y:mul('#4a6a70',1.7 if (x+y)%40<4 else .9+.14*N(x,y,8))); paint('rope',lambda x,y:mul('#b09a6a',.7 if (x+y)%5==0 else .95)); paint('net',lambda x,y:mul(('#8a8a58','#6a6f48','#b89a66')[int(soft(x,y,9)*2.99)],.86+.2*N(x,y)))
    paint('cards',lambda x,y:'#e8e2d0' if x%16 in(1,14) or y%20 in(1,18) else '#26232a' if x%16 in(0,15) or y%20 in(0,19) else mul('#a83a30' if (x//16+y//20)%2 else '#e8e2d0',.95) if not(5<x%16<10 and 7<y%20<13) else '#26232a')
    paint('cloth1',lambda x,y:'#f0e6d0' if ((x%16)-8)**2+((y%16)-8)**2<14 else mul('#b8443a',.9+.12*N(x,y,2))); paint('cloth2',lambda x,y:mul('#e8dcc0' if (x//6)%2 else '#4a6a8a',.9+.1*N(x,y,2))); paint('cloth3',lambda x,y:mul('#cfc6a6',.88+.12*((x+y)%2))); paint('flag',lambda x,y:mul('#e8c04a' if (x-32)**2+(y-32)**2<150 else '#e8dcc0' if abs((y-32)+(x-32)*.35)<3 and (x-32)**2+(y-32)**2<560 else '#8a3a34',.92+.1*N(x,y,2)))
    # ---- la nature
    paint('tongue',lambda x,y:mixc(mul('#3f8a86',.80+.3*soft(x,y,6)),'#d8b86a',.9 if x%13<1 else (y/64-.7)*1.5)); paint('tongue2',lambda x,y:mixc(mul('#a84a72',.80+.3*soft(x,y,6)),'#f0c88a',.8 if x%11<1 else (y/64-.7)*1.5)); paint('stem',lambda x,y:mul('#8a9a5a',.7 if x%7<1 else .85+.2*N(x,y,3)))
    paint('cap',lambda x,y:mixc(mul('#c8604a',.84+.24*soft(x,y,9)),'#f4d8a0',1 if any((x-a)**2+(y-b)**2<r for a,b,r in((12,14,22),(38,8,12),(50,34,26),(24,44,14),(8,50,8))) else 0)); paint('under',lambda x,y:mul('#e8c89a',.72 if x%5<1 else .92+.1*N(x,y,3))); paint('moss',lambda x,y:mul('#6a7a4a',.7+.5*N(x,y,2)))
    for n,a,b in(('crystal','#7a4ad0','#f0d0ff'),('crystal2','#2a9ab0','#d8fff4')): paint(n,lambda x,y,a=a,b=b:mixc(mul(a,.85+.3*soft(x,y,7)),b,.75 if (x+y//2)%21<2 else max(0,.5-y/64)))
    paint('soot',plain('#1e1a1c',.4,3)); paint('ember',lambda x,y:'#ffc04a' if N(x,y,3)>.72 else mul('#d8481e',.7+.5*N(x,y,2))); paint('fur',lambda x,y:mul('#d8a45e',.74+.4*N(x,y//3))); paint('skin',plain('#e8c8a0',.14,3)); paint('dirt',lambda x,y:mul('#c08a50',.8+.3*N(x,y,2)))
    # ================ images
    d=ImageDraw.Draw(im); d.fontmode='1'; SUP='/System/Library/Fonts/Supplemental/'
    FT=dict(fut=('Futura.ttc',2),imp=('Impact.ttf',0),rock=('Rockwell.ttc',2),type=('AmericanTypewriter.ttc',1),chalk=('Chalkduster.ttf',0),din=('DIN Condensed Bold.ttf',0))
    def F(s,n='fut'): f,i=FT[n]; return ImageFont.truetype(SUP+f,s,index=i)
    def fill(n,c,amp=.1,s=3):
        x,y,w,hh=SIGNS[n]
        for j in range(hh):
            for i in range(w): px[x+i,y+j]=mul(c,1-amp/2+amp*N(i,j,s))
    at=lambda n,P:[(SIGNS[n][0]+a,SIGNS[n][1]+b) for a,b in P]
    def rec(n,a,b,c,e,col): d.rectangle(at(n,((a,b),(c,e))),fill=h(col))
    def ell(n,a,b,c,e,col=None,out=None,w=1): d.ellipse(at(n,((a,b),(c,e))),fill=col and h(col),outline=out and h(out),width=w)
    def pol(n,P,col): d.polygon(at(n,P),fill=h(col))
    def lin(n,P,col,w=1): d.line(at(n,P),fill=h(col),width=w)
    def rim(n,col,w=2,e=0): x,y,a,b=SIGNS[n]; d.rectangle((x+e,y+e,x+a-1-e,y+b-1-e),outline=h(col),width=w)
    faults=[]
    def text(n,t,y,size,col,font='fut',x=None,fit=None):
        """centre par defaut, reduit pour tenir. Un texte illisible, ou qui sort de son papier, arrete tout"""
        X,Y,w,H_=SIGNS[n]; fit=fit or w-10; f=F(size,font)
        while d.textlength(t,font=f)>fit and size>6: size-=1; f=F(size,font)
        a=X+(w-d.textlength(t,font=f))/2 if x is None else X+x; box=d.textbbox((round(a),Y+y),t,font=f)
        if size<11: faults.append((n,t,'trop petit',size))
        if box[0]<X+1 or box[2]>X+w-1 or box[1]<Y or box[3]>Y+H_-1: faults.append((n,t,'coupe'))
        d.text((round(a),Y+y),t,font=f,fill=h(col))
    def sheet(n,bg,ink,rows,edge=None,w=2,amp=.1): fill(n,bg,amp); edge and rim(n,edge,w,1); [text(n,t,y,s,c or ink,f) for t,y,s,f,c in rows]
    K,W,RD,OL='#2a2428','#efe6cc','#a03428','#4a5236'
    x,y,w,hh=SIGNS['number']   # peint au pochoir sur le beton
    for j in range(hh):
        for i in range(w): px[x+i,y+j]=mul('#a89a84',(.88+.14*soft(i%64,j%64,12)+.07*N(i,j))*(.76 if j%16==0 else 1))
    text('number','BUNKER 12 BIS',4,38,'#4a4438','imp'); [px.__setitem__((x+i,y+j),mul('#a89a84',.95)) for j in range(hh) for i in range(w) if N(i,j,2)>.90]
    # affiches de l'office du tourisme
    fill('tourism','#e8a860',.06); ell('tourism',60,14,98,52,'#c86a4a'); d.arc((*at('tourism',((48,24),(110,42)))[0],*at('tourism',((48,24),(110,42)))[1]),0,360,fill=h('#f4dca8'),width=2); pol('tourism',[(0,96),(20,60),(40,72),(56,54),(84,84),(112,66),(112,100),(0,100)],'#8a3f3a'); pol('tourism',[(0,100),(40,84),(112,96),(112,108),(0,108)],'#c8703c'); rec('tourism',0,104,112,150,'#5a2a34'); text('tourism','PLANÈTE K',3,20,'#5a2a34','imp',x=6,fit=74); text('tourism','VENEZ COMME',106,14,W,'din'); text('tourism','VOUS ÊTES',119,14,W,'din'); text('tourism','repartez si possible',133,12,'#f0c088','din'); rim('tourism',W,2)
    fill('tourism2','#5f9a94',.06); rec('tourism2',0,70,112,150,'#e0b068'); ell('tourism2',36,24,78,66,'#f0dca0'); rec('tourism2',30,84,82,90,'#a03428'); rec('tourism2',34,90,37,104,K); rec('tourism2',75,90,78,104,K); pol('tourism2',[(56,30),(24,62),(88,62)],'#c8503c'); lin('tourism2',[(56,60),(56,86)],K,2); text('tourism2','LA PLAGE',3,20,W,'imp'); text('tourism2','4 000 km de sable',106,14,K,'din'); text('tourism2','La mer arrive',120,14,RD,'din'); text('tourism2','(retard : 1 000 ans)',134,12,K,'din'); rim('tourism2',W,2)
    sheet('days',W,K,[('JOURS SANS',4,15,'imp',None),('TEMPÊTE',19,15,'imp',None)],OL); rec('days',48,38,80,67,K); text('days','0',36,30,'#ffcf5a','imp')
    sheet('menu','#2c3432','#e0e4d8',[('CANTINE',4,17,'chalk',None),('lundi : sable',27,13,'chalk',None),('mardi : sablé',43,13,'chalk',None),('mercredi : grains',59,13,'chalk',None),('jeudi : restes',75,13,'chalk',None),('dimanche : dune',91,13,'chalk','#f0c878')],'#8f6a44',4)
    sheet('neighbour',W,K,[('AVIS',4,16,'imp',RD),('Le voisin d’en face est tombé.',24,13,'din',None),('Ne pas lui rendre',38,13,'din',None),('son ballon.',52,13,'din',None)],RD)
    sheet('turret','#e0ac34',K,[('CETTE TOURELLE',5,17,'imp',None),('n’est pas un ventilateur',28,14,'din',None)],K,3)
    sheet('guard',W,K,[('TOUR DE GARDE',4,16,'imp',OL),('lundi ........ moi',25,13,'type',None),('mardi ........ moi',40,13,'type',None),('mercredi ... Roger',55,13,'type',None),('jeudi ........ moi',70,13,'type',None),('(où est Roger ?)',86,13,'type',RD)],OL)
    fill('lost',W,.08); rim('lost',K,1,2); text('lost','PERDUE',5,18,RD,'imp'); pol('lost',[(28,30),(46,30),(46,52),(60,56),(60,64),(28,64)],'#5a4634'); rec('lost',28,64,60,67,K); text('lost','botte gauche',69,13,K,'din'); text('lost','(pleine)',81,12,K,'din')
    sheet('rent','#d8c49a',K,[('À LOUER',4,20,'imp',RD),('vue sur cratère',28,14,'din',None),('aéré, très lumineux',43,14,'din',None)],K,2)
    sheet('exit','#33503a','#d8f0c8',[('SORTIE (SABLE)',5,17,'din',None)],'#d8f0c8',1); sheet('ravine','#33503a','#d8f0c8',[('RAVIN, EN BAS',5,17,'din',None)],'#d8f0c8',1)
    fill('here','#d8c49a',.08); rim('here',K,2); rec('here',10,28,46,58,'#7aa09a'); rec('here',108,30,142,60,'#8a8474'); rec('here',70,24,80,62,'#b0603c'); lin('here',[(20,78),(50,78),(60,86),(92,86),(100,76),(134,76)],'#8a5a3a',4); ell('here',116,38,132,54,None,RD,3); lin('here',[(124,54),(112,92)],RD,2); text('here','PLAN DU SECTEUR',5,14,K,'imp'); text('here','VOUS ÊTES ICI, DÉSOLÉ',91,14,RD,'din')
    sheet('feed','#e0ac34',K,[('GÉNÉRATEUR',4,18,'imp',None),('ne pas nourrir',27,15,'din',None)],K,3); sheet('helmet',W,K,[('TENUE CORRECTE',5,15,'imp',OL),('EXIGÉE',22,15,'imp',OL),('casque compris',42,14,'din',None)],OL)
    for n,a,b in(('ration','RATIONS','goût ration'),('fragile','FRAGILE','comme le moral')): fill(n,'#76804f',.12); text(n,a,1,17,'#e8e0c0','din'); text(n,b,18,14,'#e8e0c0','din')
    x,y,w,hh=SIGNS['tally']   # batons graves dans le mur
    for j in range(hh):
        for i in range(w): px[x+i,y+j]=mul('#c9c3ae',.92+.08*N(i,j,3))
    for g in range(6):
        a,b=6+g%3*30,4+g//3*22; [lin('tally',[(a+i*5,b),(a+i*5-1,b+16)],'#6a6458',1) for i in range(4 if g<5 else 2)]; g<5 and lin('tally',[(a-3,b+13),(a+20,b+3)],'#6a6458',1)
    sheet('arch','#8f6a44',W,[('ARCHE NATURELLE',5,17,'rock',None),('chute de pierres et de gens',29,14,'din','#f0d8a0')],'#5a3f2a',3,.2); sheet('sandsale','#8f6a44',W,[('SABLE À VENDRE',5,18,'rock',None),('se servir',29,15,'din','#f0d8a0')],'#5a3f2a',3,.2)
    sheet('brake','#a03428',W,[('PENSEZ À FREINER',8,18,'din',None)],W,2); sheet('bootsign',W,K,[('ESSUYEZ',3,16,'imp',OL),('VOS BOTTES',20,14,'din',None)],OL,1); sheet('mine','#a03428',W,[('CHAMP DE MINES',4,16,'imp',None),('(provisoirement à sec)',28,14,'din',None)],W,2)
    sheet('roofsign',W,K,[('TOIT : SAUT INTERDIT',5,16,'din',RD),('retour par l’escalier',21,13,'din',None)],RD,1); sheet('shower','#33506a',W,[('DOUCHE AU SABLE',4,15,'imp',None),('eau : bientôt',21,14,'din',None)],W,1); sheet('bunk','#d8c49a',K,[('RÉSERVÉ : ROGER',6,14,'din',None)],K,1)
    sheet('distrib','#a83a30',W,[('SABLE FRAIS',5,17,'imp','#ffcf5a'),('fin',30,14,'din',None),('demi-fin',45,14,'din',None),('avec cailloux',60,14,'din',None),('rend le sable',77,13,'din','#ffcf5a')],W,2)
    sheet('concours','#e0d4b4',K,[('CONCOURS DE CHÂTEAUX',4,15,'imp',RD),('un seul candidat : Roger',22,13,'din',None)],RD,2); sheet('eau','#33506a',W,[('EAU POTABLE',3,16,'imp',None),('en théorie',22,14,'din',None)],W,1)
    sheet('trou',W,K,[('CE TROU',4,18,'imp',RD),('n’est pas une évasion.',28,13,'din',None),('C’est une fenêtre.',44,14,'din',None)],RD); sheet('velo','#e0ac34',K,[('PÉDALEZ',4,16,'imp',None),('ou restez dans le noir',22,13,'din',None)],K,2)
    sheet('strategie',W,K,[('PLAN DE BATAILLE',4,16,'imp',OL),('ne pas éternuer',22,14,'din',RD)],OL,2); sheet('premier','#ffcf5a',K,[('1er',4,20,'imp',None)],K,1)
    fill('roger','#d8c49a',.08); rim('roger',K,2); text('roger','OÙ EST ROGER ?',5,14,RD,'imp'); rec('roger',22,26,74,84,'#6a9ab0'); ell('roger',34,34,62,64,'#e0b08a'); rec('roger',32,30,64,42,'#59633f'); rec('roger',30,64,66,84,'#76804f'); rec('roger',40,46,44,50,K); rec('roger',53,46,57,50,K); lin('roger',[(42,57),(54,57)],K,2); text('roger','il me doit 3 sables',90,12,K,'din')
    # ecriture du vaisseau : des ronds, des crochets, des points
    def glyphs(n,bg,ink,x0,y0,s,cols,rows,seed):
        q=random.Random(seed)
        for j in range(rows):
            for i in range(cols):
                a,b=x0+i*s*1.25,y0+j*s*1.4; k=q.randrange(5); c=mixc(ink,bg,q.random()*.35)
                if k==0: ell(n,a,b,a+s-1,b+s-1,None,c,2)
                if k==1: lin(n,[(a,b),(a+s*.8,b+s*.4),(a,b+s-1)],c,2)
                if k==2: lin(n,[(a+s*.4,b),(a+s*.4,b+s-1)],c,2); ell(n,a+s*.6,b+s*.3,a+s*.9,b+s*.6,c)
                if k==3: d.arc((*at(n,((a,b),))[0],*at(n,((a+s-1,b+s-1),))[0]),30,300,fill=c,width=2)
                if k==4: ell(n,a+s*.2,b+s*.2,a+s*.7,b+s*.7,c); lin(n,[(a,b+s-1),(a+s-1,b+s-1)],c,2)
    fill('glyph1','#1c3a3e',.2); glyphs('glyph1','#1c3a3e','#8affd0',6,6,12,8,2,3); rim('glyph1','#c9ab7c',2)
    fill('glyph2','#3a2440',.2); ell('glyph2',6,6,57,57,None,'#e8a8f0',3); ell('glyph2',20,20,43,43,'#e8a8f0'); ell('glyph2',26,24,37,40,'#3a2440'); rim('glyph2','#c9ab7c',2)
    fill('glyph3','#1c3a3e',.2); [ell('glyph3',48-r,48-r,48+r,48+r,None,'#5ac8b0',1) for r in(42,30,18)]; [ell('glyph3',48+r*math.cos(a)-3,48+r*math.sin(a)-3,48+r*math.cos(a)+3,48+r*math.sin(a)+3,'#f0d088') for r,a in((42,1),(30,3.4),(18,5),(30,.2),(42,4.1))]; ell('glyph3',42,42,54,54,'#8affd0')
    fill('alienmap','#143034',.2); [lin('alienmap',[(i*16,0),(i*16,95)],'#1f4a4c') for i in range(8)]; [lin('alienmap',[(0,i*16),(127,i*16)],'#1f4a4c') for i in range(6)]; ell('alienmap',84,20,116,52,None,'#f0a070',2); lin('alienmap',[(8,16),(40,24),(70,30),(98,34)],'#8affd0',2); lin('alienmap',[(98,34),(104,60),(112,84)],'#ff6a5a',2); pol('alienmap',[(106,80),(118,80),(112,92)],'#ff6a5a'); glyphs('alienmap','#143034','#8affd0',8,58,11,5,2,8)
    fill('porthole','#143034',.2); ell('porthole',4,4,59,59,'#1f6a6a'); ell('porthole',12,8,46,38,'#3fa898'); ell('porthole',18,12,32,22,'#c8fff0'); ell('porthole',0,0,63,63,None,'#c9ab7c',4)
    # instruments
    fill('radar','#10241a',.1); [ell('radar',32-r,32-r,32+r,32+r,None,'#2f8a4a',1) for r in(28,18,8)]; lin('radar',[(32,4),(32,60)],'#2f8a4a'); lin('radar',[(4,32),(60,32)],'#2f8a4a'); pol('radar',[(32,32),(52,12),(58,24)],'#4fd87a'); [ell('radar',a,b,a+4,b+4,'#d8ffc0') for a,b in((16,20),(40,42))]
    fill('scope','#10241a',.1); lin('scope',[(i,24+round(14*math.sin(i/5.)*math.exp(-((i-48)/26.)**2))) for i in range(2,94)],'#8affb0',2); rim('scope','#474a52',3)
    fill('dials','#59633f',.1); [(ell('dials',4+i*24,4,24+i*24,24,W,K,2),lin('dials',[(14+i*24,14),(14+i*24+7*math.cos(a),14-7*math.sin(a))],RD,2)) for i,a in enumerate((.6,2.2,1.4,.1))]
    fill('photo','#cfc0a0',.06); rec('photo',4,4,43,30,'#6a9ab0'); rec('photo',4,22,43,30,'#7a9a5a'); ell('photo',18,9,28,19,'#e0b08a'); rec('photo',16,19,30,30,'#a83a30'); fill('letter',W,.05); [lin('letter',[(6,10+i*6),(42-(i*7)%16,10+i*6)],'#6a6a80') for i in range(7)]
    print('textes en defaut :',len(faults)); [print('   ',*q) for q in faults]; assert not faults
    im.save(os.path.join(HERE,'atlas.png'))
    # ================ le relief
    SAND,ROCK=Image.new('RGB',(128,128)),Image.new('RGB',(128,256)); sp,rp=SAND.load(),ROCK.load()
    for y in range(128):
        for x in range(128):
            wave=math.sin((y*8+x*2+14*soft(x,y,32,128)+6*soft(x,y,16,128))*2*pi/128); k=.93+.035*wave+.07*soft(x,y,32,128)+.05*N(x,y); g=N(x,y); sp[x,y]=mul('#dba55e',k*(.74 if g>.988 else 1.12 if g<.02 else 1))
    # les strates, de bas (-3 m) en haut (5 m) : epaisseur en points, couleur
    BANDS=[(14,'#7a3c46'),(6,'#5f3040'),(18,'#94483e'),(5,'#c08058'),(13,'#a4503c'),(9,'#84404a'),(20,'#b8603e'),(4,'#e0b078'),(12,'#a85240'),(16,'#c46e44'),(6,'#8a4244'),(15,'#b45c40'),(5,'#d8a06c'),(21,'#c06a44'),(8,'#964a42'),(14,'#cc7a4a'),(5,'#e6ba84'),(17,'#b8623e'),(7,'#8e4644'),(16,'#c87246'),(6,'#a85440'),(19,'#d08050')]
    total=sum(b for b,_ in BANDS); line=[(c,i,b) for b,c in BANDS for i in range(b)]; line=[line[int(i*total/256)] for i in range(256)]
    for y in range(256):
        for x in range(128):
            v=(255-y+round(1.8*math.sin(x*2*pi/128)+1.2*math.sin(x*6*pi/128+1)+3.5*soft(x,y,16,128)))%256; c,i,b=line[v]; k=.90+.16*soft(x,(y//3)*3,8,128)+.07*N(x,y); k*=1.14 if i>=b-1 else .72 if i==0 else 1
            crack=abs((x+9*math.sin(y/11.)+5*math.sin(y/4.3)+37*noise[(y//40)%200][5])%43-21)<.6 and noise[(y//23)%200][int(x//43)+9]>.45; rp[x,y]=mul(c,k*(.62 if crack else 1))
    SAND.save(os.path.join(HERE,'sand.png')); ROCK.save(os.path.join(HERE,'rock.png')); print('planches',*(os.path.getsize(os.path.join(HERE,f))//1024 for f in('atlas.png','sand.png','rock.png')),'Ko')
