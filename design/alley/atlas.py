"""Planche de textures de Bourbon Alley : 1024 x 2560, 32 texels par metre (les images qu'on lit sont plus fines : ZOOM). python3 atlas.py ecrit atlas.png
En haut, 96 matieres de 64 x 64 (2 m x 2 m) ; en dessous, les enseignes, affiches et panneaux, ranges tout seuls ; en bas, ce qu'on voit par les fausses fenetres (rooms.py).
alley.py lit CELLS et SIGNS ; HIGH sert a town/part.py et castle/skin.py."""
import os,random,math,sys
HERE=os.path.dirname(os.path.abspath(__file__)); HIGH=2560
sys.path.append(os.path.join(HERE,'..','decors'))
import rooms
from planche import fitted
CELLS='''brick brick2 brick3 brickp limestone marble plaster mould asphalt cobble pave puddle tar checker marblef tilew
plank wood dark beam parquet panel damask stripes flowers iron rust steel gold copper chrome black
rubber glass lit brickc curtain red blue green yellow purple pink cream white orange brown velvet
carpet cloth sack leather paper books crate barrel satin leaf water coal concrete tin oil money
goldbar neonr neonb neonp neong bulb tower1 tower2 grime skin ember foam tilesg rope stone cork
bone straw tabby feather grass chalk slate tweed zinc tarp canvas coffee mint coral lace barrow'''.split()
def cell(n): i=CELLS.index(n); return (i%16*64,i//16*64)
# nom : (largeur, hauteur) en pixels
WANT=dict(hotelv=(48,176),hotelb=(208,32),bank=(320,40),bank2=(208,24),funeral=(224,48),wait=(128,40),laundry=(224,48),garage=(256,48),garage2=(208,24),bijou=(96,40),bijouv=(48,176),marquee=(192,56),poster1=(64,96),poster2=(64,96),poster3=(64,96),
    deli=(224,40),delifront=(128,80),board=(256,104),kiosk=(96,72),kiosk2=(96,20),phone=(48,14),wanted=(48,64),hush=(96,32),menu=(96,64),vinegar=(48,24),rules=(64,80),closed=(64,20),vault=(96,96),boxes=(128,64),keys=(64,12),clock=(64,64),
    plate1=(32,12),plate2=(32,12),plate3=(32,12),grille=(48,32),door=(48,96),irondoor=(48,96),tools=(128,64),porthole=(48,48),artists=(96,20),nodoor=(96,20),family=(96,20),trio=(128,40),winf=(48,80),calendar=(48,64),
    news=(32,40),milk=(128,48),cake=(48,48),safe=(48,48),shelf=(128,64),pump=(24,40),thanks=(96,32),ghost=(160,96),elixir=(32,40),works=(96,40),slow=(48,48),laund2=(96,32),portrait=(64,80),cross=(48,24),exit=(48,16),numbers=(64,20),arrow=(48,24),vac=(96,20),stockdoor=(96,96),
    # (l'audit de Noel : things.py)
    mur1=(176,104),mur2=(168,104),mur3=(168,96),graf1=(104,44),graf2=(104,40),graf3=(96,48),craie=(72,56),marelle=(32,96),guichet=(64,24),taux=(80,80),coupure=(144,64),ascenseur=(64,88),brosses=(80,48),trompette=(80,48),dejeuner=(64,40),
    cycles=(64,72),chaussettes=(80,48),plaques=(112,64),devis=(64,64),sous=(40,56),cible=(48,48),chats=(64,40),impasse=(72,40),colombier=(96,28),potager=(64,36),verso=(176,72),zep=(208,48),complot=(80,64),bal=(64,88),perdu=(48,64),plan=(80,56),avis=(56,64))
SMALL,TINY=12,()   # (en points : la hauteur d'un texte qu'on peut lire)
# petits panneaux dessines plus grands, pour rester lisibles
ZOOM=dict(bank2=1.8,funeral=1.6,laundry=2,garage2=1.6,marquee=1.5,deli=1.7,delifront=2,board=1.8,menu=2,rules=2.4,wanted=2.4,artists=2,nodoor=2.4,family=2.6,thanks=2,hush=2.2,laund2=1.6,exit=1.6,vac=1.6,numbers=1.6,kiosk2=1.5,news=2,vinegar=2.4,closed=2.4,cross=2.8,arrow=2,phone=2.4,cake=2,calendar=2.4,elixir=2,works=2,trio=1.8,poster1=2,poster2=2,poster3=2.8,plate1=2,plate2=2,plate3=2,milk=2.6,pump=2.4,stockdoor=2,graf1=1.4,graf2=1.4,graf3=1.4,craie=1.2,guichet=1.9,taux=2,ascenseur=2.2,brosses=2.1,trompette=2,dejeuner=2.1,cycles=2.1,chaussettes=2.1,plaques=1.8,devis=2.2,sous=1.4,cible=1.5,chats=2.2,impasse=2.2,colombier=2,potager=2.3,complot=1.4,bal=2.2,perdu=2.4,plan=1.5,avis=2.4)
SIGNS={}
def _pack():
    for n,k in ZOOM.items(): WANT[n]=tuple(round(v*k) for v in WANT[n])
    SIGNS.update(fitted(WANT,386,1024,rooms.TOP-2))
_pack()
if __name__=='__main__':
    from PIL import Image,ImageDraw,ImageFont
    random.seed(30); im=Image.new('RGB',(1024,HIGH),'#2a2630'); px=im.load(); R=random.random; pi=math.pi
    def h(c): return tuple(int(c[i:i+2],16) for i in(1,3,5)) if isinstance(c,str) else c
    def mul(c,k): return tuple(max(0,min(255,int(v*k))) for v in h(c))
    def mixc(a,b,k): return tuple(int(p+(q-p)*k) for p,q in zip(h(a),h(b)))
    noise=[[R() for _ in range(64)] for _ in range(64)]; N=lambda x,y,s=1:noise[int(y//s)%64][int(x//s)%64]
    def paint(n,f):
        X,Y=cell(n)
        for y in range(64):
            for x in range(64): px[X+x,Y+y]=h(f(x,y))
    def plain(c,amp=.12,s=2): return lambda x,y:mul(c,1-amp/2+amp*N(x,y,s))
    def bricks(c,alt,joint,dirt=.1):
        """briques de 25 cm x 8 cm : quelques-unes plus sombres, l'arete du haut claire"""
        def f(x,y):
            r=y//5 if y<60 else 12; v=y-r*5; u=(x+(r%2)*5)%64; b=u//10 if u<60 else 5; w=u-b*10; k=noise[r*3%64][(b*7+r)%64]
            if v==4 or w==9: return mul(joint,.85+.25*N(x,y,2))
            q=mul(alt if k>.78 else c,.84+.26*k+.08*N(x,y)); q=mul(q,1.13) if v==0 else q
            return mul(q,.72) if N(x,y,7)>1-dirt else q
        return f
    paint('brick',bricks('#94473a','#6e3338','#4a3538')); paint('brick2',bricks('#7d5a48','#5e4238','#3f3434')); paint('brick3',bricks('#5d5a68','#4a4656','#34323f')); cream_=bricks('#cdbd9e','#c2b091','#9b8c74',.03); paint('brickp',cream_)
    # (la peinture tombee, par grandes plaques : la brique terne dessous)
    dull=bricks('#8a6a5c','#7d6156','#6a5a52',.04); bare=lambda x,y:any(((x-a)/w)**2+((y-b)/t)**2<.82+.3*N(x//5,y//5) for a,b,w,t in((25,42,19,15),(43,50,15,10))); paint('brickc',lambda x,y:dull(x,y) if bare(x,y) else mul(cream_(x,y),.86) if bare(x,y-2) else cream_(x,y))
    def ashlar(c,joint,rh=16,rw=32,amp=.12):
        def f(x,y):
            r=y//rh; u=(x+(r%2)*rw//2)%64; v=y%rh; w=u%rw
            if v==rh-1 or w==0: return mul(joint,.9+.2*N(x,y,2))
            return mul(c,(1-amp/2+amp*noise[r*5][u//rw*9]+.05*N(x,y,3))*(1.1 if v==0 or w==1 else .92 if v==rh-2 else 1))
        return f
    paint('limestone',ashlar('#b9b0a4','#7d766f')); paint('stone',ashlar('#8d8a94','#5c5a66',12,24,.2)); paint('marble',lambda x,y:mul('#d8d2c8',.8 if abs((x*1.0+18*math.sin(y/9.)+9*N(x,y,8))%32-16)<1 else .93+.09*N(x,y,5)))
    paint('plaster',lambda x,y:mul('#b89f7e',(.92+.07*N(x,y,8)+.04*N(x,y))*(.8 if N(x,y,3)>.97 else 1))); paint('mould',lambda x,y:mixc(mul('#8a8f76',.92+.12*N(x,y,4)),'#4c5a48',.55 if N(x,y,9)*.7+N(x,y,3)*.3>.7 else 0))
    # ---- sols
    paint('asphalt',lambda x,y:mul('#3d4050',(.80+.26*N(x,y)+.10*N(x,y,6))*(1.35 if N(x,y)>.95 else 1)))
    seeds=[(i*8+4+(j%2)*4,j*8+4,.72+.4*R(),R()) for i in range(8) for j in range(8)]
    def cob(x,y):
        q=sorted((max(min(abs(x-a),64-abs(x-a)),min(abs(y-b),64-abs(y-b))*1.05)+.25*math.hypot(min(abs(x-a),64-abs(x-a)),min(abs(y-b),64-abs(y-b))),k,w,a,b) for a,b,k,w in seeds)[0]; d,k,w,a,b=q
        return mul('#23242f',.9+.2*N(x,y)) if d>4.4 else mul('#5a5c6e' if w>.3 else '#66606c',k*(1.35 if (y-b)%64>60 or y-b in(-2,-3) else 1)+.06*N(x,y))
    paint('cobble',cob); paint('pave',lambda x,y:mul('#77747c',(.66 if x%32==0 or y%32==0 else .88+.14*noise[y//32*7][x//32*9]+.10*N(x,y,2))*(.8 if N(x,y,5)>.93 else 1)))
    paint('puddle',lambda x,y:mul('#26304e',1.9 if N(x//7,y//2)>.9 else 1.0+.14*N(x,y,5))); paint('tar',lambda x,y:mul('#3a3842',(.8+.3*N(x,y,2)+.1*N(x,y,7))*(.72 if x%64<2 else 1))); paint('checker',lambda x,y:mul('#cfc4ae' if (x//16+y//16)%2 else '#3a3440',.75 if x%16==0 or y%16==0 else .92+.1*N(x,y,3)))
    paint('marblef',lambda x,y:mul(['#c9beaf','#8a5a50','#c9beaf','#5d6a66'][(x//32+y//32*2)%4],.78 if x%32==0 or y%32==0 else .8 if abs((x+10*math.sin(y/6.))%24-12)<.8 else .94+.08*N(x,y,5))); paint('tilew',lambda x,y:mul('#cfd6d4',.74 if x%8==0 or y%8==0 else .9+.13*N(x//8,y//8))); paint('tilesg',lambda x,y:mul('#5f8a7c' if y%64>8 else '#e0d8c4',.74 if x%8==0 or y%8==0 else .9+.13*N(x//8,y//8)))
    paint('oil',lambda x,y:mixc(mul('#6d6a70',.86+.16*N(x,y,3)),'#26222a',.65 if N(x,y,8)>.8 and N(x,y,3)>.25 else 0)); paint('concrete',lambda x,y:mul('#7d7b84',(.88+.12*N(x,y,4)+.06*N(x,y))*(.8 if y%32==0 else 1)))
    # ---- bois
    def boards(c,w=8,seam=.5,amp=.24): return lambda x,y:mul(c,seam if y%w==0 or (x+(y//w)*23)%64==0 else 1-amp/2+amp*N(x//6,y)*.7+amp*.5*N(y//w,3))
    paint('plank',boards('#80604a',10)); paint('wood',boards('#8f5f3c')); paint('dark',boards('#4f342c')); paint('beam',boards('#5d4436',16)); paint('crate',boards('#a8804e',13,.45)); paint('parquet',lambda x,y:mul('#8a5a38',(.6 if (x%8==0 if (x//16+y//16)%2 else y%8==0) or x%16==0 or y%16==0 else .84+.24*N(*((x//8,y//16+9) if (x//16+y//16)%2 else (x//16+31,y//8)))+.08*N(x,y))))
    paint('panel',lambda x,y:mul('#5c3828',1.35 if x%32 in(4,5) or y%32 in(4,) else .62 if x%32 in(27,28) or y%32 in(28,) or x%32==0 else .88+.14*N(x//2,y//9)))
    def dam(x,y): u,v=(x+(y//32%2)*16)%32-16,y%32-16; r=abs(u)*1.4+abs(v)*.9; return mul('#7a2636',(1.35 if 9<r<11.5 or r<3 else .95)*(.93+.1*N(x,y,2)))
    paint('damask',dam); paint('stripes',lambda x,y:mixc(mul('#6f8068' if x//8%2 else '#8f9a78',.92+.1*N(x,y,4)),'#4a4a3a',.4 if N(x,y,10)>.9 and N(x,y,3)>.4 else 0)); paint('flowers',lambda x,y:mul('#c9704f' if (x%16-8)**2+(y%16-(4 if x//16%2 else 12))**2<5 else '#5f7a4a' if abs(x%16-8)<1 and y%16<4 else '#b8a27a',.9+.12*N(x,y,4)))
    # ---- metaux et lumieres
    paint('iron',lambda x,y:mul('#3e414e',.86+.2*N(x,y,4)+(.3 if (x%16,y%16)==(3,3) else 0))); paint('rust',lambda x,y:mixc(mul('#4a4650',.9+.2*N(x,y,3)),'#8a4a34',.8 if N(x,y,5)*.6+N(x,y,2)*.4>.5 else .1)); paint('steel',lambda x,y:mul('#9aa3b4',.84+.12*N(x//12,y)+(.22 if x%21==4 else 0))); paint('gold',plain('#d8a540',.22,3)); paint('copper',plain('#a8623c',.25,3)); paint('chrome',lambda x,y:mul('#b8c2d0',1.3 if y%16 in(3,4) else .55 if y%16 in(8,9) else .92+.1*N(x,y,4))); paint('black',plain('#17151d',.3,3)); paint('rubber',lambda x,y:mul('#25242b',1.3 if (x+y)%6==0 else .9)); paint('tin',lambda x,y:mul('#7d8690',(1.2 if x%8==2 else .74 if x%8==6 else .95)+.1*N(x,y,5)-(.25 if N(x,y,6)>.9 else 0)))
    paint('glass',lambda x,y:mul('#26344e',1.7 if (x+y)%40<4 else .9+.14*N(x,y,8))); paint('lit',lambda x,y:'#4a3428' if x%16==0 or y%32==0 else mul('#ffcf7a',.86+.22*N(x//16,y//32)-.1*(y%32)/32))
    for n,c in(('neonr','#ff5a4a'),('neonb','#5ab4ff'),('neonp','#ff7ac8'),('neong','#7dffa0'),('bulb','#fff0c0'),('foam','#eef4f4')): paint(n,plain(c,.08,3))
    paint('ember',lambda x,y:'#ffb03a' if N(x,y,3)>.72 else mul('#c8401e',.7+.5*N(x,y,2)))
    for n,c in(('red','#8f2c34'),('blue','#2f4a78'),('green','#33604a'),('yellow','#c8a040'),('purple','#5a3c70'),('pink','#c8788c'),('cream','#d8ccae'),('white','#dcdad4'),('orange','#b8683c'),('brown','#5f4436'),('skin','#c99a78')): paint(n,plain(c,.12,2))
    paint('curtain',lambda x,y:mul('#8a3040',.72+.4*abs(math.sin(x*pi/8)))); paint('velvet',lambda x,y:mul('#741f34',.68+.45*abs(math.sin(x*pi/10+.4*math.sin(y/9.))))); paint('carpet',lambda x,y:'#c89a4a' if x in(3,4,59,60) else mul('#6d2434',(.93+.1*N(x,y,2))*(1.25 if (abs((x-32)%16-8)+abs(y%16-8)) in(5,6) else 1)))
    paint('cloth',lambda x,y:mul('#c8c4bc',.88+.1*((x+y)%2)+.05*N(x,y,5))); paint('satin',lambda x,y:mul('#d8c8d8',.78+.3*abs(math.sin(x*pi/8)*math.cos(y*pi/8)))); paint('sack',lambda x,y:mul('#a88a5e',.8+.18*((x+y)%2)+.08*N(x,y,4))); paint('leather',plain('#5e3426',.25,3)); paint('paper',lambda x,y:mul('#d8cdb0',.7 if y%5==3 and 4<x%32<28 and N(x,y)>.25 else .95)); paint('rope',lambda x,y:mul('#a88f60',.7 if (x+y)%5==0 else 1))
    BK=['#7a2f3a','#2f4f6a','#4f6a3a','#a5812f','#4a3260','#8a4f2f','#b8ac8c']
    paint('books',lambda x,y:'#3a2620' if y%16>13 else '#1e181a' if y%16<(1+int(noise[x//4][y//16]*5)) else mul(BK[int(noise[y//16+9][x//4]*7)%7],.7 if x%4==3 else 1.1 if y%16==8 else .95)); paint('barrel',lambda x,y:mul('#7d5236',.6 if x%8==0 else .85+.25*N(x//8,y//9)))
    paint('leaf',lambda x,y:mul('#35603f',.62+.55*N(x,y,3))); paint('water',lambda x,y:mul('#3f6a84',1.4 if N(x//6,y//2)>.87 else .95)); paint('coal',plain('#2c2830',.5,3)); paint('money',lambda x,y:'#e6e0c0' if (x%16-8)**2+(y%8-4)**2<5 else mul('#5f8a60',.7 if x%16==0 or y%8==0 else .95+.1*N(x,y))); paint('goldbar',lambda x,y:mul('#e0ad3c',.62 if x%16==0 or y%8==0 else 1.25 if y%8==1 else .92+.1*N(x,y,3))); paint('grime',lambda x,y:mul('#4a4650',.7+.5*N(x,y,3)*N(x,y,8))); paint('cork',lambda x,y:mul('#a07a4e',.75+.35*N(x,y)))
    for n,dark,ph in(('tower1','#141a30',.55),('tower2','#1a1e36',.68)):
        s_=64*(1 if n=='tower1' else 2); paint(n,lambda x,y,dark=dark,ph=ph,s_=s_:(mul('#ffc864' if N(x//4+s_,y//5+3)<.8 else '#a8d0e8',.55+.5*N(x//4,y//5+20)) if x%4 in(1,2) and y%5 in(1,2,3) and N(x//4+s_%50,y//5+7)>ph else mul(dark,.9+.2*N(x//4,y//5))))
    # ---- pour l'audit de Noel (things.py)
    for n,c in(('bone','#d8d0b8'),('chalk','#e8e8f0'),('slate','#2c3a3a'),('coffee','#3a241a'),('mint','#7fb89a'),('coral','#d8694a')): paint(n,plain(c,.12,2))
    paint('straw',lambda x,y:mul('#c8a550',.6+.55*N(x//5,y)+.15*N(x,y))); paint('grass',lambda x,y:mul('#4f7a3a',.55+.6*N(x,y,2))); paint('tarp',lambda x,y:mul('#59705a',(.78 if (x+y//3)%16<2 else .95)+.12*N(x,y,6))); paint('canvas',lambda x,y:mul('#c8b890' if x//8%2 else '#a8483a',.88+.1*((x+y)%2)))
    paint('tabby',lambda x,y:mul('#8a6a48' if (y+int(3*math.sin(x/5.)))%10<6 else '#4a3628',.88+.2*N(x,y,2))); paint('feather',lambda x,y:mul('#8d93a4',.72+.3*N(x//2,y//4)+(.18 if y%8==0 else 0))); paint('tweed',lambda x,y:mul('#6d6450',.75+.35*((x+y)%4<2)*((x-y)%4<2)+.12*N(x,y))); paint('lace',lambda x,y:mul('#ece6d8',.78 if (x%8-4)**2+(y%8-4)**2<4 else 1)); paint('barrow',boards('#9a6b42',11)); paint('zinc',lambda x,y:mul('#8b95a0',(.7 if x%32==0 else .95)+.12*N(x,y,7)))
    # ================ images
    d=ImageDraw.Draw(im); d.fontmode='1'; SUP='/System/Library/Fonts/Supplemental/'
    FT=dict(fut=('Futura.ttc',2),futc=('Futura.ttc',4),cop=('Copperplate.ttc',1),imp=('Impact.ttf',0),rock=('Rockwell.ttc',2),script=('SnellRoundhand.ttc',1),pho=('Phosphate.ttc',1),bod=('Bodoni 72.ttc',2),type=('AmericanTypewriter.ttc',1),chalk=('Chalkduster.ttf',0),din=('DIN Condensed Bold.ttf',0))
    def F(s,n='fut'):
        f,i=FT[n]
        try: return ImageFont.truetype(SUP+f,s,index=i)
        except OSError: return ImageFont.truetype(SUP+'Futura.ttc',s,index=0)
    def fill(n,c,amp=.1,s=3):
        x,y,w,hh=SIGNS[n]
        for j in range(hh):
            for i in range(w): px[x+i,y+j]=mul(c,1-amp/2+amp*N(i,j,s))
        return x,y,w,hh
    def rec(n,a,b,c,e,col): x,y,_,_=SIGNS[n]; k=ZOOM.get(n,1); d.rectangle(tuple(round(v) for v in(x+a*k,y+b*k,x+c*k,y+e*k)),fill=h(col))
    def ell(n,a,b,c,e,col,out=None): x,y,_,_=SIGNS[n]; k=ZOOM.get(n,1); d.ellipse((x+a*k,y+b*k,x+c*k,y+e*k),fill=col and h(col),outline=out)
    def pol(n,P,col): x,y,_,_=SIGNS[n]; k=ZOOM.get(n,1); d.polygon([(x+a*k,y+b*k) for a,b in P],fill=h(col))
    def lin(n,P,col,w=1): x,y,_,_=SIGNS[n]; k=ZOOM.get(n,1); d.line([(x+a*k,y+b*k) for a,b in P],fill=h(col),width=round(w*k))
    def rim(n,col,w=2,e=0): x,y,a,b=SIGNS[n]; k=round(ZOOM.get(n,1)); e*=k; d.rectangle((x+e,y+e,x+a-1-e,y+b-1-e),outline=h(col),width=w*k)
    faults=[]
    def text(n,t,y,size,col,font='fut',x=None,fit=None):
        """centre par defaut ; se reduit pour tenir dans la largeur. Un texte illisible, ou qui sort de son papier, arrete tout"""
        X,Y,w,_H=SIGNS[n]; k=ZOOM.get(n,1); y=round(y*k); size=round(size*k); x=x and x*k; fit=fit and fit*k or w-round(6*k); f=F(size,font)
        while d.textlength(t,font=f)>fit and size>6: size-=1; f=F(size,font)
        a=X+(w-d.textlength(t,font=f))/2 if x is None else X+x; box=d.textbbox((round(a),Y+y),t,font=f); under=[px[u,v] for u in range(max(X,box[0]),min(X+w,box[2])) for v in range(max(Y,box[1]),min(Y+_H,box[3]))]; mid=sorted(under)[len(under)//2]; off=sum(max(abs(p-q) for p,q in zip(c,mid))>70 for c in under)/len(under)
        if size<SMALL and n not in TINY: faults.append((n,t,'trop petit pour etre lu',size))
        if box[0]<X or box[2]>X+w or box[1]<Y or box[3]>Y+_H: faults.append((n,t,'coupe par le bord'))
        if off>.06: faults.append((n,t,'deborde de son papier : %d %%'%(100*off)))
        d.text((round(a),Y+y),t,font=f,fill=h(col))
    def neon(n,t,y,size,col,font='pho',x=None):
        """un tube : halo sombre, couleur, coeur clair"""
        X,Y,w,hh=SIGNS[n]; k=ZOOM.get(n,1); y=round(y*k); size=round(size*k); f=F(size,font)
        while d.textlength(t,font=f)>w-10: size-=1; f=F(size,font)
        a=round(X+(w-d.textlength(t,font=f))/2) if x is None else X+x; mk=Image.new('1',(w,hh),0); ImageDraw.Draw(mk).text((a-X,y),t,font=f,fill=1); q=mk.load()
        for j in range(hh):
            for i in range(w):
                if q[i,j]: edge=any(not(0<=i+u<w and 0<=j+v<hh and q[i+u,j+v]) for u,v in((1,0),(-1,0),(0,1),(0,-1))); px[X+i,Y+j]=h(col) if edge else mixc(col,'#ffffff',.55)
                elif any(0<=i+u<w and 0<=j+v<hh and q[i+u,j+v] for u in(-1,0,1) for v in(-1,0,1)): px[X+i,Y+j]=mul(col,.34)
    # ---- enseignes
    fill('hotelv','#241a26'); rim('hotelv','#8a3a3a',2); [neon('hotelv',c,8+i*32,34,'#ff5040') for i,c in enumerate('HÔTEL')]
    fill('hotelb','#2a1c28'); rim('hotelb','#c89a4a',1,1); text('hotelb','HÔTEL DES SOUPIRS',4,24,'#ffd07a','bod')
    fill('bank','#b9b0a4'); text('bank','BANQUE DES PETITES COUPURES',7,26,'#4a4038','cop'); fill('bank2','#b9b0a4'); text('bank2','« VOTRE ARGENT EST EN LIEU SÛR, LE NÔTRE »',5,13,'#5a5048','cop')
    fill('funeral','#1f1c26'); rim('funeral','#c89a4a',1,2); text('funeral','MORDICUS & FILS',5,24,'#e8c878','bod'); text('funeral','pompes funèbres · depuis toujours, à jamais',29,12,'#b8a880','bod')
    fill('wait','#141826'); rim('wait','#2f5a8a',1,1); neon('wait','ON VOUS ATTEND',10,20,'#5ab4ff','fut')
    fill('laundry','#24493e'); rim('laundry','#d8ccae',1,2); text('laundry','LA LESSIVEUSE',4,26,'#f0e6c8','fut'); text('laundry','blanchiment toutes devises · billets repassés',31,12,'#c8e0c0','fut')
    fill('garage','#1a2234'); neon('garage','GARAGE MANIVELLE',6,38,'#5ab4ff'); fill('garage2','#1a2234'); text('garage2','on répare tout, on ne demande rien',5,14,'#e8dcb8','fut')
    fill('bijou','#2a1426'); neon('bijou','LE BIJOU',4,32,'#ff7ac8'); fill('bijouv','#2a1426'); rim('bijouv','#ffd07a',2); [neon('bijouv',c,8+i*32,34,'#ff7ac8') for i,c in enumerate('BIJOU')]
    fill('marquee','#efe6cc',.05); rim('marquee','#8a2f3a',3); text('marquee','CE SOIR',5,12,'#8a2f3a','din'); text('marquee','LE BAISER DU COMPTABLE',16,19,'#1e1a22','din'); text('marquee','muet · mais qui n’en pense pas moins',38,11,'#4a3a3a','din')
    fill('deli','#5a2f2a'); rim('deli','#d8ccae',1,2); text('deli','ÉPICERIE ZANZI',8,15,'#f0dcb0','rock',fit=200); text('deli','fermé pour inventaire depuis 1929',24,10,'#d8b890','fut',fit=206)
    x,y,w,hh=fill('delifront','#3a2a26'); 
    for a,b in((4,60),(66,124)):
        rec('delifront',a,6,b,74,'#c89a58'); [rec('delifront',a,20+j*18,b,21+j*18,'#5a3a26') for j in range(3)]
        for j in range(3):
            for i in range(a+3,b-6,8): c=['#8a3a34','#4f7a5a','#d8ccae','#3a5a7a','#c8a040'][int(R()*5)]; k=7+int(R()*6); rec('delifront',i,20+j*18-k,i+5,19+j*18,c); rec('delifront',i+1,20+j*18-k//2,i+4,20+j*18-k//2+1,'#efe6cc')
    rec('delifront',22,31,106,54,'#efe6cc'); text('delifront','de retour dans',32,10,'#8a2f3a','fut',fit=76); text('delifront','5 minutes',42,10,'#8a2f3a','fut',fit=76)
    fill('board','#d8b45a',.08,6); rim('board','#5a2f2a',4); ell('board',8,14,84,98,'#8a2f3a'); ell('board',28,26,64,70,'#e0b08a'); rec('board',26,20,66,34,'#2a2026'); rec('board',20,33,72,37,'#2a2026'); lin('board',[(36,46),(42,46)],'#1e1a22',2); lin('board',[(50,46),(56,46)],'#1e1a22',2); lin('board',[(36,57),(46,62),(58,55)],'#5a1f26',2); pol('board',[(26,98),(34,72),(60,72),(70,98)],'#efe6cc'); rec('board',66,50,78,86,'#3f7a5a'); rec('board',69,40,75,50,'#3f7a5a'); rec('board',66,60,78,74,'#efe6cc')
    text('board','TONIC BLOUBOUL',10,30,'#5a1f26','fut',x=90,fit=158); text('board','guérit de tout,',46,17,'#2a2026','rock',x=92,fit=156); text('board','sauf de la soif',64,17,'#2a2026','rock',x=92,fit=156); text('board','(ne pas approcher d’une flamme)',87,10,'#5a1f26','fut',x=92,fit=156)
    # le kiosque et ses journaux
    fill('kiosk','#33513f')
    for j in range(3):
        for i in range(5): a,b=4+i*18,4+j*22; c=['#efe6cc','#d8a0a0','#a8c0d0','#e8d088','#efe6cc'][int(R()*5)]; rec('kiosk',a,b,a+14,b+18,c); rec('kiosk',a+1,b+2,a+13,b+4,'#2a2026'); rec('kiosk',a+3,b+7,a+11,b+12,['#6a5a5a','#8a3a34','#3a5a7a'][int(R()*3)]); lin('kiosk',[(a+2,b+15),(a+12,b+15)],'#8a8070')
    fill('kiosk2','#efe6cc',.05); text('kiosk2','LE CANARD MATINAL',4,12,'#1e1a22','bod'); fill('phone','#d8ccae',.05); text('phone','TÉLÉPHONE',2,10,'#8a2f3a','fut'); fill('news','#e0d8c0'); text('news','LE CANARD',1,8,'#1e1a22','din'); text('news','IL PLEUT',9,9,'#1e1a22','din'); rec('news',4,19,18,30,'#6a645c'); [lin('news',[(20,20+i*3),(28,20+i*3)],'#8a8070') for i in range(6)]
    # affiches
    fill('wanted','#cdb98c',.12); text('wanted','RECHERCHÉ',2,11,'#3a2a20','rock'); ell('wanted',14,15,34,38,'#a08a68'); rec('wanted',12,14,36,20,'#5a4a38'); rec('wanted',17,25,31,27,'#2a2020'); text('wanted','quelqu’un',41,10,'#3a2a20','rock'); text('wanted','de fiable',51,10,'#3a2a20','rock')
    fill('hush','#efe6cc',.05); rim('hush','#8a2f3a',2); text('hush','PRIÈRE DE CHUCHOTER',5,11,'#8a2f3a','fut'); text('hush','(surtout la trompette)',17,10,'#3a2a2a','fut')
    fill('menu','#20282a',.12); rim('menu','#8f5f3c',3); text('menu','CE SOIR',5,13,'#f4f0e4','type'); [text('menu',t,20+i*10,9,'#d8e0d8','type') for i,t in enumerate(('thé glacé ...... 2 $','thé glacé fort .. 3 $','thé double sens .. 5 $','eau ....... rupture'))]
    fill('vinegar','#a8804e',.2); text('vinegar','VINAIGRE',2,11,'#3a2418','imp'); text('vinegar','(si, si)',13,8,'#3a2418','imp')
    fill('rules','#efe6cc',.06); rim('rules','#5a3a2a',2); text('rules','RÈGLEMENT',5,11,'#5a1f26','rock'); [text('rules',t,19+i*11,8,'#2a2026','fut') for i,t in enumerate(('1. Payer.','2. Ne rien voir.','3. Rendre la clé.','4. L’eau chaude','est une rumeur.'))]
    fill('closed','#efe6cc',.05); rim('closed','#8a2f3a',1); text('closed','GUICHET FERMÉ',5,9,'#8a2f3a','fut'); fill('artists','#1e1a22'); text('artists','SORTIE DES ARTISTES',4,11,'#ffd07a','fut'); fill('nodoor','#efe6cc',.05); text('nodoor','ceci n’est pas une porte',4,10,'#2a2026','fut'); fill('family','#1e1a22'); text('family','modèle familial, 6 places',4,10,'#e8c878','fut')
    fill('trio','#3a1a2c'); rim('trio','#ffd07a',2); text('trio','LES TROIS SOURDS',5,16,'#ffd07a','pho'); text('trio','trio de jazz, entre autres',24,11,'#f0c0c8','fut')
    for n,bg in(('poster1','#7a2636'),('poster2','#2f4a5e'),('poster3','#c8a040')): fill(n,bg,.12); rim(n,'#efe6cc',2)
    ell('poster1',14,20,50,58,'#e0b08a'); pol('poster1',[(12,30),(18,16),(48,16),(54,32),(44,24),(20,24)],'#2a1a20'); rec('poster1',22,34,42,40,'#1e1a22'); lin('poster1',[(26,48),(38,48)],'#8a2030',3); text('poster1','LE BAISER',64,13,'#ffe0a0','din'); text('poster1','DU COMPTABLE',77,12,'#ffe0a0','din')
    [ell('poster2',a,b,a+k,b+k,'#efe6cc') for a,b,k in((10,16,12),(40,10,8),(26,30,6))]; pol('poster2',[(6,64),(30,42),(58,64)],'#1e2430'); rec('poster2',28,26,34,46,'#c8a040'); text('poster2','LE PHARE',66,13,'#efe6cc','din'); text('poster2','ÉTEINT',79,13,'#efe6cc','din')
    ell('poster3',16,12,48,44,'#1e1a22'); [lin('poster3',[(32,28),(32+26*math.cos(a),28+26*math.sin(a))],'#8a2f3a',2) for a in(.4,1.2,2,2.8)]; text('poster3','GRAND BAL',50,13,'#5a1f26','din'); text('poster3','DES FAUX TÉMOINS',63,11,'#2a2026','din'); text('poster3','je n’y étais pas',78,10,'#2a2026','din')
    # la porte ronde, les coffres, le coffre-fort
    fill('vault','#17151d'); ell('vault',1,1,94,94,'#6e7686'); ell('vault',7,7,88,88,'#9aa3b4'); ell('vault',14,14,81,81,'#7d8696'); [ell('vault',47.5+38*math.cos(i*pi/6)-3,47.5+38*math.sin(i*pi/6)-3,47.5+38*math.cos(i*pi/6)+3,47.5+38*math.sin(i*pi/6)+3,'#4a4e5c') for i in range(12)]; [lin('vault',[(48-24*math.cos(a),48-24*math.sin(a)),(48+24*math.cos(a),48+24*math.sin(a))],'#d8a540',4) for a in(0,pi/3,2*pi/3)]; ell('vault',34,34,61,61,'#d8a540'); ell('vault',40,40,55,55,'#8a6420')
    fill('boxes','#5a5e6a')
    for j in range(5):
        for i in range(10): a,b=2+i*12.6,2+j*12.4; o=R()>.93; rec('boxes',a,b,a+10.5,b+10.4,'#1e1c24' if o else mul('#a8905a',.85+.3*R())); (rec('boxes',a+1,b+5,a+9,b+9,'#5f8a60') if o else (rec('boxes',a+4,b+2,a+7,b+4,'#4a3a20'),ell('boxes',a+4,b+6,a+6.5,b+8.5,'#3a2c18')))
    fill('safe','#3f4652'); rim('safe','#23262e',3); ell('safe',14,14,34,34,'#9aa3b4'); ell('safe',20,20,28,28,'#23262e'); rec('safe',38,18,41,30,'#d8a540')
    fill('keys','#efe6cc',.03); [rec('keys',i*4,0,i*4,11,'#8a8070') for i in range(16)]; [rec('keys',i*4-1,0,i*4+1,7,'#17151d') for i in range(16) if i%7 not in(0,3)]
    fill('clock','#17151d'); ell('clock',1,1,62,62,'#efe6cc','#8a6420'); [lin('clock',[(32+24*math.cos(i*pi/6),32+24*math.sin(i*pi/6)),(32+28*math.cos(i*pi/6),32+28*math.sin(i*pi/6))],'#1e1a22',3 if i%3==0 else 1) for i in range(12)]; lin('clock',[(32,32),(32,10)],'#1e1a22',2); lin('clock',[(32,32),(44,24)],'#1e1a22',3); ell('clock',29,29,35,35,'#8a2f3a')
    for n,t in(('plate1','BA·113'),('plate2','PA·PA'),('plate3','19·33')): fill(n,'#e8c878',.05); rim(n,'#3a2a20',1); text(n,t,1,9,'#2a2026','din')
    fill('grille','#b8c2d0',.05); rec('grille',3,3,44,28,'#26262e'); [rec('grille',5+i*5,3,7+i*5,28,'#a8b2c0') for i in range(8)]; rec('grille',22,0,25,31,'#d8dce4')
    # portes et fenetres
    def leafdoor(n,c,glassy=None,knob='#d8a540'):
        fill(n,c,.14,4); rim(n,mul(c,.55),2); [rec(n,a,b,a+15,b+(28 if b<50 else 34),mul(c,.72)) or rec(n,a+2,b+2,a+13,b+(26 if b<50 else 32),mul(c,1.15)) for a in(6,27) for b in(8,52)]; ell(n,39,46,44,51,knob)
        if glassy: rec(n,7,8,40,42,glassy); rec(n,23,8,24,42,mul(c,.6)); rec(n,7,25,40,26,mul(c,.6))
    leafdoor('door','#6a4030');  fill('irondoor','#4a5262',.15,4); rim('irondoor','#2a2e3a',3); [ell('irondoor',a,b,a+3,b+3,'#7a8494') for a in(6,38) for b in(8,30,60,84)]; rec('irondoor',14,18,33,26,'#17151d'); rec('irondoor',36,46,42,54,'#a8b2c0')
    # (les fenetres du lointain : le tour seul)
    fill('winf','#8d8478',.1); rec('winf',4,5,43,70,'#4a3a34'); rec('winf',1,71,46,75,'#a8a090'); rec('winf',2,76,45,79,'#5a544e')
    # garage, blanchisserie, divers
    fill('tools','#8f7a58',.1); 
    for i,(a,k) in enumerate(((8,40),(22,34),(36,44),(52,30),(66,38),(82,46),(98,32),(112,40))): rec('tools',a,8,a+3,8+k,'#8a94a4' if i%2 else '#7d4a30'); ell('tools',a-4,4,a+7,15,'#a8b2c0') if i%3==0 else rec('tools',a-4,6,a+7,13,'#5a6272') if i%3==1 else pol('tools',[(a-3,6),(a+6,6),(a+4,26),(a-1,26)],'#a8b2c0')
    fill('porthole','#cfd6d4',.06); ell('porthole',4,4,43,43,'#8d95a0'); ell('porthole',9,9,38,38,'#3a5a74'); [ell('porthole',a,b,a+k,b+k,c) for a,b,k,c in((14,20,10,'#5f8a60'),(24,15,9,'#6f9a70'),(20,26,11,'#eef4f4'),(12,14,6,'#eef4f4'))]
    fill('calendar','#efe6cc',.05); rec('calendar',4,4,43,34,'#3a5a7a'); ell('calendar',14,10,34,30,'#e0b08a'); rec('calendar',4,32,43,41,'#8a2f3a'); [rec('calendar',5+i*6,43+j*6,8+i*6,46+j*6,'#5a5048') for i in range(6) for j in range(3)]; text('calendar','MAI',32,7,'#ffffff','fut')
    fill('milk','#dcdad4',.05); rim('milk','#2f4a78',2); text('milk','LAIT DUPIS',5,24,'#2f4a78','rock'); text('milk','frais du jour, ou de la veille',33,11,'#8a2f3a','fut')
    fill('cake','#efe6cc',.05); text('cake','DANGER',4,11,'#8a2f3a','imp'); text('cake','peinture',18,10,'#2a2026','fut'); text('cake','fraîche',29,10,'#2a2026','fut')
    fill('shelf','#4a3226'); [rec('shelf',0,14+j*16,127,16+j*16,'#8f5f3c') for j in range(4)]
    for j in range(4):
        for i in range(2,124,7): c=['#d8ccae','#5f8a80','#a86a4a','#8a94a4','#c8a040'][int(R()*5)]; k=5+int(R()*7); rec('shelf',i,14+j*16-k,i+4,13+j*16,c)
    fill('pump','#8f2c34'); rec('pump',3,3,20,14,'#efe6cc'); lin('pump',[(12,13),(16,6)],'#1e1a22',1); rec('pump',3,17,20,28,'#efe6cc'); text('pump','ESS.',18,7,'#8f2c34','din')
    fill('thanks','#efe6cc',.05); rim('thanks','#33604a',2); text('thanks','ICI TROU DE SOURIS',5,10,'#33604a','fut'); text('thanks','(grosse souris)',17,10,'#2a2026','fut')
    X,Y,w,hh=SIGNS['ghost']; bk=bricks('#94473a','#6e3338','#4a3538')   # reclame peinte, effacee, sur la brique
    for j in range(hh):
        for i in range(w): px[X+i,Y+j]=h(bk(i%64,j%64))
    base=im.crop((X,Y,X+w,Y+hh)); rec('ghost',0,0,159,95,'#cdbd9e'); text('ghost','CIGARES',6,34,'#5a2f2a','rock'); text('ghost','EXPLOSIFS',40,30,'#2f4a5e','rock'); text('ghost','le cadeau idéal',74,17,'#5a2f2a','fut'); pic=im.crop((X,Y,X+w,Y+hh)); bp,pp=base.load(),pic.load()
    for j in range(hh):
        for i in range(w): px[X+i,Y+j]=mixc(bp[i,j],pp[i,j],.62 if N(i,j,2)>.22 and (j%5!=4) else .15)
    fill('elixir','#efe6cc',.05); text('elixir','ÉLIXIR',3,9,'#8a2f3a','din'); ell('elixir',9,14,22,28,'#33604a'); text('elixir','35°',28,9,'#2a2026','din')
    fill('works','#e8b43a',.08); rim('works','#1e1a22',2); text('works','TRAVAUX',5,15,'#1e1a22','imp'); text('works','fin prévue : un jour',23,10,'#1e1a22','fut'); fill('slow','#e8b43a'); [rec('slow',i,j,i,j,'#1e1a22') for i in range(48) for j in range(48) if (i+j)%24<12]
    fill('laund2','#efe6cc',.05); text('laund2','les billets de 100',4,11,'#24493e','fut'); text('laund2','se lavent à froid',16,11,'#24493e','fut')
    fill('portrait','#3a3a34',.2,6); pol('portrait',[(8,80),(14,56),(50,56),(56,80)],'#1e1c24'); pol('portrait',[(27,56),(37,56),(32,72)],'#efe6cc'); ell('portrait',18,18,46,58,'#d8a888'); rec('portrait',16,12,48,20,'#26222a'); lin('portrait',[(22,46),(42,46)],'#4a3026',5); ell('portrait',22,28,30,36,None,'#d8a540'); [ell('portrait',a,31,a+2,33,'#1e1a22') for a in(25,38)]; rim('portrait','#d8a540',3)
    fill('cross','#1e1a22'); text('cross','VERS LE CIEL >',7,8,'#d8ccae','fut'); fill('exit','#26402f'); text('exit','SORTIE',2,10,'#a8f0b0','fut'); fill('numbers','#3a2a26'); [text('numbers',t,3,12,'#e8c878','rock',x=4+i*15) for i,t in enumerate(('11','12','13','14'))]; fill('arrow','#efe6cc',.05); text('arrow','DISCRET >',6,9,'#8a2f3a','fut'); fill('vac','#241a26'); neon('vac','CHAMBRES (LIBRES)',3,12,'#ff5040','fut')
    fill('stockdoor','#6a5240',.15,4); [rec('stockdoor',i*16,0,i*16,95,'#3a2c24') for i in range(6)]; rec('stockdoor',0,14,95,20,'#3e414e'); rec('stockdoor',0,74,95,80,'#3e414e'); text('stockdoor','VINAIGRERIE',34,14,'#e8dcb8','rock'); text('stockdoor','du Dr Blouboul',50,11,'#e8dcb8','fut')
    # ---- l'audit de Noel : murs peints, craie, pancartes
    def painted(n,bg,lines,base_='brick'):
        """une reclame peinte sur la brique, a moitie effacee"""
        X,Y,w,hh=SIGNS[n]; bk=bricks('#94473a','#6e3338','#4a3538') if base_=='brick' else bricks('#5d5a68','#4a4656','#34323f'); raw=[[h(bk(i%64,j%64)) for i in range(w)] for j in range(hh)]; fill(n,bg,.1,6); lines()
        for j in range(hh):
            for i in range(w):
                if N(i,j,2)<.2 or j%5==4: px[X+i,Y+j]=mixc(raw[j][i],px[X+i,Y+j],.25)
                else: px[X+i,Y+j]=mixc(raw[j][i],px[X+i,Y+j],.78)
    def hat(n,x,y,k,c): ell(n,x-14*k,y-12*k,x+14*k,y+9*k,c); rec(n,x-14*k,y+2*k,x+14*k,y+7*k,'#2a2026'); ell(n,x-24*k,y+4*k,x+24*k,y+12*k,c)
    painted('mur1','#d8c89a',lambda:(hat('mur1',40,44,1.25,'#2a2430'),text('mur1','CHAPEAU ANTI-TOUT',6,17,'#5a1f26','rock'),text('mur1','la pluie,',34,16,'#2a2026','fut',x=84,fit=86),text('mur1','les balles',52,16,'#2a2026','fut',x=78,fit=94),text('mur1','(une fois)',72,15,'#5a1f26','fut',x=84,fit=86)))
    painted('mur2','#2f4a5e',lambda:(text('mur2','SAVON BLANCHOT',7,20,'#efe6cc','rock'),text('mur2','lave plus gris,',36,18,'#e8c878','fut'),text('mur2','c’est plus discret',56,17,'#e8c878','fut'),[ell('mur2',a,b,a+k,b+k,None,'#efe6cc') for a,b,k in((12,78,16),(34,86,10),(128,76,18),(150,60,10),(104,86,9))]),'dark')
    painted('mur3','#7a2636',lambda:(text('mur3','DORMEZ DEBOUT',8,19,'#ffe0a0','rock'),text('mur3','CAFÉ INSOMNIE',30,20,'#efe6cc','imp'),text('mur3','un litre, trois semaines',58,14,'#efe6cc','fut'),ell('mur3',60,74,108,92,'#efe6cc'),ell('mur3',66,76,102,87,'#2a1a14')))
    def graff(n,c,lines,base_=None):
        X,Y,w,hh=SIGNS[n]; bk=base_ or bricks('#5d5a68','#4a4656','#34323f')
        for j in range(hh):
            for i in range(w): px[X+i,Y+j]=h(bk(i%64,j%64))
        [d.text((X+x*ZOOM[n],Y+y*ZOOM[n]),t,font=F(round(z*ZOOM[n]),'chalk'),fill=h(c)) for t,x,y,z in lines]
    graff('graf1','#e8e8f0',(('LE CHAT',12,2,15),('SAIT TOUT',8,20,14))); graff('graf2','#ffd07a',(('ni vu',8,2,14),('ni connu, Marcel',5,20,10)),bricks('#94473a','#6e3338','#4a3538')); graff('graf3','#8fd0b0',(('L’IMPASSE',6,4,13),('est par là  >',6,24,12)))
    X,Y,w,hh=SIGNS['craie']; [px.__setitem__((X+i,Y+j),mul('#5a5c6e',.75+.3*N(i,j,3))) for i in range(w) for j in range(hh)]
    lin('craie',[(14,40),(12,26),(20,18),(20,10),(25,15),(31,15),(36,10),(36,19),(46,26),(52,36),(60,30),(64,33),(55,44),(40,46),(24,46),(14,40)],'#e8e8f0',2); d.text((X+40*1.2,Y+2),'n° 7',font=F(15,'chalk'),fill=h('#e8e8f0'))
    X,Y,w,hh=SIGNS['marelle']; [px.__setitem__((X+i,Y+j),mul('#5a5c6e',.75+.3*N(i,j,3))) for i in range(w) for j in range(hh)]
    for i,t in enumerate(('BAR','6','5','4','3','2','1')): rec('marelle',2,2+i*13,29,2+i*13,'#e8e8f0'); d.text((X+(4 if i==0 else 12),Y+3+i*13),t,font=F(10,'chalk'),fill=h('#e8e8f0'))
    rec('marelle',2,2,2,93,'#e8e8f0'); rec('marelle',29,2,29,93,'#e8e8f0'); rec('marelle',2,93,29,93,'#e8e8f0')
    fill('guichet','#23262e',.05); rim('guichet','#d8a540',1); text('guichet','GUICHET 2',3,10,'#ffd07a','cop'); text('guichet','voir guichet 3',13,8,'#e8dcb8','fut')
    fill('taux','#20282a',.1); rim('taux','#d8a540',2); text('taux','TAUX DU JOUR',5,10,'#ffd07a','cop'); [text('taux',t,21+i*13,8.5,'#f0ead8','fut') for i,t in enumerate(('nous prêtons : 40 %','vous prêtez : 0 %','la monnaie : non','le sourire : en sus'))]
    fill('coupure','#a8b890',.08); rim('coupure','#3a5a3a',3); rim('coupure','#3a5a3a',1,6); ell('coupure',52,10,92,54,'#dce4c0'); ell('coupure',62,18,82,40,'#6a7a58'); pol('coupure',[(56,52),(64,40),(80,40),(88,52)],'#3a5a3a'); text('coupure','1/2',10,20,'#2a4a2a','bod',x=12,fit=36); text('coupure','1/2',36,20,'#2a4a2a','bod',x=104,fit=36); text('coupure','cent',38,14,'#2a4a2a','bod',x=14,fit=36)
    fill('ascenseur','#5a4030',.1); rim('ascenseur','#d8a540',3)
    for i in range(9): lin('ascenseur',[(6+i*6.5,8),(6+i*6.5,84)],'#b88a3a',1); lin('ascenseur',[(6,8+i*9),(58,17+i*8.4)],'#8a6a30',1); lin('ascenseur',[(58,8+i*9),(6,17+i*8.4)],'#8a6a30',1)
    rec('ascenseur',7,34,57,62,'#efe6cc'); text('ascenseur','EN PANNE',37,11,'#8a2f3a','imp',fit=46); text('ascenseur','depuis 1912',50,9,'#2a2026','fut',fit=46)
    for n,c,L in(('brosses','#efe6cc',(('BROSSES MARCEL',5,9.5,'#8a2f3a','rock'),('la 2e à moitié prix,',19,8.5,'#2a2026','fut'),('sans les poils',31,8.5,'#2a2026','fut'))),('trompette','#efe6cc',(('NE PAS FRAPPER',5,10,'#8a2f3a','rock'),('le jour, je dors',20,8,'#2a2026','fut'),('la nuit, trompette',31,8,'#2a2026','fut'))),('dejeuner','#efe6cc',(('PETIT DÉJEUNER',4,8,'#8a2f3a','rock'),('de 7 h 00',16,9,'#2a2026','fut'),('à 7 h 04',26,9,'#2a2026','fut'))),
        ('chaussettes','#efe6cc',(('CHAUSSETTES',4,11,'#24493e','rock'),('célibataires',18,10,'#24493e','fut'),('cherchent âme sœur',31,8.5,'#8a2f3a','fut'))),('chats','#33604a',(('POISSON FRAIS',5,8,'#ffd07a','fut'),('les chats,',16,9,'#efe6cc','fut'),('service à 20 h',26,9,'#efe6cc','fut'))),('impasse','#2f4a78',(('IMPASSE',4,14,'#ffffff','imp'),('(sauf chats)',24,8,'#ffffff','fut'))),('colombier','#efe6cc',(('PIGEONS VOYAGEURS',3,9.5,'#8a2f3a','rock'),('3e classe, sans bagage',15,8.5,'#2a2026','fut'))),('potager','#efe6cc',(('TOMATES',3,11,'#8a2f3a','rock'),('je les compte',20,8,'#33604a','fut')))): fill(n,c,.06); rim(n,mul(c,.5),1); [text(n,*q[:4],q[4]) for q in L]
    fill('cycles','#24493e',.06); rim('cycles','#efe6cc',1); text('cycles','MODE D’EMPLOI',5,8,'#ffd07a','rock'); [text('cycles',t,18+i*12,8.5,'#efe6cc','fut') for i,t in enumerate(('1. laver','2. rincer','3. repasser','4. dépenser'))]
    fill('plaques','#6a5a44',.12); rim('plaques','#3a2c20',2)
    for i,(t,c) in enumerate((('PA·PA','#e8c878'),('19·33','#a8c0d0'),('OU·PS','#e8c878'),('MI·MI','#cfd6d4'),('VRAIE','#a8c0d0'),('FAUSSE','#e8c878'))): a,b=6+i%3*34,6+i//3*18; rec('plaques',a,b,a+31,b+14,c); d.text((SIGNS['plaques'][0]+(a+2)*1.8,SIGNS['plaques'][1]+(b+1)*1.8),t,font=F(19,'din'),fill=h('#2a2026'))
    rec('plaques',6,43,105,59,'#efe6cc'); text('plaques','assorties à votre alibi',46,9,'#8a2f3a','fut',fit=96)
    fill('devis','#efe6cc',.06); rim('devis','#2f4a78',2); text('devis','DEVIS',4,13,'#2f4a78','rock'); [text('devis',t,22+i*13,9,'#2a2026','fut') for i,t in enumerate(('petit bruit : 5 $','gros bruit : 50 $','boum : aïe'))]
    fill('sous','#8f2c34',.08); rim('sous','#ffd07a',2); text('sous','PRESQUE !',4,9,'#ffd07a','imp'); [rec('sous',4+i*11,20,13+i*11,34,'#efe6cc') for i in range(3)]; [ell('sous',5.5+i*11,23,11.5+i*11,31,c) for i,c in enumerate(('#8a2f3a','#8a2f3a','#e8b43a'))]; text('sous','1 sou',40,9,'#efe6cc','fut')
    fill('cible','#2a1e1a'); [ell('cible',a,a,47-a,47-a,c) for a,c in((1,'#17151d'),(5,'#efe6cc'),(9,'#33604a'),(13,'#efe6cc'),(17,'#8f2c34'),(21,'#e8c878'))]
    fill('verso','#4f3a2c',.2,5); [rec('verso',0,i*14,175,i*14,'#33241c') for i in range(6)]; text('verso','LE DOS EST À LOUER',10,18,'#e8dcb8','rock'); text('verso','(vue sur cheminées)',36,12,'#e8dcb8','fut'); text('verso','s’adresser au pigeon',54,12,'#e8c878','fut')
    fill('zep','#b8b0a0',.05); text('zep','TONIC BLOUBOUL',3,23,'#8a2f3a','imp'); text('zep','et hop, au lit',29,14,'#2a2026','rock')
    fill('complot','#8f7a58',.2,2); rim('complot','#5a3a26',3); [rec('complot',a,b,a+w_,b+h_,c) for a,b,w_,h_,c in((8,8,18,14,'#efe6cc'),(50,8,20,16,'#e8d088'),(10,40,16,14,'#d8a0a0'),(52,42,18,14,'#efe6cc'),(30,24,20,16,'#a8c0d0'))]; [lin('complot',[(40,32),p],'#c8283a',1) for p in((17,15),(60,16),(18,47),(61,49))]; d.text((SIGNS['complot'][0]+35*1.4,SIGNS['complot'][1]+23*1.4),'?',font=F(20,'rock'),fill=h('#8a2f3a'))
    fill('bal','#2a1a3a',.1); rim('bal','#ffd07a',2); ell('bal',20,10,44,34,'#ffd07a'); ell('bal',28,8,50,30,'#2a1a3a'); text('bal','BAL DES CHATS',40,9.5,'#ffd07a','din'); text('bal','sur les toits',53,9,'#efe6cc','fut'); text('bal','griffes interdites',66,8,'#efe6cc','fut')
    fill('perdu','#efe6cc',.08); text('perdu','PERDU',2,12,'#8a2f3a','rock'); ell('perdu',14,17,34,37,'#17151d'); text('perdu','mon ombre.',40,8,'#2a2026','fut'); text('perdu','Longue, noire.',50,7.5,'#2a2026','fut')
    fill('plan','#2f4a78',.06); rim('plan','#a8c0d0',1); [lin('plan',P,'#cfe0f0',1) for P in([(8,10),(50,10),(50,34),(8,34),(8,10)],[(28,10),(28,24)],[(50,20),(70,20),(70,46),(30,46),(30,34)])]; lin('plan',[(4,50),(20,28),(40,28),(62,38)],'#ff8a6a',2)
    fill('avis','#efe6cc',.06); rim('avis','#8a2f3a',2); text('avis','AVIS',4,12,'#8a2f3a','rock'); [text('avis',t,20+i*11,7.5,'#2a2026','fut') for i,t in enumerate(('Le hold-up de','mardi est remis','à jeudi, faute','de monnaie.'))]
    print('textes en defaut :',len(faults)); [print('   ',*q) for q in faults]; assert not faults
    im=im.convert('RGBA'); rooms.draw(im,noise,F); im.save(os.path.join(HERE,'atlas.png')); print('ATLAS',os.path.getsize(os.path.join(HERE,'atlas.png'))//1024,'Ko')
