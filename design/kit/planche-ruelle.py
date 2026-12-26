"""La planche du kit de Bourbon Alley : les matieres de design/alley/atlas.png a leur place, celles du kit dessous, puis les seules images qui servent.
    python3 design/kit/planche-ruelle.py   -> src/assets/kit/alley.webp et src/app/craft/cells-alley.ts (ou se trouve chaque matiere)
L'originale fait 2560 pixels de haut : les objets de design/decors/alley.glb retrouvent leurs images par moved() (ruelle.py)."""
import importlib.util,json,math,os,random,subprocess,sys,tempfile
HERE=os.path.dirname(os.path.abspath(__file__)); ALLEY=os.path.join(HERE,'..','alley'); sys.path[:0]=[ALLEY,os.path.join(HERE,'..','decors')]
from planche import fitted
_s=importlib.util.spec_from_file_location('atlas_ruelle',os.path.join(ALLEY,'atlas.py')); atlas=importlib.util.module_from_spec(_s); _s.loader.exec_module(atlas); CELLS=atlas.CELLS   # (chaque univers a son « atlas »)
HIGH=1280
OWN='tinceil greenp redp sash verdi terrazzo lino coping wainsc deco grid hexa subway'.split()   # les matieres propres au kit
ALL=CELLS+OWN; assert len(ALL)<=112
def cell(n): i=ALL.index(n); return (i%16*64,i//16*64)
# les images des objets, puis les enseignes et les affiches qu'on peut accrocher
KEEP='''bijou works grille plate1 coupure phone vinegar milk rules clock hotelv tools kiosk kiosk2 news sous marquee keys colombier plan pump vault poster2
laundry deli funeral bank2 bank garage hotelb bijouv trio menu taux avis devis poster1 wanted impasse cross exit arrow boxes shelf portrait hush artists safe elixir cible board'''.split()
SIGNS=fitted({n:atlas.SIGNS[n][2:] for n in KEEP},450,1024,HIGH)
def moved(x,y):
    """ou est passe un point de l'originale (pixels) ; None : son image n'a pas ete gardee"""
    if y<=384: return x,y
    for n in KEEP:
        X,Y,w,h=atlas.SIGNS[n]
        if X-.6<=x<=X+w+.6 and Y-.6<=y<=Y+h+.6: a,b=SIGNS[n][:2]; return x-X+a,y-Y+b
def paint(px):
    """64 px pour 2 m ; chaque bord rejoint celui d'en face"""
    random.seed(33); R=random.random; G=[[R() for _ in range(64)] for _ in range(64)]; N=lambda x,y,s=1:G[int(y//s)%64][int(x//s)%64]
    h=lambda c:tuple(int(c[i:i+2],16) for i in(1,3,5)); mul=lambda c,k:tuple(max(0,min(255,int(v*k))) for v in c)
    def put(n,f):
        X,Y=cell(n)
        for y in range(64):
            for x in range(64): px[X+x,Y+y]=f(x,y)
    def tinceil(x,y):   # de l'etain presse : une rosace par carreau de 50 cm
        a,b=x%16,y%16; d=math.hypot(a-7.5,b-7.5); c=h('#d8cfba')
        if a==0 or b==0: return mul(c,.72)
        if a==1 or b==1: return mul(c,1.1)
        return mul(c,(1.12 if 5<d<6.2 else .84 if 6.2<=d<7.2 else .8 if d<1.6 else 1.06 if d<2.6 else .97)*(.97+.05*N(x,y)))
    put('tinceil',tinceil)
    def panel(c):   # des panneaux peints d'un metre, creuses d'un cadre
        def f(x,y):
            a,b=x%32,y%32; e=min(a,b,31-a,31-b)
            k=.62 if e==0 else 1.02 if e<5 else (.7 if a==5 or b==5 else 1.22) if e==5 else .92
            return mul(h(c),k*(.95+.08*N(x,y,2)+.03*N(x,y)))
        return f
    put('greenp',panel('#2f5d48')); put('redp',panel('#7a2a30'))
    put('sash',lambda x,y:mul(h('#e6dcc4'),(.82 if x%16==0 else 1.04 if x%16==1 else 1)*(.95+.07*N(x,y//6))))
    put('verdi',lambda x,y:mul(h('#5f9a86'),(.86 if y%16==0 else 1.08 if y%16==1 else 1)*(.86+.16*N(x,y,5)+.1*N(x,y))))
    def terrazzo(x,y):
        q=N(x,y); return h('#8a4a42') if q>.95 else h('#4c5a5e') if q>.89 else h('#f2ece0') if q>.8 else mul(h('#cbbfae'),.94+.08*N(x,y,3))
    put('terrazzo',terrazzo)
    put('lino',lambda x,y:mul(h('#5d7a66') if (x//16+y//16)%2 else h('#d8cfae'),(.92 if x%16==0 or y%16==0 else 1)*(.93+.09*N(x,y,2))))
    put('coping',lambda x,y:mul(h('#bdb3a2'),(.76 if x%32==0 or y%32==0 else 1.08 if x%32==1 or y%32==1 else 1)*(.92+.1*N(x,y,3)+.04*N(x,y))))
    put('wainsc',lambda x,y:mul(h('#cfc3a4'),(.72 if x%8==0 else 1.08 if x%8==1 else 1)*(.95+.07*N(x,y//8))))
    def deco(x,y):   # des eventails d'or sur la nuit
        r=y//16; a=(x+(r%2)*16)%32-15.5; d=math.hypot(a,15.5-y%16); best=None
        if d<=15.6: best=d
        else: a2=(a+32)%32-15.5 if False else (abs(a)-16); best=math.hypot(a2,15.5-y%16+16)
        ring=int(best)%5; return mul(h('#c9a24a'),.9+.2*N(x,y)) if ring==0 else mul(h('#1f3148'),.9+.16*N(x,y,2))
    put('deco',deco)
    put('grid',lambda x,y:mul(h('#4a4d58'),1.25 if y%4==0 else .95 if x%8==0 else .42+.05*N(x,y)))
    def hexa(x,y):   # des petits hexagones blancs, un noir de temps en temps
        r=y//8; a=(x+(r%2)*4)%8; b=y%8; u=((x+(r%2)*4)//8)%8
        if a==0 or (b==0 and a>1) or (b==7 and a in(1,)): return h('#9a968c')
        return mul(h('#2e3036') if r%4==0 and u%4==0 else h('#ece7da'),.95+.07*N(x,y))
    put('hexa',hexa)
    def subway(x,y):   # le carreau biseaute des arrieres-salles
        r=y//8; a=(x+(r%2)*8)%16; b=y%8
        return h('#8fa69a') if a==0 or b==0 else mul(h('#dbe6dc'),(1.06 if b==1 or a==1 else .9 if b==7 or a==15 else 1)*(.96+.05*N(x,y)))
    put('subway',subway)
def sheet(im):
    """l'image du kit, a partir de l'originale"""
    from PIL import Image
    out=Image.new('RGB',(1024,HIGH),'#2a2630'); out.paste(im.crop((0,0,1024,384)),(0,0))
    for n in KEEP: X,Y,w,h=atlas.SIGNS[n]; out.paste(im.crop((X,Y,X+w,Y+h)),tuple(SIGNS[n][:2]))
    paint(out.load()); return out
if __name__=='__main__':
    from PIL import Image
    im=Image.open(os.path.join(ALLEY,'atlas.png')).convert('RGB'); assert im.size==(1024,atlas.HIGH); im=sheet(im)
    if len(sys.argv)>1: im.save(sys.argv[1]); print('ESSAI',im.size,max(Y+h for _,Y,_,h in SIGNS.values())); sys.exit()
    out=os.path.join(HERE,'..','..','src','assets','kit','alley.webp')
    with tempfile.TemporaryDirectory() as t: p=os.path.join(t,'a.png'); im.save(p); subprocess.run(['cwebp','-quiet','-lossless','-z','9',p,'-o',out],check=True)
    ts='// Fichier écrit par design/kit/planche-ruelle.py : ne pas le modifier à la main.\n\n/** Sa hauteur (pixels) */\nexport const HIGH_ALLEY = '+str(HIGH)+';\n\n/** Le coin haut gauche de chaque matière */\nexport const CELLS_ALLEY: Readonly<Record<string, readonly [number, number]>> = '+json.dumps({n:cell(n) for n in ALL})+';\n\n/** Chaque image : coin haut gauche, largeur et hauteur */\nexport const SIGNS_ALLEY: Readonly<\n  Record<string, readonly [number, number, number, number]>\n> = '+json.dumps({n:tuple(int(v) for v in r) for n,r in SIGNS.items()})+';\n'
    f=os.path.join(HERE,'..','..','src','app','craft','cells-alley.ts'); open(f,'w').write(ts); subprocess.run(['npx','prettier','--write',f],check=True,cwd=os.path.join(HERE,'..','..'))
    print('PLANCHE',im.size,os.path.getsize(out)//1024,'Ko,',len(ALL),'matieres,',len(SIGNS),'images')
