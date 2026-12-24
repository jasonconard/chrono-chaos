"""La planche de la Villa Sepulcre, peinte ici. python3 atlas.py ecrit atlas.png (1024 x 1280) :
en haut 128 matieres de 64 x 64 (2 m x 2 m, 32 texels par metre) ; en dessous, portraits, epitaphes, ecriteaux, cadrans et vitraux, ranges tout seuls.
manor.py lit CELLS, SIGNS et EYES (les yeux des portraits, que le jeu fait bouger) ; HIGH sert a town/part.py et castle/skin.py."""
import math,os,random
HERE=os.path.dirname(os.path.abspath(__file__)); HIGH=1280
CELLS='''brick brickd lime limed slate slateg copper concr panelo panelt iron rustiron gravel grass mud cobble
hedge ivy bark leaf leaf2 moss tomb marble glassg glassw litw terra soil stonef dungeon labw
parquet plankd checker checkr tileav tilew carpeto carpetr carpetg carpetb runner labf grate rug1 rug2 rug3
damask batsb roses leafy stripes kids circles panel panel2 plaster books greenp lilac tartan stars mustard
coffer ceil beam wood woodd woodl brass silver chrome black white bone wax paper felt velr
velg velb velp leather cloth dust lace orange teal mustardp avocado pink cream red blue green
liquid glow ember coal screen dial wicker quilt quilt2 cork skin fur hair rope cable web
copperp bottle wine glass jar gold lamp lampo lampr plaid formica tin feather pumpkin mirror keys'''.split()
def cell(n): i=CELLS.index(n); return (i%16*64,i//16*64)
# nom : (largeur, hauteur) en points
WANT=dict(p_founder=(112,144),p_count=(80,104),p_aunt=(80,104),p_twins=(104,80),p_uncle=(80,104),p_baby=(80,104),p_diver=(80,104),p_doctor=(80,104),p_bride=(80,104),p_cat=(80,104),p_general=(80,104),p_butler=(80,104),p_sheep=(104,80),
    face1=(64,64),face2=(64,64),face3=(64,64),bigface=(128,128),rosace=(112,112),
    epi0=(112,84),epi1=(112,84),epi2=(112,84),epi3=(112,84),epi4=(112,84),sarco=(128,48),crypt=(250,32),
    gate=(176,40),neon=(190,44),ring=(112,44),pulley=(112,72),gun=(156,48),height=(136,44),menu=(112,120),fridge=(56,72),tank=(96,44),alive=(136,44),blue=(136,96),starmap=(136,96),moon=(96,96),
    kid1=(56,48),kid2=(56,48),kid3=(56,48),medor=(80,24),dog=(112,44),wine=(48,32),tv=(64,48),music=(56,40),tro1=(112,30),tro2=(112,30),tro3=(112,30),tro4=(112,30),yeti=(140,44),hush=(112,44),redbook=(136,30),draught=(112,44),bath=(112,44),sheets=(136,44),late=(112,44),
    calendar=(64,72),safe=(112,44),notice=(128,72),film1=(80,112),film2=(80,112),plate=(64,18),grille=(96,32),rugbig=(160,112),rughall=(96,160),stain1=(56,112),stain2=(56,112),win1=(48,88),win2=(48,88),win3=(48,88),win4=(48,88),
    dials=(96,32),scope=(64,48),reels=(96,64),buttons=(96,48),hamster=(128,44),surgery=(128,44),jam=(64,20),diploma=(64,48),cellar=(128,44),garden=(156,44),map=(128,88),book=(64,44),radio=(64,32),eye=(32,32),beastface=(64,64),sales=(112,60),
    demitour=(136,44),courir=(128,44),rats=(128,44),canard=(120,44),balance=(104,40),heritage=(136,44),echo=(96,44),wagon=(120,40))
SIGNS={}; EYES={}
def _pack():
    x,y,row=0,516,0
    for n,(w,h) in sorted(WANT.items(),key=lambda e:(-e[1][1],-e[1][0],e[0])):
        if x+w>1024: x,y,row=0,y+row+2,0
        SIGNS[n]=(x,y,w,h); x+=w+2; row=max(row,h)
    assert y+row<=HIGH,y+row
_pack()
# les yeux de chaque portrait : centre et rayon du blanc, en points
_E=lambda *q:[tuple(p) for p in q]
EYES.update(p_founder=_E((46,56,4.6),(66,56,4.6)),p_count=_E((33,44,3.6),(47,44,3.6)),p_aunt=_E((33,48,3.8),(47,48,3.8)),p_twins=_E((29,36,3.2),(39,36,3.2),(65,36,3.2),(75,36,3.2)),p_uncle=_E((32,50,3.6),(47,50,3.6)),p_baby=_E((32,56,4.6),(48,56,4.6)),p_diver=_E((40,46,6.4)),p_doctor=_E((33,46,4.4),(47,46,4.4)),p_bride=_E((33,48,3.6),(47,48,3.6)),p_cat=_E((31,52,5),(49,52,5)),p_general=_E((33,46,3.4),(47,46,3.4)),p_butler=_E((33,44,3.4),(47,44,3.4)),p_sheep=_E((43,36,3.6),(61,36,3.6)))
if __name__=='__main__':
    from PIL import Image,ImageDraw,ImageFont
    random.seed(61); im=Image.new('RGB',(1024,HIGH),'#1c1820'); px=im.load(); R=random.random; pi=math.pi; sin,cos,hypot=math.sin,math.cos,math.hypot
    def h(c): return tuple(int(c[i:i+2],16) for i in(1,3,5)) if isinstance(c,str) else c
    def mul(c,k): return tuple(max(0,min(255,int(v*k))) for v in h(c))
    def mix(a,b,k): k=max(0,min(1,k)); return tuple(int(p+(q-p)*k) for p,q in zip(h(a),h(b)))
    noise=[[R() for _ in range(128)] for _ in range(256)]; N=lambda x,y,s=1:noise[int(y//s)%256][int(x//s)%128]
    def soft(x,y,s,w=64):
        """bruit doux, qui se referme sur lui-meme au bout de w points"""
        a,b=x/s,y/s; i,j=int(a//1),int(b//1); u,v=a-i,b-j; u=u*u*(3-2*u); v=v*v*(3-2*v); m=max(1,round(w/s)); g=lambda i,j:noise[(j%m)*3+int(s)][(i%m)*5+int(s)]
        return (g(i,j)*(1-u)+g(i+1,j)*u)*(1-v)+(g(i,j+1)*(1-u)+g(i+1,j+1)*u)*v
    def paint(n,f):
        X,Y=cell(n)
        for y in range(64):
            for x in range(64): px[X+x,Y+y]=h(f(x,y))
    plain=lambda c,amp=.12,s=2:lambda x,y:mul(c,1-amp/2+amp*N(x,y,s))
    many=lambda f,**k:[paint(n,f(c)) for n,c in k.items()]
    old=lambda c,x,y,k=.18:mul(c,(1-k/2+k*soft(x,y,13)+.07*N(x,y)))   # une matiere qui a vecu
    # ---- dehors
    def bricks(c,joint,w=16,t=8,worn=0):
        def f(x,y):
            r=y//t; u=(x+(r%2)*w//2)%64; v=N(u//w,r,1); q=y%t==0 or u%w==0
            k=mul(joint,.9+.2*N(x,y)) if q else mul(c,(.74+.42*v+.10*N(x,y,2))*(1.12 if y%t==1 else 1))
            return mix(k,'#2c2a30',(soft(x,y,16)-.55)*worn) if worn else k
        return f
    paint('brick',bricks('#6b4a58','#3a2e3a',worn=.9)); paint('brickd',bricks('#5c4354','#2c2430',worn=2.2))
    def ashlar(c,joint,w=32,t=16,dirt=0):
        def f(x,y):
            r=y//t; u=(x+(r%2)*w//2)%64; q=y%t==0 or u%w==0; v=N(u//w+7,r+3)
            k=mul(joint,1) if q else mul(c,(.84+.2*v+.07*N(x,y,2))*(1.1 if y%t==1 or u%w==1 else 1)); return mix(k,'#39403a',(soft(x,y,12)-.45)*dirt)
        return f
    paint('lime',ashlar('#a89f94','#6f6870')); paint('limed',ashlar('#8f8a86','#575460',dirt=1.6)); paint('tomb',lambda x,y:mix(old('#8d8c92',x,y,.3),'#56664a',(soft(x,y,11)-.5)*1.7)); paint('marble',lambda x,y:mix(mul('#cfc8c4',.94+.06*N(x,y,3)),'#8c8290',.7 if abs(((x+9*sin(y/9.)+y*.6)%32)-16)<.8 else (soft(x,y,14)-.4)*.5))
    def slates(c):
        def f(x,y):
            r=y//8; u=(x+(r%2)*5)%10; return mul(c,.55 if u<1 or y%8==7 else (.78+.4*N((x+(r%2)*5)//10,r+20))*(1.15 if y%8==0 else 1))
        return f
    paint('slate',slates('#4a4860')); paint('slateg',slates('#46565a')); paint('copper',lambda x,y:mul(mix('#5f9a86','#3f6a66',soft(x,y,9)),.62 if x%16==0 else .92+.12*N(x,y,2)))
    paint('concr',lambda x,y:mul('#a7a29c',(.88+.16*soft(x,y,12)+.07*N(x,y))*(.8 if y%32==0 else 1))); board=lambda c:lambda x,y:mul(c,.62 if x%16==0 else (.88+.16*N(x//16,3)+.06*N(x,y,2))*(1.12 if x%16==1 else 1))
    paint('panelo',board('#b8623a')); paint('panelt',board('#3f7f80')); paint('iron',lambda x,y:mul('#3a3a46',.84+.24*N(x,y,3))); paint('rustiron',lambda x,y:mix(mul('#3f3a40',.9+.2*N(x,y,2)),'#8a4a30',soft(x,y,6)*1.5-.55))
    paint('gravel',lambda x,y:mul(('#7d7780','#8f8880','#6a6570','#a09a92')[int(N(x,y,2)*3.99)],.82+.28*N(x+9,y))); paint('grass',lambda x,y:mix(mul('#4d5a40' if N(x,y//3)>.35 else '#3c4a38',.78+.5*N(x,y//2)),'#776c48',(soft(x,y,12)-.5)*1.5)); paint('mud',lambda x,y:mix(mul('#4a3f3c',.82+.3*N(x,y,2)),'#2f2a30',soft(x,y,9)*1.2-.4))
    def cob(x,y):
        q=min((hypot(min(abs(x-a),64-abs(x-a)),min(abs(y-b),64-abs(y-b))),i) for i,(a,b) in enumerate(((i*8+(j%2)*4+N(i,j)*2,j*8+4) for j in range(8) for i in range(8))))
        return mul('#6e6a74',.45 if q[0]>4.4 else .72+.5*noise[q[1]][9]+.1*N(x,y))
    paint('cobble',cob)
    paint('hedge',lambda x,y:mul(('#33452f','#41573a','#26352a','#55663f')[int(N(x,y,2)*3.99)],.8+.4*N(x,y))); paint('ivy',lambda x,y:mul(('#3c5a3a','#2c4532','#547048')[int(N(x,y,3)*2.99)],.75+.5*N(x,y))); paint('bark',lambda x,y:mul('#4a4048',.58 if (x+int(2.4*sin(y/6.)))%9<1 else .8+.35*soft(x,y,6))); paint('leaf',lambda x,y:mix(mul('#4f8a4a',.8+.3*soft(x,y,6)),'#a8c870',.7 if x%16==8 else 0)); paint('leaf2',lambda x,y:mix(mul('#8a4f8a',.8+.3*soft(x,y,6)),'#e8a0c0',.7 if x%16==8 else 0)); paint('moss',lambda x,y:mul('#5f7048',.7+.5*N(x,y,2)))
    paint('glassg',lambda x,y:mul('#3f6a5c',.9+.2*N(x,y)) if x%32<2 or y%32<2 else mix(mul('#7db49c',.86+.16*soft(x,y,16)+(.16 if (x%32+y%32) in range(26,34) else 0)),'#4f7050',max(0,(soft(x,y,8)-.62)*1.8,(y%32/32-.78)*1.7))); paint('glassw',lambda x,y:mul('#2a3448',1.5 if (x+y)%48<4 else .85+.2*N(x,y,8))); paint('litw',lambda x,y:mul('#e8b060',.8+.16*sin(x*pi/5)+.06*N(x,y)))
    paint('terra',plain('#a8603c',.2,3)); paint('soil',plain('#4a382e',.5,2)); paint('stonef',ashlar('#6f6a74','#3a3640',32,32,1.2)); paint('dungeon',ashlar('#635c68','#332e3a',24 if 0 else 32,16,2.0))
    tiles=lambda c,j,s=16,amp=.1,alt=None:lambda x,y:mul(j,1) if x%s==0 or y%s==0 else mul(alt if alt and (x//s+y//s)%2 else c,(1-amp+2*amp*N(x//s,y//s+5)+.04*N(x,y))*(1.1 if x%s==1 or y%s==1 else 1))
    paint('labw',lambda x,y:mix(tiles('#cfd4c4','#7f8a84')(x,y),'#7a8a5a',(soft(x,y,14)-.62)*1.8)); paint('tileav',tiles('#8a9a4a','#d8d4b8',16,.09)); paint('tilew',tiles('#dcd8cc','#8f8f94',16,.05)); paint('labf',tiles('#8f9a94','#5a6466',32,.06,'#7a8682')); paint('checker',tiles('#cbc2b8','#5a5058',32,.05,'#3a3240')); paint('checkr',tiles('#d8c8a0','#7a6a5a',32,.05,'#a0483c'))
    # ---- les sols
    def herring(x,y):
        a,b=(x+y)%64,(x-y)%64; s=((x//16)%2); v=((y+(x%16 if not s else 16-x%16))%64)//8; e=((y+(x%16 if not s else 16-x%16))%8)==0 or x%16==0; return mul('#7a4e34',.55 if e else .8+.38*N(v+x//16*9,3)+.08*N(x,y//2))
    paint('parquet',herring); boards=lambda c,w=8,seam=.5,amp=.24:lambda x,y:mul(c,seam if y%w==0 or (x+(y//w)*23)%64==0 else 1-amp/2+amp*N(x//6,y)*.7+amp*.5*N(y//w,3))
    paint('plankd',boards('#6a4a3a',10,.42,.34))
    def circ(x,y,s,a,b,c,d):
        u,v=(x%s)-s/2+.5,(y%s)-s/2+.5; r=hypot(u,v)/(s/2); return a if r<.28 else b if r<.55 else c if r<.86 else d
    paint('carpeto',lambda x,y:mul(circ(x,y,32,'#e0a040','#b8502c','#6a3034','#8a3c2c'),.88+.16*N(x,y))); paint('circles',lambda x,y:mul(circ(x+(y//32)*16,y,32,'#c86a34','#d8a458','#8a4a38','#b88a5a'),.92+.1*N(x,y)))
    paint('carpetr',lambda x,y:mul('#c8963c' if (abs((x%32)-16)+abs((y%32)-16)) in(6,7) else '#7a2434',.84+.22*N(x,y))); paint('carpetg',lambda x,y:mul('#4a6a50' if (x//8+y//8)%2 else '#3f5c48',.86+.2*N(x,y))); paint('carpetb',lambda x,y:mul('#4a5c88',.82+.26*N(x,y)))
    paint('runner',lambda x,y:mul('#a8783c' if abs(x%32-16)+abs(y%32-16) in(8,9) else '#8a3a48' if abs(x%32-16)+abs(y%32-16)<3 else '#5c2236',.85+.2*N(x,y))); paint('grate',lambda x,y:'#16141a' if x%8>1 and y%8>1 else mul('#5a5c62',.9+.2*N(x,y)))
    paint('rug1',lambda x,y:mul(('#7a2c3c','#c89a50','#2c3c5a')[(max(abs(x-31.5),abs(y-31.5))//5).__int__()%3],.85+.2*N(x,y))); paint('rug2',lambda x,y:mul(circ(x,y,64,'#e8d8b0','#d07a3c','#4a8080','#e0b860'),.86+.2*N(x,y))); paint('rug3',lambda x,y:mul('#d8d0c4',.74+.4*N(x,y//2)))
    # ---- les papiers peints
    def damask(x,y):
        u,v=(x%32)-16,((y+(x//32)*16)%32)-16; q=abs(u)*1.1+abs(v)*.8; m=q<11 and not(4.5<q<6.5) and abs(u)>0 or hypot(u,v-10)<2.4; return mul('#8a3040' if m else '#5f1f30',.92+.1*N(x,y,2))
    paint('damask',damask)
    def bats(x,y):
        u,v=((x+(y//21)*16)%32)-16,(y%21)-10; w=abs(u); m=w<10 and -3+w*.35<v<2.5-abs((w%5)-2.5)*.9 or w<2 and -5<v<4; return mul('#8ea2c8' if m else '#3f5080',.93+.1*N(x,y,2))
    paint('batsb',bats)
    def roses(x,y):
        u,v=((x+(y//32)*16)%32)-16,(y%32)-16; r=hypot(u,v); return mul('#d85a64' if r<5 and (int(r*1.3+math.atan2(v,u))%2) else '#a83848' if r<6 else '#5a7048' if 6<=r<10 and abs(u)>4 and abs(u-v)<4 else '#7a2a40' if x%16==0 else '#8f3a4c',.92+.1*N(x,y,2))
    paint('roses',roses)
    def leafy(x,y):
        u,v=((x+(y//16)*8)%16)-8,(y%16)-8; d=abs(u*.8+v*.2)+abs(v)*.35; return mul('#8fae78' if d<3 and u else '#5f8458' if d<4.2 else '#3f6048',.93+.1*N(x,y,2))
    paint('leafy',leafy); paint('stripes',lambda x,y:mul('#c89a48' if x%16<2 else '#6a4a6c' if x%16<9 else '#583c5c',.93+.1*N(x,y,2)))
    def kids(x,y):   # de petits fantomes qui sourient
        u,v=((x+(y//32)*16)%32)-16,(y%32)-14; g=hypot(u,v+2)<6.5 or abs(u)<6.5 and -2<=v<7-(abs(u)%4>1); e=abs(abs(u)-2.5)<1 and abs(v+2)<1.2; return mul('#4a5a78' if g and e else '#e8e4e0' if g else '#e0b850' if (u,v) in((13,12),(12,12),(13,11),(-13,-9),(-12,-9)) else '#7f9ab0',.94+.08*N(x,y,2))
    paint('kids',kids)
    wains=lambda c:lambda x,y:mul(c,(.55 if x%32 in(3,28) and 6<y<56 or y in(6,56) and 3<=x%32<=28 else 1.22 if x%32 in(4,) and 6<y<56 or y==7 and 3<x%32<28 else .5 if x%32==0 else 1)*(.86+.2*N(x//3,y//9)+.08*N(x,y)))
    paint('panel',wains('#5a3a2c')); paint('panel2',wains('#4a4050')); paint('plaster',lambda x,y:mix(old('#b8ac90',x,y),'#7f7a5c',(soft(x,y,15)-.62)*1.8)); paint('greenp',lambda x,y:mul('#2f4a40' if x%16<8 else '#36554a',.94+.1*N(x,y,2))); paint('lilac',lambda x,y:mul('#a890b8' if ((x%16)-8)**2+((y+(x//16)%2*8)%16-8)**2<7 else '#6f5a80',.93+.1*N(x,y,2)))
    paint('tartan',lambda x,y:mul(mix(mix('#7a2c2c','#2f4a3a',.55 if x%32<12 else 0),'#2f3a4a',.5 if y%32<12 else 0) if x%32!=22 and y%32!=22 else '#d8b048',.9+.12*((x+y)%2))); paint('stars',lambda x,y:'#e8dca0' if N(x,y)>.988 else '#8fa0d0' if N(x+31,y+7)>.985 else mul('#232c50',.9+.2*soft(x,y,12))); paint('mustard',lambda x,y:mul('#b8923c' if abs((x%16)-8)+abs((y%16)-8) in(7,8) else '#8a6c34',.93+.1*N(x,y,2)))
    def books(x,y):
        r=y//16; v=y%16; i=int(x+3*noise[r][60])//4; c=('#7a2f36','#2f4a6a','#4a6a3a','#8a6a2f','#5a3a5a','#a89a7a','#2c2a34','#8a4a2c')[int(noise[r+40][i%16]*7.99)]; top=3+int(noise[r+70][i%16]*3.4)
        if v>=14: return mul('#4a3024',1.3 if v==14 else .7)
        return mul('#1c1418',1) if v<top else mul('#d8b048',.9) if v in(top+3,11) and noise[r+9][i%16]>.45 else mul(c,.66 if x%4==0 else .95+.14*N(x,y))
    paint('books',books)
    # ---- plafonds et bois
    paint('coffer',lambda x,y:mul('#4f3528',.5 if x%32 in(0,6) or y%32 in(0,6) else 1.15 if x%32<6 or y%32<6 else .72+.16*N(x//2,y//8))); paint('ceil',lambda x,y:mix(old('#8f8688',x,y,.14),'#5f584c',(soft(x,y,16)-.62)*1.9)); paint('beam',boards('#4a352c',16,.4,.3)); paint('wood',boards('#8a5c3c')); paint('woodd',boards('#4f3228',8,.6,.2)); paint('woodl',boards('#b08a5c',8,.7,.18))
    metal=lambda c:lambda x,y:mul(c,.78+.42*abs(sin(x*pi/9+y*.02))+.06*N(x,y)); many(metal,brass='#b8893c',silver='#9aa0ac',chrome='#b4bcc8',copperp='#b06a44',gold='#d8a844')
    many(lambda c:plain(c,.14,2),black='#1e1c24',white='#d8d4cc',wax='#e8dcb4',orange='#d0682c',teal='#3f8a88',mustardp='#c89a38',avocado='#7f8c42',pink='#d08a94',cream='#ddd0ac',red='#a83232',blue='#3f5a8a',green='#4a7a50',felt='#2f6a4a',glow='#ffe8b0',tin='#8a8c92')
    paint('bone',lambda x,y:mul('#d8cba8',(.82+.22*soft(x,y,7)+.08*N(x,y)))); paint('paper',lambda x,y:mul('#d8ccaa',.7 if y%5==3 and 4<x%32<28 and N(x,y)>.25 else .95))
    vel=lambda c:lambda x,y:mul(c,.72+.36*abs(sin(x*pi/11+.6*sin(y/9.)))+.08*N(x,y)); many(vel,velr='#8a2438',velg='#2f6048',velb='#38508a',velp='#63386f'); paint('leather',lambda x,y:mul('#6a3a28',.5 if (x%16 in(0,) and y%16 in(0,1)) else .72+.34*min(1,(hypot((x%16)-8,(y%16)-8)/9))**-1*.6 if 0 else (.95-.25*min(1,hypot((x%16)-8,(y%16)-8)/11)+.08*N(x,y))))
    paint('cloth',lambda x,y:mul('#d4cbb8',.86+.1*((x+y)%2)+.08*soft(x,y,9))); paint('dust',lambda x,y:mix(mul('#b8b0a4',.84+.1*((x+y)%2)),'#8a8078',soft(x,y,10)*1.2-.4)); paint('lace',lambda x,y:mul('#d8d0c0',.62 if hypot((x%8)-4,(y%8)-4)<2 else .96))
    # ---- choses
    paint('liquid',lambda x,y:mix('#4fae3c','#c8ff8a',soft(x,y,8)*1.4-.3)); paint('ember',lambda x,y:'#ffc04a' if N(x,y,3)>.70 else mul('#d8481e',.6+.6*N(x,y,2))); paint('coal',plain('#26222a',.6,3)); paint('screen',lambda x,y:mul('#6ae0b0',.5 if y%3==0 else .7+.4*soft(x,y,8))); paint('dial',lambda x,y:mul('#e0d8b8',.6 if x%8==0 and y%16<8 else .95)); paint('wicker',lambda x,y:mul('#a8804c',.6 if (x//4+y//4)%2 and (x%4==0 or y%4==0) else .82+.24*((x//4+y//4)%2)))
    paint('quilt',lambda x,y:mul(('#4a5c8a','#8ea2c8','#d8d0c0','#3a4468')[(x//16*3+y//16*5)%4],.62 if x%16==0 or y%16==0 else .9+.12*N(x,y,2))); paint('quilt2',lambda x,y:mul('#e8d8b0' if ((x%16)-8)**2+((y%16)-8)**2<12 else ('#5f8458','#7aa068')[(x//16+y//16)%2],.9+.12*N(x,y,2))); paint('cork',plain('#a8764a',.4,2)); paint('skin',plain('#a8b088',.16,3)); paint('fur',lambda x,y:mul('#8f7a6a',.62+.6*N(x,y//4))); paint('hair',lambda x,y:mul('#2c242c',.6+.8*N(x,y//5)))
    paint('rope',lambda x,y:mul('#a08a60',.65 if (x+y)%5==0 else .95)); paint('cable',plain('#2f2a34',.3,2)); paint('web',lambda x,y:mul('#a8a8b0',.8+.3*N(x,y)))
    for n,c in(('bottle','#3f6a44'),('wine','#5a2434'),('glass','#8fb0b8'),('jar','#a8b87a')): paint(n,lambda x,y,c=c:mul(c,1.6 if x%16 in(3,4) else .86+.16*N(x,y,4)))
    many(lambda c:plain(c,.07,3),lamp='#fff0c4',lampo='#ffb050',lampr='#ff7a5a'); paint('plaid',lambda x,y:mul(mix('#c8a060','#8a3c2c',(.5 if x%16<6 else 0)+(.4 if y%16<6 else 0)),.9+.1*((x+y)%2))); paint('formica',lambda x,y:mul('#d0d8c8' if N(x,y,2)<.9 else '#7aa8a0',.96)); paint('feather',lambda x,y:mul('#c8b8a0',.7+.4*N(x//2,y//5))); paint('pumpkin',lambda x,y:mul('#d07a30',.7+.4*abs(sin(x*pi/8)))); paint('mirror',lambda x,y:mul(mix('#8fa0ac','#c8d4d8',(x+y)/128),1.15 if (x-y)%40<4 else .95+.05*N(x,y,6))); paint('keys',lambda x,y:'#1e1c24' if x%8 in(5,6,7) and x%56<48 and y<38 else mul('#e8e0cc',.7 if x%8==2 else 1))
    # ================ les images
    d=ImageDraw.Draw(im); d.fontmode='1'; SUP='/System/Library/Fonts/Supplemental/'
    FT=dict(fut=('Futura.ttc',2),imp=('Impact.ttf',0),rock=('Rockwell.ttc',2),type=('AmericanTypewriter.ttc',1),chalk=('Chalkduster.ttf',0),din=('DIN Condensed Bold.ttf',0),goth=('Luminari.ttf',0),brush=('Brush Script.ttf',0),mark=('MarkerFelt.ttc',1))
    def F(s,n='fut'):
        f,i=FT[n]
        for base in(SUP,'/System/Library/Fonts/'):
            if os.path.exists(base+f): return ImageFont.truetype(base+f,s,index=i)
        raise SystemExit(f)
    def fill(n,c,amp=.1,s=3):
        x,y,w,hh=SIGNS[n]
        for j in range(hh):
            for i in range(w): px[x+i,y+j]=mul(c,1-amp/2+amp*N(i,j,s))
    def each(n,f):
        x,y,w,hh=SIGNS[n]
        for j in range(hh):
            for i in range(w): px[x+i,y+j]=h(f(i,j))
    at=lambda n,P:[(SIGNS[n][0]+a,SIGNS[n][1]+b) for a,b in P]
    def rec(n,a,b,c,e,col): d.rectangle(at(n,((a,b),(c,e))),fill=h(col))
    def ell(n,a,b,c,e,col=None,out=None,w=1): d.ellipse(at(n,((a,b),(c,e))),fill=col and h(col),outline=out and h(out),width=w)
    def pol(n,P,col): d.polygon(at(n,P),fill=h(col))
    def lin(n,P,col,w=1): d.line(at(n,P),fill=h(col),width=w)
    def rim(n,col,w=2,e=0): x,y,a,b=SIGNS[n]; d.rectangle((x+e,y+e,x+a-1-e,y+b-1-e),outline=h(col),width=w)
    faults=[]
    def text(n,t,y,size,col,font='fut',x=None,fit=None):
        """centre par defaut, reduit pour tenir. Un texte illisible, ou qui sort de son papier, arrete tout"""
        X,Y,w,H_=SIGNS[n]; fit=fit or w-8; f=F(size,font)
        while d.textlength(t,font=f)>fit and size>6: size-=1; f=F(size,font)
        a=X+(w-d.textlength(t,font=f))/2 if x is None else X+x; box=d.textbbox((round(a),Y+y),t,font=f)
        if size<11: faults.append((n,t,'trop petit',size))
        if box[0]<X+1 or box[2]>X+w-1 or box[1]<Y or box[3]>Y+H_-1: faults.append((n,t,'coupe',box[3]-Y-H_))
        d.text((round(a),Y+y),t,font=f,fill=h(col))
    def sheet(n,bg,ink,rows,edge=None,w=2,amp=.1): fill(n,bg,amp); edge and rim(n,edge,w,1); [text(n,t,y,s,c or ink,f) for t,y,s,f,c in rows]
    K,W,RD,GO,GR='#241e2a','#efe6cc','#a03030','#d8a844','#3f5a40'
    # ---- les portraits de famille : un fond de vieux vernis, un buste, un visage sans pupilles (le jeu les ajoute)
    def bust(n,bg,skin,coat,face,hair=None,chin=0,mid=None):
        w,hh=SIGNS[n][2:]; m=mid or w/2; x0,y0,x1,y1=face
        if mid is None or n not in done: each(n,lambda i,j:mul(bg,(.62+.75*max(0,1-hypot((i-w*.5)/w*1.5,(j-hh*.42)/hh*1.3)))*(.93+.12*N(i,j,2)))); done.add(n)
        pol(n,[(m-w*.44 if mid is None else m-22,hh),(m-(w*.36 if mid is None else 19),y1+14),(m-10,y1+2),(m+10,y1+2),(m+(w*.36 if mid is None else 19),y1+14),(m+w*.44 if mid is None else m+22,hh)],coat)
        rec(n,m-5,y1-6,m+5,y1+6,mul(skin,.78)); ell(n,x0,y0,x1,y1,skin); pol(n,[(x0+3,(y0+y1)/2),(x1-3,(y0+y1)/2),(m+4,y1+chin),(m-4,y1+chin)],skin); d.chord((*at(n,((x0,y0),))[0],*at(n,((x1,y1),))[0]),300,60,fill=mul(skin,.86))
    done=set()
    def eyes(n,lid=None,brow=None,bw=2,tilt=0):
        for k,(x,y,r) in enumerate(EYES[n]):
            ell(n,x-r-1,y-r*.8-1,x+r+1,y+r*.8+1,mul(lid or '#5a4048',.8)); ell(n,x-r,y-r*.8,x+r,y+r*.8,'#f0ead8')
            if brow: s=-1 if k%2==0 else 1; lin(n,[(x-r-2,y-r-3-tilt*(-s)),(x+r+2,y-r-3-tilt*s)],brow,bw)
    def nose(n,m,y,l,c): pol(n,[(m-1,y),(m+4,y+l),(m-2,y+l)],c)
    def edge(n): rim(n,'#1a141c',1)
    n='p_founder'; bust(n,'#5a4634','#c8b098','#2a2030',(38,34,74,82),chin=6); pol(n,[(36,44),(38,24),(56,18),(74,24),(76,44),(70,34),(56,30),(42,34)],'#d8d4d0'); eyes(n,brow='#d8d4d0',bw=3,tilt=3); nose(n,56,58,12,'#a08470'); pol(n,[(42,74),(56,71),(70,74),(76,68),(72,80),(56,77),(40,80),(36,68)],'#d8d4d0'); pol(n,[(46,82),(66,82),(60,104),(52,104)],'#d8d4d0'); pol(n,[(20,144),(44,96),(56,120),(40,144)],'#7a2434'); ell(n,72,112,82,122,GO); ell(n,75,115,79,119,RD); ell(n,18,104,40,126,'#8a6a4a'); [lin(n,[(24+i*4,112),(24+i*4,100)],'#c8b098',3) for i in range(4)]; edge(n)
    n='p_count'; bust(n,'#4a3a4e','#d8d4cc','#18141c',(25,22,55,64),chin=6); pol(n,[(24,40),(25,20),(40,14),(55,20),(56,40),(50,28),(40,38),(30,28)],'#18141c'); eyes(n,brow='#18141c',bw=2,tilt=3); nose(n,40,48,8,'#a8a098'); lin(n,[(33,60),(47,60)],'#7a2430',2); pol(n,[(36,61),(38,61),(37,65)],W); pol(n,[(43,61),(45,61),(44,65)],W); pol(n,[(8,104),(16,60),(34,84),(22,104)],'#8a2030'); pol(n,[(72,104),(64,60),(46,84),(58,104)],'#8a2030'); pol(n,[(34,74),(40,78),(34,82)],W); pol(n,[(46,74),(40,78),(46,82)],W); edge(n)
    n='p_aunt'; bust(n,'#3f5048','#e0b8a0','#5a3a66',(25,28,55,68)); ell(n,18,8,62,40,'#8a8890'); [ell(n,a,b,a+14,b+14,'#9a98a4') for a,b in((14,20),(52,20),(22,6),(44,6),(33,2),(12,34),(54,34))]; eyes(n,lid='#4a7a88',brow='#5a5058',tilt=-2); nose(n,40,52,8,'#b88a78'); ell(n,36,62,44,67,RD); [ell(n,22+i*5,78+abs(i-3.5)*-1.5+4,27+i*5,83+abs(i-3.5)*-1.5+4,W) for i in range(8)]; ell(n,56,76,74,92,'#c8863c'); pol(n,[(58,78),(56,70),(64,76)],'#c8863c'); pol(n,[(72,78),(74,70),(67,76)],'#c8863c'); ell(n,60,81,63,84,K); ell(n,67,81,70,84,K); edge(n)
    n='p_twins'; bust(n,'#5a4a3a','#e0c8b8','#4a6080',(22,18,46,54),mid=34); bust(n,'#5a4a3a','#e0c8b8','#4a6080',(58,18,82,54),mid=70)
    for m in(34,70): pol(n,[(m-14,50),(m-13,20),(m,12),(m+13,20),(m+14,50),(m+9,28),(m-9,28)],'#c89a48'); ell(n,m-5,8,m+5,16,RD); lin(n,[(m-4,47),(m+4,47)],'#8a3c44',1); pol(n,[(m-8,58),(m,62),(m+8,58),(m,68)],W)
    eyes(n); edge(n)
    n='p_uncle'; bust(n,'#54483a','#c88a6a','#5a5a3a',(22,30,58,72)); pol(n,[(14,34),(66,34),(60,28),(54,12),(28,12),(20,28)],'#7a6a48'); rec(n,22,26,58,30,'#3a3020'); eyes(n,brow='#8a4a2c',bw=3); ell(n,36,52,45,62,'#e05a48'); pol(n,[(20,64),(40,60),(60,64),(66,58),(60,72),(40,68),(20,72),(14,58)],'#a85a30'); lin(n,[(6,60),(16,100)],'#4a4a54',4); lin(n,[(10,56),(4,60)],'#4a4a54',4); edge(n)
    n='p_baby'; bust(n,'#5a4a5c','#e8c0b0','#e8e0d4',(20,30,60,78)); ell(n,16,22,64,60,'#e8e0d4'); ell(n,21,34,59,76,'#e8c0b0'); eyes(n,brow='#8a6a5a',bw=1,tilt=3); ell(n,36,62,44,72,'#5a88b0'); ell(n,38,64,42,70,'#c8dce8'); ell(n,33,24,47,30,RD); pol(n,[(20,44),(12,38),(20,36)],'#e8e0d4'); lin(n,[(33,60),(35,57)],'#c89080',1); rec(n,58,84,76,90,'#8a8c92'); ell(n,70,78,80,96,'#8a8c92'); edge(n)
    n='p_diver'; fill(n,'#2f5a60',.2); [ell(n,a,b,a+r,b+r,None,'#7ab0b0') for a,b,r in((8,12,5),(64,20,4),(68,8,6),(12,30,3))]; pol(n,[(8,104),(16,76),(64,76),(72,104)],'#8a7a50'); ell(n,14,14,66,78,'#b8893c'); ell(n,18,18,56,60,'#c89a48'); ell(n,24,28,56,64,'#6a4a28'); ell(n,27,31,53,61,'#c8e0d8'); ell(n,32,37,48,56,'#d8b8a0'); eyes(n); [ell(n,a,b,a+4,b+4,'#6a4a28') for a,b in((22,70),(54,70),(38,72),(30,74),(47,74))]; lin(n,[(36,56),(44,56)],'#8a5a4a',1); edge(n)
    n='p_doctor'; bust(n,'#40524a','#c8c8a0','#d8d8d0',(25,24,55,68),chin=3); pol(n,[(20,38),(14,16),(26,22),(30,8),(38,18),(48,6),(52,20),(66,14),(60,38),(54,30),(26,30)],'#e8e4dc'); [ell(n,x-8,38,x+8,54,'#3a3a44') for x in(32,48)]; eyes(n,lid='#7ac0a0'); lin(n,[(38,46),(42,46)],'#3a3a44',2); nose(n,40,50,7,'#a0a078'); d.arc((*at(n,((31,54),))[0],*at(n,((49,66),))[0]),10,170,fill=h(K),width=2); rec(n,60,72,68,96,'#7ae05a'); rec(n,62,66,66,72,'#c8d8d8'); edge(n)
    n='p_bride'; bust(n,'#4a4450','#c8d0c8','#e0dcd8',(26,28,54,68),chin=3); pol(n,[(40,10),(62,28),(72,104),(56,104),(56,40),(40,26),(24,40),(24,104),(8,104),(18,28)],'#b8b4bc'); pol(n,[(26,44),(27,28),(40,24),(53,28),(54,44),(46,32),(34,32)],K); eyes(n,lid='#5a4a68'); nose(n,40,52,7,'#98a098'); lin(n,[(35,63),(45,63)],'#5a3848',2); [ell(n,30+i*5,86,37+i*5,93,c) for i,c in enumerate(('#7a5a4a','#6a6a50','#7a4a5a','#5a5a48'))]; [ell(n,28+i*6,18,33+i*6,23,'#d8b0b0') for i in range(4)]; edge(n)
    n='p_cat'; bust(n,'#5a3c34','#4a4650','#7a2434',(16,30,64,80)); pol(n,[(18,46),(14,14),(34,34)],'#4a4650'); pol(n,[(62,46),(66,14),(46,34)],'#4a4650'); pol(n,[(20,34),(18,22),(28,32)],'#a87a7a'); pol(n,[(60,34),(62,22),(52,32)],'#a87a7a'); eyes(n,lid='#e0c040'); pol(n,[(37,60),(43,60),(40,64)],'#d08a8a'); [lin(n,[(40,66),(40+s*24,62+k*4)],'#a8a8b0') for s in(-1,1) for k in(0,2)]; lin(n,[(40,64),(36,69)],K); lin(n,[(40,64),(44,69)],K); pol(n,[(28,84),(40,88),(28,94)],GO); pol(n,[(52,84),(40,88),(52,94)],GO); rec(n,28,8,52,24,K); rec(n,22,24,58,28,K); edge(n)
    n='p_general'; bust(n,'#4a4a3a','#d0a080','#3a4a6a',(25,24,55,68),chin=4); pol(n,[(12,28),(40,6),(68,28),(40,22)],'#22283a'); lin(n,[(12,28),(40,8),(68,28)],GO,2); ell(n,37,10,43,16,RD); eyes(n,brow='#d8d4cc',bw=2,tilt=2); nose(n,40,50,10,'#a87a60'); pol(n,[(28,62),(40,60),(52,62),(58,56),(40,66),(22,56)],'#d8d4cc'); [ell(n,18+i*7,84+(i%2)*6,24+i*7,90+(i%2)*6,c) for i,c in enumerate((GO,'#b0b4c0',GO,RD))]; [rec(n,a,70,a+12,75,GO) for a in(6,62)]; edge(n)
    n='p_butler'; bust(n,'#48403c','#b8b0a0','#1c1a22',(27,18,53,64),chin=6); pol(n,[(26,34),(27,18),(40,12),(53,18),(54,34),(50,24),(30,24)],'#5a5654'); eyes(n,lid='#7a6a70',brow='#4a4644',bw=2,tilt=-1); nose(n,40,48,11,'#908878'); lin(n,[(34,63),(46,63)],'#5a4a48',2); pol(n,[(32,72),(48,72),(40,96)],W); pol(n,[(33,73),(40,77),(33,81)],K); pol(n,[(47,73),(40,77),(47,81)],K); ell(n,52,84,78,92,'#a8acb8'); ell(n,58,72,72,88,'#c0c4d0'); edge(n)
    n='p_sheep'; fill(n,'#3a4450',.2); [ell(n,a,b,a+24,b+20,'#d8d4c8') for a,b in((10,46),(28,56),(52,58),(74,46),(22,38),(62,38),(40,46))]; [ell(n,40+a,8+b,56+a,22+b,'#e0dcd0') for a,b in((-6,0),(4,-4),(14,0))]; ell(n,36,14,68,62,'#4a4048'); pol(n,[(36,26),(20,32),(36,36)],'#4a4048'); pol(n,[(68,26),(84,32),(68,36)],'#4a4048'); eyes(n); ell(n,46,52,49,55,K); ell(n,55,52,58,55,K); rec(n,42,60,62,66,RD); ell(n,49,64,55,71,GO); edge(n)
    # ---- les cadrans : le jeu pose les aiguilles
    def face(n,bg,ink,ticks,num=None,ring=GO):
        w=SIGNS[n][2]; c=w/2-.5; fill(n,'#2c2228',.1); ell(n,1,1,w-2,w-2,ring); ell(n,w*.07,w*.07,w*.93-1,w*.93-1,bg)
        for i in range(ticks): a=2*pi*i/ticks; r0,r1=(c*.80,c*.66) if i%(ticks//4 or 1)==0 else (c*.80,c*.72); lin(n,[(c+r0*sin(a),c-r0*cos(a)),(c+r1*sin(a),c-r1*cos(a))],ink,max(2,w//32))
        for t,a in num or (): f=F(max(12,w//7),'goth'); l=d.textlength(t,font=f); X,Y=at(n,((c+c*.50*sin(a)-l/2,c-c*.50*cos(a)-w//11),))[0]; d.text((X,Y),t,font=f,fill=h(ink))
    face('face1',W,K,12); face('face3','#c8d0b8','#5a2430',13,ring='#7a6a88'); face('bigface','#e8dcb8',K,12,[('XII',0),('III',pi/2),('VI',pi),('IX',-pi/2)])
    fill('face2','#4a3a34',.1); [pol('face2',[(31.5,31.5),(31.5+31*cos(a-.09),31.5+31*sin(a-.09)),(31.5+31*cos(a+.09),31.5+31*sin(a+.09))],GO if i%2 else '#e8c878') for i in range(24) for a in(2*pi*i/24,)]; ell('face2',15,15,48,48,'#d0682c'); ell('face2',18,18,45,45,W); [ell('face2',31+11*sin(a)-1,31-11*cos(a)-1,31+11*sin(a)+1,31-11*cos(a)+1,K) for a in(2*pi*i/12 for i in range(12))]
    # ---- vitraux et fenetres eclairees, vus de dehors comme de dedans
    def leaded(n,cols,mot):
        w,hh=SIGNS[n][2:]
        def f(i,j):
            u=(i-w/2+.5)/(w/2); top=hh*.0+ (w*.5)*(1-math.sqrt(max(0,1-u*u*.92))) if 1 else 0
            if j<top or i<2 or i>w-3 or j>hh-3: return '#1a161e'
            q=N(i//7,j//9,1); s=(i%7==0 or (j+(i//7)*4)%9==0); return '#1a161e' if s else mul(cols[int(q*len(cols))%len(cols)],.85+.3*N(i,j))
        each(n,f); mot and mot()
    leaded('stain1',('#c88a30','#a83c3c','#e0b850','#7a3050'),lambda:(ell('stain1',14,34,42,62,'#f0d878'),ell('stain1',20,30,48,56,'#a83c3c'),pol('stain1',[(28,70),(18,100),(38,100)],'#3a2c50'),ell('stain1',23,62,33,74,'#e0d0b0')))
    leaded('stain2',('#3f7f8a','#4a5a9a','#8fc0b0','#5f3f7a'),lambda:(pol('stain2',[(28,40),(8,30),(14,50),(22,48),(28,60),(34,48),(42,50),(48,30)],'#e8d8a0'),ell('stain2',24,36,32,46,'#e8d8a0'),rec('stain2',26,70,30,100,'#e0a040'),rec('stain2',18,78,38,82,'#e0a040')))
    def rose(i,j):
        x,y=i-55.5,j-55.5; r=hypot(x,y); a=math.atan2(y,x)
        if r>55: return '#2a2430'
        k=int((a+pi)/(2*pi)*12); e=abs(((a+pi)/(2*pi)*12)%1-.5)*r*.52
        if r>50 or 18<r<20.5 or 36<r<38 or r>20 and e>r*.26-1.6: return '#1a161e'
        return mul(('#e0a040','#c04040','#6a4a9a','#3f8a8a')[(k+(r>37)*2+(r<19)*3)%4],.85+.3*N(i,j))
    each('rosace',rose)
    def lit(n,glass,shape=None,curtain='#a84a3c',open_=.5):
        """une fenetre a petits plombs : rideaux de chaque cote, et parfois quelqu'un"""
        w,hh=SIGNS[n][2:]
        def f(i,j):
            u=(i-w/2+.5)/(w/2)
            if j<(w*.62)*(1-math.sqrt(max(0,1-u*u))) or i<3 or i>w-4 or j>hh-4: return '#1c1822'
            if abs(i-w/2+.5)<1.2 or j%22 in(0,1): return '#241c24'
            c=mul(glass,.8+.35*(1-abs(u))+.06*N(i,j,2)); return mul(mix(curtain,glass,.35),.72+.3*sin(i*1.3)) if abs(u)>open_ else c
        each(n,f); shape and shape()
    lit('win1','#ffc870'); lit('win2','#ffb458',lambda:(ell('win2',17,38,31,54,'#3a2028'),pol('win2',[(10,84),(14,58),(24,52),(34,58),(38,84)],'#3a2028')),open_=.72); lit('win3','#4a5a78',curtain='#3a3c54'); lit('win4','#a0d870',lambda:(pol('win4',[(12,84),(20,46),(28,46),(36,84)],'#2c4a2c'),ell('win4',18,34,30,48,'#2c4a2c')),curtain='#4a6a3c',open_=.7)
    # ---- le cimetiere
    def grave(n,rows):
        each(n,lambda i,j:mix(old('#8d8c92',i%64,j%64,.3),'#56664a',(soft(i%64,j%64,11)-.5)*1.7)); [text(n,t,y,s,c or '#2c2a34',f) for t,y,s,f,c in rows]
    grave('epi0',[('Edgar',4,23,'goth',None),('« Je vous avais bien',34,13,'din',None),('dit que j’étais',47,13,'din',None),('malade. »',60,13,'din',None)]); grave('epi1',[('Tante Zélie',5,20,'goth',None),('Partie chercher',34,14,'din',None),('des allumettes',48,14,'din',None),('à la cave.',62,14,'din',None)]); grave('epi2',[('Ici repose',5,17,'goth',None),('Le Facteur',24,22,'goth',None),('(voir : le chien)',54,14,'din',None)]); grave('epi3',[('Barnabé',4,22,'goth',None),('Il a testé',34,14,'din',None),('le champignon',48,14,'din',None),('pour nous.',62,14,'din',None)]); grave('epi4',[('Emplacement',6,18,'goth',None),('libre',26,22,'goth',None),('bien exposé, calme',56,14,'din',None)])
    grave('sarco',[('Ne pas déranger',5,18,'goth',None),('avant minuit',28,14,'din',None)]); grave('crypt',[('Famille Sépulcre · complet',4,20,'goth',None)])
    # ---- les ecriteaux de la cour
    sheet('gate','#2c2832',GO,[('Villa Sépulcre',4,28,'goth',None)],GO,2); fill('neon','#201a28',.2); text('neon','Villa Sépulcre',3,34,'#ff7a5a','brush'); text('neon','Villa Sépulcre',2,34,'#ffd0a8','brush')
    sheet('ring','#c8b890',K,[('SONNEZ FORT',4,17,'imp',None),('personne n’ouvrira',25,14,'din',RD)],K); sheet('dog','#c8b890',K,[('CHIEN GENTIL',4,17,'imp',None),('le reste, moins',25,14,'din',RD)],K); sheet('medor','#8a5c3c',W,[('MÉDOR',2,18,'mark',None)],'#4a3024',1,.2); sheet('garden','#8a5c3c',W,[('PELOUSE INTERDITE',4,16,'rock',None),('elle mord',24,15,'din','#f0d8a0')],'#4a3024',2,.2); sheet('sales',W,K,[('À VENDRE',3,20,'imp',RD),('manoir de famille',28,14,'din',None),('(famille comprise)',43,14,'din',None)],K)
    # ---- le piege
    fill('pulley','#e0b840',.08); rim('pulley',K,3); text('pulley','EN CAS DE',5,15,K,'din'); text('pulley','PLAFOND',18,24,RD,'imp'); text('pulley','tirez sur la roue',49,14,K,'din')
    sheet('gun','#5a3a2c',GO,[('NE PAS DÉCROCHER',4,18,'rock',None),('(tante Zélie a essayé)',27,14,'din','#e8d8b0')],GO,2,.2); sheet('height',W,K,[('HAUTEUR SOUS PLAFOND',5,15,'din',None),('variable',20,18,'type',RD)],K)
    # ---- la maison
    sheet('menu','#2c3432','#e0e4d8',[('CE SOIR',4,18,'chalk',None),('soupe aux yeux',30,13,'chalk',None),('rôti (de qui ?)',48,13,'chalk',None),('fromage mobile',66,13,'chalk',None),('flan, encore',84,13,'chalk','#f0c878')],'#6a4a34',4)
    fill('fridge',W,.05); text('fridge','MERCI DE',4,13,K,'din'); text('fridge','NE PAS',17,13,K,'din'); text('fridge','PARLER',30,13,RD,'din'); text('fridge','AU RÔTI',43,13,K,'din'); ell('fridge',24,1,31,6,RD)
    for n,a,b in(('tro1','PNEU ARRIÈRE GAUCHE','route de Dax, 1958'),('tro2','GRAND-ONCLE ALPHONSE','il a insisté'),('tro3','CHAUSSETTE SOLITAIRE','l’autre court encore'),('tro4','BROCHET','plus grand en vrai')): sheet(n,'#b8893c',K,[(a,2,13,'din',None),(b,14,13,'din','#5a2430')],'#6a4a20',1)
    sheet('yeti','#b8893c',K,[('YÉTI DE JARDIN',3,18,'rock',None),('empaillé par erreur, 1961',25,13,'din','#5a2430')],'#6a4a20',2); sheet('hush',W,K,[('Silence',3,20,'goth',None),('les murs écoutent',26,14,'din',RD)],K); sheet('redbook','#c8b890',K,[('LE LIVRE ROUGE EST SORTI',7,15,'din',RD)],K,1); sheet('draught',W,K,[('COURANT D’AIR',4,16,'imp',None),('on cherche d’où',24,15,'din',RD)],K)
    sheet('bath','#d8e0c8',K,[('EAU CHAUDE',4,17,'imp','#4a6a3c'),('prochain passage : 1974',25,13,'din',None)],'#4a6a3c'); sheet('sheets',W,K,[('LES DRAPS SONT INERTES',4,15,'din',None),('(sauf le troisième)',21,15,'din',RD)],K); sheet('late','#2c2438',GO,[('Il est tard',3,19,'goth',None),('ou très tôt',25,14,'din','#e8d8b0')],GO)
    fill('calendar',W,.05); rec('calendar',0,0,63,18,RD); text('calendar','VENDREDI',2,14,W,'din'); text('calendar','13',18,36,K,'imp'); text('calendar','comme hier',57,12,RD,'din'); sheet('safe','#c8b890',K,[('COFFRE VIDE',4,17,'imp',None),('inutile d’insister',25,14,'din',None)],K); sheet('notice',W,K,[('PERSONNEL',4,17,'imp',RD),('Le maître d’hôtel est mort.',25,13,'din',None),('Il assure le service',39,13,'din',None),('jusqu’à lundi.',53,13,'din',None)],K)
    n='film1'; fill(n,'#2c3a50',.15); ell(n,48,22,72,46,'#e8e0b0'); pol(n,[(0,80),(12,56),(68,56),(80,80),(80,112),(0,112)],'#8a2c3c'); [rec(n,a,46,a+20,70,'#a8344a') for a in(8,30,52)]; pol(n,[(14,72),(66,72),(60,82),(20,82)],K); [pol(n,[(18+i*8,72),(26+i*8,72),(22+i*8,79)],W) for i in range(5)]; [ell(n,a,54,a+9,62,'#f0e070') for a in(22,50)]; text(n,'LA NUIT DES',4,14,W,'imp',fit=60); text(n,'CANAPÉS',86,20,'#f0e070','imp')
    n='film2'; fill(n,'#6a7a3c',.15); pol(n,[(40,20),(8,84),(72,84)],'#c8d070'); ell(n,14,20,66,44,'#c8ccd4'); ell(n,26,10,54,32,'#e8ecf0'); [ell(n,a,30,a+5,35,RD) for a in(20,30,40,50)]; [lin(n,[(a,84),(a,70)],K,3) for a in(26,40,54)]; [ell(n,a-3,63,a+3,70,K) for a in(26,40,54)]; text(n,'L’INVASION DES',84,13,W,'din'); text(n,'SOUPIÈRES',94,15,'#ffe070','imp')
    sheet('late','#2c2438',GO,[('Il est tard',3,19,'goth',None),('ou très tôt',25,14,'din','#e8d8b0')],GO); sheet('diploma',W,K,[('Diplôme',4,16,'goth',None),('de justesse',24,13,'din',RD)],GO); sheet('jam',W,K,[('mâchoires',2,14,'din',None)],RD,1); fill('plate','#e8e4d0',.05); rim('plate',K,1); text('plate','666 SEP 40',2,13,K,'din'); sheet('cellar','#c8b890',K,[('CAVE',4,18,'rock',None),('et à autre chose',25,14,'din',RD)],K); fill('wine',W,.06); rim('wine',GO,1); text('wine','CHÂTEAU',3,11,K,'din'); text('wine','BOF 1911',15,12,RD,'din')
    # rugs
    def persian(w,hh,a,b,c):
        def f(i,j):
            e=min(i,j,w-1-i,hh-1-j); u,v=abs(i-w/2+.5),abs(j-hh/2+.5); q=u/w*2+v/hh*2*1.0
            k=c if e<3 or e in(10,11) else (b if (i//5+j//5)%2 else a) if e<10 else c if .30<q<.36 or .60<q<.65 else b if q<.30 and (int(q*30)%3) else a if q<.65 else (b if (i%12 in(5,6,7) and j%12 in(5,6,7)) else a); return mul(k,.84+.22*N(i,j))
        return f
    each('rugbig',persian(160,112,'#6f2436','#2f3f60','#c89a50')); each('rughall',persian(96,160,'#7a2434','#3a2440','#d0a050'))
    n='tv'; each(n,lambda i,j:mul('#a8c0c8',.35+.75*N(i,j))); ell(n,18,8,46,40,'#c8d8d8'); [ell(n,a,18,a+5,24,'#26303a') for a in(25,34)]; lin(n,[(26,32),(38,32)],'#26303a',2)
    n='music'; fill(n,W,.05); [lin(n,[(4,5+k*18+i*3),(51,5+k*18+i*3)],'#8a8078') for k in range(2) for i in range(5)]; [(ell(n,7+i*7,6+(i*5)%11+k*18-1,10+i*7,8+(i*5)%11+k*18+1,K),lin(n,[(10+i*7,7+(i*5)%11+k*18),(10+i*7,1+(i*5)%11+k*18)],K)) for k in range(2) for i in range(6)]
    n='kid1'; fill(n,W,.04); rec(n,18,18,42,40,'#8a5a8a'); pol(n,[(14,18),(30,6),(46,18)],RD); rec(n,27,28,33,40,K); [ell(n,a,24,a+4,28,'#f0d040') for a in(20,37)]; ell(n,2,2,12,12,'#e8c040'); lin(n,[(0,41),(55,41)],GR,3)
    n='kid2'; fill(n,W,.04); [(ell(n,a,10,a+10,20,'#e0b090'),lin(n,[(a+5,20),(a+5,34)],c,2),lin(n,[(a,26),(a+10,26)],c,2),lin(n,[(a+5,34),(a+1,42)],c,2),lin(n,[(a+5,34),(a+9,42)],c,2)) for a,c in((5,'#a03030'),(20,'#3f5a8a'))]; ell(n,37,8,51,26,'#a8a8b8'); pol(n,[(37,18),(51,18),(51,42),(47,37),(44,42),(41,37),(37,42)],'#a8a8b8'); [ell(n,a,14,a+2,17,K) for a in(41,46)]
    n='kid3'; fill(n,W,.04); ell(n,12,16,42,36,'#4a3a4a'); [lin(n,[(a,34),(a,44)],'#4a3a4a',3) for a in(16,24,32,38)]; pol(n,[(14,20),(8,4),(20,14)],'#4a3a4a'); pol(n,[(26,16),(32,2),(36,16)],'#4a3a4a'); [ell(n,a,20,a+4,24,'#f0d040') for a in(16,24)]; [pol(n,[(14+i*4,28),(18+i*4,28),(16+i*4,33)],W) for i in range(4)]
    # ---- le labo
    sheet('demitour','#e0b840',K,[('LABO : TOUT DROIT',4,16,'imp',None),('demi-tour conseillé',24,14,'din',RD)],K,2); sheet('courir',W,K,[('NE PAS COURIR',4,17,'imp',RD),('sauf si on vous suit',25,14,'din',None)],RD); sheet('rats','#c8b890',K,[('RATS',3,18,'imp',None),('serrez à droite',25,14,'din',RD)],K)
    sheet('canard',W,K,[('CANARD DE GARDE',4,15,'imp',None),('ne mord que le savon',24,13,'din',RD)],K); sheet('balance','#d8e0c8',K,[('BALANCE',3,16,'imp','#4a6a3c'),('elle ment aussi',22,13,'din',None)],'#4a6a3c'); sheet('heritage','#c8b890',K,[('HÉRITAGE',4,18,'goth',None),('prendre un ticket',26,14,'din',RD)],GO,2); sheet('echo',W,K,[('ÉCHO',3,18,'imp',None),('(cho, cho)',25,14,'type',RD)],K); sheet('wagon','#a03030',W,[('DÉPART : HIER',4,16,'imp',None),('retour incertain',22,13,'din',None)],W,1)
    sheet('tank','#e0b840',K,[('CUVE 3',3,19,'imp',None),('ne plus goûter',26,14,'din',RD)],K,3); sheet('alive',W,K,[('IL EST PRESQUE VIVANT',4,16,'din',None),('repasser jeudi',21,16,'type',RD)],K); sheet('hamster','#e0b840',K,[('GROUPE DE SECOURS',4,16,'din',None),('ne pas réveiller Gérard',22,14,'din',RD)],K,2); sheet('surgery','#d8e0d8',K,[('OPÉRATION EN COURS',4,16,'din',RD),('depuis 1953',21,16,'type',None)],RD)
    n='blue'; fill(n,'#2f4a78',.1); C='#c8dcf0'; [lin(n,[(i*12,0),(i*12,95)],'#3f5c8c') for i in range(12)]; [lin(n,[(0,i*12),(135,i*12)],'#3f5c8c') for i in range(8)]; ell(n,56,12,80,38,None,C); rec(n,64,38,72,42,C); d.rectangle((*at(n,((50,42),))[0],*at(n,((86,72),))[0]),outline=h(C)); [lin(n,[(a,b),(c,e)],C,2) for a,b,c,e in((50,44),(86,44,104,60)) for _ in(0,)] if 0 else [lin(n,q,C,2) for q in(((50,44),(30,62)),((86,44),(106,30)),((58,72),(54,92)),((78,72),(82,92)))]; [ell(n,a,20,a+5,25,None,C) for a in(61,70)]; lin(n,[(60,32),(76,32)],C); text(n,'fig. 1',4,14,C,'din',x=6,fit=40); text(n,'il manque',62,13,C,'din',x=3,fit=44); text(n,'le pied',76,13,C,'din',x=3,fit=44); text(n,'tête : occasion',4,13,C,'din',x=82,fit=52) if 0 else None; rim(n,C,1)
    n='starmap'; fill(n,'#1c2648',.2); Q=random.Random(4); S_=[(Q.randrange(8,128),Q.randrange(8,74)) for _ in range(40)]; [ell(n,a,b,a+(k%7==0)*2,b+(k%7==0)*2,'#e8dca0') for k,(a,b) in enumerate(S_)]; [lin(n,P,'#7a8cc0') for P in([(14,60),(26,44),(40,48),(52,34),(48,20)],[(80,16),(92,28),(110,24),(118,40),(100,50),(92,28)],[(64,62),(76,56),(88,66),(104,64)])]; text(n,'LA GRANDE CASSEROLE',77,14,'#e8dca0','din'); rim(n,GO,2)
    def lune(i,j):
        x,y=i-47.5,j-47.5; r=hypot(x,y); return '#1c2648' if r>44 else mul('#e0d8b8',(.92+.1*N(i,j,2))*(.78 if any(hypot(x-a,y-b)<c for a,b,c in((-14,-12,9),(12,8,12),(-6,22,7),(20,-20,6),(-26,8,5),(4,-28,4))) else 1))
    each('moon',lune)
    n='dials'; fill(n,'#8f9a94',.08); [(ell(n,3+i*24,5,23+i*24,25,W,K,2),lin(n,[(13+i*24,15),(13+i*24+7*cos(a),15-7*sin(a))],RD,2)) for i,a in enumerate((.6,2.2,1.4,.1))]; n='scope'; fill(n,'#10281c',.1); lin(n,[(i,24+round(15*sin(i/4.)*math.exp(-((i-32)/16.)**2))) for i in range(3,62)],'#8affb0',2); rim(n,'#4a4c56',3)
    n='reels'; fill(n,'#b8bcae',.06); [(ell(n,a,8,a+38,46,K),ell(n,a+3,11,a+35,43,'#5a4a40'),ell(n,a+13,21,a+25,33,'#c8ccd0'),ell(n,a+17,25,a+21,29,K)) for a in(6,52)]; rec(n,20,50,76,58,K); [rec(n,22+i*5,52,24+i*5,56,(RD,GO,'#6ae080')[i%3]) for i in range(11)]
    n='buttons'; fill(n,'#6a7a78',.08); [ell(n,6+i*11,6+k*13,13+i*11,13+k*13,(RD,GO,'#6ae080',W,'#e08040')[(i*3+k*5)%5]) for i in range(8) for k in range(3)]; rim(n,'#3a4448',2)
    n='map'; fill(n,'#c8b890',.12); d.rectangle((*at(n,((14,14),))[0],*at(n,((110,46),))[0]),outline=h(K)); [lin(n,q,K) for q in(((46,14),(46,46)),((78,14),(78,46)),((14,30),(46,30)),((78,30),(110,30)))]; lin(n,[(30,46),(30,58),(94,58),(94,46)],RD,2); text(n,'?',14,20,RD,'imp',x=57); text(n,'où va l’escalier',64,14,K,'type',fit=116)
    n='book'; fill(n,W,.05); lin(n,[(32,0),(32,43)],'#8a7a60',2); [lin(n,[(a,6+k*5),(a+22-(k*7)%9,6+k*5)],'#5a5058') for a in(5,37) for k in range(7)]; ell(n,40,18,56,34,None,RD,2); pol(n,[(48,18),(41,31),(55,31)],None) if 0 else lin(n,[(48,18),(41,31),(55,31),(48,18)],RD)
    n='radio'; fill(n,'#c8b078',.1); rec(n,4,4,40,27,'#6a4a30'); [lin(n,[(6,7+i*3),(38,7+i*3)],'#a07a50') for i in range(7)]; [ell(n,46,a,56,a+10,K) for a in(4,17)]; n='grille'; fill(n,'#26222a',.1); [lin(n,[(2,a),(93,a)],'#c8ccd4',2) for a in(5,12,19,26)]; [ell(n,a,4,a+20,24,'#fff0c0','#c8ccd4',2) for a in(2,73)]; n='eye'; fill(n,'#e8e0d0',.05); ell(n,6,6,25,25,'#7ab04a'); ell(n,11,11,20,20,K)
    n='beastface'; fill(n,'#3a303c',.2)
    print('textes en defaut :',len(faults)); [print('   ',*q) for q in faults]; assert not faults
    im.save(os.path.join(HERE,'atlas.png')); print('planche',os.path.getsize(os.path.join(HERE,'atlas.png'))//1024,'Ko, images jusqu\'a',max(y+k for _,y,_,k in SIGNS.values()))
