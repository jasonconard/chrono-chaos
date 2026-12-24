"""Planche de textures du chateau : 1024 x 1024, 32 texels par metre. python3 atlas.py ecrit atlas.png
En haut, des matieres de 64 x 64 (2 m x 2 m) ; en dessous, les portraits, tentures, panneaux et vitraux.
castle.py lit CELLS et SIGNS."""
import os,random,math,sys
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.append(os.path.join(HERE,'..','decors'))
from planche import shelves
CELLS='''ashlar keep field dungeon limestone plaster tower mossy
cobble flags checker tiles plank dirt wetstone carpet
wood dark beam thatch slate cone copper straw
iron gold rust wax fire black water slime
bone skin cloth red blue yellow purple green
leather books rope sack glass lit stained barrel
parchment steel pink white coal meat bread cheese
rock turf leaf foliage ember brew velvet quilt'''.split()
# nom : (x, y, largeur, hauteur) en pixels
SIGNS=dict(por1=(0,512,64,80),por2=(66,512,64,80),por3=(132,512,64,80),por4=(198,512,64,80),por5=(264,512,64,80),por6=(330,512,64,80),
    tap1=(396,512,96,128),tap2=(494,512,96,128),tap3=(592,512,96,128),ban1=(690,512,64,112),ban2=(756,512,64,112),ban3=(822,512,64,112),ban4=(888,512,64,112),
    menu=(0,594,128,96),lance=(130,594,64,128),rose=(196,594,96,96),clock=(294,594,64,64),
    cell=(0,692,128,32),chain=(196,692,160,40),cata=(360,660,112,40),stock=(476,642,112,40),kitchen=(592,642,96,32),herse=(690,626,128,40),tickle=(820,626,132,40),lab=(592,676,96,40),wc=(476,684,64,32),frost=(690,668,128,40),goose=(820,668,96,40),
    door=(0,726,64,96),gate=(66,734,96,112),shelf=(164,734,128,64),jars=(294,734,96,64),cards=(392,734,64,32),map=(458,734,96,64),window=(556,734,64,96),rune=(622,734,96,96),organ=(720,734,96,64),cow=(818,734,64,48))
# seize matieres de plus, sur la ligne d'en dessous
CELLS+='puddle hide mane feather web canvas stone track paper snow carrot straps'.split()
SIGNS.update(shelves(dict(banquet=(224,96),oies=(192,96),garde=(110,120),quetes=(110,120),dragon=(100,116),ordre=(100,100),avis=(112,84),
    exvoto=(76,60),retard=(80,60),nature=(96,64),ecu1=(56,64),ecu2=(56,64),ecu3=(56,64),baton=(76,60),cible=(64,64),assaut=(110,56),rat=(80,52),huile=(110,48),secret=(110,48)),322,bottom=511))
