"""La planche du kit western : celle de la ville (design/town/atlas.png), et ses propres enseignes dans la place libre du bas.
    python3 design/kit/enseignes.py   -> design/kit/planche.png, src/assets/kit/western.webp et src/app/craft/cells.ts (ou se trouve chaque matiere)"""
import json,os,random,subprocess,sys
HERE=os.path.dirname(os.path.abspath(__file__)); TOWN=os.path.join(HERE,'..','town'); sys.path.insert(0,TOWN)
import atlas
from atlas import CELLS,MORE,cell
from PIL import Image,ImageDraw,ImageFont
BOARDS=[  # nom, taille, texte, corps, fond, encre, ombre, cadre, sous-titre
 ('soif',(300,44),'À LA DERNIÈRE SOIF',25,'#5e2a1c','#ffce5a','#24100a','#e2ac48',None),
 ('relais',(300,44),'RELAIS & DILIGENCES',22,'#2f4a5e','#f6e3b0','#101c26','#e2ac48',None),
 ('gustave',(256,44),'CHEZ GUSTAVE',26,'#44632f','#f6e3b0','#1c2a12','#e2ac48',None),
 ('ecurie',(150,40),'ÉCURIE',25,'#f1e6cc','#8a2f22','#cdb890','#8a2f22',None),
 ('cave',(110,34),'LA CAVE',18,'#3a2a20','#e8c06a','#120a06','#8a5a34',None),
 ('cuisine',(120,34),'CUISINE',19,'#e9dcb4','#3f7468','#b8a878','#3f7468',None),
 ('telegraphe',(190,44),'TÉLÉGRAPHE',21,'#f4efe4','#2f4a6e','#cfc4a8','#2f4a6e','un mot, un sou'),
 ('bazar',(170,44),'BAZAR',26,'#7a3a6a','#ffe0a0','#2c1024','#e2ac48',None),
 ('bains',(170,44),'BAINS',22,'#e4eef0','#2f6a7e','#a8c4c8','#2f6a7e','eau tiède, avec insistance'),
 ('pesee',(190,44),"PESÉE D'OR",22,'#2a2322','#ffce5a','#000000','#e2ac48',None),
 ('concession',(300,44),'CONCESSION N° 13',25,'#6a3f22','#f6e3b0','#24140a','#3a2214',None),
 ('chambres',(130,34),'CHAMBRES',17,'#f1e6cc','#5a3a72','#cdb890','#5a3a72',None),
 ('puits',(150,44),'PUITS',18,'#8a5a34','#fbe8c0','#3a2214','#3a2214','descendre à ses frais'),
 ('menu',(110,90),None,0,'#26332e',None,None,'#8a5a34',None),
 ('retard',(120,70),None,0,'#f1e6cc',None,None,'#8a2f22',None),
]
if __name__=='__main__':
    im=Image.open(os.path.join(TOWN,'atlas.png')).convert('RGB'); d=ImageDraw.Draw(im); px=im.load(); random.seed(7); R=random.random
    face=lambda n:ImageFont.truetype('/System/Library/Fonts/Supplemental/Rockwell.ttc',n,index=2) if os.path.exists('/System/Library/Fonts/Supplemental/Rockwell.ttc') else ImageFont.load_default(n)
    h=lambda c:tuple(int(c[i:i+2],16) for i in(1,3,5)); mul=lambda c,k:tuple(max(0,min(255,int(v*k))) for v in c)
    X,Y,row,where=0,836,0,{}
    for name,(w,hh),t,size,bg,ink,shade,frame,sub in BOARDS:
        if X+w>1024: X=0; Y+=row+2; row=0
        assert Y+hh<=1024,name
        b=h(bg); N=[[R() for _ in range(64)] for _ in range(64)]
        for j in range(hh):
            for i in range(w): px[X+i,Y+j]=mul(b,.8 if j%9==0 else .93+.12*N[(j//1)%64][(i//5)%64])
        d.rectangle((X,Y,X+w-1,Y+hh-1),outline=frame,width=2); mid=lambda s,f:X+(w-(d.textbbox((0,0),s,font=f)[2]+d.textbbox((0,0),s,font=f)[0]))//2
        if t:
            f=face(size); q=d.textbbox((0,0),t,font=f); y=Y+(hh-q[3]-q[1])//2-(6 if sub else 0); d.text((mid(t,f)+1,y+2),t,font=f,fill=shade); d.text((mid(t,f),y),t,font=f,fill=ink)
            if sub: f=face(11); d.text((mid(sub,f),Y+hh-15),sub,font=f,fill=ink)
        lines={'menu':[('CE SOIR',14,'#f6e3b0'),('soupe',11,'#e8e0d0'),('à la grimace',11,'#e8e0d0'),('DEMAIN',14,'#f6e3b0'),('idem',11,'#e8e0d0')],'retard':[('DILIGENCES',13,'#8a2f22'),('de 9 h : vers midi',10,'#3a2a20'),('de midi : demain',10,'#3a2a20'),('de demain : rien',10,'#3a2a20')]}.get(name,[])
        y=Y+8
        for s,k,c in lines: f=face(k); d.text((mid(s,f),y),s,font=f,fill=c); y+=k+4
        where[name]=(X,Y,w,hh); X+=w+2; row=max(row,hh)
    im.save(os.path.join(HERE,'planche.png')); OUT=os.path.join(HERE,'..','..','src','assets','kit'); os.makedirs(OUT,exist_ok=True); subprocess.run(['cwebp','-quiet','-lossless','-z','9',os.path.join(HERE,'planche.png'),'-o',os.path.join(OUT,'western.webp')],check=True); print('PLANCHE',Y+row,where)
    signs={**{n:tuple(int(v) for v in r) for n,r in atlas.SIGNS.items()},**where}
    out='// Fichier écrit par design/kit/enseignes.py : ne pas le modifier à la main.\n\n/** Le côté de la planche, et celui d\'une matière (2 m), en pixels */\nexport const SHEET = 1024;\nexport const TILE = 64;\n\n/** Le coin haut gauche de chaque matière */\nexport const CELLS: Readonly<Record<string, readonly [number, number]>> = '+json.dumps({n:cell(n) for n in CELLS+MORE})+';\n\n/** Chaque enseigne : coin haut gauche, largeur et hauteur */\nexport const SIGNS: Readonly<\n  Record<string, readonly [number, number, number, number]>\n> = '+json.dumps(signs)+';\n'
    open(os.path.join(HERE,'..','..','src','app','craft','cells.ts'),'w').write(out)
