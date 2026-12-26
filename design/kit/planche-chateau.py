"""La planche du kit du chateau : celle de design/castle/atlas.png (1024 x 1024), plus les matieres du kit dans les quatre cases libres.
    python3 design/kit/planche-chateau.py   -> src/assets/kit/castle.webp et src/app/craft/cells-castle.ts (ou se trouve chaque matiere)
La planche garde ses places : les objets de design/decors/castle.glb s'y retrouvent tels quels."""
import json,os,random,subprocess,sys,tempfile
HERE=os.path.dirname(os.path.abspath(__file__)); CASTLE=os.path.join(HERE,'..','castle'); sys.path.insert(0,CASTLE)
import atlas
from atlas import CELLS
OWN=['timber','stars','wainscot','stucco']   # les matieres propres au kit
ALL=list(CELLS)+OWN; assert len(ALL)<=80
def cell(n):
    i=ALL.index(n); return atlas.cell(n) if i<len(CELLS) else ((i-64)*64,256)
def paint(px):
    """64 px pour 2 m ; chaque bord rejoint celui d'en face"""
    random.seed(23); R=random.random; G=[[R() for _ in range(64)] for _ in range(64)]; N=lambda x,y,s=1:G[int(y//s)%64][int(x//s)%64]
    h=lambda c:tuple(int(c[i:i+2],16) for i in(1,3,5)); mul=lambda c,k:tuple(max(0,min(255,int(v*k))) for v in c)
    def put(n,f):
        X,Y=cell(n)
        for y in range(64):
            for x in range(64): px[X+x,Y+y]=f(x,y)
    cream=lambda x,y:mul(h('#e6d8ba'),.93+.06*N(x,y,8)+.05*N(x,y))
    put('stucco',cream)
    def timber(x,y):   # des pans de bois : un poteau par metre, une sabliere, une croix sur deux
        a,b=x%32,y; wood=lambda k:mul(h('#6b4a36'),k*(.8+.3*N(x//5,y)))
        if b<5 or a<5: return wood(.72 if b==4 or a==4 else 1.06 if b==0 or a==0 else 1)
        u,v=a-5,b-5; d=min(abs(v-u*59/27),abs(v-(27-u)*59/27)) if x>=32 else abs(v-29)*1.6
        if d<4.5: return wood(.74 if d>3.6 else 1)
        return mul(cream(x,y),.86 if a==5 or b==5 else 1)
    put('timber',timber)
    S=[(9,12,2),(41,7,1),(27,30,1),(55,24,2),(14,47,1),(38,52,2),(60,57,1),(5,33,1),(48,40,1)]
    def stars(x,y):
        for a,b,r in S:
            dx,dy=abs(x-a),abs(y-b)
            if dx+dy<=r and(dx==0 or dy==0): return h('#ffe08a') if dx+dy<r or r==1 else h('#d9a53c')
        return mul(h('#2f3a72'),.82+.16*N(x,y,7)+.1*N(x,y,2))
    put('stars',stars)
    def wainscot(x,y):   # des panneaux d'un demi-metre de large, d'un metre de haut
        a,b=x%16,y%32; k=.84+.22*N(x,y//7)
        if a==0 or b==0: return mul(h('#3c2a22'),k)
        if a==1 or b==1: return mul(h('#8a6246'),k)
        if a in(4,13) and 4<=b<=27 or b in(4,27) and 4<=a<=13: return mul(h('#442f26'),k)
        if a in(5,) and 5<=b<=26 or b==26 and 5<=a<=12: return mul(h('#8a6246'),k)
        return mul(h('#6e4c38'),k)
    put('wainscot',wainscot)
    # deux pierres de l'atlas ont des rangs de 12 px : il en restait un de 4 px tous les 2 m. Cinq rangs pleins, le dernier decale pour ne pas aligner ses joints sur le premier
    for n in('keep','tower'):
        X,Y=cell(n); old=[[px[X+x,Y+y] for x in range(64)] for y in range(64)]; tops=[0,13,26,39,52,64]
        for r,(a,b) in enumerate(zip(tops,tops[1:])):
            for y in range(a,b):
                o=y-a; src=old[r*12+(o if o<6 else o-(b-a-12))]
                for x in range(64): px[X+x,Y+y]=src[(x+(12 if r==4 else 0))%64]
if __name__=='__main__':
    from PIL import Image
    im=Image.open(os.path.join(CASTLE,'atlas.png')).convert('RGB'); assert im.size==(1024,1024); paint(im.load())
    out=os.path.join(HERE,'..','..','src','assets','kit','castle.webp')
    with tempfile.TemporaryDirectory() as t: p=os.path.join(t,'a.png'); im.save(p); subprocess.run(['cwebp','-quiet','-lossless','-z','9',p,'-o',out],check=True)
    if len(sys.argv)>1: im.crop((768,256,1024,320)).resize((1024,256),0).save(sys.argv[1])
    signs={n:tuple(int(v) for v in r) for n,r in atlas.SIGNS.items()}
    ts='// Fichier écrit par design/kit/planche-chateau.py : ne pas le modifier à la main.\n\n/** Le coin haut gauche de chaque matière */\nexport const CELLS_CASTLE: Readonly<Record<string, readonly [number, number]>> = '+json.dumps({n:cell(n) for n in ALL})+';\n\n/** Chaque enseigne : coin haut gauche, largeur et hauteur */\nexport const SIGNS_CASTLE: Readonly<\n  Record<string, readonly [number, number, number, number]>\n> = '+json.dumps(signs)+';\n'
    f=os.path.join(HERE,'..','..','src','app','craft','cells-castle.ts'); open(f,'w').write(ts); subprocess.run(['npx','prettier','--write',f],check=True,cwd=os.path.join(HERE,'..','..'))
    print('PLANCHE',im.size,os.path.getsize(out)//1024,'Ko,',len(ALL),'matieres,',len(signs),'images')
