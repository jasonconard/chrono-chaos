"""Planche de textures du decor : 1024 x 512 (rangee dans 1024 x 1024), 32 texels par metre. python3 atlas.py ecrit atlas.png
En haut, des matieres de 64 x 64 (2 m x 2 m) ; en bas, les enseignes et les affiches. town.py lit CELLS et SIGNS."""
import os,random,math,sys
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.append(os.path.join(HERE,'..','decors'))
from planche import Painter,shelves
CELLS='wood dark white red iron gold stone rock canvas cactus glass rope black straw yellow green blue purple shingle leather fire barrel bone water stripe skin sack rust'.split()
# nom : (x, y, largeur, hauteur) en pixels ; « bottles » ne sert plus : les bouteilles sont de vrais objets, qui se cassent
SIGNS=dict(gate=(512,256,300,44),saloon=(0,256,256,40),hotel=(256,256,224,40),barber=(0,300,224,36),bank=(228,300,128,32),sheriff=(360,300,150,32),store=(0,340,150,32),forge=(154,340,100,28),want1=(258,340,30,40),want2=(292,340,30,40),want3=(326,340,30,40),clock=(360,340,40,40),keys=(404,340,60,40),piano=(0,384,64,16),bottles=(70,384,128,36),rip1=(204,384,44,30),rip2=(250,384,44,30),rip3=(296,384,44,30))
# matieres des batiments, a droite ; les claires (clap, batten, scales, plaster, trim) prennent la teinte donnee aux sommets
MORE='clap batten scales plaster trim brick adobe field log tin slate copper paperr paperg paperp tile stained lit curtain dirtwood limestone hide pig feather melon paper track jean pink mane rind web'.split()
# les affiches, tableaux et reclames : (largeur, hauteur), rangees dans le bas de la planche
SIGNS.update(shelves(dict(
    pepe=(96,124),dolly=(96,124),minou=(96,124),cadre=(96,124),haricots=(96,120),crachat=(96,120),horaires=(110,120),tarifs=(96,120),holdup=(110,84),ticket=(84,60),peche=(110,76),armes=(110,60),
    sirop=(256,96),presque=(200,72),eau=(150,56),punaise=(88,110),comprises=(130,44),insecte=(80,60),diplome=(100,74),cantiques=(76,76),toit=(90,44),rosalie=(100,34),foin=(110,44),greve=(110,56),compagnie=(256,44),occupe=(84,56),
    reserve=(90,40),rip4=(64,44),rip5=(64,44),mine=(110,30),mer=(110,30),bar=(110,30),desert=(120,84),fondateur=(76,96),borgne=(76,96),bataille=(120,80),roue=(128,128),cible=(64,64),liege=(140,96),baton=(76,60),poules=(96,34),cloche=(84,40),prix=(84,64),journal=(80,60),dent=(48,60)),424))
