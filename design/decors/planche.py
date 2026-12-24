"""Ce que les planches de textures ont en commun : ranger des images dans la place libre, et peindre affiches et tableaux en gros pixels.
Sans Pillow, seul le rangement sert (Blender n'en a pas besoin de plus)."""
def shelves(sizes,y,width=1024,x=0,gap=2,bottom=1024):
    """range des images (nom : (largeur, hauteur)) en rayons, a partir de la ligne y"""
    out={}; at,row=x,0
    for n,(w,h) in sorted(sizes.items(),key=lambda q:(-q[1][1],-q[1][0],q[0])):
        if at+w>width: y+=row+gap; at,row=x,0
        assert y+h<=bottom,f'la planche est pleine : {n}'
        out[n]=(at,y,w,h); at+=w+gap; row=max(row,h)
    return out
class Painter:
    """font(taille) : la police du lieu ; noise : 64 x 64 valeurs de 0 a 1"""
    def __init__(s,im,signs,noise,font):
        from PIL import ImageDraw
        s.im=im; s.px=im.load(); s.signs=signs; s.noise=noise; s.font=font; s.d=ImageDraw.Draw(im); s.d.fontmode='1'
    def N(s,x,y,k=1): return s.noise[int(y//k)%64][int(x//k)%64]
    def tone(s,c,k): c=tuple(int(c[i:i+2],16) for i in(1,3,5)); return tuple(max(0,min(255,int(v*k))) for v in c)
    def fill(s,n,c,amp=.12,k=3,edge=None,wide=2):
        x,y,w,h=s.signs[n]
        for j in range(h):
            for i in range(w): s.px[x+i,y+j]=s.tone(c,1-amp/2+amp*s.N(i,j,k))
        if edge: s.d.rectangle((x,y,x+w-1,y+h-1),outline=edge,width=wide)
    def planks(s,n,c,step=11,edge=None):
        x,y,w,h=s.signs[n]
        for j in range(h):
            for i in range(w): s.px[x+i,y+j]=s.tone(c,.72 if j%step==0 else .90+.16*s.N(i//5,j))
        if edge: s.d.rectangle((x,y,x+w-1,y+h-1),outline=edge,width=2)
    def worn(s,n,k=.10):
        """du papier vieilli : des trous de ver, des coins manges"""
        x,y,w,h=s.signs[n]
        for j in range(h):
            for i in range(w):
                e=min(i,j,w-1-i,h-1-j)
                if e<2 and s.N(i+j,j-i,2)<k*4: s.px[x+i,y+j]=(72,52,38)
                elif s.N(i,j,3)>1-k*.35: s.px[x+i,y+j]=tuple(int(v*.84) for v in s.px[x+i,y+j])
    def lines(s,n,rows,y0=None,gap=2,ink='#3a2214',shade=None):
        """rows : (texte, taille[, couleur]) centres l'un sous l'autre ; un texte trop large rapetisse"""
        x,y,w,h=s.signs[n]; put=[]
        for r in rows:
            t,z,c=(*r,ink)[:3]
            while z>7 and s.d.textlength(t,font=s.font(z))>w-8: z-=1
            put.append((t,s.font(z),c,s.d.textbbox((0,0),t,font=s.font(z))))
        tall=sum(b[3]-b[1]+gap for *_,b in put)-gap; at=y+((h-tall)//2 if y0 is None else y0)
        for t,f,c,b in put:
            X=x+(w-(b[2]-b[0]))//2-b[0]; Y=at-b[1]
            if shade: s.d.text((X+1,Y+1),t,font=f,fill=shade)
            s.d.text((X,Y),t,font=f,fill=c); at+=b[3]-b[1]+gap
        return at-y
    def rect(s,n,a,b,c,e,col,out=None): x,y,_,_=s.signs[n]; s.d.rectangle((x+a,y+b,x+c,y+e),fill=col,outline=out)
    def oval(s,n,a,b,c,e,col,out=None): x,y,_,_=s.signs[n]; s.d.ellipse((x+a,y+b,x+c,y+e),fill=col,outline=out)
    def poly(s,n,P,col): x,y,_,_=s.signs[n]; s.d.polygon([(x+a,y+b) for a,b in P],fill=col)
    def line(s,n,P,col,w=1): x,y,_,_=s.signs[n]; s.d.line([(x+a,y+b) for a,b in P],fill=col,width=w)
def fitted(sizes,y,width=1024,bottom=1024,gap=2):
    """range des images dans les moindres trous : essaie plusieurs ordres et garde le plus bas"""
    best=None
    for order in(lambda w,h:(-h,-w),lambda w,h:(-max(w,h),-w*h),lambda w,h:(-w*h,-h),lambda w,h:(-w,-h),lambda w,h:(-w-h,-h)):
        for score in(lambda a,b,c,d,W,H:(b+H,a),lambda a,b,c,d,W,H:(b+H,min(c-W,d-H)),lambda a,b,c,d,W,H:(min(c-W,d-H),b)):
            free=[(0,y,width+gap,99999)]; out={}
            for n,(w,h) in sorted(sizes.items(),key=lambda q:(order(*q[1]),q[0])):
                W,H=w+gap,h+gap; a,b=min((score(a,b,c,d,W,H),(a,b)) for a,b,c,d in free if c>=W and d>=H)[1]; out[n]=(a,b,w,h); cut=[]
                for p,q,c,d in free:
                    if a>=p+c or p>=a+W or b>=q+d or q>=b+H: cut.append((p,q,c,d)); continue
                    if a>p: cut.append((p,q,a-p,d))
                    if p+c>a+W: cut.append((a+W,q,p+c-a-W,d))
                    if b>q: cut.append((p,q,c,b-q))
                    if q+d>b+H: cut.append((p,b+H,c,q+d-b-H))
                cut=list(dict.fromkeys(cut)); free=[r for i,r in enumerate(cut) if not any(i!=j and s[0]<=r[0] and s[1]<=r[1] and s[0]+s[2]>=r[0]+r[2] and s[1]+s[3]>=r[1]+r[3] for j,s in enumerate(cut))]
            low=max(b+h for _,b,_,h in out.values())
            if best is None or low<best[0]: best=low,out
    assert best[0]<=bottom,f'la planche est pleine : {best[0]} au lieu de {bottom}'
    return best[1]
