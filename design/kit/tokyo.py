"""Le kit de Karaoke-cho : le septieme univers de l'editeur de cartes, un quartier de Tokyo la nuit.

    python3 design/kit/planche-karaoke.py                                (la planche, et ou est chaque matiere)
    Blender -b --factory-startup -P design/kit/tokyo.py                 -> src/assets/kit/karaoke.glb
    Blender -b --factory-startup -P design/kit/tokyo.py -- vignettes    -> src/assets/editor/objets/karaoke/ aussi

Memes regles, memes reperes et memes coupes que western.py et ruelle.py, dont il reprend les outils. Un habillage peut avoir
ses pieces a lui (Dress.form, src/app/craft/dresses-karaoke.ts) : « brut/… » en reserve et a la superette, « neon/… » la ou une
bande de lumiere court sous le plafond, « bois/… » pour les montants d'une piece a tatamis, « fer/… » dehors.
(tokyo.py, car design/karaoke/karaoke.py existe deja : c'est la carte officielle.)"""
import importlib.util,math,os,sys
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE); sys.path.insert(0,os.path.join(HERE,'..','decors'))
import bpy
import western
from castle import back,turned
from villa import E,across,along,around,imposte,mold,pan,sill
from western import Kit,H,TALL,STOREY,W0,W1,OPEN,ROOT,bake,listed
import objets_tokyo
def load(name,f):
    s=importlib.util.spec_from_file_location(name,os.path.join(HERE,f)); a=importlib.util.module_from_spec(s); s.loader.exec_module(a); return a
R=load('ruelle_tokyo','ruelle.py')   # (une copie a part : ses profils changent, pas les siens)
OUT=os.path.join(ROOT,'src','assets','kit','karaoke.glb'); PRE='karaoke/'
P={}
def piece(name):
    def go(f): k=Kit(); f(k); P[name]=k; return f
    return go
# ---- murs : des profils minces et droits ; dehors, un socle de beton, le carrelage et un joint a chaque etage
R.SKIRT=((0,E),(.1,E),(.112,0)); R.DADO=((.97,0),(.978,.024),(1.03,.024),(1.038,0)); R.FRIEZE=((3.26,0),(3.268,.03)); R.COVE=((3.268,.03),(TALL,.03)); R.FIELD=FIELD=3.26
R.BASE=((0,E),(.32,E),(.345,0)); LIP=STOREY-.004; R.FOOT=((-.004,E),(.05,E),(.062,0)); R.BAND=((3.65,0),(3.66,.02),(LIP,.02),(LIP,0),(STOREY,0)); R.TOP=TOP=3.65
def skin(k,x0,x1,out,y0=0,y1=9):
    part=lambda a,b,slot,top:min(b,y1)-max(a,y0)>1e-6 and pan(k,x0,x1,max(a,y0),min(b,y1),H,slot,top)
    if out: foot=R.FOOT if out=='haut' else R.BASE; mold(k,x0,x1,foot,'base',.12 if out=='haut' else .4,y0 or -1,y1); part(foot[-1][0],TOP,'siding',TOP); mold(k,x0,x1,R.BAND,'band',.25,y0,y1); return
    mold(k,x0,x1,R.SKIRT,'skirt',.2,y0,y1); part(.112,.97,'low',1); mold(k,x0,x1,R.DADO,'dado',.2,y0,y1); part(1.038,FIELD,'high',FIELD); mold(k,x0,x1,R.FRIEZE,'crown',.22,y0,y1); mold(k,x0,x1,R.COVE,'crown',.3,y0,y1)
def bare(k,x0,x1,out,y0=0,y1=9): R.bare(k,x0,x1,out,y0,y1)
STRIP=((3.1,0),(3.11,.045),(3.19,.045),(3.2,0))
def lit(k,x0,x1,out,y0=0,y1=9):
    """un mur nu, et un tube derriere sa gouttiere, sous le plafond"""
    bare(k,x0,x1,out,y0,y1); mold(k,x0,x1,STRIP,'neon',.3,y0,y1)
BEAM=((2.17,0),(2.18,.028),(2.25,.028),(2.26,0)); HEAD=((3.27,0),(3.28,.034),(TALL,.034))
def timber(k,x0,x1,out,y0=0,y1=9):
    """une ossature de bois : un montant par metre, une lisse a hauteur de porte, et une sous le plafond"""
    bare(k,x0,x1,out,y0,y1); a,b=max(.145,y0),min(3.27,y1)
    for x in(0,1,2):
        l,r=max(x0,x-.03),min(x1,x+.03)
        if r-l<.01 or b-a<.01: continue
        k.box((l,a,H),(r,b,H+.03),'trim','NTB'+('W' if x==0 or l>x-.02 else '')+('E' if x==2 or r<x+.02 or x1<1.5 and x==1 else ''),cut=2)
    mold(k,x0,x1,BEAM,'dado',.2,y0,y1); mold(k,x0,x1,HEAD,'crown',.3,y0,y1)
