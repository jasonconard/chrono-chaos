"""Planche de textures de la tour : 1024 x 2304, 32 texels par metre (les images qu'on lit sont plus fines : FINE). python3 atlas.py ecrit atlas.png
En haut, 64 matieres de 64 x 64 (2 m x 2 m) ; en dessous, affiches, enseignes, ecrans et notes de service ; tout en bas, deux rangs de matieres.
tower.py lit CELLS et SIGNS."""
import os,random,math,sys
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.append(os.path.join(HERE,'..','decors'))
from planche import fitted
CELLS='''carpetblue carpetgrey marble marbledark tilewhite tilefloor lino parquet
ceiling plaster concrete rawfloor walnut wood twotone paperwall
glassdark metal metaldark brass chrome beige black white
rack leds cables grille lamp ledred ledblue raised
red green yellow blue orange pink purple brown
leather fabricblue fabricgrey foliage soil cardboard plywood plasterboard
tarp hazard steel cement paper water gold stone
winwarm wincool windark street roof facade food gift
dark iron rope straw sack glass barrel rust skin bone snow soot candy ice screen feather
turf checker dough lime bubblewrap sky fin starry'''.split()
assert len(CELLS)<=96
SIZES=dict(logo=(256,56),logob=(128,40),n60=(64,64),n61=(64,64),n62=(64,64),patron=(80,104),patron2=(80,104),city=(160,96),
  month=(80,104),synergy=(96,120),jump=(96,120),days=(112,72),xmas=(192,48),prime=(96,72),plan=(112,80),board=(144,88),chart=(112,80),
  lift=(96,112),broken=(64,40),exit=(80,32),wc=(48,48),vend=(64,128),vend2=(64,128),fridge=(48,104),copy=(64,48),keys=(48,24),noentry=(112,72),works=(112,56),
  mirror=(96,64),clock=(48,48),map=(144,88),menu=(64,88),coffee=(80,56),server=(96,40),floppy=(80,104),cork=(128,80),vault=(96,96),
  ad1=(64,192),ad2=(192,64),ad3=(128,64),ad4=(96,96),ad5=(64,160),screen1=(48,36),screen2=(48,36),toilet=(48,64),bubble=(64,64),santa=(80,104),mural=(256,96),diploma=(56,44),locker=(48,96),fire=(40,64),numbers=(112,24),lcd=(64,24),blue=(160,96),
  grandprix=(144,36),compta=(112,40),ventes=(112,40),sav=(112,40),oeuf=(72,64),paroles=(112,64),courage=(112,48),fuite=(112,56),mur=(128,56),pointeuse=(56,40),mondes=(160,48),slide=(112,72),objets=(64,56),syndicat=(64,80),mouille=(32,40),coffre=(96,28),siecle=(144,64),toise=(28,96),ad6=(96,80),ad7=(56,150),allergie=(72,64),plage=(112,72),reboot=(96,48),nacelle=(96,32),truite=(72,40),treadmill=(80,48),tag=(96,56))