def cell(n):
    if n in MORE: i=MORE.index(n); return (512+i%8*64,i//8*64)
    i=CELLS.index(n); return (i%8*64,i//8*64)
if __name__=='__main__':
    from PIL import Image,ImageDraw,ImageFont
    random.seed(4); im=Image.new('RGB',(1024,1024),'#5a3a22'); px=im.load(); R=random.random
    def h(c): return tuple(int(c[i:i+2],16) for i in(1,3,5))
    def mul(c,k): return tuple(max(0,min(255,int(v*k))) for v in c)
    def paint(n,f):
        X,Y=cell(n)
        for y in range(64):
            for x in range(64): px[X+x,Y+y]=f(x,y)
    noise=[[R() for _ in range(64)] for _ in range(64)]; N=lambda x,y,s=1:noise[int(y//s)%64][int(x//s)%64]
    def boards(c,w=8,seam=.6,amp=.22):
        c=h(c); return lambda x,y:mul(c,seam if y%w==0 or (x+(y//w)*23)%64==0 else 1-amp/2+amp*N(x//6,y)*.7+amp*.5*N(y//w,3))
    def plain(c,amp=.12,s=2): c=h(c); return lambda x,y:mul(c,1-amp/2+amp*N(x,y,s))
    paint('wood',boards('#a5744a')); paint('dark',boards('#6b452b')); paint('white',boards('#eee6d4',8,.74,.12)); paint('red',boards('#b8432f',8,.66)); paint('yellow',boards('#dda23a',10,.7)); paint('green',boards('#6f8f5a',8,.66)); paint('blue',boards('#6f93ab',8,.66)); paint('purple',boards('#8f79a6',8,.66))
    paint('iron',lambda x,y:mul(h('#4c505a'),.86+.2*N(x,y,4)+(.28 if (x%16,y%16)==(3,3) else 0))); paint('gold',plain('#e2ac48',.2,3)); paint('rust',plain('#9a5a38',.35,3))
    paint('stone',lambda x,y:mul(h('#b9b0a4'),.62 if y%13==0 or (x+(y//13)*11)%19==0 else .84+.2*N((x+(y//13)*11)//19,y//13)+.06*N(x,y)))
    paint('rock',lambda x,y:mul(h('#c9764a'),.8+.22*N(0,y//5)+.12*N(x//4,y//2)))
    paint('canvas',lambda x,y:mul(h('#e9dcbd'),.9+.08*N(x,y)-(.12 if x%21==0 else 0))); paint('sack',lambda x,y:mul(h('#c8a672'),.8+.18*((x+y)%2)+.08*N(x,y,4)))
    paint('cactus',lambda x,y:mul(h('#5f9a4e'),(.72 if x%8==0 else 1.12 if x%8==4 and y%6==0 else .94+.1*N(x,y,2))))
    paint('glass',lambda x,y:mul(h('#4a6276'),1.5 if (x+y)%40<5 else .9+.12*N(x,y,8))); paint('rope',lambda x,y:mul(h('#c9a86a'),.7 if (x+y)%5==0 else 1)); paint('black',plain('#241c1c',.3,3))
    paint('straw',lambda x,y:mul(h('#dcb65a'),.72+.4*N(x//3,y))); paint('shingle',lambda x,y:mul(h('#7a4a38'),.55 if y%8==0 or (x+(y//8%2)*6)%12==0 else .82+.3*N((x+(y//8%2)*6)//12,y//8)))
    paint('leather',plain('#7c4224',.25,3)); paint('fire',lambda x,y:mul(h('#ff9a2e') if N(x,y,4)<.55 else h('#ffe07a'),.9+.2*N(x,y))); paint('barrel',lambda x,y:mul(h('#9a6538'),.6 if x%8==0 else .85+.25*N(x//8,y//9)))
    paint('bone',plain('#efe4c8',.12,3)); paint('water',lambda x,y:mul(h('#5f9fb0'),1.35 if N(x//6,y//2)>.86 else .95+.08*N(x,y,4))); paint('stripe',lambda x,y:h('#c9382c') if (x+y)%24<8 else h('#f4efe4') if (x+y)%24<16 else h('#3a62a0')); paint('skin',plain('#d9a27a'))
    # ---- batiments
    G=lambda x,y,k=0:noise[int(y+k*7)%64][int(x+k*13)%64]
    paint('clap',lambda x,y:mul(h('#f0ece4'),.60 if y%8==7 else .74 if y%8==6 else (.93+.07*N(x//5,y//8))*(.84 if N(x,y,2)>.95 else 1)))
    paint('batten',lambda x,y:mul(h('#ece6dc'),.62 if x%16 in(0,4) else 1.04 if x%16 in(1,2,3) else .86+.10*N(x//16,3)+.06*N(x,y//5)))
    def scales(x,y):
        r=y//8; u=(x+(r%2)*4)%8-3.5; v=y%8; edge=u*u/3.2+1>=8-v if v>3 else False
        return mul(h('#ece6e0'),.62 if edge else .86+.12*G((x+(r%2)*4)//8,r)+.03*v/8)
    paint('scales',scales); paint('plaster',lambda x,y:mul(h('#ece6da'),(.94+.05*N(x,y,8)+.03*N(x,y))*(.86 if N(x,y,3)>.97 else 1))); paint('trim',lambda x,y:mul(h('#f2eee6'),.95+.05*N(x//8,y//2)))
    def brick(x,y):
        r=y//5; u=x+(r%2)*5; j=y%5==4 or u%10==0; return h('#b9a08c') if j and N(x,y,2)<.9 else mul(h('#a34a36'),.74+.36*G(u//10,r)+.06*N(x,y))
    paint('brick',brick)
    paint('adobe',lambda x,y:mul(h('#dba36e'),(.88+.10*N(x,y,8)+.07*N(x,y,3)+.03*N(x,y))*(.80 if abs((x*.7+6*math.sin(y/7))%47-20)<.6 and N(x,y,8)>.55 else 1)))
    # moellons : cellules de Voronoi qui se repetent
    seeds=[(i*11+R()*8,j*9+R()*6,.74+.36*R(),R()) for i in range(6) for j in range(7)]
    def field(x,y):
        q=sorted((((min(abs(x-a),64-abs(x-a)))/1.25)**2+(min(abs(y-b),64-abs(y-b)))**2,k,w) for a,b,k,w in seeds)[:2]; (d,k,w),(e,_,_)=q
        return h('#6e645c') if e**.5-d**.5<1.1 else mul(h('#b0a69a') if w>.35 else h('#b8977a'),k*(1.06 if e**.5-d**.5>3 else .92)+.05*N(x,y))
    paint('field',field)
    def log(x,y):
        v=y%16; return h('#c9b08c') if v>13 else mul(h('#7a5334'),(.62+.5*math.sin((v+1)/15*math.pi))*(.9+.14*N(x//7,y//2)))
    paint('log',log); paint('dirtwood',lambda x,y:mul(h('#7d6a58'),.55 if x%9==0 else .84+.22*N(x//9,y//6)+.06*N(x,y)))
    paint('tin',lambda x,y:mul(h('#a7a29a') if N(x//2,y//3,2)+y/200<.62 else h('#a8623c'),(.72+.36*(.5+.5*math.sin(x/64*2*math.pi*10)))*(.7 if y%32==0 else 1)))
    paint('slate',lambda x,y:mul(h('#59647a'),.55 if y%8==7 or (x+(y//8%2)*5)%10==0 else .80+.34*G((x+(y//8%2)*5)//10,y//8)))
    paint('copper',lambda x,y:mul(h('#5fa08c'),(1.18 if x%16==1 else .7 if x%16==0 else .92+.12*N(x,y,4))))
    def damask(bg,fg):
        def f(x,y): u=(x+(y//16%2)*8)%16-7.5; v=y%16-7.5; r=abs(u)+abs(v)*.8; return mul(h(fg) if r<3 or 4.6<r<5.6 else h(bg),.94+.08*N(x,y,2))
        return f
    paint('paperr',damask('#7a2430','#a8503c')); paint('paperg',lambda x,y:mul(h('#4f6b56') if x%16<8 else h('#5f7f66'),.94+.08*N(x,y,2)-(.12 if x%8==0 else 0))); paint('paperp',damask('#8a739c','#c2a8c8'))
    paint('tile',lambda x,y:mul(h('#f2f0e8') if (x//8+y//8)%2 else h('#7fb8ac'),.7 if x%8==0 or y%8==0 else .95+.05*N(x,y)))
    SG=['#c83c34','#3a6fb8','#e8b43a','#4f9a58','#8a4fa8','#e07a34']
    paint('stained',lambda x,y:h('#2a2226') if (x+y)%12==0 or (x-y)%12==0 or x%32==0 else mul(h(SG[((x+y)//12*3+(x-y+64)//12*5)%6]),.9+.25*N(x,y,3)))
    paint('lit',lambda x,y:mul(h('#ffd27a'),1.05-.25*(y/64)-.12*N(x,y,6))); paint('curtain',lambda x,y:mul(h('#a83238'),.72+.34*(.5+.5*math.sin(x/64*2*math.pi*8))+.04*N(x,y))); paint('limestone',lambda x,y:mul(h('#d9cdb4'),.72 if y%16==0 or (x+(y//16%2)*16)%32==0 else .94+.07*N(x,y,4)))
    # ---- enseignes : planches, cadre, lettres nettes (sans lissage), ombrees
    d=ImageDraw.Draw(im); d.fontmode='1'; F=lambda s:ImageFont.truetype('/System/Library/Fonts/Supplemental/Rockwell.ttc',s,index=2)
    def board(n,bg,frame):
        x,y,w,hh=SIGNS[n]; b=h(bg)
        for j in range(hh):
            for i in range(w): px[x+i,y+j]=mul(b,.8 if j%9==0 else .93+.12*N(i//5,j))
        d.rectangle((x,y,x+w-1,y+hh-1),outline=frame,width=2); return x,y,w,hh
    def text(n,t,size,bg,ink,shade,frame,dy=0,sub=None):
        x,y,w,hh=board(n,bg,frame); f=F(size); b=d.textbbox((0,0),t,font=f); X=x+(w-b[2]-b[0])//2; Y=y+(hh-b[3]-b[1])//2+dy
        d.text((X+1,Y+2),t,font=f,fill=shade); d.text((X,Y),t,font=f,fill=ink)
        if sub: f=F(11); b=d.textbbox((0,0),sub,font=f); d.text((x+(w-b[2])//2,y+hh-14),sub,font=f,fill=ink)
    text('saloon','AU CACTUS BORGNE',21,'#5e2a1c','#ffce5a','#24100a','#e2ac48'); text('hotel','HÔTEL DES PUNAISES',16,'#f1e6cc','#5a3a72','#cdb890','#5a3a72')
    text('barber','BARBIER',20,'#f4efe4','#b8332a','#d8c8a4','#3a62a0',-6,'dents arrachées sans supplément'); text('bank','BANQUE',24,'#3a4a3a','#f0c860','#141c14','#e2ac48'); text('sheriff','SHÉRIF',23,'#2f4a5e','#f6e3b0','#101c26','#e2ac48')
    text('store','ÉPICERIE',23,'#e9dcb4','#44632f','#b8a878','#44632f'); text('forge','FORGE',22,'#2a2322','#ff9a3a','#000000','#6a5a50')
    text('gate','TROU-LES-MOUCHES',25,'#6a3f22','#f6e3b0','#24140a','#3a2214')
    for n,hat,face,beard in(('want1','#5a3318','#d9a27a','#d8cdb8'),('want2','#7a1a1a','#8a5a3a','#241c1c'),('want3','#b8432f','#e8b890','#f4efe4')):
        x,y,w,hh=SIGNS[n]; d.rectangle((x,y,x+w-1,y+hh-1),fill='#ead9ae',outline='#b89a62'); d.rectangle((x+4,y+4,x+25,y+6),fill='#5a3318'); d.rectangle((x+9,y+13,x+20,y+25),fill=face); d.rectangle((x+5,y+12,x+24,y+14),fill=hat); d.rectangle((x+9,y+8,x+20,y+12),fill=hat); d.rectangle((x+9,y+21,x+20,y+26),fill=beard); d.point([(x+12,y+17),(x+17,y+17)],fill='#000'); d.rectangle((x+6,y+30,x+23,y+31),fill='#7a5a38'); d.rectangle((x+9,y+34,x+20,y+36),fill='#a8322a')
    x,y,w,hh=SIGNS['clock']; d.rectangle((x,y,x+w-1,y+hh-1),fill='#eee6d4'); d.ellipse((x+3,y+3,x+36,y+36),fill='#fbf5e4',outline='#4a3a2a',width=2); d.line((x+20,y+20,x+20,y+8),fill='#241c1c',width=2); d.line((x+20,y+20,x+28,y+24),fill='#241c1c',width=2)
    x,y,w,hh=board('keys','#7a4e2e','#4a2c18')
    for i in range(6):
        for j in range(3): d.rectangle((x+6+i*9,y+6+j*11,x+7+i*9,y+12+j*11),fill='#e2ac48'); d.point((x+8+i*9,y+12+j*11),fill='#e2ac48')
    x,y,w,hh=SIGNS['piano']; d.rectangle((x,y,x+w-1,y+hh-1),fill='#f6efdc')
    for i in range(0,64,4): d.line((x+i,y,x+i,y+hh-1),fill='#b8ab90')
    for i in range(0,64,4):
        if i//4%7 not in(2,6): d.rectangle((x+i+3,y,x+i+5,y+9),fill='#1c1616')
    x,y,w,hh=SIGNS['bottles']; d.rectangle((x,y,x+w-1,y+hh-1),fill='#3a2214'); C=['#4f8a4a','#a8522a','#d9a441','#6a8fae','#8a2f2a','#e8dcc0']
    for i in range(16): c=random.choice(C); t=random.randint(12,22); X=x+2+i*8; d.rectangle((X,y+hh-4-t,X+4,y+hh-4),fill=c); d.rectangle((X+1,y+hh-9-t,X+3,y+hh-4-t),fill=c); d.line((X+1,y+hh-3-t,X+1,y+hh-6),fill='#ffffff'); d.rectangle((X,y+hh-12,X+4,y+hh-9),fill='#efe4c8')
    d.rectangle((x,y+hh-3,x+w-1,y+hh-1),fill='#8a5a34')
    for n,t in(('rip1',('CI-GÎT','RAPIDE')),('rip2',('IL A','ÉTERNUÉ')),('rip3',('OCCUPÉ',''))):
        x,y,w,hh=SIGNS[n]; b=h('#b9b0a4')
        for j in range(hh):
            for i in range(w): px[x+i,y+j]=mul(b,.86+.16*N(i,j,2))
        f=ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial.ttf',8)
        for k,l in enumerate(t): b_=d.textbbox((0,0),l,font=f); d.text((x+(w-b_[2])//2,y+6+k*10),l,font=f,fill='#4a443c')
    import affiches; affiches.paint(im,SIGNS,noise,F,paint,mul,h,N)
    im.save(os.path.join(HERE,'atlas.png')); print('ATLAS',os.path.getsize(os.path.join(HERE,'atlas.png'))//1024,'Ko')