# ---- ouvertures : celles du western, au centimetre ; un cadre de metal mince
THIN=((0,.045),(.06,.045),(.06,0)); W=.05
def door(k,out,wall=skin):
    y=OPEN['porte'][1]; slot='casing' if out else 'trim'; top=y+.28
    wall(k,0,W0-W,out); wall(k,W1+W,2,out); wall(k,W0-W,W1+W,out,top+W); along(k,[(W0,0),(W0,1.4),(W0,y)],THIN,slot); along(k,[(W1,y),(W1,1.4),(W1,0)],THIN,slot); along(k,[(W0,y),(W0,top),(W1,top),(W1,y)],THIN,slot,0); imposte(k,slot,y,top)
def window(k,out,y0,y1,wall=skin):
    slot='casing' if out else 'trim'; wall(k,0,W0-W,out); wall(k,W1+W,2,out); wall(k,W0-W,W1+W,out,y1+W); wall(k,W0-W,W1+W,out,0,y0-.05); along(k,R.rim(y0,y1),THIN,slot); sill(k,y0,slot,.075,.05,.065)
def shop(k,out):
    """la vitrine d'un magasin : du verre du sol au linteau, et une bande de lumiere au-dessus ; ce qui se brise est a part (src/app/render/karaoke-glass.ts)"""
    y=R.OPEN_BAY; s='casing'; skin(k,0,W0-W,out); skin(k,W1+W,2,out); skin(k,W0-W,W1+W,out,3.57)
    import villa
    q=Kit(); villa.glasshouse(q,False,lambda *a:None); [k.face(p,s,u) for p,t,u in q.f if t in('iron','trim')]
    k.box((W0-.06,3.19,H),(W1+.06,3.2,H+.07),s,'N',cut=2); k.box((W0-.06,3.2,H),(W1+.06,3.54,H+.055),'neon','NTB',cut=2); k.box((W0-.06,3.54,H),(W1+.06,3.58,H+.07),s,'N',cut=2)
def bay(k,wall): import villa; q=Kit(); villa.glasshouse(q,False,wall); [k.face(p,'trim' if s=='iron' else s,u) for p,s,u in q.f]
for pre,out in(('facade',True),('haut/facade','haut')):
    piece(pre)(lambda k:skin(k,0,1,out)); piece(pre+'-porte')(lambda k:door(k,out)); piece(pre+'-arche')(lambda k:R.arcade(k,out,skin,THIN)); piece(pre+'-baie')(lambda k:shop(k,out))
    for name in('fenetre','vitre'): piece(pre+'-'+name)(lambda k:window(k,out,*OPEN[name]))
for pre,wall,top in(('',skin,FIELD),('brut/',bare,3),('neon/',lit,3.05),('bois/',timber,3)):
    piece(pre+'mur')(lambda k:wall(k,0,1,False)); piece(pre+'mur-porte')(lambda k:door(k,False,wall)); piece(pre+'mur-arche')(lambda k:R.arcade(k,False,wall,THIN,top)); piece(pre+'mur-baie')(lambda k:bay(k,wall))
    for name in('fenetre','vitre'): piece(pre+'mur-'+name)(lambda k:window(k,False,*OPEN[name],wall))
# ---- angles sortants (quart x > 0, z > 0), et le mur devant un plancher coupe
def flats(*rows): return lambda q:[pan(q,0,H,a,b,H,s,t) for a,b,s,t in rows]
def both(k,f): f(k); across(k,f)
@piece('angle')
def _(k):
    both(k,flats((.112,.97,'low',1),(1.038,FIELD,'high',FIELD)))
    for line,s,v in((R.SKIRT,'skirt',.2),(R.DADO,'dado',.2),(R.FRIEZE,'crown',.22),(R.COVE,'crown',.3),(((TALL,.03),(TALL,0),(STOREY,0)),'crown',.45)): around(k,line,s,v)
def plain(k,*lines): around(k,R.BOARD,'skirt',.2); both(k,flats((.145,1,'low',3),(1,STOREY,'high',5))); [around(k,l,s,.3) for l,s in lines]
piece('brut/angle')(lambda k:plain(k)); piece('neon/angle')(lambda k:plain(k,(STRIP,'neon')))
@piece('bois/angle')
def _(k):   # un poteau d'angle
    plain(k,(BEAM,'dado'),(HEAD+((TALL,0),),'crown')); r=H+.03; both(k,lambda q:(q.quad((H-.05,.145,r),(r,.145,r),(r,3.27,r),(H-.05,3.27,r),'trim',cut=2),q.quad((H-.05,.145,H),(H-.05,.145,r),(H-.05,3.27,r),(H-.05,3.27,H),'trim',cut=2)))
