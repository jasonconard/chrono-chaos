"""La planche du kit de la tour : celle de design/tower/atlas.png (1024 x 2304), plus les matieres du kit dans les cases libres du bas.
    python3 design/kit/planche-tour.py   -> src/assets/kit/tower.webp et src/app/craft/cells-tower.ts (ou se trouve chaque matiere)
La planche garde ses places : les objets de design/decors/tower.glb s'y retrouvent tels quels."""
import json,math,os,random,subprocess,sys,tempfile
HERE=os.path.dirname(os.path.abspath(__file__)); TOWER=os.path.join(HERE,'..','tower'); sys.path.insert(0,TOWER)
import atlas
from atlas import CELLS,HIGH,LOW
OWN=['panel','gravel','asphalt','ribbon','slab']   # les matieres propres au kit
ALL=CELLS+OWN; assert len(ALL)<=96
def cell(n):
    i=ALL.index(n); return atlas.cell(n) if i<len(CELLS) else (i%16*64,LOW+(i-64)//16*64)
def paint(px):
    """64 px pour 2 m ; chaque bord rejoint celui d'en face"""
    random.seed(41); R=random.random; G=[[R() for _ in range(64)] for _ in range(64)]; N=lambda x,y,s=1:G[int(y//s)%64][int(x//s)%64]
    h=lambda c:tuple(int(c[i:i+2],16) for i in(1,3,5)); mul=lambda c,k:tuple(max(0,min(255,int(v*k))) for v in c)
    def put(n,f):
        X,Y=cell(n)
        for y in range(64):
            for x in range(64): px[X+x,Y+y]=f(x,y)
    def panel(x,y):   # des plaques de 1 m, un joint creux et son arete claire
        a,b=x%32,y%32
        if a==0 or b==0: return h('#8e918f')
        if a==1 or b==1: return h('#f4f3ee')
        return mul(h('#dedcd3'),(.97 if (a,b) in((4,4),(28,4),(4,28),(28,28)) else 1)*(.965+.05*N(x,y,4)+.02*(((x//32)+(y//32))%2)))
    put('panel',panel)
    put('gravel',lambda x,y:mul(h('#9a9890'),.74+.42*N(x,y)+(.12 if N(x+7,y+3)>.88 else 0)-(.18 if N(x+3,y+11)>.9 else 0)))
    put('asphalt',lambda x,y:mul(h('#54565c'),.86+.2*N(x,y)+.08*N(x,y,7)))
    def ribbon(x,y):   # un bandeau de verre fume : un montant par metre, un reflet
        if x%32 in(0,1): return h('#aab0b6')
        if y%32 in(0,31): return h('#6a727c')
        return mul(h('#33475c'),(1.28 if (x+y)%32 in(9,10,11,14) else 1)*(.94+.1*N(x,y,8)))
    put('ribbon',ribbon)
    put('slab',lambda x,y:mul(h('#a8a8a4'),(.8 if y%64==0 or x%64==0 else 1)*(.93+.07*N(x,y,6)+.05*N(x,y))))
if __name__=='__main__':
    from PIL import Image
    im=Image.open(os.path.join(TOWER,'atlas.png')).convert('RGB'); assert im.size==(1024,HIGH); paint(im.load())
    out=os.path.join(HERE,'..','..','src','assets','kit','tower.webp')
    with tempfile.TemporaryDirectory() as t: p=os.path.join(t,'a.png'); im.save(p); subprocess.run(['cwebp','-quiet','-lossless','-z','9',p,'-o',out],check=True)
    signs={n:tuple(int(v) for v in r) for n,r in atlas.SIGNS.items()}
    ts='// Fichier écrit par design/kit/planche-tour.py : ne pas le modifier à la main.\n\n/** La hauteur de la planche de la tour (pixels) */\nexport const HIGH_TOWER = '+str(HIGH)+';\n\n/** Le coin haut gauche de chaque matière */\nexport const CELLS_TOWER: Readonly<Record<string, readonly [number, number]>> = '+json.dumps({n:cell(n) for n in ALL})+';\n\n/** Chaque enseigne : coin haut gauche, largeur et hauteur */\nexport const SIGNS_TOWER: Readonly<\n  Record<string, readonly [number, number, number, number]>\n> = '+json.dumps(signs)+';\n'
    f=os.path.join(HERE,'..','..','src','app','craft','cells-tower.ts'); open(f,'w').write(ts); subprocess.run(['npx','prettier','--write',f],check=True,cwd=os.path.join(HERE,'..','..'))
    print('PLANCHE',im.size,os.path.getsize(out)//1024,'Ko,',len(ALL),'matieres,',len(signs),'images')