HIGH=2304
# les images qui portent du texte sont peintes deux ou trois fois plus grandes : leurs mesures restent celles de SIZES
FINE={**dict.fromkeys('logob patron patron2 month synergy jump days xmas prime plan board chart lift broken noentry works clock map coffee server floppy cork ad2 ad3 ad4 screen2 bubble santa diploma fire numbers lcd blue grandprix compta ventes sav oeuf paroles courage fuite mur mondes slide objets syndicat coffre siecle ad6 allergie plage reboot nacelle truite treadmill tag mouille pointeuse'.split(),2),**dict.fromkeys('fridge menu copy'.split(),3)}
LOW=2176   # (les deux rangs de matieres du bas)
SIGNS=fitted({n:(w*FINE.get(n,1),h*FINE.get(n,1)) for n,(w,h) in SIZES.items()},258,bottom=LOW-2)
def cell(n):
    i=CELLS.index(n)
    return (i%16*64,LOW+(i-64)//16*64) if i>=64 else (i%8*64+(512 if i>=32 else 0),i//8%4*64)
if __name__=='__main__':
    from PIL import Image,ImageDraw,ImageFont
    random.seed(19); R=random.random; im=Image.new('RGB',(1024,HIGH),'#4a4a54'); px=im.load(); pi=math.pi
    def h(c): return tuple(int(c[i:i+2],16) for i in(1,3,5))
    def mul(c,k): return tuple(max(0,min(255,int(v*k))) for v in c)
    def mix(a,b,k): return tuple(int(p+(q-p)*k) for p,q in zip(a,b))
    def paint(n,f):
        X,Y=cell(n)
        for y in range(64):
            for x in range(64): px[X+x,Y+y]=f(x,y)
    noise=[[R() for _ in range(64)] for _ in range(64)]; N=lambda x,y,s=1:noise[int(y//s)%64][int(x//s)%64]
    def plain(c,amp=.1,s=2): c=h(c); return lambda x,y:mul(c,1-amp/2+amp*N(x,y,s))
    def tiles(c,joint,w=16,amp=.08,shine=True): c=h(c); j=h(joint); return lambda x,y:j if x%w==0 or y%w==0 else mul(c,(1-amp/2+amp*N(x//w,y//w))*(1.06 if shine and (x%w==1 or y%w==1) else 1))
    def vein(c,v):
        c=h(c); v=h(v)
        def f(x,y):
            s=math.sin((x+y*.6)*.2+4*math.sin(y*.098)+2*N(x,y,8)); k=.95+.07*N(x,y,4)
            if x%32==0 or y%32==0: return mul(c,.74)
            return mix(mul(c,k),v,.45) if abs(s)<.07 else mul(c,k)
        return f
    def boards(c,w=16,amp=.2): c=h(c); return lambda x,y:mul(c,.62 if x%w==0 else 1-amp/2+amp*N(x,y//7)*.6+amp*.5*N(x//w,3)+(-.1 if (y+(x//w)*23)%64==0 else 0))
    paint('carpetblue',lambda x,y:mul(h('#3f5a8a'),.86+.16*N(x,y)+(.12 if (x+y)%8==0 and (x-y)%8==0 else 0)))
    paint('carpetgrey',lambda x,y:mul(h('#7a7f8c'),.88+.14*N(x,y)+(.05 if (x//32+y//32)%2 else 0)))
    paint('marble',vein('#d9d2c4','#a89a8a')); paint('marbledark',vein('#3d4a4a','#8fa89c'))
    paint('tilewhite',tiles('#e4e8e6','#a9b4b4')); paint('tilefloor',lambda x,y:h('#8a9494') if x%16==0 or y%16==0 else mul(h('#5f7f86') if (x//16+y//16)%2 else h('#d5dad4'),.95+.07*N(x,y,3)))
    paint('lino',lambda x,y:mul(h('#c8c0a4') if (x//32+y//32)%2 else h('#a8b09a'),.94+.1*N(x,y,2))); paint('parquet',lambda x,y:mul(h('#7a4a2c'),(.6 if (x%32==0 or y%32==0) else .86+.2*N((y if (x//32+y//32)%2 else x)//8+9*(x//32),(x if (x//32+y//32)%2 else y)//9,1))))
    paint('ceiling',lambda x,y:h('#8d949c') if x%32<1 or y%32<1 else mul(h('#d8dcde'),.86 if N(x,y)>.86 else 1)); paint('plaster',plain('#d6d3ca',.05,3))
    paint('concrete',lambda x,y:mul(h('#9a9a98'),(.72 if (x%32,y%32) in((8,8),(24,8),(8,24),(24,24)) else 1)*(.92+.1*N(x,y,5)+.05*N(x,y))*(.86 if y%32==0 else 1)))
    paint('rawfloor',lambda x,y:mul(h('#7f7c78'),.84+.12*N(x,y,6)+.1*N(x,y)-(.12 if N(x,y,3)>.95 else 0))); paint('walnut',lambda x,y:mul(h('#5a3422'),(.55 if x%32==0 or y%64==0 else 1.22 if x%32==1 else .84+.26*N(x//2,y//11)))); paint('wood',boards('#a87a4e'))
    def two(x,y):   # bas de mur bleu, filet, haut creme
        return h('#b8b09a') if y in(38,39) else mul(h('#5c7496') if y>39 else h('#d8d4c4'),.96+.06*N(x,y,3)-(.12 if y>=60 else 0))
    paint('twotone',two); paint('paperwall',lambda x,y:mul(h('#7a5a4a'),(1.14 if (x%16<2) else 1)*(.94+.08*N(x,y,2))*(1.2 if (x%16-8)**2+(y%16-8)**2<5 else 1)))
    paint('glassdark',lambda x,y:mul(h('#22344c'),1.5 if (x+y)%44<5 else .9+.12*N(x,y,8))); paint('metal',lambda x,y:mul(h('#a9b1b8'),.9+.1*N(x//14,y)+(.12 if y%32==1 else -.12 if y%32==0 else 0))); paint('metaldark',lambda x,y:mul(h('#4a5058'),.88+.14*N(x//10,y))); paint('brass',lambda x,y:mul(h('#d2a448'),.86+.2*N(x//9,y,1))); paint('chrome',lambda x,y:mul(h('#c4ccd4'),.7+.45*abs(((y*2)%64)/32-1)))
    paint('beige',plain('#cfc6ae',.06,3)); paint('black',plain('#22222a',.2,3)); paint('white',plain('#eeeeea',.05,3))
    def rack(x,y):
        v=y%8
        if x%32 in(0,31): return h('#15171c')
        if v==0: return h('#0c0d10')
        if v in(3,4) and x%32 in(4,7,10): return h('#46e07a') if N(x//3+y//8*7,5)>.35 else h('#e0a83a')
        if v in(3,4) and x%32 in(26,27): return h('#4aa8ff')
        return mul(h('#343a46'),.9+.2*N(x//4,y//8)) if 14<=x%32<=22 and v in(2,4,6) else h('#262b35')
    paint('rack',rack); paint('leds',lambda x,y:h('#58ff94') if x%6==2 and y%8==3 and N(x,y)>.3 else h('#58b8ff') if x%6==5 and y%8==3 else h('#14181f'))
    paint('cables',lambda x,y:mul(h(['#2a6ab8','#d8a83a','#b83a3a','#3a9a5a','#8a8a90'][int(N((x+int(2*math.sin(y*.2)))//3,7)*4.99)]),.6 if (x+int(2*math.sin(y*.2)))%3==0 else 1)); paint('grille',lambda x,y:h('#2a2e34') if y%8<4 else mul(h('#9aa2a8'),1.1 if y%8==4 else .92))
    paint('lamp',plain('#fbfeff',.03,4)); paint('ledred',plain('#ff4638',.1)); paint('ledblue',plain('#5ab0ff',.1)); paint('raised',lambda x,y:h('#5a626c') if x%32<1 or y%32<1 else h('#6f7882') if (x%8==4 and y%8==4) else mul(h('#8b939d'),.95+.06*N(x,y,4)))
    for n,c in(('red','#c03a40'),('green','#3f8a4c'),('yellow','#e8b83c'),('blue','#3f68b8'),('orange','#e07a34'),('pink','#e890ac'),('purple','#7a4aa0'),('brown','#6a4a36')): paint(n,plain(c,.1,2))
    paint('leather',lambda x,y:mul(h('#5a2a24'),(.7 if x%16==0 or y%16==0 else 1.25 if (x%16,y%16) in((8,8),(7,8)) else .92+.14*N(x,y,3)))); paint('fabricblue',lambda x,y:mul(h('#4a6a94'),.88+.12*((x+y)%2)+.06*N(x,y,4))); paint('fabricgrey',lambda x,y:mul(h('#8a8c94'),.88+.12*((x+y)%2)+.06*N(x,y,4)))
    paint('foliage',lambda x,y:mul(h('#2f7a48'),.62+.6*N(x,y,2))); paint('soil',plain('#4a3426',.4,2)); paint('cardboard',lambda x,y:mul(h('#b98d58'),.8 if x%32<3 else .94+.08*N(x//2,y))); paint('plywood',lambda x,y:mul(h('#c9a26a'),.8+.26*N(x//11,y//2))); paint('plasterboard',lambda x,y:h('#e8e6de') if y%5==4 and False else mul(h('#c9cbc4'),(.8 if x%38==0 else 1)*(.95+.06*N(x,y,4))))
    paint('tarp',lambda x,y:mul(h('#4a86b8'),.8+.3*abs(math.sin(x*.22+2*N(x,y//9,8)))*(.9+.2*N(x,y//3,2)))); paint('hazard',lambda x,y:h('#1e1e22') if (x+y)%16<8 else h('#f0c030')); paint('steel',lambda x,y:mul(h('#b8583a'),(.7 if y%32<3 else 1.12 if y%32==3 else .92)+.12*N(x,y,3))); paint('cement',lambda x,y:mul(h('#b8b0a0'),(.62 if y%16==0 else .9+.12*N(x,y,2))*(.8 if 20<x%40<34 and 5<y%16<12 else 1)))
    paint('paper',lambda x,y:mul(h('#ecebe2'),.72 if y%4==3 else .97+.05*N(x,y,3))); paint('water',lambda x,y:mul(h('#4f98c0'),1.14 if N(x//6,y//2)>.9 else .94+.1*N(x,y,4))); paint('gold',lambda x,y:mul(h('#f0c44c'),.8+.4*N(x,y,2))); paint('stone',vein('#6a6e78','#9aa0a8'))
    def windows(p,tones,wall='#1a2136'):
        def f(x,y):
            i,j=x//8,y//8; u,v=x%8,y%8
            if u<2 or v<3: return mul(h(wall),.9+.2*N(x,y,8))
            q=N(i*5+1,j*7+2); return mul(h(tones[int(N(i*3,j*11+5)*len(tones))%len(tones)]),.75+.35*N(x,y,3)) if q<p else h('#0d1322')
        return f
    paint('winwarm',windows(.52,['#ffd98a','#ffc060','#fff0c0'])); paint('wincool',windows(.46,['#bfe4ff','#e8f4ff','#ffe0a0'],'#182438')); paint('windark',windows(.16,['#ffd98a','#a8d4ff'],'#141a2c'))
    def street(x,y):
        if x%64<14 or y%64<14:
            u=y if x%64<14 else x; w=x%64 if x%64<14 else y%64
            if w in(3,4) and (u//3)%2 and N(u//3,3)>.25: return h('#fff2c4')
            if w in(9,10) and (u//3)%2 and N(u//3,9)>.25: return h('#ff5a40')
            return h('#6a5040')
        return h('#e8a04a') if N(x,y,2)>.93 else mul(h('#1a2034'),.8+.5*N(x,y,5))
    paint('street',street); paint('roof',lambda x,y:mul(h('#1c2236'),.8+.3*N(x,y,8))); paint('facade',lambda x,y:mul(h('#8d8a94'),.7 if y%32==0 or x%32==0 else .94+.08*N(x,y,4))); paint('food',lambda x,y:mul(h(['#d89a4a','#e8d08a','#c0503a','#6fa84a','#f0e8d0'][int(N(x,y,4)*4.99)]),.85+.25*N(x,y)))
    paint('gift',lambda x,y:h('#f0c44c') if x%32 in(14,15,16,17) or y%32 in(14,15,16,17) else mul(h('#b8303c'),.94+.1*N(x,y,2)))
    # ---- les matieres du bas
    for n,c,q in(('dark','#4a3426',.2),('iron','#3a3e46',.14),('sack','#b8a07a',.2),('rust','#a85a34',.26),('skin','#e8b48a',.08),('bone','#e8dec4',.12),('lime','#8ad04a',.12)): paint(n,plain(c,q,2))
    paint('rope',lambda x,y:mul(h('#b89a62'),.72 if (x+y)%8<2 else .95+.1*N(x,y))); paint('straw',lambda x,y:mul(h('#d8b45a'),.74+.4*N(x//2,y//7))); paint('glass',lambda x,y:mul(h('#8fc4dc'),1.2 if (x+y)%30<5 else .94+.08*N(x,y,6))); paint('barrel',boards('#8a5a34',11,.24))
    paint('snow',lambda x,y:mul(h('#e4ecf8'),.93+.09*N(x,y,6)+.03*N(x,y))); paint('soot',lambda x,y:mul(h('#26222a'),.7+.5*N(x,y,4)+.2*N(x,y))); paint('candy',lambda x,y:h('#d23a44') if (x+y)%32<16 else h('#f6f0ea')); paint('ice',lambda x,y:mul(h('#bfe6f6'),1.12 if N(x//5,y//3)>.86 else .93+.09*N(x,y,5)))
    paint('screen',lambda x,y:mul(h('#1c3a6a'),1.25 if y%4==0 else .95+.08*N(x,y,8))); paint('feather',lambda x,y:mul(h('#9aa0b0'),.74 if (x+(y//6%2)*4)%8==0 and y%6>2 else .92+.12*N(x,y,2))); paint('turf',lambda x,y:mul(h('#4f9a4a'),.8+.34*N(x,y))); paint('checker',lambda x,y:h('#f2f0ea') if (x//8+y//8)%2 else h('#1c1c22'))
    paint('dough',lambda x,y:mul(h('#f2e2a8'),.9+.14*N(x,y,2))); paint('bubblewrap',lambda x,y:mul(h('#c8dce4'),1.12 if (x%8-3)**2+(y%8-3)**2<5 else .92)); paint('sky',lambda x,y:mul(h('#5a8ac0'),.95+.06*N(x,y,8))); paint('fin',lambda x,y:mul(h('#f0883a'),.8 if (x+y//2)%7==0 else .95+.1*N(x,y,2))); paint('starry',lambda x,y:h('#fff2c4') if N(x,y)>.985 else mul(h('#16204a'),.9+.2*N(x,y,8)))
    # ================ images
    d=ImageDraw.Draw(im); d.fontmode='1'; SUP='/System/Library/Fonts/Supplemental/'
    F=lambda s,n='Arial Bold.ttf':ImageFont.truetype(SUP+n,s); IMP='Impact.ttf'; HAND='Chalkduster.ttf'
    def fill(n,c,amp=.06,s=4):
        x,y,w,hh=SIGNS[n]; c=h(c); k=FINE.get(n,1)
        for j in range(hh):
            for i in range(w): px[x+i,y+j]=mul(c,1-amp/2+amp*N(i//k,j//k,s))
        return x,y,w,hh
    # (tout est donne dans les mesures de SIZES)
    def rec(n,a,b,c,e,col,out=None,w=1): x,y,_,_=SIGNS[n]; k=FINE.get(n,1); d.rectangle((x+a*k,y+b*k,x+c*k+k-1,y+e*k+k-1),fill=col,outline=out,width=w*k)
    def ell(n,a,b,c,e,col=None,out=None,w=1): x,y,_,_=SIGNS[n]; k=FINE.get(n,1); d.ellipse((x+a*k,y+b*k,x+c*k+k-1,y+e*k+k-1),fill=col,outline=out,width=w*k)
    def pol(n,P,col): x,y,_,_=SIGNS[n]; k=FINE.get(n,1); d.polygon([(x+a*k,y+b*k) for a,b in P],fill=col)
    def lin(n,P,col,w=1): x,y,_,_=SIGNS[n]; k=FINE.get(n,1); d.line([(x+a*k,y+b*k) for a,b in P],fill=col,width=w*k)
    def rim(n,col,w=2): x,y,a,b=SIGNS[n]; d.rectangle((x,y,x+a-1,y+b-1),outline=col,width=w*FINE.get(n,1))
    def txt(n,t,cy,size,col,font='Arial Bold.ttf',cx=None,wide=None):
        # wide : la largeur du papier, si ce n'est pas toute l'image
        x,y,w,_=SIGNS[n]; k=FINE.get(n,1); f=F(size*k,font); b=d.textbbox((0,0),t,font=f); d.text((round(x+(w/2 if cx is None else cx*k)-(b[2]+b[0])/2),round(y+cy*k-(b[3]+b[1])/2)),t,font=f,fill=col)
        if size*k<14 and n not in('screen2',): print('texte trop petit pour etre lu',n,t,size*k)
        if b[2]-b[0]>(wide*k if wide else w-4*k): print('texte trop large',n,t,b[2]-b[0],wide*k if wide else w-4*k)
    def mark(n,cx,cy,r,col,bg):   # l'embleme de la maison : une tour coupee par une vague
        ell(n,cx-r,cy-r,cx+r,cy+r,col); rec(n,cx-r*.42,cy-r*.75,cx-r*.05,cy+r*.8,bg); rec(n,cx+r*.08,cy-r*.35,cx+r*.45,cy+r*.75,bg); pol(n,[(cx-r,cy+r*.35),(cx-r*.3,cy+r*.1),(cx+r*.3,cy+r*.4),(cx+r,cy+r*.05),(cx+r,cy+r*.3),(cx+r*.3,cy+r*.62),(cx-r*.3,cy+r*.34),(cx-r,cy+r*.58)],col)
    fill('logo','#1c2230'); mark('logo',30,28,22,'#e8503c','#1c2230'); txt('logo','KUROSAKI',29,36,'#f4ecd8',IMP,152)
    fill('logob','#e8e4d8'); mark('logob',20,20,14,'#e8503c','#e8e4d8'); txt('logob','KUROSAKI',20,16,'#1c2230',IMP,80)
    for n,t,c in(('n60','60','#3f68b8'),('n61','61','#3f8a4c'),('n62','62','#c03a40')): fill(n,c); txt(n,t,33,46,'#fff',IMP)
    def head(n,cx,cy,k,skin,hair):
        ell(n,cx-13*k,cy-16*k,cx+13*k,cy+17*k,skin); pol(n,[(cx-14*k,cy-4*k),(cx-12*k,cy-17*k),(cx,cy-21*k),(cx+12*k,cy-17*k),(cx+14*k,cy-4*k),(cx+9*k,cy-10*k),(cx-9*k,cy-10*k)],hair)
        for s in(-1,1): ell(n,cx+s*6*k-2.4*k,cy-3*k,cx+s*6*k+2.4*k,cy+2*k,'#fff'); rec(n,cx+s*6*k-1,cy-1,cx+s*6*k+1,cy+1,'#111')
    for n,bg,tie in(('patron','#4a2e24','#c03a40'),('patron2','#2a3a4a','#e8b83c')):
        fill(n,bg,.2,8); pol(n,[(6,104),(14,74),(66,74),(74,104)],'#242a38'); pol(n,[(33,74),(47,74),(40,96)],'#eee'); pol(n,[(38,76),(42,76),(43,96),(37,96)],tie); head(n,40,46,1.5,'#e8b48a','#c8ccd4'); rec(n,30,56,50,60,'#c8ccd4'); rim(n,'#d2a448',5)
    lin('patron2',[(28,62),(52,62)],'#7a3a2a',2); txt('patron','LE PATRON',94,9,'#ffe9b0'); txt('patron2','ENCORE LUI',94,9,'#ffe9b0')
    fill('month','#f2ead2'); txt('month','EMPLOYÉ',11,14,'#c03a40',IMP); txt('month','DU MOIS',25,14,'#c03a40',IMP); rec('month',14,36,65,80,'#8fb4c8'); rec('month',24,50,56,76,'#cfc6ae'); rec('month',22,46,58,52,'#a79d86'); rec('month',30,58,50,62,'#2b2b34'); ell('month',30,53,34,57,'#111'); ell('month',44,53,48,57,'#111'); lin('month',[(32,68),(40,72),(48,68)],'#111',2); txt('month','la photocopieuse',87,8,'#333'); txt('month','(14e mois)',96,8,'#777'); rim('month','#c03a40')
    fill('synergy','#18202c'); [pol('synergy',[(8+i*14,84),(16+i*14,84-20-i*7),(24+i*14,84)],c) for i,c in enumerate(('#4a7aa8','#5a8ab8','#6a9ac8','#7aaad8','#8abae8'))]; ell('synergy',66,14,84,32,'#ffd45a'); txt('synergy','SYNERGIE',94,17,'#fff',IMP); txt('synergy','Personne ne sait',106,8,'#a8b8c8'); txt('synergy','ce que ça veut dire',114,8,'#a8b8c8')
    fill('jump','#f4c430'); txt('jump','INTERDIT',14,18,'#111',IMP); ell('jump',22,28,74,80,'#fff','#c03a40',6); ell('jump',42,38,50,46,'#111'); lin('jump',[(46,46),(52,60),(62,58)],'#111',4); lin('jump',[(52,60),(46,70)],'#111',4); lin('jump',[(30,72),(66,36)],'#c03a40',6); txt('jump','DE SAUTER PAR LES',91,8.5,'#111'); txt('jump','FENÊTRES',102,11,'#111'); txt('jump','avant 18 h',113,10,'#111')
    fill('days','#2f6a3e'); txt('days','SÉCURITÉ',10,13,'#fff',IMP); rec('days',36,20,76,50,'#111'); txt('days','0',35,30,'#ff5a40',IMP); txt('days','jour sans accident',61,11,'#fff'); rim('days','#fff')
    fill('xmas','#a82c38'); txt('xmas','JOYEUX NOËL 199X',18,20,'#ffe9b0',IMP); txt('xmas','(la prime est annulée)',37,11,'#fff'); rim('xmas','#f0c44c',3)
    fill('prime','#f4f2ea'); txt('prime','NOTE DE SERVICE',9,10,'#111'); lin('prime',[(6,17),(90,17)],'#111'); [txt('prime',t,25+i*10,8,'#333') for i,t in enumerate(('Le café n’est plus','gratuit. Il n’est','plus bon non plus.','— La Direction'))]
    fill('plan','#f4f4ee'); txt('plan','VOUS ÊTES ICI',9,11,'#c03a40'); [rec('plan',a,b,c,e,None,'#333') for a,b,c,e in((8,18,104,72),(8,18,40,36),(40,18,70,36),(70,18,104,36),(8,54,36,72),(42,40,70,52))]; ell('plan',52,43,58,49,'#c03a40'); txt('plan','(quelque part)',62,8,'#666',cx=70)
    fill('board','#f0f2f2'); lin('board',[(14,70),(14,14)],'#333',2); lin('board',[(14,70),(90,70)],'#333',2); lin('board',[(16,20),(30,26),(44,22),(58,44),(72,50),(88,68)],'#c03a40',3); txt('board','VENTES',12,11,'#3f68b8',HAND,52); [txt('board',t,24+i*15,9,'#2a7a4a',HAND,112) for i,t in enumerate(('idées :','1. pizza','2. ???','3. dormir'))]; rim('board','#9aa2a8',3)
    fill('chart','#1c2a44'); [rec('chart',10+i*13,68-v,19+i*13,68,c) for i,(v,c) in enumerate(((44,'#5ab0ff'),(36,'#5ab0ff'),(40,'#5ab0ff'),(24,'#ffd45a'),(16,'#ff9a4a'),(8,'#ff5a40'),(3,'#ff5a40')))]; txt('chart','BÉNÉFICES',10,12,'#fff',IMP); rim('chart','#8a9ab0')
    fill('lift','#9aa2aa',.1,2); rec('lift',46,0,49,111,'#3a4048'); [rec('lift',a,0,a+2,111,'#c8d0d6') for a in(4,90)]; rec('lift',17,38,78,69,'#f4f2ea'); txt('lift','EN PANNE',47,11.5,'#c03a40',wide=60); txt('lift','prenez le vide',61,8,'#333',wide=60); rim('lift','#5a626a',3)
    fill('broken','#f4f2ea'); txt('broken','HORS',12,14,'#c03a40',IMP); txt('broken','SERVICE',28,14,'#c03a40',IMP)
    fill('exit','#1f9a4a'); txt('exit','SORTIE',16,18,'#fff',IMP); fill('wc','#3f68b8'); txt('wc','WC',24,24,'#fff',IMP)
    for n,c,t in(('vend','#c03a40','POF !'),('vend2','#2f6ab8','BLURP')):
        fill(n,c); rec(n,6,24,44,100,'#10141c'); [rec(n,9+i*12,28+j*14,16+i*12,38+j*14,k) for j in range(5) for i in range(3) for k in[['#ffd45a','#5ad48a','#ff8a5a','#e8e8f0'][(i*3+j)%4]]]; txt(n,t,12,16,'#fff',IMP); [rec(n,49,30+i*9,58,35+i*9,'#e8e8e8') for i in range(6)]; rec(n,8,106,44,120,'#10141c')
    fill('fridge','#e6e8e6'); lin('fridge',[(0,36),(48,36)],'#8a9298',2); rec('fridge',9,42,45,66,'#ffe98a'); txt('fridge','PAS TOUCHE',49,7.4,'#c03a40',IMP,27.5,35); txt('fridge','à mon yaourt',59,5.6,'#333',cx=27.5,wide=35); [rec('fridge',a,b,a+5,b+5,c) for a,b,c in((14,10,'#c03a40'),(28,14,'#3f68b8'),(36,8,'#3f8a4c'))]
    fill('copy','#d8d2c0'); rec('copy',6,8,34,20,'#7ae0a8'); txt('copy','PC LOAD',14,6,'#123',cx=20); [ell('copy',40+i%3*7,8+i//3*7,45+i%3*7,13+i//3*7,'#5a626a') for i in range(9)]; rec('copy',6,30,57,40,'#2b2b34'); ell('copy',46,31,54,39,'#3fd06a')
    fill('keys','#c4baa2'); [rec('keys',2+i*4,3+j*5,4+i*4,6+j*5,'#efe8d6') for i in range(11) for j in range(4)]
    fill('noentry','#e8b83c'); txt('noentry','CHANTIER',14,20,'#111',IMP); txt('noentry','INTERDIT AU PUBLIC',32,10,'#111'); txt('noentry','et aux privés',45,9,'#111'); txt('noentry','Fin prévue : hier',60,10,'#c03a40'); rim('noentry','#111',3)
    fill('works','#d8743a'); txt('works','ATTENTION',14,18,'#fff',IMP); txt('works','plancher facultatif',36,11,'#fff'); rim('works','#fff')
    x,y,w,hh=fill('mirror','#9fc0d0',.02); [lin('mirror',[(a,hh),(a+40,0)],'#cfe6f0',w_) for a,w_ in((6,8),(26,3),(54,5))]; rim('mirror','#dfe6ea',3)
    fill('clock','#d8d4c4',0); ell('clock',2,2,45,45,'#fff','#333',3); lin('clock',[(24,24),(24,16)],'#111',2); lin('clock',[(24,24),(16,14)],'#111',3); txt('clock','12',10,7,'#333')
    fill('map','#7ab0d0'); [pol('map',[(a+R()*4,b),(a+c,b+R()*4),(a+c-4,b+e),(a+4,b+e-3)],'#5a9a5a') for a,b,c,e in((12,18,30,20),(24,40,14,30),(62,14,24,16),(64,32,22,28),(90,12,40,28),(112,54,18,14))]; [ell('map',a-2,b-2,a+2,b+2,'#c03a40') for a,b in((30,28),(74,20),(118,30))]; txt('map','NOS BUREAUX (LOUÉS)',79,8,'#fff'); rim('map','#6a4a36',3)
    fill('menu','#fbf4e0'); txt('menu','BUFFET',11,15,'#a82c38',IMP); [txt('menu',t,26+i*11,7,'#333') for i,t in enumerate(('Bûche tiède','Petits fours','Moyens fours','Saumon distant','Chips'))]; rim('menu','#d2a448',3)
    fill('coffee','#3a2a22'); rec('coffee',28,16,52,42,'#eee'); ell('coffee',48,20,60,36,None,'#eee',3); [lin('coffee',[(34+i*6,12),(36+i*6,7),(34+i*6,3)],'#c8b8a8',1) for i in range(3)]; txt('coffee','café (peut-être)',49,8,'#fff')
    fill('server','#1c2a44'); txt('server','NE PAS DÉBRANCHER',13,8,'#ffd45a'); txt('server','(Internet est dedans)',27,8,'#fff')
    fill('floppy','#e84a8a'); rec('floppy',16,18,64,64,'#22222a'); rec('floppy',26,18,54,34,'#b8c0c8'); rec('floppy',44,20,50,32,'#22222a'); rec('floppy',22,42,58,64,'#f4f2ea'); txt('floppy','1,44 Mo',78,15,'#fff',IMP); txt('floppy','L’AVENIR EST LARGE',93,7,'#fff')
    fill('cork','#b88a58',.3,2); [rec('cork',a,b,a+c,b+e,k) for a,b,c,e,k in((6,8,26,20,'#fff'),(38,6,18,24,'#ffe98a'),(62,10,28,18,'#cfe6f8'),(96,6,24,30,'#fff'),(10,36,22,28,'#ffc8d8'),(38,38,36,30,'#fff'),(82,42,34,26,'#ffe98a'))]; [lin('cork',[(a,b),(a+c,b)],'#555') for a,b,c in((9,14,20),(9,18,16),(9,22,20),(99,14,18),(99,19,14),(42,46,28),(42,51,22),(42,56,26))]; txt('cork','CHAT',50,9,'#333',cx=98); txt('cork','perdu',60,8,'#333',cx=98); rim('cork','#6a4a36',4)
    fill('vault','#8a929a',.1,2); ell('vault',6,6,89,89,'#a8b0b8','#4a5058',4); ell('vault',28,28,67,67,'#8a929a','#4a5058',3); [lin('vault',[(48,48),(48+32*math.cos(a),48+32*math.sin(a))],'#d2a448',5) for a in(.5,.5+2*pi/3,.5+4*pi/3)]; ell('vault',40,40,55,55,'#d2a448'); [ell('vault',48+38*math.cos(i*pi/6)-3,48+38*math.sin(i*pi/6)-3,48+38*math.cos(i*pi/6)+3,48+38*math.sin(i*pi/6)+3,'#5a626a') for i in range(12)]
    fill('ad1','#2a0f3a'); [txt('ad1',c,20+i*30,30,'#ff5ab8',IMP) for i,c in enumerate('RAMEN')]; txt('ad1','24h/24',176,14,'#fff'); rim('ad1','#ff5ab8',3)
    fill('ad2','#0f2a3a'); txt('ad2','HÔTEL LUNE',30,32,'#7ae8ff',IMP); txt('ad2','vue sur la tour',54,10,'#fff'); rim('ad2','#7ae8ff',3)
    fill('ad3','#3a1f0a'); txt('ad3','KARAOKÉ',24,26,'#ffb83a',IMP); txt('ad3','insonorisé, promis',50,10,'#fff'); rim('ad3','#ffb83a',3)
    fill('ad4','#c03a40'); ell('ad4',20,10,76,66,'#ffd45a'); txt('ad4','POF !',38,24,'#c03a40',IMP); txt('ad4','la boisson qui fait',76,8,'#fff'); txt('ad4','du bruit',86,8,'#fff')
    fill('ad5','#0a2a1a'); [txt('ad5',c,20+i*29,28,'#6aff9a',IMP) for i,c in enumerate('SUSHI')]; rim('ad5','#6aff9a',3)
    fill('screen1','#0a2a1a'); [lin('screen1',[(4,5+i*5),(4+int(8+R()*32),5+i*5)],'#6aff9a') for i in range(6)]; fill('screen2','#1a3a8a'); txt('screen2','ERREUR',12,10,'#fff'); txt('screen2',':(',25,12,'#fff')
    fill('toilet','#f4f2ea'); ell('toilet',14,6,34,26,'#3f68b8'); pol('toilet',[(12,30),(36,30),(32,58),(16,58)],'#3f68b8')
    fill('bubble','#f4f2ea'); txt('bubble','Le père',18,11,'#a82c38'); txt('bubble','Noël',32,13,'#a82c38'); txt('bubble','revient à 14 h',48,8,'#333'); rim('bubble','#a82c38',2)
    fill('santa','#2f6a3e'); pol('santa',[(14,104),(20,70),(60,70),(66,104)],'#c03a40'); ell('santa',24,30,56,66,'#f0b890'); pol('santa',[(22,50),(58,50),(52,82),(40,90),(28,82)],'#f4f4f0'); pol('santa',[(22,36),(58,36),(66,12),(36,14)],'#c03a40'); rec('santa',20,34,60,41,'#f4f4f0'); ell('santa',62,8,72,18,'#f4f4f0'); [ell('santa',a,44,a+4,48,'#111') for a in(33,44)]; txt('santa','STAGIAIRE',97,10,'#fff'); rim('santa','#f0c44c',3)
    # la grande fresque du hall : la vague et la tour
    x,y,w,hh=SIGNS['mural']
    for j in range(hh):
        for i in range(w): t=j/hh; px[x+i,y+j]=mul(mix(h('#e8b87a'),h('#c8503c'),t),.95+.06*N(i,j,3))
    ell('mural',150,8,206,64,'#f4ecd8'); rec('mural',170,20,184,95,'#1c2230'); rec('mural',188,34,200,95,'#2a3246')
    for k,(b,c) in enumerate(((52,'#3a5a7a'),(64,'#2a4a6a'),(76,'#1c3450'))): pol('mural',[(0,96)]+[(i,b+10*math.sin(i*.05+k*1.7)+4*math.sin(i*.13+k)) for i in range(0,257,4)]+[(256,96)],c); lin('mural',[(i,b+10*math.sin(i*.05+k*1.7)+4*math.sin(i*.13+k)) for i in range(0,257,4)],'#f4ecd8',2)
    fill('diploma','#fbf4e0'); txt('diploma','Diplôme',11,10,'#333'); txt('diploma','de réunion',22,8,'#333'); ell('diploma',38,28,48,38,'#c03a40'); rim('diploma','#6a4a36',3)
    fill('locker','#5a7a94',.08); rim('locker','#3a5468',2); [lin('locker',[(12,10+i*5),(36,10+i*5)],'#3a5468',2) for i in range(4)]; rec('locker',38,46,42,56,'#d8dce0')
    fill('fire','#c03a40'); ell('fire',10,8,30,26,'#fff'); pol('fire',[(20,10),(26,20),(20,24),(14,20)],'#c03a40'); txt('fire','EN CAS',36,8,'#fff'); txt('fire','DE FEU :',45,8,'#fff'); txt('fire','courir',55,9,'#fff')
    fill('numbers','#1c2230'); txt('numbers','58 · 59 · 60 · 61 · 62',12,10,'#ffb83a'); fill('lcd','#1a2a1a'); txt('lcd','24-12  23:59',12,9,'#6aff9a')
    fill('blue','#2a4a8a'); [lin('blue',[(8,8+i*8),(152,8+i*8)],'#4a6aaa') for i in range(11)]; [lin('blue',[(8+i*8,8),(8+i*8,88)],'#4a6aaa') for i in range(19)]; [rec('blue',a,b,c,e,None,'#e8f0ff',2) for a,b,c,e in((20,16,60,80),(68,30,98,80),(106,16,142,80))]; txt('blue','PLAN (À L’ENVERS)',88,8,'#fff'); fill('city','#7a5a4a',.1); [rec('city',8+i*14,80-v,19+i*14,80,'#d8d0c0' if i%2 else '#b8b0a4') for i,v in enumerate((30,46,38,60,26,52,40,34,56,28))]; rim('city','#d2a448',4)
    # ---- la fete deborde : bureaux, cages d'escalier, chantier
    ARI='Arial Bold.ttf'
    def lines(n,rows,col='#222'):   # (texte, hauteur, corps[, couleur[, police]])
        for t,y_,z,*o in rows: txt(n,t,y_,z,o[0] if o else col,o[1] if len(o)>1 else ARI)
    fill('grandprix','#1c1c22'); [rec('grandprix',a*6,b*6,a*6+5,b*6+5,'#f2f0ea') for a in(*range(4),*range(20,24)) for b in range(6) if (a+b)%2]; txt('grandprix','GRAND PRIX',11,15,'#ffd45a',IMP); txt('grandprix','des chaises à roulettes',27,7.6,'#fff')
    for n,a,b,c in(('compta','COMPTABILITÉ','(au pif)','#3f68b8'),('ventes','VENTES','(en baisse, merci)','#3f8a4c'),('sav','SERVICE APRÈS-VENTE','(on rappellera)','#a82c38')): fill(n,c); txt(n,a,14,16 if len(a)<10 else 14 if len(a)<14 else 10,'#fff',IMP); txt(n,b,30,8.5,'#ffe9b0'); rim(n,'#e8e4d8',2)
    fill('oeuf','#f4f2ea'); lines('oeuf',[('QUI A MIS',10,11,'#c03a40',IMP),('UN ŒUF ENTIER',23,10,'#c03a40',IMP),('au micro-ondes ?',38,7.4),('(on cherche',48,7.2,'#666'),('aussi l’étage)',57,7.2,'#666')]); rim('oeuf','#c03a40',2)
    fill('paroles','#26124a',.2,8); [ell('paroles',a,b,a+c,b+c,k) for a,b,c,k in((6,8,10,'#ff7ab8'),(94,6,8,'#7ae8ff'),(88,40,12,'#ffd45a'),(12,44,8,'#6aff9a'))]; lines('paroles',[('« Oh, mon Excel… »',16,8.6,'#ffd45a'),('je t’ai fermé',31,9.5,'#fff'),('sans enregistrer',43,9.5,'#fff'),('(tous ensemble)',56,7.2,'#c8b8ff')])
    def concrete(n,c='#9a9a98'): fill(n,c,.12,5)
    concrete('courage'); lines('courage',[('COURAGE',16,17,'#2f6ab8',HAND),('plus que 62',36,10,'#2f6ab8',HAND)]); concrete('tag'); pol('tag',[(8,40),(18,12),(34,30),(48,8),(62,30),(78,12),(88,40)],'#e84a8a'); pol('tag',[(14,37),(20,20),(34,35),(48,16),(62,35),(76,20),(82,37)],'#ffd45a'); txt('tag','ROI DU PALIER',48,9,'#e84a8a',HAND)
    concrete('fuite'); lines('fuite',[('L’ASCENSEUR',13,14,'#c03a40',HAND),('NOUS MENT',30,14,'#c03a40',HAND),('signé : les genoux',47,7.6,'#333')])
    fill('mur','#c9cbc4',.08,4); lines('mur',[('MUR PROVISOIRE',15,16,'#c03a40',IMP),('depuis 1987',32,11,'#333',HAND),('(ne pas s’attacher)',47,8,'#555')]); lin('mur',[(4,4),(124,4)],'#8a8c88'); lin('mur',[(4,52),(124,52)],'#8a8c88')
    fill('pointeuse','#cfc6ae'); ell('pointeuse',4,4,30,30,'#fff','#333',2); lin('pointeuse',[(17,17),(17,9)],'#111'); lin('pointeuse',[(17,17),(23,20)],'#111'); rec('pointeuse',36,8,50,26,'#2b2b34'); rec('pointeuse',38,10,48,16,'#ff5a40'); rec('pointeuse',10,33,46,36,'#2b2b34')
    fill('mondes','#6a4a36',.14,5)
    for i,(t,a,b) in enumerate((('PARIS',.4,2.2),('TOKYO',3.6,2.2),('CANTINE',0,0),('VENDREDI',5.0,1.0))): cx=20+i*40; ell('mondes',cx-14,4,cx+14,32,'#fff','#222',2); lin('mondes',[(cx,18),(cx+7*math.sin(a),18-7*math.cos(a))],'#111',2); lin('mondes',[(cx,18),(cx+11*math.sin(b),18-11*math.cos(b))],'#111'); txt('mondes',t,41,7.2,'#ffe9b0',cx=cx,wide=39)
    fill('slide','#e8f0ff',.03); lines('slide',[('DIAPO 1 / 247',12,13,'#1a3a8a',IMP),('« Aller à l’essentiel »',28,8.4)]); [rec('slide',12+i*18,64-v,24+i*18,64,c) for i,(v,c) in enumerate(((8,'#c03a40'),(14,'#e07a34'),(6,'#e8b83c'),(24,'#3f8a4c'),(18,'#3f68b8')))]
    fill('objets','#3f68b8'); lines('objets',[('OBJETS',11,12,'#fff',IMP),('TROUVÉS',24,12,'#fff',IMP),('1 chaussette',38,7.4,'#ffe9b0'),('1 stagiaire',48,7.4,'#ffe9b0')]); rim('objets','#fff',2)
    fill('syndicat','#a82c38'); pol('syndicat',[(24,40),(24,24),(30,14),(36,14),(42,24),(42,40)],'#ffe9b0'); [rec('syndicat',25+i*5,14,26+i*5,24,'#a82c38') for i in range(1,4)]; lines('syndicat',[('GRÈVE',51,14,'#ffe9b0',IMP),('dès qu’on aura',63,7.2,'#fff'),('le temps',72,7.2,'#fff')])
    fill('mouille','#f4c430'); pol('mouille',[(16,3),(28,22),(4,22)],'#1c1c22'); txt('mouille','SPLATCH',30,7,'#111',IMP); fill('coffre','#1c2230'); txt('coffre','COFFRE SECRET',10,11.5,'#ffd45a',IMP); txt('coffre','(vide, promis)',21,7,'#fff')
    fill('siecle','#4a2e24',.16,6); txt('siecle','EMPLOYÉS DU SIÈCLE',8,8.6,'#ffe9b0')
    for i,t in enumerate(('l’agrafeuse','la plante','le néon')): a=6+i*46; rec('siecle',a,16,a+40,52,('#8fb4c8','#d8c89a','#9ac8a8')[i]); txt('siecle',t,58,7,'#fff',cx=a+20,wide=46)
    pol('siecle',[(12,44),(12,38),(38,30),(40,36)],'#c03a40'); rec('siecle',12,43,40,46,'#333'); rec('siecle',64,38,80,50,'#b8583a'); [lin('siecle',[(72,38),(72+a,22+abs(a)//2)],'#3f8a4c',2) for a in(-10,-4,4,10)]; rec('siecle',102,30,134,34,'#fff'); [ell('siecle',a,36,a+3,39,'#111') for a in(112,122)]; lin('siecle',[(112,43),(118,46),(125,43)],'#111')
    fill('toise','#f0e8c8'); [lin('toise',[(0,95-i*8),(10 if i%2 else 16,95-i*8)],'#333') for i in range(12)]; [rec('toise',14,b,27,b+1,c) for b,c in((20,'#c03a40'),(52,'#3f68b8'))]
    fill('ad6','#0f3a4a'); [ell('ad6',a,b,a+c,b+c,'#7ae8ff') for a,b,c in((10,8,14),(70,12,9),(20,32,6))]; txt('ad6','PLOUF',32,28,'#fff',IMP); txt('ad6','la piscine du toit',56,8.6,'#7ae8ff'); txt('ad6','(sans toit)',68,8,'#fff'); rim('ad6','#7ae8ff',3)
    fill('ad7','#3a0f12'); [txt('ad7',c,22+i*27,25,'#ffb83a',IMP) for i,c in enumerate('PIZZA')]; rim('ad7','#ffb83a',3)
    fill('allergie','#f4f2ea'); lines('allergie',[('ALLERGÈNES',9,10,'#c03a40',IMP),('gluten : oui',22,7.4),('noix : oui',32,7.4),('patron : oui',42,7.4),('saumon : distant',54,7.4)]); rim('allergie','#3f8a4c',2)
    fill('plage','#7ac0e0'); rec('plage',0,44,111,71,'#e8cf8a'); rec('plage',0,32,111,45,'#3a8ab8'); ell('plage',82,6,100,24,'#ffd45a'); lin('plage',[(24,60),(28,40),(27,22)],'#6a4a36',3); [lin('plage',[(27,22),(27+a,24+b)],'#3f8a4c',3) for a,b in((-16,2),(-10,-10),(12,-8),(18,4))]; txt('plage','VACANCES',52,13,'#c03a40',IMP,76,70); txt('plage','refusées',64,8,'#333',cx=76,wide=70); rim('plage','#fff',3)
    fill('reboot','#14181f'); txt('reboot','SANS REDÉMARRER',9,8,'#6aff9a'); rec('reboot',34,16,62,36,'#26303c'); txt('reboot','2',26,18,'#ff5a40',IMP); txt('reboot','(record battu)',42,7.4,'#fff')
    fill('nacelle','#e8b83c'); txt('nacelle','VITRES PROPRES',11,12,'#111',IMP); txt('nacelle','pause depuis mardi',23,7.8,'#111'); rim('nacelle','#111',2)
    fill('truite','#6a4a36',.2,5); rec('truite',8,4,63,28,'#d8c89a'); ell('truite',18,9,48,23,'#7a9ab0'); pol('truite',[(46,16),(58,8),(58,24)],'#7a9ab0'); ell('truite',22,12,26,16,'#111'); txt('truite','47 cm (avec l’appât)',34,7,'#ffe9b0',wide=71)
    fill('treadmill','#c9a26a',.2,3); txt('treadmill','TAPIS DE COURSE',11,9,'#4a2e24',IMP); txt('treadmill','livré en 1991',24,7.6,'#4a2e24'); txt('treadmill','bonne résolution',37,7.6,'#c03a40',HAND,wide=79)
    im.save(os.path.join(HERE,'atlas.png')); print('atlas ecrit',max(b+d_ for _,b,_,d_ in SIGNS.values()))