SIGNS.update(shelves(dict(por7=(64,80),por8=(64,80),por9=(64,80),recette=(80,76),labo=(96,72),mer=(120,44),cuvee=(120,40),fumier=(100,44),course=(110,48),chut=(80,40),conge=(96,48),sortie=(96,40),soupe=(80,40)),850))
def cell(n): i=CELLS.index(n); return (i%8*64+(512 if i>=32 else 0),i//8%4*64) if i<64 else ((i-64)*64,256)
if __name__=='__main__':
    from PIL import Image,ImageDraw,ImageFont
    random.seed(9); im=Image.new('RGB',(1024,1024),'#4a4654'); px=im.load(); R=random.random
    def h(c): return tuple(int(c[i:i+2],16) for i in(1,3,5))
    def mul(c,k): return tuple(max(0,min(255,int(v*k))) for v in c)
    def mixc(a,b,k): return tuple(int(p+(q-p)*k) for p,q in zip(a,b))
    def paint(n,f):
        X,Y=cell(n)
        for y in range(64):
            for x in range(64): px[X+x,Y+y]=f(x,y)
    noise=[[R() for _ in range(64)] for _ in range(64)]; N=lambda x,y,s=1:noise[int(y//s)%64][int(x//s)%64]; G=lambda x,y,k=0:noise[int(y+k*7)%64][int(x+k*13)%64]
    def plain(c,amp=.12,s=2): c=h(c); return lambda x,y:mul(c,1-amp/2+amp*N(x,y,s))
    def boards(c,w=8,seam=.55,amp=.24):
        c=h(c); return lambda x,y:mul(c,seam if y%w==0 or (x+(y//w)*23)%64==0 else 1-amp/2+amp*N(x//6,y)*.7+amp*.5*N(y//w,3))
    def blocks(c,joint,rh=16,rw=32,amp=.22,rim=True):
        """pierres de taille : rangs decales, arete claire en haut, joint sombre"""
        c=h(c); j=h(joint)
        def f(x,y):
            r=y//rh; u=(x+(r%2)*rw//2+(r%4//2)*5)%64; v=y%rh; w=u%rw; k=1-amp/2+amp*G(u//rw+r*3,r,2)+.07*N(x,y)+.05*N(x,y,4)
            if v==rh-1 or w==0: return mul(j,.9+.2*N(x,y,2))
            if rim and (v==0 or w==1): k*=1.12
            if rim and (v==rh-2 or w==rw-1): k*=.86
            if N(x,y,3)>.965: k*=.8
            return mul(c,k)
        return f
    # ---- murs
    paint('ashlar',blocks('#8f94a8','#55586c')); paint('keep',blocks('#a29cae','#605a72',12,24)); paint('limestone',blocks('#c3b8b0','#857a80',16,32,.14)); paint('tower',blocks('#8a7fa6','#544a70',12,22,.26))
    seeds=[(i*11+R()*8,j*9+R()*6,.74+.36*R(),R()) for i in range(6) for j in range(7)]
    def field(base,alt,joint):
        base,alt,joint=h(base),h(alt),h(joint)
        def f(x,y):
            q=sorted((((min(abs(x-a),64-abs(x-a)))/1.25)**2+(min(abs(y-b),64-abs(y-b)))**2,k,w) for a,b,k,w in seeds)[:2]; (d,k,w),(e,_,_)=q; g=e**.5-d**.5
            return mul(joint,.9+.2*N(x,y)) if g<1.1 else mul(base if w>.35 else alt,k*(1.06 if g>3 else .9)+.05*N(x,y))
        return f
    paint('field',field('#9c93a0','#a88f86','#575063')); paint('cobble',field('#7f8296','#74768e','#474a60'))
    dun=blocks('#6d6a80','#38364a',11,21,.34)
    paint('dungeon',lambda x,y:mixc(dun(x,y),h('#56785e'),.55) if N(x,y//4,5)>.80 and N(x,y,2)>.3 else dun(x,y)); paint('mossy',lambda x,y:mixc(blocks('#8a90a2','#50546a')(x,y),h('#5f8a58'),.6) if N(x,y,5)*.7+N(x,y,2)*.3>.62 else blocks('#8a90a2','#50546a')(x,y))
    paint('plaster',lambda x,y:mul(h('#cdb99c'),(.93+.06*N(x,y,8)+.04*N(x,y))*(.86 if N(x,y,3)>.97 else 1)))
    # ---- sols
    def flags(c,j,amp=.2):
        c=h(c); j=h(j); cut=[(0,0,34,20),(34,0,30,30),(0,20,20,24),(20,20,14,24),(34,30,30,16),(0,44,34,20),(34,46,14,18),(48,46,16,18)]
        def f(x,y):
            for i,(a,b,w,hh) in enumerate(cut):
                if a<=x<a+w and b<=y<b+hh: return mul(j,.95) if x==a or y==b else mul(c,(1-amp/2+amp*noise[i][7]+.08*N(x,y,2))*(1.1 if x==a+1 or y==b+1 else 1))
            return c
        return f
    paint('flags',flags('#9a94a6','#5a546c')); paint('wetstone',flags('#67667e','#33324a',.3)); paint('checker',lambda x,y:mul(h('#d6c9b6') if (x//16+y//16)%2 else h('#7d3a46'),.7 if x%16==0 or y%16==0 else .93+.1*N(x,y,3)))
    paint('tiles',lambda x,y:mul(h('#b9694c') if (x//16+y//16*3)%5 else h('#8f4f44'),.62 if x%16==0 or y%16==0 else .9+.12*N(x//16,y//16)+.06*N(x,y))); paint('plank',boards('#8c6448',10)); paint('dirt',lambda x,y:h('#c9a95e') if N(x//3,y)>.93 else mul(h('#7a6252'),.84+.2*N(x,y,3)+.08*N(x,y)))
    paint('carpet',lambda x,y:h('#d9a53c') if x in(3,4,59,60) else mul(h('#a02a3c'),(.93+.1*N(x,y,2))*(1.18 if (abs((x-32)%16-8)+abs(y%16-8)) in(5,6) else 1)))
    # ---- bois, toits
    paint('wood',boards('#a3764e')); paint('dark',boards('#5f4334')); paint('beam',lambda x,y:mul(h('#6b4a36'),.72+.3*N(x//9,y)+(.1 if y%16 in(1,2) else 0)-(.18 if y%16==0 else 0)))
    paint('thatch',lambda x,y:mul(h('#c9a152'),(.66+.42*N(x,y//5))*(.72 if y%16>13 else 1))); paint('slate',lambda x,y:mul(h('#5a6a92'),.52 if y%8==7 or (x+(y//8%2)*5)%10==0 else .80+.36*G((x+(y//8%2)*5)//10,y//8)))
    def scales(c):
        c=h(c)
        def f(x,y): r=y//8; u=(x+(r%2)*4)%8-3.5; v=y%8; return mul(c,.6 if v>3 and u*u/3.2+1>=8-v else .84+.2*G((x+(r%2)*4)//8,r)+.03*v/8)
        return f
    paint('cone',scales('#7a4a9a')); paint('copper',lambda x,y:mul(h('#5fa08c'),(1.18 if x%16==1 else .7 if x%16==0 else .92+.12*N(x,y,4)))); paint('straw',lambda x,y:mul(h('#dcb65a'),.72+.4*N(x//3,y)))
    # ---- metaux et lumieres
    paint('iron',lambda x,y:mul(h('#565c70'),.86+.2*N(x,y,4)+(.3 if (x%16,y%16)==(3,3) else 0))); paint('gold',plain('#e6b24c',.2,3)); paint('rust',plain('#9a5a44',.35,3)); paint('wax',plain('#f2e6c8',.1,3)); paint('fire',lambda x,y:mul(h('#ff9a2e') if N(x,y,4)<.55 else h('#ffe07a'),.9+.2*N(x,y))); paint('black',plain('#1d1826',.3,3))
    paint('water',lambda x,y:mul(h('#4f86b4'),1.4 if N(x//6,y//2)>.87 else .95+.08*N(x,y,4))); paint('slime',lambda x,y:mul(h('#6fbf4a'),1.4 if N(x//3,y//3)>.9 else .92+.1*N(x,y,4))); paint('ember',lambda x,y:h('#ffb03a') if N(x,y,3)>.72 else mul(h('#c8401e'),.7+.5*N(x,y,2))); paint('brew',lambda x,y:mul(h('#8ff06a'),1.25 if N(x//4,y//4)>.8 else .85+.2*N(x,y,3)))
    # ---- le reste
    paint('bone',plain('#efe4c8',.12,3)); paint('skin',plain('#d9a27a')); paint('cloth',lambda x,y:mul(h('#d8cfc4'),.9+.1*((x+y)%2)))
    for n,c in(('red','#b03040'),('blue','#3f62b0'),('yellow','#e0ad3c'),('purple','#7a4aa0'),('green','#4f8f52'),('pink','#e58aa8'),('white','#efeae4')): paint(n,plain(c,.14,2))
    paint('leather',plain('#7c4a34',.25,3)); paint('rope',lambda x,y:mul(h('#c9a86a'),.7 if (x+y)%5==0 else 1)); paint('sack',lambda x,y:mul(h('#c8a672'),.8+.18*((x+y)%2)+.08*N(x,y,4)))
    BK=['#8a2f3a','#2f5a7a','#4f7a3a','#b58a2f','#5a3a7a','#a85a2f','#d8cba8']
    paint('books',lambda x,y:h('#4a3226') if y%16>13 else h('#241a20') if y%16<(1+int(noise[x//4][y//16]*5)) else mul(h(BK[int(noise[y//16+9][x//4]*7)%7]),.7 if x%4==3 else 1.1 if y%16==8 else .95))
    paint('glass',lambda x,y:mul(h('#33466e'),1.5 if (x+y)%40<5 else .9+.12*N(x,y,8))); paint('lit',lambda x,y:h('#5a4030') if x%16==0 or y%16==0 else mul(h('#ffcf72'),.9+.2*N(x//16,y//16)))
    SG=['#c83c44','#3a6fc8','#e8b43a','#4f9a68','#8a4fb8','#e07a44']
    paint('stained',lambda x,y:h('#2a2230') if (x+y)%12==0 or (x-y)%12==0 or x%32==0 else mul(h(SG[((x+y)//12*3+(x-y+64)//12*5)%6]),.95+.3*N(x,y,3)))
    paint('barrel',lambda x,y:mul(h('#94603c'),.6 if x%8==0 else .85+.25*N(x//8,y//9))); paint('parchment',lambda x,y:mul(h('#ead9ae'),.7 if y%7==3 and 6<x%32<28 and N(x,y)>.2 else .95+.06*N(x,y,4))); paint('steel',lambda x,y:mul(h('#a8b2c8'),.86+.12*N(x//12,y)+(.22 if x%21==4 else 0)))
    paint('coal',plain('#3a3440',.5,3)); paint('meat',lambda x,y:mul(h('#c0603a'),.8+.3*N(x,y,4))); paint('bread',lambda x,y:mul(h('#d39a54'),.8+.25*N(x,y,5))); paint('cheese',lambda x,y:mul(h('#f0c850'),.72 if N(x,y,6)>.85 else 1))
    paint('rock',lambda x,y:mul(h('#6a6880'),.72+.3*N(x//3,y//7)+.14*N(x//5,y//3))); paint('turf',lambda x,y:mul(h('#4f7a5a'),.78+.3*N(x,y,3)+.12*N(x,y))); paint('leaf',lambda x,y:mul(h('#3f6a4a'),.62+.55*N(x,y,3))); paint('foliage',lambda x,y:mul(h('#2f4f52'),.7+.45*N(x,y,4)))
    paint('velvet',lambda x,y:h('#e0ad3c') if (x%16-8)**2+(y%16-8)**2<3 else mul(h('#8a2440'),.85+.22*N(x,y,3))); paint('quilt',lambda x,y:mul(h(['#b04a58','#4a6aa8','#d8b45a','#5a8a60'][(x//16*3+y//16)%4]),.75 if x%16==0 or y%16==0 else .95+.08*N(x,y,2)))
    # ================ images
    d=ImageDraw.Draw(im); d.fontmode='1'; SUP='/System/Library/Fonts/Supplemental/'; F=lambda s,n='Luminari.ttf':ImageFont.truetype(SUP+n,s)
    def fill(n,c,amp=.1,s=3):
        x,y,w,hh=SIGNS[n]; c=h(c)
        for j in range(hh):
            for i in range(w): px[x+i,y+j]=mul(c,1-amp/2+amp*N(i,j,s))
        return x,y,w,hh
    def rec(n,a,b,c,e,col): x,y,_,_=SIGNS[n]; d.rectangle((x+a,y+b,x+c,y+e),fill=col)
    def ell(n,a,b,c,e,col,out=None): x,y,_,_=SIGNS[n]; d.ellipse((x+a,y+b,x+c,y+e),fill=col,outline=out)
    def pol(n,P,col): x,y,_,_=SIGNS[n]; d.polygon([(x+a,y+b) for a,b in P],fill=col)
    def lin(n,P,col,w=1): x,y,_,_=SIGNS[n]; d.line([(x+a,y+b) for a,b in P],fill=col,width=w)
    # six ancetres, tous rates
    def portrait(n,bg,skin): fill(n,bg,.3,6); pol(n,[(8,80),(14,58),(50,58),(56,80)],'#3a2f4a'); rec(n,27,50,37,62,skin); ell(n,18,20,46,56,skin)
    portrait('por1','#4a5a4a','#e2b08a'); rec('por1',18,16,46,24,'#d9a53c'); pol('por1',[(18,16),(22,6),(27,16),(32,4),(37,16),(42,6),(46,16)],'#d9a53c'); ell('por1',24,32,29,37,'#fff'); ell('por1',35,32,40,37,'#fff'); rec('por1',28,34,29,35,'#000'); rec('por1',35,34,36,35,'#000'); ell('por1',29,36,36,46,'#d88a70'); lin('por1',[(26,49),(38,49)],'#7a2f2f',2)   # le roi qui louche
    portrait('por2','#6a4a5a','#f0c8a8'); ell('por2',10,2,54,30,'#c86a2a'); ell('por2',14,14,50,34,'#c86a2a'); ell('por2',18,22,46,56,'#f0c8a8'); lin('por2',[(24,34),(29,33)],'#000',1); lin('por2',[(35,33),(40,34)],'#000',1); rec('por2',24,44,40,50,'#5a3a2a'); lin('por2',[(20,48),(44,48)],'#5a3a2a',2); ell('por2',28,51,36,54,'#b03040')   # la reine a moustache
    fill('por3','#7a6a3a',.3,6); pol('por3',[(6,80),(12,60),(52,60),(58,80)],'#8a2440'); ell('por3',16,18,48,62,'#f6f0e4'); pol('por3',[(24,36),(40,36),(32,50)],'#e8a030'); ell('por3',22,28,27,33,'#000'); ell('por3',37,28,42,33,'#000'); pol('por3',[(24,20),(28,8),(32,18),(36,8),(40,20)],'#c83c44')   # la poule du roi
    fill('por4','#3a4a6a',.3,6); pol('por4',[(8,80),(14,58),(50,58),(56,80)],'#8f98ac'); ell('por4',16,16,48,60,'#a8b2c8'); rec('por4',20,34,44,38,'#1a1622'); [rec('por4',30+i*3,42,31+i*3,52,'#1a1622') for i in(-2,-1,0,1,2)]; pol('por4',[(32,16),(30,2),(44,4),(36,16)],'#e58aa8')   # le chevalier a plumeau rose
    portrait('por5','#5a3a3a','#c89a78'); ell('por5',16,14,48,40,'#d8d0c0'); ell('por5',20,20,44,54,'#c89a78'); pol('por5',[(18,44),(46,44),(40,78),(32,80),(24,78)],'#d8d0c0'); lin('por5',[(23,34),(30,34)],'#000',1); lin('por5',[(35,34),(42,34)],'#000',1); ell('por5',29,36,36,44,'#c0705a')   # l'ancetre qui dort
    fill('por6','#8a7a5a',.2,6); rec('por6',12,16,52,64,'#cbbd98'); x,y,_,_=SIGNS['por6']; f=F(11,'Rockwell.ttc'); [d.text((x+14+k*2,y+22+k*13),t,font=f,fill='#5a4a30') for k,t in enumerate(('volé','par la','Reine'))]   # celui qui manque
    for n in('por1','por2','por3','por4','por5','por6'): x,y,w,hh=SIGNS[n]; d.rectangle((x,y,x+w-1,y+hh-1),outline='#e6b24c',width=3); d.rectangle((x+3,y+3,x+w-4,y+hh-4),outline='#8a5f22')
    # la cuisse gelee, armes de la maison
    def cuisse(n,cx,cy,k,meat='#d9803c',bone='#fff4e0',ice='#bfe4ff'):
        q=lambda a,b:(cx+a*k,cy+b*k); pol(n,[q(-1,2),q(4,9),q(6,7),q(2,0)],bone); ell(n,*q(2.6,7.4),*q(5.6,10.4),bone); ell(n,*q(5,5),*q(8,8),bone); ell(n,*q(-9,-10),*q(4,4),meat); ell(n,*q(-7,-8),*q(-2,-3),mul(h(meat),1.25)); pol(n,[q(-6,3),q(-5,9),q(-4,3)],ice); pol(n,[q(-3,4),q(-2,12),q(-1,4)],ice); pol(n,[q(0,3),q(1,8),q(2,3)],ice)
    def flake(n,cx,cy,r,col='#dff2ff',w=1):
        for i in range(3): a=i*pi/3+pi/2; lin(n,[(cx-r*math.cos(a),cy-r*math.sin(a)),(cx+r*math.cos(a),cy+r*math.sin(a))],col,w)
    pi=math.pi
    def cloth(n,bg,alt,kind):
        x,y,w,hh=SIGNS[n]
        for j in range(hh):
            for i in range(w): c=alt if kind=='half' and i>=w//2 else alt if kind=='diag' and (i+j)//16%2 else bg; px[x+i,y+j]=mul(h(c),.92+.12*((i+j)%2)*.5+.06*N(i,j,4))
        d.rectangle((x,y,x+w-1,y+hh-1),outline='#e6b24c',width=2)
    cloth('ban1','#a02a3c','#a02a3c','one'); cuisse('ban1',34,52,2.1); cloth('ban2','#34549a','#34549a','one'); [flake('ban2',a,b,r,w=2) for a,b,r in((32,30,14),(18,66,9),(46,72,9),(32,94,7))]; cloth('ban3','#a02a3c','#e0ad3c','half'); [ell('ban3',a,b,a+14,b+14,c) for a,b,c in((9,20,'#e0ad3c'),(41,20,'#a02a3c'),(9,50,'#e0ad3c'),(41,50,'#a02a3c'),(9,80,'#e0ad3c'),(41,80,'#a02a3c'))]; cloth('ban4','#5a3a7a','#7a58a0','diag')
    # tentures : la chasse au poulet, le siege rate, la dame et le dragon
    for n,bg in(('tap1','#3f5a4a'),('tap2','#4a4468'),('tap3','#6a3a4a')): fill(n,bg,.25,2); x,y,w,hh=SIGNS[n]; d.rectangle((x,y,x+w-1,y+hh-1),outline='#c89a3c',width=4); d.rectangle((x+5,y+5,x+w-6,y+hh-6),outline='#7a2f3a')
    [ell('tap1',a,b,a+12,b+10,'#5f8a58') for a,b in((10,14),(70,20),(40,10),(12,100),(66,104),(42,108))]; pol('tap1',[(20,62),(44,54),(50,66),(44,76),(24,76)],'#f2ead8'); ell('tap1',14,46,30,64,'#f2ead8'); pol('tap1',[(8,54),(15,52),(15,58)],'#e8a030'); pol('tap1',[(17,46),(20,38),(24,44),(28,38),(29,48)],'#c83c44'); lin('tap1',[(32,76),(30,88)],'#e8a030',2); lin('tap1',[(40,76),(43,88)],'#e8a030',2); rec('tap1',66,58,76,84,'#8f98ac'); ell('tap1',65,46,77,58,'#e2b08a'); lin('tap1',[(66,64),(54,58)],'#8f98ac',3); lin('tap1',[(56,48),(52,70)],'#c9a86a',1); lin('tap1',[(67,84),(65,98)],'#5a4a6a',3); lin('tap1',[(75,84),(80,96)],'#5a4a6a',3)
    rec('tap2',50,44,86,110,'#9a94a6'); [rec('tap2',50+i*9,36,54+i*9,44,'#9a94a6') for i in range(5)]; rec('tap2',62,86,74,110,'#3a2f3a'); [ell('tap2',a,b,a+10,b+10,'#e2b08a') for a,b in((54,26),(70,26))]; rec('tap2',12,92,36,98,'#8a5f3a'); ell('tap2',12,96,20,104,'#5a3a2a'); ell('tap2',28,96,36,104,'#5a3a2a'); lin('tap2',[(24,94),(40,70)],'#8a5f3a',3); pol('tap2',[(20,40),(34,34),(42,40),(36,48),(24,48)],'#f0c8d0'); ell('tap2',14,32,24,42,'#f0c8d0'); [lin('tap2',[(a,48),(a-2,56)],'#f0c8d0',2) for a in(25,29,33,36)]   # une vache lancee par la catapulte
    ell('tap3',10,60,64,104,'#5f9a58'); ell('tap3',44,36,72,60,'#5f9a58'); pol('tap3',[(60,48),(82,50),(80,58),(62,58)],'#5f9a58'); ell('tap3',58,42,63,47,'#fff'); [pol('tap3',[(14+i*9,66-i*2),(19+i*9,54-i*2),(24+i*9,64-i*2)],'#e8b43a') for i in range(5)]; rec('tap3',72,76,84,104,'#e58aa8'); ell('tap3',72,64,84,76,'#f0c8a8'); lin('tap3',[(74,84),(62,74)],'#f0c8a8',2); rec('tap3',56,70,63,75,'#fff')   # la dame donne le biberon
    # panneaux de bois
    def board(n,bg='#6a4a36',frame='#33221c'):
        x,y,w,hh=SIGNS[n]
        for j in range(hh):
            for i in range(w): px[x+i,y+j]=mul(h(bg),.72 if j%11==0 else .9+.16*N(i//5,j))
        d.rectangle((x,y,x+w-1,y+hh-1),outline=frame,width=2); return x,y,w,hh
    def text(n,lines,size,ink='#f6e3b0',bg='#6a4a36',sub=0,shade='#24140a'):
        x,y,w,hh=board(n,bg); hs=[size-(sub if i else 0) for i in range(len(lines))]; Y=y+(hh-sum(hs))//2-1
        for t,s in zip(lines,hs):
            f=F(s)
            while d.textlength(t,font=f)>w-10: s-=1; f=F(s)
            f=F(s); b=d.textbbox((0,0),t,font=f); X=x+(w-b[2]-b[0])//2; d.text((X+1,Y+1),t,font=f,fill=shade); d.text((X,Y),t,font=f,fill=ink); Y+=s
    text('cell',['CACHOTS'],22); text('chain',['NE PAS TIRER','sur la chaîne !'],18,'#ffd0a0','#7a2f2a',2); text('cata',['HORS SERVICE','vache coincée'],15,sub=1); text('stock',['PILORI','5 min maxi'],17,sub=3); text('kitchen',['CANTINE'],19); text('herse',['HERSE BLOQUÉE','poussez pas'],15,'#ffd0a0','#7a2f2a',1)
    text('tickle',['CHATOUILLES','2 sous le quart d\'heure'],18,sub=7); text('lab',['LABO','frapper avant'],17,'#d8ffb8','#4a3a6a',4); text('wc',['OCCUPÉ'],16); text('frost',['CHÂTEAU DE','FROIDECUISSE'],16); text('goose',['OIE','de garde'],17,'#ffd0a0','#7a2f2a',2)
    x,y,w,hh=board('menu','#3a4438','#8a5f3a'); f=F(17); d.text((x+34,y+4),'MENU',font=f,fill='#fff4e0'); f=F(11,'Rockwell.ttc')
    for k,t in enumerate(('lundi : soupe','mardi : la même','mercredi : froide','jeudi : cuisse','vendredi : plainte')): d.text((x+9,y+25+k*13),t,font=f,fill=['#f2ead8','#f2ead8','#bfe4ff','#ffcf72','#ff9a8a'][k])
    # vitraux
    x,y,w,hh=SIGNS['lance']
    for j in range(hh):
        for i in range(w):
            u=abs(i-31.5); top=30-math.sqrt(max(0,46**2-(u+14)**2))+16 if u<32 else 99
            lead=(i%16==0) or (j%16==0 and j>30) or ((i+j)%22==0 and j<40); c=SG[(i//16+j//16*3)%6]; px[x+i,y+j]=h('#8d8494') if j<top or i<2 or i>61 or j>125 else h('#2a2230') if lead or j<top+2 else mul(h(c),1.05+.35*N(i,j,3))
    cuisse('lance',32,70,2.2,'#f0a050')
    x,y,w,hh=SIGNS['rose']
    for j in range(hh):
        for i in range(w):
            a,b=i-47.5,j-47.5; r=math.hypot(a,b); t=(math.atan2(b,a)/(2*pi)*12)%12; px[x+i,y+j]=h('#8d8494') if r>46 else h('#2a2230') if r>44 or abs(r-14)<1.2 or abs(r-32)<1.2 or (r>14 and abs(t-round(t))*r<4.2 and abs(t-round(t))<.06) else mul(h(SG[(int(t)*2+int(r//16))%6]),1.1+.3*N(i,j,3))
    fill('clock','#8d8494'); ell('clock',3,3,60,60,'#f2ead8','#3a2f2a'); [lin('clock',[(32+24*math.cos(a*pi/6),32+24*math.sin(a*pi/6)),(32+27*math.cos(a*pi/6),32+27*math.sin(a*pi/6))],'#3a2f2a',2) for a in range(12)]; lin('clock',[(32,32),(32,12)],'#3a2f2a',2); lin('clock',[(32,32),(44,40)],'#a02a3c',3)
    # porte ferree, herse, etageres, bocaux
    x,y,w,hh=SIGNS['door']
    for j in range(hh):
        for i in range(w): px[x+i,y+j]=mul(h('#74503a'),.55 if i%13==0 else .84+.3*N(i,j//7))
    [rec('door',0,b,63,b+6,'#444a5c') for b in(12,46,80)]; [ell('door',a,b+1,a+4,b+5,'#8a92a8') for a in range(4,62,11) for b in(12,46,80)]; ell('door',46,54,56,66,'#8a92a8','#2a2a36'); ell('door',49,57,53,63,'#5a3f2e')
    fill('gate','#6b4a36',.3,4); [rec('gate',a,0,a+1,111,'#3a261e') for a in range(0,96,12)]; [rec('gate',0,b,95,b+7,'#444a5c') for b in(10,50,92)]
    x,y,w,hh=SIGNS['shelf']; d.rectangle((x,y,x+w-1,y+hh-1),fill='#2a1c1c')
    for r in range(2):
        i=3
        while i<w-8: k=random.randint(4,8); t=random.randint(17,25); c=random.choice(BK); d.rectangle((x+i,y+29+r*31-t,x+i+k-1,y+28+r*31),fill=c); d.line((x+i,y+29+r*31-t+4,x+i+k-1,y+29+r*31-t+4),fill='#e6b24c'); d.line((x+i+k-1,y+29+r*31-t,x+i+k-1,y+28+r*31),fill='#1c1218'); i+=k+(5 if R()>.86 else 0)
        d.rectangle((x,y+29+r*31,x+w-1,y+32+r*31),fill='#7a543c')
    x,y,w,hh=SIGNS['jars']; d.rectangle((x,y,x+w-1,y+hh-1),fill='#241a26')
    for r in range(2):
        for i in range(6): c=random.choice(['#8ff06a','#e58aa8','#6fb8e0','#e8b43a','#b88ae0']); X=x+4+i*15; Y=y+28+r*31; d.rectangle((X,Y-17,X+10,Y),fill=c); d.rectangle((X+2,Y-21,X+8,Y-18),fill='#c9a86a'); d.line((X+2,Y-14,X+2,Y-4),fill='#ffffff'); d.ellipse((X+4,Y-11,X+8,Y-7),fill='#fff' if i%2 else c); d.point((X+6,Y-9),fill='#000')
        d.rectangle((x,y+29+r*31,x+w-1,y+32+r*31),fill='#7a543c')
    fill('cards','#7a5038',.2,3); [(rec('cards',4+i*12,6+(i%2)*4,13+i*12,20+(i%2)*4,'#f6f0e4'),rec('cards',7+i*12,11+(i%2)*4,10+i*12,15+(i%2)*4,'#c83c44' if i%2 else '#1c1622')) for i in range(5)]
    fill('map','#e0cb98',.12,4); lin('map',[(6,40),(24,30),(40,44),(60,26),(90,34)],'#5a8ab0',3); [pol('map',[(a,b),(a+5,b-9),(a+10,b)],'#8a7a5a') for a,b in((14,22),(24,20),(60,56),(70,54))]; [lin('map',[(a,50+a//9%3*2),(a+4,50+a//9%3*2)],'#7a5a3a',1) for a in range(8,52,8)]; lin('map',[(74,10),(84,20)],'#c83c44',2); lin('map',[(84,10),(74,20)],'#c83c44',2)
    x,y,w,hh=SIGNS['window']
    for j in range(hh):
        for i in range(w): u=abs(i-31.5); top=32-math.sqrt(max(0,30**2-u*u)); px[x+i,y+j]=h('#7d7488') if u>29 or j<top or j>92 else h('#3a2a2a') if i%15==1 or j%16==0 or j<top+2 else mul(h('#ffcf72'),.8+.35*N(i//5,j//6)-.15*(j/96))
    fill('rune','#4a3a5a',.3,3); ell('rune',4,4,91,91,None,'#b88ae0'); ell('rune',10,10,85,85,None,'#b88ae0'); P=[(47+34*math.cos(-pi/2+i*4*pi/5),47+34*math.sin(-pi/2+i*4*pi/5)) for i in range(6)]; lin('rune',P,'#d8b0ff',2)
    x,y,w,hh=SIGNS['organ']; d.rectangle((x,y,x+w-1,y+hh-1),fill='#3a261e')
    for i in range(12): t=int(26+22*abs(math.sin(i/11*pi*2))); d.rectangle((x+3+i*8,y+hh-8-t,x+8+i*8,y+hh-8),fill='#e6b24c'); d.line((x+4+i*8,y+hh-8-t,x+4+i*8,y+hh-8),fill='#fff0b0'); d.rectangle((x+4+i*8,y+hh-16,x+7+i*8,y+hh-13),fill='#5a3a12')
    fill('cow','#f4efe8',.06,3); [ell('cow',a,b,a+k,b+k*3//4,'#2a2430') for a,b,k in((4,6,22),(38,2,18),(24,20,22),(46,26,14),(2,30,14))]
    import affiches; affiches.paint(im,SIGNS,noise,F,paint,mul,h,N)
    im.save(os.path.join(HERE,'atlas.png')); print('ATLAS',os.path.getsize(os.path.join(HERE,'atlas.png'))//1024,'Ko')
