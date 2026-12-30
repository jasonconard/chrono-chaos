"""Planche de textures de Karaoke-cho : 1024 x 2048. python3 atlas.py ecrit atlas.png
En haut, 96 matieres de 64 x 64 (2 m x 2 m) ; en dessous, les enseignes et affiches, toutes en japonais, rangees toutes seules ;
en bas a gauche, les deux facades de l'avenue vues par les flaques (STRIP) ; en bas a droite, les quatre images des ecrans geants (FRAMES).
karaoke.py lit CELLS et SIGNS ; HIGH sert a town/part.py et castle/skin.py. Le texte de chaque enseigne est traduit dans docs/maps.md."""
import glob,json,math,os,random,sys
HERE=os.path.dirname(os.path.abspath(__file__)); HIGH=2048
sys.path.append(os.path.join(HERE,'..','decors'))
from planche import fitted
CELLS='''tilea tileb tilec tiled concrete concrete2 plaster panelw asphalt cobble pave puddle tar roofgreen checker tilew
wood woodr dark beam plank metal corrug corrugb iron rust steel chrome black white rubber glass
red blue green yellow pink purple orange cream cyan navy gold grey taxi lit litb litp
neonr neonb neong neonp neony neonw neonc tatami carpetr carpetb carpeta tileblue tileg shoji cloth sack
leaf soil crateb cratey cardboard brick brick2 stone octo octob sucker copper brass sky1 sky2 sky3
grime duct vent grille mesh shutter awnr awnb awng marblef parquet line braille manhole water foam'''.split()
def cell(n): i=CELLS.index(n); return (i%16*64,i//16*64)
# (les deux facades : 8 pixels par metre, 56 m x 14 m) ; (les ecrans : 10,6 m x 4,6 m)
STRIP=(448,112); BOTTOM=HIGH-2*STRIP[1]; FRAMES=[(512+256*i,BOTTOM+112*j,256,112) for j in(0,1) for i in(0,1)]
F_=(46,236); L_=(400,66)
WANT=dict(jeux=L_,ramen=(330,72),hotel=L_,superette=(480,46),tako=(270,74),cafe=(176,54),fleurs=(176,54),karaoke=(116,236),portique=(336,88),panneau=(176,84),passr=(320,56),passb=(320,56),**{'jeux-haut':(384,68)},
    **{n:F_ for n in('jeux-drapeau','peluches','sushi','pharmacie','karaoke-drapeau','hotel-drapeau','parapluies')},**{n:(48,176) for n in('bar','dentiste','voyante','voyages','mahjong','bains','ronfleurs','lunettes','clefs','grillades','disques')},
    distri1=(72,76),distri2=(72,76),kiosque=(150,30),echoppe=(150,30),revues=(96,64),plaque=(48,24),libre=(48,18),regle=(64,88),chat=(64,88),fete=(64,88),silence=(64,88),perdu=(64,88),menu=(64,88),concert=(64,88),nonaff=(64,30),ouvert=(56,24),complet=(56,24),stop=(64,192),
    noren1=(128,44),noren2=(128,44),noren3=(128,44),lant1=(40,48),lant2=(40,48),lant3=(40,48),oeil=(48,48),oeil2=(48,48),bouche=(48,48),porte=(64,128),rideau=(128,128),graff1=(120,56),graff2=(120,56),cadran=(48,48),clim=(64,48),
    f1=(64,56),f2=(64,56),f3=(64,56),f4=(64,56),f5=(64,56),f6=(64,56),vert1=(32,96),vert2=(32,96),vert3=(32,96),vert4=(32,96),train=(256,72),sol=(128,64),
    # (dedans)
    capsule=(72,52),pinces=(96,72),pinceo=(96,40),borne1=(60,48),borne2=(60,48),borne3=(60,48),borne4=(60,48),flanc=(40,80),pas=(64,64),rythme=(96,96),peau=(48,48),lots=(96,40),consigne=(48,64),mangas=(96,72),bouteilles=(128,64),bento=(96,48),boissons=(96,80),caisse=(64,28),
    tarif=(80,96),paroles=(128,72),paroles2=(128,72),reglement=(96,80),menusushi=(128,48),menuramen=(128,48),neonbar=(128,40),neonjeu=(144,40),neonchant=(144,40),sortie=(48,20),bain=(112,56),micro=(64,64),carte=(48,32),toilettes=(48,28),etages=(48,96),etages2=(48,96),etages3=(48,96),etages4=(48,96),promo=(96,32),
    cordon=(160,12),craie=(64,64),indice1=(20,20),indice2=(20,20),indice3=(20,20),ronde=(64,20),devise=(128,36),blason=(48,48),grade=(48,16),daruma=(24,22),pan1=(32,100),pan2=(32,100),pan3=(32,100),pan4=(32,100),
    menu1=(72,132),menu2=(72,132),menu3=(72,132),ardoise1=(48,68),ardoise2=(48,68),totem1=(38,150),totem2=(38,150),totem3=(38,150),totem4=(38,150),nobori1=(36,128),nobori2=(36,128),nobori3=(36,128),nobori4=(36,128),nobori5=(36,128),nobori6=(36,128),fanion1=(42,88),fanion2=(42,88),koban=(24,40),egout=(56,56))
SIGNS=fitted(WANT,386,1024,BOTTOM-2)
if __name__=='__main__':
    from PIL import Image,ImageDraw,ImageFilter,ImageFont
    random.seed(31); im=Image.new('RGB',(1024,HIGH),'#1c1a28'); px=im.load(); d=ImageDraw.Draw(im); d.fontmode='1'; R=random.random; pi=math.pi
    ttf=lambda q:next(f for f in glob.glob('/System/Library/Fonts/*.ttc') if f.endswith(q)); FONT=dict(go=(ttf('W8.ttc'),0),gras=(ttf('W9.ttc'),0),fin=(ttf('W6.ttc'),0),rond=(next(f for f in glob.glob('/System/Library/Fonts/*ProN W4.ttc')),0),min=(next(f for f in glob.glob('/System/Library/Fonts/*ProN.ttc')),2))
    F=lambda size,n='go':ImageFont.truetype(FONT[n][0],size,index=FONT[n][1])
    def h(c): return tuple(int(c[i:i+2],16) for i in(1,3,5)) if isinstance(c,str) else c
    def mul(c,k): return tuple(max(0,min(255,int(v*k))) for v in h(c))
    def mix(a,b,k): return tuple(int(p+(q-p)*k) for p,q in zip(h(a),h(b)))
    noise=[[R() for _ in range(64)] for _ in range(64)]; N=lambda x,y,s=1:noise[int(y//s)%64][int(x//s)%64]
    def paint(n,f):
        X,Y=cell(n)
        for y in range(64):
            for x in range(64): px[X+x,Y+y]=h(f(x,y))
    def plain(c,amp=.12,s=2): return lambda x,y:mul(c,1-amp/2+amp*N(x,y,s))
    def tiles(c,joint,w,t,amp=.16,shift=0): return lambda x,y:mul(joint,.9+.2*N(x,y,2)) if (x+(y//t%2)*shift)%w==w-1 or y%t==t-1 else mul(c,(1-amp/2+amp*noise[y//t%64][(x+(y//t%2)*shift)//w%64])*(1.12 if y%t==0 else 1)+.04*N(x,y))
    # ---- murs : les petits carreaux des immeubles japonais, le beton, la tole
    paint('tilea',tiles('#4a5478','#2c3048',16,8,.2,8)); paint('tileb',tiles('#8a5a48','#4a3434',16,8,.26,8)); paint('tilec',tiles('#a8a294','#6a665e',8,8,.14)); paint('tiled',tiles('#3a2c48','#221a2e',16,16,.2))
    form=lambda c:lambda x,y:mul(c,.6) if (x%32-16)**2+(y%32-16)**2<4 else mul(c,.8) if x%64==0 or y%32==0 else mul(c,.88+.14*N(x,y,5)+.05*N(x,y))
    paint('concrete',form('#84828c')); paint('concrete2',form('#6a6878')); paint('plaster',plain('#b4a894',.14,4)); paint('panelw',lambda x,y:mul('#ccd4dc',.62 if x%32==0 or y%32==0 else 1.05 if x%32==1 or y%32==1 else .93+.05*N(x,y,6)))
    # ---- sols (les cinq du milieu sont mouilles)
    paint('asphalt',lambda x,y:mul('#363a4a',(.80+.26*N(x,y)+.10*N(x,y,6))*(1.4 if N(x,y)>.95 else 1)))
    paint('cobble',lambda x,y:mul('#5a5c6c',(.6 if (x+(y//16%2)*8)%16==0 or y%16==0 else .84+.2*noise[y//16*5][(x+(y//16%2)*8)//16*3%64]+.08*N(x,y,2)))); paint('pave',lambda x,y:mul('#77747e',.68 if x%32==0 or y%32==0 else .86+.14*noise[y//32*7][x//32*9]+.10*N(x,y,2)))
    paint('puddle',lambda x,y:mul('#1e2540',1.0+.14*N(x,y,5))); paint('tar',lambda x,y:mul('#4a4a56',(.8+.26*N(x,y,2)+.1*N(x,y,7))*(.74 if x%64<2 else 1))); paint('roofgreen',lambda x,y:mul('#4f7a68',(.82+.16*N(x,y,3)+.1*N(x,y,8))*(.78 if x%64<2 or y%64<2 else 1)))
    paint('checker',lambda x,y:mul('#d8d4cc' if (x//16+y//16)%2 else '#2c2838',.92+.1*N(x,y,3))); paint('tilew',tiles('#d4dcde','#94a0a8',16,16,.08))
    # ---- bois, metal
    def boards(c,w=8,seam=.5,amp=.24): return lambda x,y:mul(c,seam if y%w==0 or (x+(y//w)*23)%64==0 else 1-amp/2+amp*N(x//6,y)*.7+amp*.5*N(y//w,3))
    paint('wood',boards('#9a6a42')); paint('woodr',boards('#7a3a30')); paint('dark',boards('#43302e')); paint('beam',boards('#5a463c',16)); paint('plank',boards('#7e6450',10)); paint('parquet',boards('#a87a50',8,.7)); paint('metal',lambda x,y:mul('#8a92a0',.7 if x%32==0 else .92+.1*N(x,y,4)))
    paint('corrug',lambda x,y:mul('#7e8896',.68+.36*abs(math.sin(x*pi/8)))); paint('corrugb',lambda x,y:mul('#4a6a86',(.66+.38*abs(math.sin(x*pi/8)))*(.8 if N(x,y,6)>.9 else 1)))
    for n,c in dict(iron='#4c505c',steel='#9aa2ae',chrome='#c8d2da',black='#1c1b26',white='#e8e8ea',rubber='#26262e',glass='#33465e',red='#b83038',blue='#2f5fb0',green='#2f8a5a',yellow='#e0b030',pink='#e0609a',purple='#6a4aa0',orange='#d8702c',cream='#e8dcc0',cyan='#3aa8b8',navy='#26305a',gold='#c89a3c',grey='#8c8c96',taxi='#2f6f52',cloth='#b8a890',sack='#8c7a5c',soil='#4a382c',octo='#c83a3a',octob='#8f2630',sucker='#f0b8a0',copper='#b0683c',brass='#c0983e',water='#4ab0c0',foam='#e0f0f4').items(): paint(n,plain(c,.12,3))
    paint('rust',lambda x,y:mix(mul('#6a5a58',.9+.2*N(x,y,2)),'#8a4a2c',.7 if N(x,y,6)*.6+N(x,y,2)*.4>.55 else 0))
    for n,c in dict(lit='#ffe2a0',litb='#b8e4ff',litp='#ffb0dc',neonr='#ff4a4a',neonb='#4a8cff',neong='#5aff9a',neonp='#ff6ac8',neony='#ffd84a',neonw='#f4faff',neonc='#4af0ff').items(): paint(n,plain(c,.04,4))
    paint('tatami',lambda x,y:mul('#2f4a3c' if x%64<3 else '#a8a868',.88+.16*(y%2)+.06*N(x//4,y))); paint('carpetr',plain('#7a2a3a',.24,1)); paint('carpetb',plain('#2c3a6a',.24,1)); paint('carpeta',lambda x,y:h('#ff5ab0') if N(x,y,4)>.93 else h('#4ad8f0') if N(x+9,y+5,4)>.94 else mul('#2a2048',.85+.3*N(x,y)))
    paint('tileblue',tiles('#5a9ac0','#d0e0e8',8,8,.24)); paint('tileg',tiles('#5a9a82','#cfe0d4',8,8,.2)); paint('shoji',lambda x,y:h('#5a3c2c') if x%16<2 or y%21<2 else mul('#fff0cc',.94+.06*N(x,y,4)))
    paint('leaf',lambda x,y:mul('#3a7a44',.6+.7*N(x,y,3))); crate_=lambda c:lambda x,y:mul(c,.45 if 4<x%16<12 and 5<y%16<11 else .8 if y%16==0 else 1); paint('crateb',crate_('#2f68b8')); paint('cratey',crate_('#d8a83a')); paint('cardboard',lambda x,y:mul('#b08a5c',.8 if 29<y<34 else .94+.08*N(x,y,3)))
    paint('brick',tiles('#8a4438','#4a3438',10,5,.3,5)); paint('brick2',tiles('#5c5868','#34323e',10,5,.24,5)); paint('stone',tiles('#7c7a86','#504e5a',32,16,.2,16)); paint('marblef',lambda x,y:mul('#3c3a4c',.7 if x%32==0 or y%32==0 else 1.4 if abs((x+10*math.sin(y/6.))%24-12)<.8 else .94+.08*N(x,y,5)))
    # les tours au loin : des fenetres de 3 pixels
    def tower(base,colors,p,seed):
        q=random.Random(seed); W=[[q.random() for _ in range(16)] for _ in range(16)]
        return lambda x,y:h(colors[int(W[y//4][x//4]*97)%len(colors)]) if 0<x%4<3 and 0<y%4<3 and W[y//4][x//4]<p else mul(base,.9+.2*N(x,y,3))
    paint('sky1',tower('#1a1e3c',['#ffd890','#fff0c0','#a8d0ff'],.34,1)); paint('sky2',tower('#231f42',['#ffc870','#ff9ad0','#c0e8ff'],.26,2)); paint('sky3',tower('#161a34',['#b8d8ff','#e8f4ff'],.42,3))
    # ---- details
    paint('grime',plain('#4c463e',.4,2)); paint('duct',lambda x,y:mul('#a0a6ae',.7 if y%16==0 else 1.1 if y%16==1 else .94+.06*N(x,y,4))); paint('vent',lambda x,y:mul('#7a828e',.4 if y%6<2 else 1)); paint('grille',lambda x,y:mul('#8a929e',.35 if x%5 and y%5 else 1)); paint('mesh',lambda x,y:mul('#5c6470',.4 if (x+y)%8>1 and (x-y)%8>1 else 1)); paint('shutter',lambda x,y:mul('#7c8a98',.62+.42*(y%8)/8))
    for n,a in dict(awnr='#c03a3e',awnb='#2f68a8',awng='#3a8a5a').items(): paint(n,lambda x,y,a=a:mul(a if x//8%2 else '#e8e0d0',.92+.08*N(x,y,3)))
    def cover(x,y):
        """la plaque d'egout de l'editeur, en petit, au milieu de sa case"""
        u,v=x-31.5,y-31.5; r=math.hypot(u,v); t=math.atan2(v,u)+math.pi/2; petal=min(math.hypot(u-5*math.sin(2*math.pi*k/5),v+5*math.cos(2*math.pi*k/5)) for k in range(5))
        if r>9.6: return mul('#5c6170',.94+.12*N(x,y))
        if r<1.8: return mul('#d8b458',1)
        if petal<2.7: return mul('#a85c7c',1)
        return mul('#7c8292' if r>7.4 and int(t*12/math.pi)%2 else '#2f3340',1)
    paint('line',lambda x,y:mix('#d8d8d8','#4a4e5c',.7 if N(x,y,2)>.84 else 0)); paint('braille',lambda x,y:mul('#d8a82c',1.2 if (x%8-4)**2+(y%8-4)**2<5 else .82 if x%32==0 or y%32==0 else .95)); paint('manhole',cover)
    # ---- outils des enseignes
    def rec(n,a,b,c,e,col): x,y,_,_=SIGNS[n]; d.rectangle((x+a,y+b,x+c,y+e),fill=h(col))
    def ell(n,a,b,c,e,col): x,y,_,_=SIGNS[n]; d.ellipse((x+a,y+b,x+c,y+e),fill=h(col))
    def fill(n,c,amp=.06,s=3):
        x,y,w,t=SIGNS[n]
        for j in range(t):
            for i in range(w): px[x+i,y+j]=mul(c,1-amp/2+amp*N(i,j,s))
    def rim(n,col,w=2,e=0): x,y,a,b=SIGNS[n]; d.rectangle((x+e,y+e,x+a-1-e,y+b-1-e),outline=h(col),width=w)
    faults=[]
    def stamp(n,mask,col,halo=None,core=None):
        """ecrit un masque : le halo du neon, le tube, puis son coeur"""
        X,Y,w,t=SIGNS[n]; soft=mask.convert('L').filter(ImageFilter.GaussianBlur(4)).load(); q=mask.load(); thin=mask.convert('L').filter(ImageFilter.MinFilter(3)).load()
        for j in range(t):
            for i in range(w):
                if q[i,j]: px[X+i,Y+j]=h(core) if core and thin[i,j]>128 else h(col)
                elif halo: px[X+i,Y+j]=mix(px[X+i,Y+j],halo,min(.75,soft[i,j]/255*1.1))
    def text(n,t,y,size,col,font='go',x=None,fit=None,**k):
        """une ligne ; centree si x manque"""
        X,Y,w,tall=SIGNS[n]; fit=fit or w-6; f=F(size,font)
        while f.getlength(t)>fit: size-=1; f=F(size,font)
        a=round((w-f.getlength(t))/2) if x is None else x; m=Image.new('1',(w,tall),0); q=ImageDraw.Draw(m); q.fontmode='1'; box=q.textbbox((0,0),t,font=f); q.text((a,y-box[1]),t,font=f,fill=1)
        if size<9: faults.append((n,t,'trop petit',size))
        if a+box[0]<0 or a+box[2]>w or y+box[3]-box[1]>tall: faults.append((n,t,'coupe'))
        stamp(n,m,col,**k)
    def vert(n,t,col,font='go',y0=8,y1=None,**k):
        """de haut en bas : le trait long se redresse, les petits kanas montent a droite"""
        X,Y,w,tall=SIGNS[n]; y1=y1 or tall-8; step=(y1-y0)/len(t); size=int(min(step*.98,w-8)); f=F(size,font); m=Image.new('1',(w,tall),0); q=ImageDraw.Draw(m); q.fontmode='1'
        for i,c in enumerate(t):
            cx,cy=w/2,y0+step*(i+.5)
            if c==' ': continue
            if c in'ー〜': s=Image.new('1',(size+8,size+8),0); b=ImageDraw.Draw(s); b.fontmode='1'; b.text((4+size/2,4+size/2),c,font=f,fill=1,anchor='mm'); s=s.transpose(Image.Transpose.ROTATE_270); m.paste(1,(int(cx-s.width/2),int(cy-s.height/2)),s); continue
            o=size*.12 if c in'ぁぃぅぇぉっゃゅょァィゥェォッャュョ' else 0; q.text((cx+o,cy-o),c,font=f,fill=1,anchor='mm')
        if size<12: faults.append((n,t,'trop petit',size))
        stamp(n,m,col,**k)
    NEON=dict(r=('#ff5a50','#ffd8c8'),p=('#ff62bc','#ffe0f4'),b=('#4a90ff','#dcecff'),c=('#3ae8ff','#e4fdff'),g=('#54f08c','#e4ffee'),y=('#ffc83a','#fff4cc'),w=('#f0f6ff','#ffffff'))
    def tube(c): return dict(col=NEON[c][0],core=NEON[c][1],halo=NEON[c][0])
    def night(n,c,bg='#141226'): fill(n,bg,.1); rim(n,NEON[c][0],2,2)
    def lamp(n,bg,edge): fill(n,bg,.04,5); rim(n,edge,3)
    def bulbs(n,cols):
        _,_,w,t=SIGNS[n]; i=0
        for a in range(4,w-4,9):
            for b in(3,t-6): rec(n,a,b,a+3,b+2,cols[i%len(cols)]); i+=1
    # ---- a plat : le nom de chaque lieu
    night('jeux','p'); text('jeux','ゲームセンター',10,34,x=12,fit=236,**tube('p')); text('jeux','ハズレ',8,48,x=254,fit=138,font='gras',**tube('y'))
    fill('jeux-haut','#e8328c',.05); bulbs('jeux-haut',('#fff0a0','#ff9ad0')); text('jeux-haut','あと一回だけ!',12,48,'#ffffff','gras')
    fill('ramen','#a81e28',.08); rim('ramen','#ffd070',3); text('ramen','らーめん',10,30,'#ffe8b0','min',x=12,fit=130); text('ramen','大ため息',11,46,'#ffffff','min',x=138,fit=182)
    rec('ramen',14,48,130,51,'#ffd070'); text('ramen','深夜まで',54,12,'#ffd070','go',x=40)
    fill('tako','#f0d8a8',.06); rim('tako','#a8322c',4); text('tako','たこ釜',10,52,'#b82a2a','gras',x=66,fit=160); ell('tako',10,14,56,52,'#c83a3a'); [ell('tako',12+i*11,46,22+i*11,64,'#c83a3a') for i in range(4)]; [ell('tako',a,24,a+12,38,'#ffffff') for a in(18,36)]; [ell('tako',a,28,a+5,36,'#1c1b26') for a in(23,38)]
    night('hotel','c'); text('hotel','カプセルホテル',9,30,x=12,fit=226,**tube('c')); text('hotel','寝返り不可',11,30,x=246,fit=144,**tube('y')); text('hotel','一泊ぎりぎり',46,13,'#e8f8ff','fin',x=80)
    fill('superette','#f4f8f4',.03); rec('superette',0,0,479,6,'#e8762c'); rec('superette',0,39,479,45,'#2f8a5a'); text('superette','ネムラナイ',10,28,'#2f7a50','gras',x=120,fit=180); text('superette','24時間',11,24,'#e8762c','go',x=14,fit=96); text('superette','コンビニ',12,22,'#2f7a50','rond',x=330,fit=130)
    fill('cafe','#4a2c22',.12); rim('cafe','#ffcf7a',2); text('cafe','喫茶 夜更かし',14,26,'#ffcf7a','min'); lamp('fleurs','#f4fff0','#3a9a5a'); text('fleurs','花',8,38,'#e0508a','min',x=14); text('fleurs','おわび用あり',18,20,'#2f7a4a','rond',x=60,fit=108)
    night('karaoke','p','#1c0f2c'); vert('karaoke','カラオケ',y0=12,y1=190,**tube('p')); text('karaoke','高音注意',202,20,**tube('c'))
    fill('portique','#a82430',.06); rim('portique','#ffd84a',4); rim('portique','#ffe890',1,8); bulbs('portique',('#fff4c0','#ffb050')); text('portique','カラオケ町',13,46,fit=292,font='gras',**tube('y')); text('portique','一番街 夜はこれから',64,14,'#ffffff','go')
    fill('panneau','#ece8dc',.08); rim('panneau','#5a5a68',3); text('panneau','広告募集中',14,30,'#2f5fb0','go'); text('panneau','(三年前から)',54,16,'#7a7a86','rond')
    fill('passr','#c02c38',.05); bulbs('passr',('#ffe890','#ffffff')); text('passr','ようこそ 眠らない町へ',14,28,'#ffffff','go'); fill('passb','#2348a0',.05); bulbs('passb',('#a8e8ff','#ffffff')); text('passb','今夜もおつかれさま',14,28,'#ffffff','go')
    # ---- en drapeau
    for n,t,c,bg in(('jeux-drapeau','あそび館','b','#101634'),('karaoke-drapeau','歌い放題','p','#200f2c'),('hotel-drapeau','カプセル','c','#0c1c2c')): night(n,c,bg); vert(n,t,y0=12,y1=224,**tube(c))
    for n,t,bg,ink,edge,f in(('peluches','ぬいぐるみ','#ffd23a','#d8306a','#ffffff','rond'),('sushi','すし処 涙目','#f4ecd8','#1c1b26','#b82a2a','min'),('pharmacie','くすり','#f0fff4','#1f8a50','#2fb86a','gras'),('parapluies','忘れ傘専門','#2f5fc0','#ffffff','#a8d8ff','go'),('bar','酒場六席','#0f2430','#6af0ff','#3ac8e0','min'),('dentiste','夜間歯科','#f0fff8','#1f7a6a','#4ad0a0','go'),('voyante','占い大体','#4a1c6a','#ffd0f4','#ff8ae0','min'),('voyages','近所旅行','#e8f4ff','#1f58b0','#4a90ff','go'),
        ('mahjong','将棋囲碁','#1f5a3c','#f0ffe0','#6af09a','min'),('bains','ゆ熱すぎ','#1f6a90','#ffffff','#8ae8ff','rond'),('ronfleurs','耳栓専門','#ffc040','#3a2418','#fff0b0','gras'),('lunettes','めがね','#e8f0ff','#1f3fa0','#4a80ff','rond'),('clefs','合鍵五分','#ffd84a','#1c1b26','#ffffff','go'),('grillades','やきとり','#c82a2a','#fff0c0','#ffd070','min'),('disques','中古盤屋','#e83a94','#ffffff','#ffd0ec','gras')): lamp(n,bg,edge); vert(n,t,ink,f)
    # ---- la rue
    for n,bg,a,b,A,B in(('distri1','#c8303a','つめた〜い','あったか〜い','#2f78d8','#d84a2c'),('distri2','#e4ecf4','ハズレなし','当たりもなし','#2f8a5a','#8a3a90')):
        fill(n,bg,.05); rec(n,4,4,67,54,'#f8fcff')
        for r in range(3):
            for i in range(7): c=random.choice(('#d83a3a','#2f68c8','#2f9a5a','#e8b030','#f0f0f0','#5a3a2c','#e870a8')); rec(n,7+i*9,6+r*17,12+i*9,16+r*17,c); rec(n,7+i*9,9+r*17,12+i*9,11+r*17,'#ffffff')
        [(rec(n,5,18+k*17,66,28+k*17,'#ffffff'),text(n,t,19+k*17,9,c,'fin',fit=58)) for k,(t,c) in enumerate(((a,A),(b,B)))]; rec(n,8,60,40,70,'#1c1b26'); rec(n,50,58,62,64,'#3a3a48'); rec(n,54,67,58,70,'#ffd84a')
    fill('kiosque','#2f8a5a',.05); text('kiosque','売店 昨日の新聞',5,18,'#ffffff','go'); fill('echoppe','#a82a30',.08); text('echoppe','おでん 熱いよ',4,20,'#ffe8b0','min')
    fill('revues','#3a2c28'); [(rec('revues',3+i*15,3+r*20,15+i*15,20+r*20,c:=random.choice(('#e8d060','#d86080','#60a8d8','#e8e8e0','#70b880'))),rec('revues',5+i*15,5+r*20,13+i*15,8+r*20,'#ffffff'),rec('revues',5+i*15,11+r*20,11+i*15,12+r*20,'#1c1b26')) for i in range(6) for r in range(3)]
    fill('plaque','#2f7a50'); rim('plaque','#ffffff',1); text('plaque','町 五〇〇',2,9,'#ffffff','fin'); text('plaque','・7-89',12,11,'#ffffff','go'); fill('libre','#241418'); text('libre','回送中',2,14,'#ff8a3a','go')
    # affiches
    def poster(n,bg,ink,rows,edge=None):
        fill(n,bg,.08); edge and rim(n,edge,3)
        for t,y,s,*f in rows: text(n,t,y,s,ink,f[0] if f else 'go')
    poster('regle','#f4f0e4','#1f4a8a',(('お願い',5,17,'gras'),('走らない',26,13),('撃たない',42,13),('転ばない',58,13),('全部無理',74,10,'fin')),'#1f4a8a'); poster('chat','#fff4d0','#8a2a2a',(('迷い猫',4,18,'gras'),('名はもち',60,12),('態度大きめ',75,10,'fin'))); ell('chat',18,28,46,56,'#e8943a'); [d.polygon([(SIGNS['chat'][0]+a,SIGNS['chat'][1]+34),(SIGNS['chat'][0]+a+4,SIGNS['chat'][1]+22),(SIGNS['chat'][0]+a+10,SIGNS['chat'][1]+32)],fill=h('#e8943a')) for a in(19,35)]; [rec('chat',a,38,a+3,42,'#1c1b26') for a in(25,36)]
    poster('fete','#2a2468','#ffe890',(('盆踊り',58,17,'min'),('雨でも踊る',76,10,'fin')),'#ffd070'); [[d.line((SIGNS['fete'][0]+cx,SIGNS['fete'][1]+cy,SIGNS['fete'][0]+cx+r*math.cos(i*pi/6),SIGNS['fete'][1]+cy+r*math.sin(i*pi/6)),fill=h(c)) for i in range(12)] for cx,cy,r,c in((22,22,14,'#ff8ab0'),(44,34,12,'#7af0ff'))]
    poster('silence','#e8f0ff','#1c2a5a',(('静かに',6,18,'gras'),('隣が',32,16),('歌ってます',54,12)),'#c8303a'); poster('perdu','#fffbe8','#1c1b26',(('落とし物',5,14,'gras'),('終電',28,24,'min'),('見つけた方は',60,10,'fin'),('駅まで',74,11,'fin'))); poster('menu','#5a2a20','#ffe8c0',(('お品書き',4,13,'min'),('並 八百円',24,12),('大 九百円',40,12),('特大 無理',56,12),('水 熱い',72,12)),'#d8a050')
    poster('concert','#e83a78','#ffffff',(('音痴祭',6,18,'gras'),('出場者',56,14),('全員優勝',73,13)),'#ffd84a'); ell('concert',22,26,42,46,'#fff0a0'); rec('concert',30,42,34,54,'#fff0a0')
    fill('nonaff','#fff8f0'); rim('nonaff','#c8303a',2); text('nonaff','貼紙禁止',8,15,'#c8303a','gras'); lamp('ouvert','#fff0c0','#c8303a'); text('ouvert','営業中',4,16,'#c8303a','go'); lamp('complet','#d8e8ff','#2f4a9a'); text('complet','満席',4,16,'#2f4a9a','go')
    for n,t,bg,ink in(('noren1','らーめん','#a82430','#ffffff'),('noren2','ゆ','#24427a','#ffffff'),('noren3','すし','#26304e','#f4ecd8')): fill(n,bg,.1); [rec(n,i*32-1,10,i*32,43,mul(bg,.5)) for i in(1,2,3)]; [text(n,c,8,30,ink,'min',x=int((i+.5)*128/len(t)-15)) for i,c in enumerate(t)]
    for n,t in(('lant1','麺'),('lant2','祭'),('lant3','鮨')): fill(n,'#ff6a4a' if n!='lant2' else '#ffe0a0',.04); [rec(n,0,j,39,j,'#d84a30' if n!='lant2' else '#d8a860') for j in range(3,48,6)]; text(n,t,9,30,'#1c1b26','min')
    for n,c in(('oeil','#ffffff'),('oeil2','#ffd84a')): fill(n,'#c83a3a'); ell(n,2,2,45,45,'#1c1b26'); ell(n,4,4,43,43,c); ell(n,15,14,35,38,'#1c1b26'); ell(n,18,17,25,24,'#ffffff')
    fill('bouche','#c83a3a'); ell('bouche',2,2,45,45,'#8f2630'); ell('bouche',9,9,38,38,'#140c14')
    fill('porte','#5c6470',.08); rim('porte','#3a3e48',3); rec('porte',10,14,53,54,'#4c525e'); rec('porte',10,64,53,114,'#4c525e'); ell('porte',50,58,57,65,'#c8d2da'); fill('rideau','#7c8a98'); [rec('rideau',0,j,127,j+2,'#5a6674') for j in range(0,128,8)]; text('rideau','本日休業',26,26,'#2a3040','go'); text('rideau','明日もたぶん',64,16,'#2a3040','rond')
    for n,t,a,b in(('graff1','ねむい','#ff6ac8','#4af0ff'),('graff2','腹へった','#ffd84a','#ff5a4a')): fill(n,'#6a6878',.14,5); text(n,t,15,34,b,'rond',x=3,fit=112); text(n,t,12,34,a,'rond',x=6,fit=112)
    fill('cadran','#f4f0e0'); ell('cadran',1,1,46,46,'#1c1b26'); ell('cadran',4,4,43,43,'#fff8e0'); d.line([(SIGNS['cadran'][0]+q[0],SIGNS['cadran'][1]+q[1]) for q in((24,10),(24,24),(34,30))],fill=h('#1c1b26'),width=2)
    fill('clim','#c4ccd2',.05); rim('clim','#8a929a',2); ell('clim',5,5,43,43,'#4c545e'); [ell('clim',5+k,5+k,43-k,43-k,'#8a949e' if k%8 else '#3a424c') for k in range(4,18,4)]; [rec('clim',48,j,59,j+1,'#8a929a') for j in range(8,42,5)]
    # fenetres allumees ou non, sans personne
    fr='#2a2c38'
    for n,bg in dict(f1='#ffdf98',f2='#ffc878',f3='#26304a',f4='#c8e8ff',f5='#fff0c8',f6='#2c2844').items():
        fill(n,bg,.05,4)
        if n=='f1': [rec(n,a,3,b,52,'#e08a5a') for a,b in((3,15),(48,60))]; [rec(n,a,3,a,52,'#b86a44') for a in(7,11,52,56)]
        if n=='f2': [rec(n,3,j,60,j,'#c88a4a') for j in range(4,40,3)]
        if n in('f3','f6'): [d.line((SIGNS[n][0]+a,SIGNS[n][1]+4,SIGNS[n][0]+a-14,SIGNS[n][1]+50),fill=h('#46587c'),width=3) for a in(26,54)]
        if n=='f4': rec(n,6,34,58,37,'#6a5a50'); [rec(n,8+i*7,34-t,12+i*7,33,c) for i,(t,c) in enumerate(((14,'#c84a4a'),(18,'#4a6ac8'),(12,'#e8b84a'),(16,'#4a9a6a'),(18,'#8a4aa0'),(10,'#e88a4a'),(15,'#c84a4a')))]
        if n=='f5': [rec(n,a,3,a+1,52,'#8a6444') for a in range(8,60,9)]; [rec(n,3,b,60,b+1,'#8a6444') for b in(14,27,40)]
        rim(n,fr,3); rec(n,31,2,33,53,fr)
    for n,t,bg,ink in(('vert1','三階 空室','#f0f4ff','#1f3f90'),('vert2','整骨院','#e8fff0','#1f7a4a'),('vert3','貸会議室','#fff4c0','#a83a1c'),('vert4','深夜喫茶','#3a1c50','#ffc8f0')): lamp(n,bg,ink); vert(n,t,ink,'go',5,91)
    # la rame : bandes et fenetres allumees ; le marquage au sol
    fill('train','#c8d0d8',.04); rec('train',0,48,255,56,'#e8762c'); rec('train',0,58,255,60,'#2f8a5a'); [rec('train',8+i*31,12,30+i*31,38,'#fff0b8') for i in range(8)]; [rec('train',8+i*62,8,24+i*62,64,'#dfe8f0') for i in range(1,4)]; [rec('train',11+i*62,12,21+i*62,38,'#fff0b8') for i in range(1,4)]
    fill('stop','#363a4a',.3,1); vert('stop','止まれ','#dcdcdc','gras',6,186); fill('sol','#363a4a',.3,1); text('sol','のろのろ',14,30,'#dcdcdc','gras')
    # ---- dedans
    fill('capsule','#e8ecf0',.04); d.rounded_rectangle((SIGNS['capsule'][0]+5,SIGNS['capsule'][1]+5,SIGNS['capsule'][0]+66,SIGNS['capsule'][1]+46),9,fill=h('#ffe0a8'),outline=h('#8a96a4'),width=3); rec('capsule',9,34,62,43,'#f8f8ff'); rec('capsule',9,36,40,43,'#5a8ac8'); rec('capsule',46,30,60,36,'#ffffff'); rec('capsule',12,12,30,24,'#24304a'); rec('capsule',14,14,28,22,'#6ad0ff')
    fill('pinces','#f8d8ec',.03); q=random.Random(5)
    for i in range(34): x_,y_=q.randrange(2,82),q.randrange(38,60); c=q.choice(('#ff8ab8','#7ac8f0','#ffd84a','#8ae0a0','#c8a0f0','#ffffff')); ell('pinces',x_,y_,x_+12,y_+11,c); ell('pinces',x_+1,y_-3,x_+4,y_+1,c); ell('pinces',x_+8,y_-3,x_+11,y_+1,c); rec('pinces',x_+3,y_+4,x_+4,y_+5,'#1c1b26'); rec('pinces',x_+8,y_+4,x_+9,y_+5,'#1c1b26')
    rec('pinces',0,4,95,5,'#8a92a0'); rec('pinces',46,5,47,18,'#8a92a0'); [d.line((SIGNS['pinces'][0]+47,SIGNS['pinces'][1]+18,SIGNS['pinces'][0]+47+k,SIGNS['pinces'][1]+28),fill=h('#6a727e'),width=2) for k in(-7,0,7)]; [d.line((SIGNS['pinces'][0]+k,SIGNS['pinces'][1]+8,SIGNS['pinces'][0]+k-10,SIGNS['pinces'][1]+34),fill=h('#ffffff'),width=2) for k in(20,82)]
    lamp('pinceo','#ff5aa8','#ffd84a'); text('pinceo','取れません',10,17,'#ffffff','gras')
    for n,bg,t,c in(('borne1','#0c1030','連打','#ffd84a'),('borne2','#200a28','負けた','#ff5a8a'),('borne3','#0a2430','つづく?','#6af0ff'),('borne4','#241408','満点ゼロ','#ffa04a')): fill(n,bg,.1); [rec(n,q.randrange(2,56),q.randrange(2,30),q.randrange(2,56)+0,0,bg) for _ in()]; [rec(n,a_,b_,a_+2,b_+2,q.choice(('#ff5a5a','#5aff9a','#5aa8ff','#ffe05a'))) for a_,b_ in((q.randrange(3,55),q.randrange(3,24)) for _ in range(16))]; text(n,t,28,15,c,'go')
    fill('flanc','#3a2a7a',.1); [d.polygon([(SIGNS['flanc'][0]+a_,SIGNS['flanc'][1]+b_),(SIGNS['flanc'][0]+a_+18,SIGNS['flanc'][1]+b_+8),(SIGNS['flanc'][0]+a_,SIGNS['flanc'][1]+b_+16)],fill=h(c)) for a_,b_,c in((4,8,'#ff5ab0'),(14,30,'#4ae0ff'),(6,54,'#ffd84a'))]
    fill('pas','#20203a',.06); [d.polygon([(SIGNS['pas'][0]+32+dx*22+k[0],SIGNS['pas'][1]+32+dy*22+k[1]) for k in(((-8,5),(8,5),(0,-8)) if dy<0 else((-8,-5),(8,-5),(0,8)) if dy>0 else((5,-8),(5,8),(-8,0)) if dx<0 else((-5,-8),(-5,8),(8,0)))],fill=h(c)) for dx,dy,c in((0,-1,'#ff5ab0'),(0,1,'#ff5ab0'),(-1,0,'#4ae0ff'),(1,0,'#4ae0ff'))]; rim('pas','#6a6a9a',2)
    fill('rythme','#101030',.06); text('rythme','踊れ!',10,30,'#ff6ac8','gras'); [rec('rythme',16+k*18,48+q.randrange(0,30),28+k*18,56+q.randrange(26,34),c) for k,c in enumerate(('#ff5ab0','#4ae0ff','#ffd84a','#5aff9a'))]; rec('rythme',10,90,86,92,'#ffffff')
    fill('peau','#c03a3a'); ell('peau',2,2,45,45,'#f4e8d0'); ell('peau',8,8,39,39,'#fff8e8'); text('peau','叩',11,24,'#c03a3a','min')
    fill('lots','#ffd84a',.05); text('lots','景品 メロンのみ',11,17,'#a81e28','gras'); fill('consigne','#7a90a8',.05); [(rim('consigne','#4a5c70',1,0),rec('consigne',0,k*16,47,k*16,'#4a5c70'),rec('consigne',23,0,24,63,'#4a5c70')) for k in range(4)]; [rec('consigne',18+24*(k%2),5+16*(k//2),20+24*(k%2),9+16*(k//2),'#ffb040') for k in range(8)]
    fill('mangas','#5a3a28',.1)
    for r in range(4):
        x_=2
        while x_<90: w_=q.randrange(3,6); rec('mangas',x_,r*18+3+q.randrange(3),x_+w_-1,r*18+15,q.choice(('#e85a5a','#f0d85a','#5a9ae0','#f0f0e8','#7ac88a','#e88ac0','#c8a05a'))); x_+=w_
    fill('bouteilles','#2a1c18',.1)
    for r in range(2):
        rec('bouteilles',0,r*32+29,127,r*32+31,'#8a6040')
        for k in range(14): c=q.choice(('#3a8a5a','#c87a2a','#e8e0d0','#8a2a3a','#4a7ac0')); rec('bouteilles',3+k*9,r*32+11,8+k*9,r*32+28,c); rec('bouteilles',5+k*9,r*32+5,6+k*9,r*32+11,c); rec('bouteilles',3+k*9,r*32+17,8+k*9,r*32+22,'#fff4d8')
    fill('bento','#e8f0ea',.03)
    for r in range(3):
        rec('bento',0,r*16+14,95,r*16+15,'#9aa8a0')
        for k in range(9): c=q.choice(('#e85a4a','#f0c84a','#5aa86a','#f0f0f0','#c87a4a','#5a8ac8','#e88ab0')); rec('bento',2+k*10.5,r*16+4,10+k*10.5,r*16+13,c); rec('bento',4+k*10.5,r*16+7,8+k*10.5,r*16+9,'#ffffff')
    fill('boissons','#d8ecf8',.03); [rec('boissons',a_,0,a_+1,79,'#7a8a98') for a_ in(31,63)]
    for r in range(4):
        rec('boissons',0,r*20+18,95,r*20+19,'#9ab0bc')
        for k in range(13): c=q.choice(('#e84a4a','#4a9ae8','#4ac87a','#f0b84a','#ffffff','#8a5ac8')); rec('boissons',3+k*7,r*20+5,6+k*7,r*20+17,c)
    fill('caisse','#2f8a5a'); text('caisse','いらっしゃい',7,14,'#ffffff','rond')
    poster('tarif','#1c1038','#ffd0f0',(('料金表',5,20,'gras'),('一曲 百円',32,14),('高音 倍額',50,14),('音痴 無料',68,14)),'#ff6ac8')
    for n,rows,bg in(('paroles',('夜の町で','終電のがした'),'#142a5a'),('paroles2',('明日も早いよ','でも歌うよ'),'#5a1a4a')): fill(n,bg,.08,6); ell(n,88,6,112,30,'#ffe8a0'); [text(n,t,30+k*20,16,'#ffffff' if k else '#ffd84a','go') for k,t in enumerate(rows)]
    poster('reglement','#e8f4f8','#1f5a7a',(('ご案内',4,18,'gras'),('いびき 小さく',28,13),('寝言 敬語で',44,13),('朝 必ず来ます',60,13)),'#3ac8e0'); fill('menusushi','#f0e0c0',.06); [text('menusushi',t,6,36 if len(t)<2 else 14,'#3a2418','min',x=4+k*31,fit=30) for k,t in enumerate('鮪鮭鯛蛸')]; fill('menuramen','#7a1c22',.08); [(rec('menuramen',4+k*31,3,31+k*31,44,'#f4e4c0'),text('menuramen',t[0],5,17,'#7a1c22','min',x=9+k*31,fit=30),text('menuramen',t[1],24,17,'#7a1c22','min',x=9+k*31,fit=30)) for k,t in enumerate(('味噌','醤油','豚骨','激辛'))]
    night('neonbar','c'); text('neonbar','今夜も満席',8,22,**tube('c')); night('neonjeu','p'); text('neonjeu','全台 調整中',8,22,**tube('y')); night('neonchant','p'); text('neonchant','声は大きく',8,22,**tube('p'))
    fill('sortie','#1f9a5a'); text('sortie','非常口',3,13,'#ffffff','go'); fill('bain','#7ac0e0',.04); d.polygon([(SIGNS['bain'][0]+a_,SIGNS['bain'][1]+b_) for a_,b_ in((14,44),(48,10),(64,10),(98,44))],fill=h('#4a6ab0')); d.polygon([(SIGNS['bain'][0]+a_,SIGNS['bain'][1]+b_) for a_,b_ in((38,20),(48,10),(64,10),(74,20),(64,17),(56,22),(48,17))],fill=h('#ffffff')); rec('bain',0,44,111,55,'#2a7ab0'); [rec('bain',k*14,46+k%2*4,k*14+8,47+k%2*4,'#c8f0ff') for k in range(8)]
    fill('micro','#2a1038',.08); ell('micro',22,6,42,26,'#c8d0da'); [rec('micro',22,b_,42,b_,'#7a8290') for b_ in range(8,26,3)]; d.polygon([(SIGNS['micro'][0]+a_,SIGNS['micro'][1]+b_) for a_,b_ in((26,26),(38,26),(35,58),(29,58))],fill=h('#ff6ac8')); fill('carte','#f8f0e0'); text('carte','準備中',7,14,'#8a2a2a','go'); fill('toilettes','#ffffff'); text('toilettes','お手洗',7,14,'#2f5fb0','go')
    for n,rows,bg,ink in(('etages',('3 踊る','2 遊ぶ','1 掴む'),'#24184a','#ff9ad8'),('etages2',('3 休む','2 寝る','1 湯'),'#e8f4f8','#1f5a7a'),('etages3',('3 酒場','2 寿司','1 拉麺'),'#5a2418','#ffe0a0'),('etages4',('3 舞台','2 個室','1 売店'),'#2a0f38','#ffc0f0')): poster(n,bg,ink,[(t,8+k*29,17) for k,t in enumerate(rows)],ink)
    fill('promo','#e83a3a',.05); text('promo','全品 一円引き',8,15,'#fff0a0','gras')
    # ---- devant les boutiques
    def bowl(n,x,y,soup,tops):
        ell(n,x-1,y-1,x+27,y+19,'#d8d4cc'); ell(n,x,y,x+26,y+17,'#ffffff'); ell(n,x+3,y+2,x+23,y+14,soup); [ell(n,x+a,y+b,x+a+r,y+b+r-1,c) for a,b,r,c in tops]
    fill('menu1','#fff4dc',.03); rec('menu1',0,0,71,24,'#c02430'); text('menu1','本日の麺',5,15,'#fff0c0','gras')
    S_=(('#d89038',((5,4,7,'#fff4d0'),(13,5,7,'#f0a8a0'),(9,9,5,'#3a7a3a'))),('#b03a20',((6,5,8,'#e8604a'),(14,7,6,'#fff4d0'))),('#e8d8a8',((6,4,6,'#3a7a3a'),(12,6,8,'#f8c8b8'))),('#5a3a24',((5,5,7,'#fff4d0'),(14,4,7,'#c87a4a'))),('#e0a840',((7,4,9,'#ffd84a'),(15,8,5,'#3a7a3a'))),('#c86a2a',((5,6,8,'#f0f0e8'),(13,4,8,'#e85a3a'))))
    for k,(c,t) in enumerate(S_): x,y=(6,40)[k%2],28+k//2*30; bowl('menu1',x,y,c,t); rec('menu1',x+4,y+21,x+22,y+24,'#3a2418'); rec('menu1',x+6,y+22,x+12,y+23,'#fff4dc')
    rec('menu1',0,117,71,131,'#c02430'); text('menu1','写真と違います',119,10,'#ffffff','fin')
    night('menu2','p','#1c1034'); text('menu2','歌える店',8,16,**tube('p')); ell('menu2',22,30,50,58,'#c8c8d8'); [rec('menu2',22,j,50,j,'#8a8aa0') for j in range(34,58,4)]; [rec('menu2',i,30,i,58,'#8a8aa0') for i in range(26,50,5)]; d.polygon([(SIGNS['menu2'][0]+a,SIGNS['menu2'][1]+b) for a,b in((27,57),(45,57),(39,80),(33,80))],fill=h('#ff5ab4')); [text('menu2',t,y_,12,c,'gras') for t,y_,c in(('三十分 百円',86,'#ffffff'),('延長 永遠に',101,'#ffe45a'),('拍手 別料金',116,'#6ae4ff'))]
    fill('menu3','#e4f6fc',.03); rec('menu3',0,0,71,24,'#1c5a8a'); text('menu3','仮眠できます',7,12,'#ffffff','gras'); [(rec('menu3',5,y_,66,y_+22,c),text('menu3',t,y_+5,12,'#ffffff','gras')) for t,y_,c in(('十五分 二百円',29,'#3aa8c8'),('一晩 ぎりぎり',55,'#2f78b0'),('一生 応相談',81,'#28487a'))]; text('menu3','いびき歓迎',111,12,'#1c5a8a','fin')
    fill('ardoise1','#20282a',.1); rim('ardoise1','#9a6a42',3); text('ardoise1','本日の',8,12,'#f0f0e0','rond'); text('ardoise1','おすすめ',23,10,'#ffd86a','rond'); text('ardoise1','昨日の',38,11,'#f0a8b8','rond'); text('ardoise1','残り',51,12,'#f0a8b8','rond')
    fill('ardoise2','#20282a',.1); rim('ardoise2','#9a6a42',3); text('ardoise2','枯れ花',8,12,'#f0f0e0','rond'); text('ardoise2','半額',23,17,'#ff8a9a','rond'); [ell('ardoise2',a,b,a+7,b+7,c) for a,b,c in((8,46,'#e8a04a'),(20,49,'#c86a8a'),(32,46,'#8a6ac8'))]; [rec('ardoise2',a,54,a,61,'#6a8a4a') for a in(11,23,35)]
    for n,bg,rows in(('totem1','#e8328c',('踊る','遊ぶ','負ける')),('totem2','#a81e28',('飲む','回る','すする')),('totem3','#1c78a8',('組長','寝る','浸かる')),('totem4','#6a2aa0',('叫ぶ','歌う','買う'))):
        fill(n,'#f4f4f8',.03); rec(n,0,0,37,23,bg); text(n,'ご案内',6,11,'#ffffff','gras')
        for k,t in enumerate(rows): y_=28+k*41; rec(n,2,y_,35,y_+37,'#ffffff'); rec(n,2,y_,35,y_+15,bg); text(n,str(3-k)+'階',y_+2,11,'#ffffff','gras'); text(n,t,y_+20,13,'#1c1b26','go')
    for n,bg,c,t in(('nobori1','#e8328c','#ffffff','もう一回'),('nobori2','#2f5fd0','#fff0a0','一発勝負'),('nobori3','#c02430','#ffe8b0','替え玉無限'),('nobori4','#1f8a5a','#ffffff','年中眠い'),('nobori5','#f0a020','#4a1c10','おにぎり祭'),('nobori6','#1c78a8','#e4fdff','空きあり')): fill(n,bg,.08); rec(n,0,0,35,5,c); rec(n,0,122,35,127,c); vert(n,t,c,'gras',9,119)
    for n,a_,b_,c in(('fanion1','#f0409a','#ffb83a','#ffffff'),('fanion2','#2a7ae0','#5af0e0','#ffffff')):
        x,y,w,t=SIGNS[n]; [d.rectangle((x,y+j,x+w-1,y+j),fill=mix(a_,b_,j/t)) for j in range(t)]; [ell(n,q_,70+q_%7,q_+13,83+q_%7,mix(b_,'#ffffff',.35)) for q_ in(-3,9,20,31) if 0<=q_<29]; vert(n,'カラオケ町',c,'gras',5,75)
    # une plaque d'egout decoree, comme chaque ville du Japon a la sienne
    fill('egout','#3c404c',.16); ell('egout',0,0,55,55,'#5c6170'); ell('egout',3,3,52,52,'#2a2d38'); ell('egout',10,10,45,45,'#565b6a'); ell('egout',12,12,43,43,'#343844')
    for k in range(16): a=2*math.pi*k/16; u,v=27.5+21*math.cos(a),27.5+21*math.sin(a); ell('egout',round(u-1.5),round(v-1.5),round(u+1.5),round(v+1.5),'#7c8292')
    for k in range(5): a=2*math.pi*k/5-math.pi/2; u,v=27.5+9.5*math.cos(a),27.5+9.5*math.sin(a); ell('egout',round(u-5),round(v-5),round(u+5),round(v+5),'#7a8090'); ell('egout',round(u-4),round(v-4),round(u+4),round(v+4),'#a85c7c')
    ell('egout',20,20,35,35,'#7a8090'); ell('egout',21,21,34,34,'#2f3340'); ell('egout',23,29,27,32,'#d8b458'); ell('egout',29,28,33,31,'#d8b458'); rec('egout',26,23,27,30,'#d8b458'); rec('egout',32,22,33,29,'#d8b458'); rec('egout',26,22,33,24,'#d8b458')   # (une note de musique)
    fill('koban','#f0c040',.08); rim('koban','#a87820',2); vert('koban','千客','#7a4a10','min',4,36)
    # ---- la police, et le bureau du patron
    fill('cordon','#f0c420',.05); rec('cordon',0,0,159,0,'#1c1b26'); rec('cordon',0,11,159,11,'#1c1b26'); [text('cordon','立入禁止',1,9,'#1c1b26','go',x=8+k*80,fit=60) for k in(0,1)]
    x,y,w,t=SIGNS['craie']; [px.__setitem__((x+i,y+j),mul('#363a4a',.80+.26*N(i,j)+.10*N(i,j,6))) for i in range(w) for j in range(t)]; q=random.Random(4)
    def chalk(P): [d.line((x+a,y+b,x+c,y+e),fill=h('#e8eef4' if q.random()<.85 else '#a8b0bc'),width=2) for (a,b),(c,e) in zip(P,P[1:])]
    chalk([(32+13*math.cos(a),19+14*math.sin(a)) for a in(pi*.86+i*pi*1.28/14 for i in range(15))]); L_K=((20,25),(10,31),(4,42),(9,44),(16,36),(20,38),(14,52),(20,55),(26,41),(30,42),(29,60),(36,60),(36,42),(40,41),(46,55),(51,51),(44,37),(48,35),(57,44),(60,39),(53,30),(43,26)); chalk(L_K); [chalk(((a,16),(a+4,20))) or chalk(((a+4,16),(a,20))) for a in(25,35)]
    for k in(1,2,3): n='indice%d'%k; fill(n,'#f0c420',.04); text(n,str(k),4,16,'#1c1b26','gras')
    fill('ronde','#e8e8ea',.03); rec('ronde',0,10,63,19,'#1c1b26'); text('ronde','町内見回り',1,9,'#1c1b26','fin'); fill('devise','#f4ead0',.06); rim('devise','#c89a3c',2); text('devise','仁義と昼寝',6,24,'#1c1b26','min')
    fill('grade','#c89a3c',.06); text('grade','組長',2,12,'#1c1b26','min'); fill('daruma','#b83038',.05); ell('daruma',3,2,20,19,'#e8dcc0'); rec('daruma',5,5,9,6,'#1c1b26'); rec('daruma',14,5,18,6,'#1c1b26'); ell('daruma',5,8,9,12,'#ffffff'); ell('daruma',14,8,18,12,'#ffffff'); rec('daruma',6,9,8,11,'#1c1b26'); rec('daruma',9,15,14,15,'#8a2a2a')
    fill('blason','#1c1b26',.04); ell('blason',3,3,44,44,'#e8dcc0'); ell('blason',6,6,41,41,'#1c1b26'); ell('blason',15,10,32,27,'#e8dcc0'); [rec('blason',a,b,a+3,e,'#e8dcc0') for a,b,e in((14,23,34),(19,25,38),(25,25,38),(30,23,34))]; rec('blason',32,16,37,19,'#e8dcc0'); rec('blason',19,16,21,19,'#1c1b26'); rec('blason',26,16,28,19,'#1c1b26')
    for k in range(4):   # une branche de pin qui passe d'un panneau a l'autre, et la lune
        n='pan%d'%(k+1); fill(n,'#d0a648',.16,5); [rec(n,0,j,31,j,'#b88e38') for j in range(0,100,20)]; x,y,w,t=SIGNS[n]
        C=Image.new('RGBA',(128,100)); c=ImageDraw.Draw(C); c.ellipse((88,10,108,30),fill='#f4ead0'); c.line((0,96,22,70,46,62,70,44,100,50),fill='#4a3024',width=5); c.line((46,62,60,74,84,74),fill='#4a3024',width=3)
        [c.ellipse((a-13,b-6,a+13,b+5),fill=f) for f,o in(('#26503c',0),('#3a7050',-3)) for a,b in((20,62+o),(42,50+o),(68,36+o),(98,44+o),(82,68+o),(8,80+o))]; Q_=C.crop((k*32,0,k*32+32,100)); im.paste(Q_,(x,y),Q_); rim(n,'#7a2a24',1)
    # ---- les ecrans geants : quatre images qui tournent
    def frame(k): x,y,w,t=FRAMES[k]; SIGNS['e%d'%k]=(x,y,w,t); return 'e%d'%k
    n=frame(1); fill(n,'#f0508c',.05); [d.polygon([(FRAMES[1][0]+128,FRAMES[1][1]+56),(FRAMES[1][0]+128+200*math.cos(i*pi/8),FRAMES[1][1]+56+200*math.sin(i*pi/8)),(FRAMES[1][0]+128+200*math.cos((i+.5)*pi/8),FRAMES[1][1]+56+200*math.sin((i+.5)*pi/8))],fill=h('#ff78a8')) for i in range(16)]; rec(n,20,22,235,88,'#fff8e0'); text(n,'新曲 発売延期',28,28,'#d8306a','gras',fit=200); text(n,'十四回目',62,20,'#1c1b26','go')
    n=frame(0); fill(n,'#1c68c8',.05); [rec(n,0,j,255,j+5,'#2f80e0') for j in range(0,112,14)]; text(n,'目が覚める水',12,34,'#ffffff','gras'); text(n,'ただの水です',62,24,'#ffe85a','rond'); [ell(n,a,90,a+10,102,'#c8f0ff') for a in(20,60,190,226)]
    n=frame(2); fill(n,'#ffd23a',.05); text(n,'大売り出し',10,44,'#c82a2a','gras'); text(n,'定価のまま',66,28,'#1c1b26','go')
    n=frame(3); fill(n,'#101634',.05); [rec(n,(i*37)%250,(i*23)%106,(i*37)%250+1,(i*23)%106+1,'#a8c8ff') for i in range(40)]; text(n,'終電まで',14,26,'#7af0ff','go'); text(n,'あと0分',46,46,'#ffffff','gras')
    for x,y,w,t in FRAMES:   # (dans leur cadre : ni la voisine ni la bande ne debordent ; un reseau de diodes)
        for j in range(0,t,4): [px.__setitem__((i,y+j),mul(px[i,y+j],.72)) for i in range(x,x+w)]
    print('textes en defaut :',len(faults)); [print('   ',*q) for q in faults]; assert not faults
    # ---- les facades vues par les flaques : les enseignes a leur place, puis un flou vertical
    D=json.load(open(os.path.join(HERE,'blocks.json'))); W,T=STRIP
    for k,sg in enumerate((-1,1)):
        s=Image.new('RGB',(W,T),'#0c0e1e'); q=ImageDraw.Draw(s)
        for i in range(0,W,20):
            for j in range(16,T-20,27): q.rectangle((i+4,j,i+14,j+9),fill=random.choice(('#6a5430','#2c3858','#141830','#141830')))
        for b in D['boards']:
            (x0,y0,z0),(x1,y1,z1)=b['min'],b['max']
            if (z0+z1)*sg<4 : continue
            n='e0' if b['kind'].startswith('ecran') else b['kind']; X,Y,w,t=SIGNS[n]; pic=im.crop((X,Y,X+w,Y+t)); a,c=(x0+28)*8,(x1+28)*8
            if c-a<4: a,c=a-3,c+3
            s.paste(pic.resize((max(1,round(c-a)),max(1,round((y1-y0)*8))),Image.Resampling.BOX),(round(a),round(T-y1*8)))
        for i in range(W//10): x=i*10+3; q.rectangle((x,T-14,x+5,T-4),fill=random.choice(('#ffd890','#5a4a30','#c8e8ff')))
        im.paste(s.filter(ImageFilter.BoxBlur((.6,2))),(0,BOTTOM+k*T))
    # ---- la Horde : ce que lisent les memes enseignes quand le quartier bascule. Chacune garde sa taille : le jeu decale seulement l'image
    Y=1425; ALT=dict(karaoke=(0,Y),**{n:(118+48*i,Y) for i,n in enumerate(('hotel-drapeau','karaoke-drapeau','jeux-drapeau','parapluies','sushi','peluches','pharmacie'))},portique=(454,Y),lant1=(792,Y),lant2=(834,Y),lant3=(876,Y),ramen=(454,Y+89),cafe=(786,Y+89),tako=(454,Y+162),fleurs=(726,Y+162),
        e0=(0,Y+237),e1=(256,Y+237),superette=(0,Y+350),jeux=(514,Y+237),**{'jeux-haut':(514,Y+304)})
    for n,(x,y) in ALT.items(): SIGNS['x-'+n]=(x,y,*SIGNS[n][2:])
    boxes=[(x,y,x+w,y+t) for x,y,w,t in(SIGNS['x-'+n] for n in ALT)]+[(x,y,x+w,y+t) for n,(x,y,w,t) in SIGNS.items() if n[:2]!='x-' and n not in('e0','e1','e2','e3')]
    assert all(b[3]<=BOTTOM-2 and b[2]<=1024 for b in boxes) and not any(a is not b and a[0]<b[2] and b[0]<a[2] and a[1]<b[3] and b[1]<a[3] for a in boxes for b in boxes)
    d.rectangle((0,Y-1,1023,BOTTOM-1),fill=h('#1c1a28'))
    RED=dict(col='#ff3a30',core='#ffd0c0',halo='#ff2a20')
    def ill(n,bg='#1a0a10',edge='#ff3a30'): fill(n,bg,.12); rim(n,edge,2,2)
    ill('x-karaoke'); vert('x-karaoke','カンオケ',y0=12,y1=190,**RED); text('x-karaoke','後ろ注意',202,20,**tube('w'))
    for n,t in(('hotel-drapeau','オヤスミ'),('karaoke-drapeau','呪い放題'),('jeux-drapeau','あの世館')): ill('x-'+n); vert('x-'+n,t,y0=12,y1=224,**RED)
    for n,t,bg,ink,edge,f in(('parapluies','化け傘専門','#241438','#ffb0a0','#ff4a3a','go'),('sushi','すし処 河童','#1c2a20','#b8ffb0','#4a9a5a','min'),('peluches','みているよ','#140c14','#ff4a3a','#8a1c20','rond'),('pharmacie','のろい','#180c1c','#c8a0ff','#7a3aa0','gras')): lamp('x-'+n,bg,edge); vert('x-'+n,t,ink,f)
    n='x-portique'; fill(n,'#1a0a10',.1); rim(n,'#c02a24',4); bulbs(n,('#ff5a40','#3a1418')); text(n,'カンオケ町',13,46,fit=292,font='gras',**RED); text(n,'一番街 夜は終わらない',64,14,'#ffd0c0','go')
    for n,t in(('lant1','霊'),('lant2','怨'),('lant3','呪')): n='x-'+n; fill(n,'#ff2418',.04); [rec(n,0,j,39,j,'#b01410') for j in range(3,48,6)]; text(n,t,9,30,'#140608','min')
    n='x-ramen'; fill(n,'#4a0c14',.1); rim(n,'#ff5a40',3); text(n,'らーめん',10,30,'#ffb0a0','min',x=12,fit=130); text(n,'首ながめ',13,44,'#ffffff','min',x=138,fit=182); rec(n,14,48,130,51,'#ff5a40'); text(n,'丑三つまで',54,12,'#ffb0a0','go',x=34)
    n='x-tako'; fill(n,'#3a1c20',.1); rim(n,'#ff3a30',4); text(n,'見てる',11,50,'#ff5a48','gras',x=84,fit=160); ell(n,10,14,56,52,'#7a1420'); [ell(n,12+i*11,46,22+i*11,64,'#7a1420') for i in range(4)]; [ell(n,a,22,a+15,40,'#fff0e0') for a in(16,35)]; [ell(n,a,29,a+3,33,'#e01818') for a in(22,41)]
    n='x-cafe'; fill(n,'#1c1018',.12); rim(n,'#ff6a50',2); text(n,'喫茶 夜明けなし',15,24,'#ff9a80','min')
    n='x-fleurs'; fill(n,'#1a1418',.1); rim(n,'#d8d0d8',3); text(n,'菊',8,38,'#f4f0e0','min',x=14); text(n,'お供え用あり',18,20,'#c8c0d0','rond',x=60,fit=108)
    n='x-superette'; fill(n,'#c8d0c8',.12,5); rec(n,0,0,479,6,'#8a1c20'); rec(n,0,39,479,45,'#2a2028'); text(n,'ネムレナイ',10,28,'#a81820','gras',x=120,fit=180); text(n,'25時間',11,24,'#a81820','go',x=14,fit=96); text(n,'コンビニ',12,22,'#3a3038','rond',x=330,fit=130)
    ill('x-jeux'); text('x-jeux','ゲームオーバー',10,34,x=12,fit=236,**RED); text('x-jeux','アタリ',8,48,x=254,fit=138,font='gras',**tube('w'))
    n='x-jeux-haut'; fill(n,'#5a0c18',.08); bulbs(n,('#ff6a50','#2a0c14')); text(n,'あと一人だけ!',12,48,'#ffffff','gras')
    n='x-e0'; fill(n,'#120a14',.1); text(n,'目が覚めない水',12,34,'#ff4a3a','gras'); text(n,'お皿の水です',62,24,'#b8ffb0','rond')
    n='x-e1'; fill(n,'#8a0c14',.1); [ell(n,128-r,56-r//3,128+r,56+r//3,c) for r,c in((100,'#1a060a'),(92,'#fff0e0'))]; ell(n,102,30,154,82,'#c01818'); ell(n,117,38,139,74,'#0c0408'); text(n,'うしろ',4,18,'#ffffff','gras',x=8); text(n,'見ないで',90,18,'#ffffff','gras',x=168,fit=84)
    for n in('x-e0','x-e1'):
        x,y,w,t=SIGNS[n]
        for j in range(0,t,4): [px.__setitem__((i,y+j),mul(px[i,y+j],.72)) for i in range(x,x+w)]
    print('enseignes de la Horde :',len(ALT),'- textes en defaut :',len(faults)); assert not faults,faults
    rows='\n'.join('  [%d, %d, %d, %d, %d, %d],'%(*SIGNS[n],*SIGNS['x-'+n][:2]) for n in ALT if n not in('e0','e1'))
    open(os.path.join(HERE,'..','..','src','app','render','omen-signs.ts'),'w').write("""// Fabriqué par design/karaoke/atlas.py : ne pas modifier à la main

/** Une enseigne de la planche, et où se trouve ce qu'elle lit quand le quartier bascule (px) */
export type Turned = readonly [
  ...[x: number, y: number, wide: number, high: number],
  ...[toX: number, toY: number],
];
export const TURNED: readonly Turned[] = [
%s
];
/** Les deux images des écrans géants, côte à côte (px) */
export const TURNED_SCREENS = { x: %d, y: %d } as const;
"""%(rows,*SIGNS['x-e0'][:2]))
    im.save(os.path.join(HERE,'atlas.png')); print('ATLAS',os.path.getsize(os.path.join(HERE,'atlas.png'))//1024,'Ko')