@piece('angle-facade')
def _(k):   # une corniere de metal, du sol au toit ; elle prend la couvertine d'un mur bas
    r=H+.045; b=-.002
    def side(q): q.quad((b,0,r),(r,0,r),(r,STOREY,r),(b,STOREY,r),'corner',u0=.05,v0=.02,cut=2); q.quad((b,0,H-.01),(b,0,r),(b,STOREY,r),(b,STOREY,H-.01),'corner',u0=.05,v0=.02,cut=2)
    both(k,side); k.quad((0,STOREY,r),(r,STOREY,r),(r,STOREY,0),(0,STOREY,0),'corner',v0=.05)
piece('bande')(lambda k:mold(k,0,1,((TALL,.03),(TALL,0),(STOREY,0),(STOREY,E)),'crown',.47))
for pre in('brut/','neon/','bois/'): piece(pre+'bande')(lambda k:(pan(k,0,1,TALL,STOREY,H,'high',5),pre=='bois/' and mold(k,0,1,((TALL,.034),(TALL,0)),'crown',.3),mold(k,0,1,((STOREY,0),(STOREY,E)),'skirt',.2)))
# ---- sous un toit plat (src/app/craft/cornices.ts) : un filet de neon entre un larmier et la gouttiere
LINES=(((3.44,0),(3.46,.07),(3.5,.07)),'corner',.2),(((3.5,.07),(3.503,.1),(3.565,.1),(3.568,.07)),'neon',.3),(((3.568,.07),(3.58,.16),(3.7,.16),(3.7,.13),(3.72,.13),(STOREY+.003,.04)),'corner',.45)
@piece('corniche-toit')
def _(k): [mold(k,0,1,l,s,v) for l,s,v in LINES]; y=STOREY+.003; k.quad((0,y,H+.04),(1,y,H+.04),(1,STOREY,0),(0,STOREY,0),'corner',v0=.05,cut=2)
@piece('corniche-toit-angle')
def _(k): [around(k,l,s,v) for l,s,v in LINES]; y,r=STOREY+.003,H+.04; both(k,lambda q:q.face([(0,STOREY,0),(0,y,r),(r,y,r)],'corner',[(.05,.27),(.05,.05),(.27,.05)]))
@piece('corniche-toit-bout')
def _(k): F=[(0,y,H+e) for l,_,_ in LINES for y,e in l[:-1]]+[(0,STOREY+.003,H+.04),(0,STOREY+.003,H)]; k.face(F,'corner',[(.1+z-H,4-y) for _,y,z in F])
# ---- couvertines et parapet de beton ; fers
def slab(k,y0,y1,o,x=1): k.box((0,y0,-H-o),(x,y1,H+o),'base','EW',cut=2)
piece('chaperon')(lambda k:slab(k,2.98,3.08,.03)); piece('chaperon-angle')(lambda k:k.box((-H-.05,2.96,-H-.05),(H+.05,3.11,H+.05),'base'))
@piece('parapet')
def _(k): side=lambda q:pan(q,0,1,0,.84,H,'base',.84); side(k); back(k,side,1); slab(k,.84,.9,.03)
@piece('parapet-angle')
def _(k): k.box((-.215,0,-.215),(.215,.86,.215),'base','TB'); k.box((-.25,.86,-.25),(.25,.96,.25),'base')
for n in('balustrade','potelet','frise','fer/escalier','fer/rampe-o','fer/rampe-e'): P[n]=R.P[n]
P['rampe-o'],P['rampe-e']=R.P['fer/rampe-o'],R.P['fer/rampe-e']   # une rampe de tube, dedans aussi
@piece('poteau')
def _(k): k.box((-.17,0,-.17),(.17,.16,.17),'base','B'); k.box((-.11,.16,-.11),(.11,3.24,.11),'rail','TB',cut=2); k.box((-.15,3.24,-.15),(.15,TALL,.15),'rail','T')
@piece('escalier')
def _(k): R.flight(k,'low','step',.045); R.flanks(k,-.2,.05,.02,-.06)   # un limon d'acier plat
# ---- le battant coulisse (src/app/render/craft-doors.ts) : un cadre d'aluminium, du verre depoli, une barre pour le tirer
@piece('battant')
def _(k):   # ferme le long de x, a partir de x = 0
    w,z,y0,y1=.82,.022,.02,2.47; s=.06
    k.box((0,y0,-z),(s,y1,z),'leaf','B',cut=2); k.box((w-s,y0,-z),(w,y1,z),'leaf','B',cut=2)
    for a,b in((y0,.2),(1,1.06),(y1-.07,y1)): k.box((s,a,-z),(w-s,b,z),'leaf','EW'+('B' if a<.1 else ''),cut=2)
    for a,b in((.2,1),(1.06,y1-.07)):
        F=[(s,a),(w-s,a),(w-s,b),(s,b)]; U=[(.1+x,2-(y-a)*.99-.05) for x,y in F]; k.face([(x,y,.006) for x,y in F],'glass',U); k.face([(x,y,-.006) for x,y in F][::-1],'glass',U[::-1])
    k.box((w-.05,.8,-z-.03),(w-.02,1.3,z+.03),'iron','')
