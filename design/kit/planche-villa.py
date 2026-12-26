"""La planche du kit de la villa : celle de design/manor/atlas.png (1024 x 1280), telle quelle.
    python3 design/kit/planche-villa.py   -> src/assets/kit/manor.webp et src/app/craft/cells-manor.ts (ou se trouve chaque matiere)
La planche garde ses places : les objets de design/decors/manor.glb s'y retrouvent tels quels."""
import json,os,subprocess,sys
HERE=os.path.dirname(os.path.abspath(__file__)); MANOR=os.path.join(HERE,'..','manor'); sys.path.insert(0,MANOR)
import atlas
if __name__=='__main__':
    from PIL import Image
    src=os.path.join(MANOR,'atlas.png'); size=Image.open(src).size; assert size==(1024,atlas.HIGH)
    out=os.path.join(HERE,'..','..','src','assets','kit','manor.webp')
    subprocess.run(['cwebp','-quiet','-lossless','-z','9',src,'-o',out],check=True)
    signs={n:tuple(int(v) for v in r) for n,r in atlas.SIGNS.items()}
    ts='// Fichier écrit par design/kit/planche-villa.py : ne pas le modifier à la main.\n\n/** Sa hauteur (pixels) */\nexport const HIGH_MANOR = '+str(atlas.HIGH)+';\n\n/** Le coin haut gauche de chaque matière */\nexport const CELLS_MANOR: Readonly<Record<string, readonly [number, number]>> = '+json.dumps({n:atlas.cell(n) for n in atlas.CELLS})+';\n\n/** Chaque image : coin haut gauche, largeur et hauteur */\nexport const SIGNS_MANOR: Readonly<\n  Record<string, readonly [number, number, number, number]>\n> = '+json.dumps(signs)+';\n'
    f=os.path.join(HERE,'..','..','src','app','craft','cells-manor.ts'); open(f,'w').write(ts); subprocess.run(['npx','prettier','--write',f],check=True,cwd=os.path.join(HERE,'..','..'))
    print('PLANCHE',size,os.path.getsize(out)//1024,'Ko,',len(atlas.CELLS),'matieres,',len(signs),'images')
