"""La planche du kit de la Planete K : celle de design/planet/atlas.png (1024 x 1024), plus les matieres du kit dans son tiers vide.
    python3 design/kit/planche-planete.py   -> src/assets/kit/planet.webp et src/app/craft/cells-planet.ts (ou se trouve chaque matiere)
La planche garde ses places : les objets de design/decors/planet.glb s'y retrouvent tels quels."""
import importlib.util,json,math,os,random,subprocess,sys,tempfile
HERE=os.path.dirname(os.path.abspath(__file__)); PLANET=os.path.join(HERE,'..','planet'); sys.path.insert(0,PLANET)
_s=importlib.util.spec_from_file_location('atlas_planete',os.path.join(PLANET,'atlas.py')); atlas=importlib.util.module_from_spec(_s); _s.loader.exec_module(atlas); CELLS,HIGH=atlas.CELLS,atlas.HIGH; SIGNS=atlas.SIGNS   # (chaque univers a son « atlas »)
TOP=768; assert max(y+h for _,y,_,h in atlas.SIGNS.values())<=TOP
OWN='sand sandrip strata stratad form formd band ribs ribsd deckf mossy vaultw tarpw gangway'.split()   # les matieres propres au kit
ALL=CELLS+OWN
def cell(n): i=OWN.index(n) if n in OWN else 0; return (i%16*64,TOP+i//16*64) if n in OWN else atlas.cell(n)
def paint(px,src):
    """64 px pour 2 m ; chaque bord rejoint celui d'en face"""
    random.seed(77); R=random.random; G=[[R() for _ in range(64)] for _ in range(64)]; T=2*math.pi/64
    def N(x,y,s=1):   # un bruit qui se referme, lisse au-dela d'un pixel
        if s==1: return G[int(y)%64][int(x)%64]
        n=64//s; X,Y=x/s,y/s; i,j=int(X),int(Y); u,v=X-i,Y-j; u,v=u*u*(3-2*u),v*v*(3-2*v); g=lambda a,b:G[(b%n)*3%64][(a%n)*5%64]
        return (g(i,j)*(1-u)+g(i+1,j)*u)*(1-v)+(g(i,j+1)*(1-u)+g(i+1,j+1)*u)*v
    h=lambda c:tuple(int(c[i:i+2],16) for i in(1,3,5)); mul=lambda c,k:tuple(max(0,min(255,int(v*k))) for v in c); mix=lambda a,b,k:tuple(int(p+(q-p)*k) for p,q in zip(a,b))
    def put(n,f):
        X,Y=cell(n)
        for y in range(64):
            for x in range(64): px[X+x,Y+y]=f(x,y)
    put('sand',lambda x,y:mul(h('#d9a35a'),.92+.1*N(x,y,16)+.05*N(x,y)-(.2 if N(x+9,y+4)>.985 else 0)))
    def ripple(x,y):   # des rides de vent
        w=math.sin(T*(4*y+2.4*math.sin(T*x)+1.2*math.sin(T*2*x+1))); return mul(h('#d9a35a'),.94+.09*w+.05*N(x,y))
    put('sandrip',ripple)
    def strata(a,b,c,edge):   # des couches de roche ; elles se referment en haut et en bas
        L=[a,b,a,c,b,a,c,b]
        def f(x,y):
            q=(y+2.2*math.sin(T*x)+1.4*math.sin(T*3*x+2))%64; k=int(q//8)%8; e=q%8
            v=mul(h(L[k]),.92+.13*N(x,y,8)+.05*N(x,y)); return mul(h(edge),.9+.15*N(x,y)) if e<1 else mul(v,1.08) if e<2 else v
        return f
    put('strata',strata('#c9683f','#b5533a','#dc8a50','#8a3f3c')); put('stratad',strata('#7d4238','#6a3536','#8f5240','#4c2730'))
    def form(c,joint):   # du beton coffre : des planches couchees, des trous de tige
        def f(x,y):
            r=y//16; e=y%16
            if e==0: return mul(h(joint),.95+.1*N(x,y))
            if x%32==8 and e in(7,8) or x%32==9 and e in(7,8): return mul(h(joint),.8)
            return mul(h(c),(.92+.07*G[r*7%64][3]+.05*N(x//7,y)+.08*N(x,y,16))*(1.05 if e==1 else 1))
        return f
    put('form',form('#aaa394','#847d70')); put('formd',form('#6e6a68','#4e4a4c'))
    put('band',lambda x,y:mul(h('#c98b2e') if 20<=y<44 else h('#aaa394'),(.86 if y in(20,43) else 1)*(.9+.12*N(x,y,16)+.05*N(x,y)-(.2 if N(x,y,4)>.86 else 0))))
    def ribs(skin,bone):   # une cote d'os par metre, la peau tendue entre deux
        def f(x,y):
            a=abs((x%32)-16)
            if a>=13: return mul(h(bone),1.08-.09*(16-a)+.06*N(x,y,4))
            return mul(h(skin),(1.06-.022*a if a>5 else 1)*(.8+.3*N(x,y,8)+.06*N(x,y)))
        return f
    put('ribs',ribs('#3f7d92','#dcc08c')); put('ribsd',ribs('#3a2f52','#a58c78'))
    def deck(x,y):   # le sol du vaisseau : de grandes ecailles usees
        r=y//16; a=(x+(r%2)*16)%32-15.5; d=math.hypot(a,(y%16)*1.05); return mul(h('#4c6474') if d>14.5 and d<16.5 else h('#5f7f8c'),.88+.18*N(x,y,8)+.05*N(x,y))
    put('deckf',deck)
    put('mossy',lambda x,y:mix(mul(h('#5a4a68'),.85+.2*N(x,y,8)),mul(h('#6fae7a'),.85+.25*N(x,y)),1 if N(x,y,8)>.55 else .15))
    put('vaultw',lambda x,y:mul(h('#8a9296'),(.7 if y%8==0 else 1.12 if y%8<3 else .94)*(.92+.1*N(x,y,16)-(.25 if N(x,y,8)>.8 else 0))))
    put('tarpw',lambda x,y:mul(h('#8f8a58'),(1.05-.12*abs(math.sin(math.pi*x/16)))*(.92+.08*N(x,y,4))))
    put('gangway',lambda x,y:mul(h('#6d7680'),1.2 if x%16==0 or y%16==0 else .72 if (x%16+y%16)%4==0 else .5))
if __name__=='__main__':
    from PIL import Image
    src=Image.open(os.path.join(PLANET,'atlas.png')).convert('RGB'); assert src.size==(1024,HIGH); im=src.copy(); paint(im.load(),src)
    if len(sys.argv)>1: im.save(sys.argv[1]); print('ESSAI',im.size); sys.exit()
    out=os.path.join(HERE,'..','..','src','assets','kit','planet.webp')
    with tempfile.TemporaryDirectory() as t: p=os.path.join(t,'a.png'); im.save(p); subprocess.run(['cwebp','-quiet','-lossless','-z','9',p,'-o',out],check=True)
    signs={n:tuple(int(v) for v in r) for n,r in atlas.SIGNS.items()}
    ts='// Fichier écrit par design/kit/planche-planete.py : ne pas le modifier à la main.\n\n/** Sa hauteur (pixels) */\nexport const HIGH_PLANET = '+str(HIGH)+';\n\n/** Le coin haut gauche de chaque matière */\nexport const CELLS_PLANET: Readonly<Record<string, readonly [number, number]>> = '+json.dumps({n:cell(n) for n in ALL})+';\n\n/** Chaque image : coin haut gauche, largeur et hauteur */\nexport const SIGNS_PLANET: Readonly<\n  Record<string, readonly [number, number, number, number]>\n> = '+json.dumps({n:tuple(int(v) for v in r) for n,r in SIGNS.items()})+';\n'
    f=os.path.join(HERE,'..','..','src','app','craft','cells-planet.ts'); open(f,'w').write(ts); subprocess.run(['npx','prettier','--write',f],check=True,cwd=os.path.join(HERE,'..','..'))
    print('PLANCHE',im.size,os.path.getsize(out)//1024,'Ko,',len(ALL),'matieres,',len(signs),'images')