# ---- le cadre d'une enseigne, la chaine d'un lustre, le faitage d'un toit choisi a la main
def recast(n,k,**to): q=Kit(); [q.face(p,to.get(s,s),u) for p,s,u in k.f]; P[n]=q
recast('panneau',western.P['panneau'],corner='rail'); recast('chaine',western.P['chaine'],eave='iron')
for n in('toit-bas','toit-cote-o','toit-cote-e','toit-coin-o','toit-coin-e','faitage'): P[n]=R.P[n]
# ---- les objets
sheet=lambda:load('planche_karaoke','planche-karaoke.py')
ALL=listed('karaoke-pieces.mjs'); MADE=objets_tokyo.MADE; RENAMED={'chat-ruelle':'chat'}; BOARD='panneau'; TAIL=[('tete-chat',(0,.35,.05)),('queue-chat',(0,.05,-.15))]
# (« panneau » est aussi le nom d'une piece : sur un toit, il en change)
L=[n for n in ALL if n not in MADE and n not in('chat','panneau-toit')]; TAKEN=L+[*RENAMED,BOARD]+[n for n,_ in TAIL]
def shorter():
    """la planche du kit est plus courte : chaque image a change de place"""
    a=sheet(); lost=set()
    for o in bpy.data.objects:
        if o.type!='MESH' or not o.name.startswith(PRE) or o.name.removeprefix(PRE) in P or not o.data.uv_layers: continue
        uv=o.data.uv_layers[0].data
        for f in o.data.polygons:
            Q=[(uv[i].uv[0]*1024,(1-uv[i].uv[1])*2048) for i in f.loop_indices]; cx,cy=(sum(q[k] for q in Q)/len(Q) for k in(0,1)); to=a.moved(cx,cy)
            if to is None: lost.add(o.name); to=(cx,cy%384)
            for i,(x,y) in zip(f.loop_indices,Q): uv[i].uv=((x+to[0]-cx)/1024,1-(y+to[1]-cy)/a.HIGH)
    print('IMAGES PERDUES',sorted(lost))
def retouched():
    from mathutils import Matrix
    D=bpy.data.objects
    for q,(x,y,z) in TAIL: D[PRE+q].data.transform(Matrix.Translation((x,-z,y)))
    bpy.ops.object.select_all(action='DESELECT'); [D[PRE+q].select_set(True) for q in('chat-ruelle',*[c for c,_ in TAIL])]; bpy.context.view_layer.objects.active=D[PRE+'chat-ruelle']; bpy.ops.object.join()
    for a,b in RENAMED.items(): D[PRE+a].name=PRE+b
    for v in D[PRE+'pilier'].data.vertices: v.co.z-=1.81 if v.co.z>2.6 else 0   # (sur la carte, il porte un portique)
    for n,k in(('fourneau',.5),('pieuvre',.6)): D[PRE+n].data.transform(Matrix.Scale(k,4))
    for n in('pieuvre','fauteuils'):   # (poses par terre)
        o=D[PRE+n]; low=min(v.co.z for v in o.data.vertices)
        for v in o.data.vertices: v.co.z-=low
def more(sc):
    import pancartes
    next(o for o in bpy.data.objects if o.name.startswith(PRE+BOARD+'.')).name=PRE+'panneau-toit'
    shorter(); retouched(); a=sheet(); [pancartes.made(sc,PRE+n,f,a) for n,f in MADE.items()]
def pictures(sc):
    """celles de docs/images/decors/karaoke, en 128 px ; et la meme vue pour ce qui est fait ici"""
    import vignettes
    out=os.path.join(ROOT,'src','assets','editor','objets','karaoke'); docs=os.path.join(ROOT,'docs','images','decors','karaoke'); os.makedirs(out,exist_ok=True); [os.remove(os.path.join(out,f)) for f in os.listdir(out)]
    for n in[*L,'panneau-toit']: vignettes.small(os.path.join(docs,(BOARD if n=='panneau-toit' else n)+'.webp'),os.path.join(out,n+'.webp'))
    vignettes.shoot(sc,[(n,-.4 if n in objets_tokyo.HUNG else .52) for n in[*MADE,'chat']],os.path.join(ROOT,'src','assets','kit','karaoke.webp'),out,PRE)
if __name__=='__main__':
    bake(P,TAKEN,'karaoke',OUT,PRE,more)
    if 'vignettes' in sys.argv: pictures(bpy.context.scene)
