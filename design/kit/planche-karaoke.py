"""La planche du kit de Karaoke-cho : les matieres de design/karaoke/atlas.png a leur place, celles du kit dessous, puis ses enseignes et les quatre images des ecrans.
    python3 design/kit/planche-karaoke.py   -> src/assets/kit/karaoke.webp et src/app/craft/cells-karaoke.ts (ou se trouve chaque matiere)
L'originale fait 2048 pixels de haut : les objets de design/decors/karaoke.glb retrouvent leurs images par moved() (tokyo.py)."""
import importlib.util,json,math,os,random,subprocess,sys,tempfile
HERE=os.path.dirname(os.path.abspath(__file__)); FROM=os.path.join(HERE,'..','karaoke'); sys.path[:0]=[FROM,os.path.join(HERE,'..','decors')]
_s=importlib.util.spec_from_file_location('atlas_karaoke',os.path.join(FROM,'atlas.py')); atlas=importlib.util.module_from_spec(_s); _s.loader.exec_module(atlas); CELLS=atlas.CELLS   # (chaque univers a son « atlas »)
HIGH=1472
OWN='velvetr velvetp night star ceilw slat slatd hinoki tilep tilek alu pale seigaiha asanoha frost slab'.split()   # les matieres propres au kit
ALL=CELLS+OWN; assert len(ALL)<=112
def cell(n): i=ALL.index(n); return (i%16*64,i//16*64)
DROP=('train','sol')   # (la rame et le marquage au sol n'ont pas de place dans une carte)
SIGNS={n:(x,y+64,w,h) for n,(x,y,w,h) in atlas.SIGNS.items() if n not in DROP}; LAST=max(y+h for _,y,_,h in SIGNS.values())+2
SIGNS|={'e%d'%i:(256*i,LAST,256,112) for i in range(4)}; assert LAST+112<=HIGH,LAST
# ce qui brille : les enseignes, les ecrans, les vitrines froides et les fenetres allumees (sheets.ts)
GLOW='''jeux ramen hotel superette tako cafe fleurs karaoke portique passr passb jeux-haut jeux-drapeau peluches sushi pharmacie karaoke-drapeau hotel-drapeau parapluies bar dentiste voyante voyages mahjong bains ronfleurs lunettes clefs grillades disques
distri1 distri2 ouvert complet lant1 lant2 lant3 f1 f2 f4 f5 vert1 vert2 vert3 vert4 capsule pinces pinceo borne1 borne2 borne3 borne4 pas rythme bento boissons tarif paroles paroles2 neonbar neonjeu neonchant sortie promo e0 e1 e2 e3'''.split()
assert all(n in SIGNS for n in GLOW)
def moved(x,y):
    """ou est passe un point de l'originale (pixels) ; None : son image n'a pas ete gardee"""
    if y<=384: return x,y
    if y>=atlas.BOTTOM:
        for i,(X,Y,w,h) in enumerate(atlas.FRAMES):
            if X-.6<=x<=X+w+.6 and Y-.6<=y<=Y+h+.6: a,b=SIGNS['e%d'%i][:2]; return x-X+a,y-Y+b
        return None
    for n in DROP:
        X,Y,w,h=atlas.SIGNS[n]
        if X-.6<=x<=X+w+.6 and Y-.6<=y<=Y+h+.6: return None
    return x,y+64
def paint(px):
    """64 px pour 2 m ; chaque bord rejoint celui d'en face"""
    random.seed(41); R=random.random; G=[[R() for _ in range(64)] for _ in range(64)]; N=lambda x,y,s=1:G[int(y//s)%64][int(x//s)%64]
    h=lambda c:tuple(int(c[i:i+2],16) for i in(1,3,5)); mul=lambda c,k:tuple(max(0,min(255,int(v*k))) for v in c)
    def put(n,f):
        X,Y=cell(n)
        for y in range(64):
            for x in range(64): px[X+x,Y+y]=f(x,y)
    def velvet(c):   # un capiton en losanges de 50 cm, un bouton a chaque croisement
        def f(x,y):
            a,b=(x+y)%16,(x-y)%16; e=min(a,b)
            return mul(h(c),(1.5 if a<2 and b<2 else .58 if e==0 else 1.16 if e==1 else .9+.012*e)*(.94+.1*N(x,y)))
        return f
    put('velvetr',velvet('#8a2438')); put('velvetp',velvet('#5a3a94'))
    def night(x,y):   # le mur des bornes : de la nuit, des triangles et des confettis
        q,r=x%32,y%32; t=(x//32+y//32)%2
        if t and abs(q-16)*2<=r-8 and r<24: return mul(h('#5a3aa8'),.94+.1*N(x,y)) if abs(q-16)*2<r-11 and r<22 else h('#8a5ae0')
        g=N(x,y); return h('#e0609a') if g>.985 else h('#3aa8b8') if g>.97 else mul(h('#251c48'),.9+.16*N(x,y,3))
    put('night',night)
    put('star',lambda x,y:h('#8ae0ff') if N(x,y)>.988 else h('#ff9ad0') if N(x,y)>.976 else mul(h('#171424'),(.6 if x%32==0 or y%32==0 else .92)+.12*N(x,y,4)))
    put('ceilw',lambda x,y:mul(h('#d2d6d8'),.76 if x%16==0 or y%16==0 else .82 if N(x,y)>.9 else .95+.05*N(x,y,4)))
    def slat(c):   # des tasseaux verticaux de 6 cm, et leur ombre
        return lambda x,y:mul(h(c),(.42 if x%4==3 else 1.12 if x%4==0 else .96)*(.9+.16*N(x//4,y//9)+.05*N(x,y)))
    put('slat',slat('#c08e58')); put('slatd',slat('#553a30'))
    put('hinoki',lambda x,y:mul(h('#d8b07a'),.8 if y%16==0 else 1.05 if y%16==1 else .92+.09*N(x//7,y)+.05*N(y//16,5)))
    def tiles(c,joint,w,t,amp):
        def f(x,y):
            if x%w==0 or y%t==0: return mul(h(joint),.94+.1*N(x,y,2))
            return mul(h(c),(1-amp/2+amp*G[y//t%64][x//w%64])*(1.14 if y%t==1 else 1))
        return f
    put('tilep',tiles('#d86a9c','#5a2a4a',8,8,.22)); put('tilek',tiles('#262332','#3e3a56',16,16,.24))
    put('alu',lambda x,y:mul(h('#a8b2bc'),(.8 if x%64==0 else 1)*(.93+.1*N(x,y//12)+.03*N(x,y))))
    put('pale',lambda x,y:mul(h('#e2d8c2'),.95+.05*N(x,y,4)+.03*N(x,y)))
    def seigaiha(x,y):   # les vagues en eventail des bains
        best=9
        for k in(0,1):   # (deux rangees se recouvrent : celle de devant gagne)
            r=y//8+k; a=(x+(r%2)*8)%16-7.5; d=math.hypot(a,r*8+8-y)
            if d<=8.6: best=d
        return mul(h('#e4f2f4'),.96) if int(best)%3==2 else mul(h('#3f82b0'),.92+.12*N(x,y,2))
    put('seigaiha',seigaiha)
    def asanoha(x,y):   # une etoile de chanvre d'or sur du rouge sombre
        a,b=x%16,y%16; on=a==0 or b==0 or a==b or a==15-b or a==8 or b==8
        return mul(h('#c89a4a'),.86+.2*N(x,y)) if on else mul(h('#6a1f2c'),.9+.14*N(x,y,2))
    put('asanoha',asanoha)
    put('frost',lambda x,y:mul(h('#a8c8d4'),(.86 if (x+y)%32<2 else 1)*(.94+.08*N(x,y,5))))
    put('slab',lambda x,y:mul(h('#a49c98'),(.64 if y%16==0 or (x+(y//16%2)*16)%32==0 else 1.08 if y%16==1 else .92)+.1*N(x,y,2)*.6+.05*N(x,y,7)))
def sheet(im):
    """l'image du kit, a partir de l'originale"""
    from PIL import Image
    out=Image.new('RGB',(1024,HIGH),'#1c1a28'); out.paste(im.crop((0,0,1024,384)),(0,0)); out.paste(im.crop((0,384,1024,LAST-66)),(0,448))
    for n in DROP: X,Y,w,h=atlas.SIGNS[n]; out.paste('#1c1a28',(X,Y+64,X+w,Y+64+h))
    for i,(X,Y,w,h) in enumerate(atlas.FRAMES): out.paste(im.crop((X,Y,X+w,Y+h)),SIGNS['e%d'%i][:2])
    paint(out.load()); return out
if __name__=='__main__':
    from PIL import Image
    im=Image.open(os.path.join(FROM,'atlas.png')).convert('RGB'); assert im.size==(1024,atlas.HIGH); im=sheet(im)
    if len(sys.argv)>1: im.save(sys.argv[1]); print('ESSAI',im.size,LAST+112); sys.exit()
    out=os.path.join(HERE,'..','..','src','assets','kit','karaoke.webp')
    with tempfile.TemporaryDirectory() as t: p=os.path.join(t,'a.png'); im.save(p); subprocess.run(['cwebp','-quiet','-lossless','-z','9',p,'-o',out],check=True)
    ts='// Fichier écrit par design/kit/planche-karaoke.py : ne pas le modifier à la main.\n\n/** Sa hauteur (pixels) */\nexport const HIGH_KARAOKE = '+str(HIGH)+';\n\n/** Le coin haut gauche de chaque matière */\nexport const CELLS_KARAOKE: Readonly<\n  Record<string, readonly [number, number]>\n> = '+json.dumps({n:cell(n) for n in ALL})+';\n\n/** Chaque image : coin haut gauche, largeur et hauteur */\nexport const SIGNS_KARAOKE: Readonly<\n  Record<string, readonly [number, number, number, number]>\n> = '+json.dumps({n:tuple(int(v) for v in r) for n,r in SIGNS.items()})+';\n\n/** Celles qui brillent d’elles-mêmes, la nuit */\nexport const GLOW_KARAOKE: readonly string[] = '+json.dumps(GLOW)+';\n'
    f=os.path.join(HERE,'..','..','src','app','craft','cells-karaoke.ts'); open(f,'w').write(ts); subprocess.run(['npx','prettier','--write',f],check=True,cwd=os.path.join(HERE,'..','..'))
    print('PLANCHE',im.size,os.path.getsize(out)//1024,'Ko,',len(ALL),'matieres,',len(SIGNS),'images')
