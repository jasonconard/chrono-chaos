"""Le kit de la tour de bureaux : le deuxieme univers de l'editeur de cartes, dans l'esprit de la tour Kurosaki.

    python3 design/kit/planche-tour.py                                   (la planche, et ou est chaque matiere)
    Blender -b --factory-startup -P design/kit/tower.py                  -> src/assets/kit/tower.glb
    Blender -b --factory-startup -P design/kit/tower.py -- vignettes     -> src/assets/editor/objets/tower/ aussi

Memes regles, memes reperes et memes coupes que western.py : un mur de la tour se colle a un mur de saloon. Il n'y a ici
que les pieces dont la forme change ; pour les autres (sol, plafond, rives, barreaux, toit pentu), celles du western
servent, habillees par la tour (shapeOf, src/app/craft/rim-pieces.ts). « glass » : le chant d'une vitre. Rien n'est
transparent : une vitre de garde-corps se dessine par son contour et ses reflets, et les balles y passent."""
import importlib.util,math,os,subprocess,sys,tempfile
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE)
import bpy
import western
from western import Kit,H,TALL,STOREY,W0,W1,OPEN,ROOT,bake,listed
OUT=os.path.join(ROOT,'src','assets','kit','tower.glb'); PRE='tower/'; T=3.75   # ou commence la matiere d'un mur, en haut
P={}
def piece(name):
    def go(f): k=Kit(); f(k); P[name]=k; return f
    return go
def turned(k,f,go):
    """les faces que pose f, deplacees par go : un point -> un point"""
    q=Kit(); f(q); [k.face([go(*p) for p in pts],s,u) for pts,s,u in q.f]
def back(k,f,x1): turned(k,f,lambda x,y,z:(x1-x,y,-z))   # la meme chose, vue de l'autre cote
# ---- murs : lisses, une plinthe fine ; dehors, des panneaux entre un socle et un bandeau
INSIDE=((0,.1,'skirt',.012),(.1,1,'low',0),(1,TALL,'high',0))
OUTSIDE=((0,.18,'base',.012),(.18,3.42,'siding',0),(3.42,STOREY,'band',.035))
def skin(k,x0,x1,out,y0=0,y1=9):
    """la peau d'un mur entre deux hauteurs"""
    top=STOREY if out else TALL
    for a,b,slot,e in OUTSIDE if out else INSIDE:
        a,b=max(a,y0),min(b,y1)
        if b-a<1e-6: continue
        k.wall(x0,x1,a,b,H+e,slot,cut=1,top=0 if e else T)
        if e and(b<top-1e-6 or out): k.quad((x0,b,H+e),(x1,b,H+e),(x1,b,H),(x0,b,H),slot,cut=1)
        if e and a>1e-6: k.quad((x0,a,H),(x1,a,H),(x1,a,H+e),(x0,a,H+e),slot,cut=1)
def frame(k,out,y0,y1):
    """un cadre de metal, fin ; le tableau va jusqu'au milieu du mur, comme celui du western"""
    s='casing' if out else 'trim'; w,e=.055,.022; z=H+e; lo=max(0,y0-w) if y0 else 0
    for x0,x1,no in((W0-w,W0,'E'),(W1,W1+w,'W')): k.box((x0,lo,H-.01),(x1,y1+w,z),s,'NB'+no if not y0 else 'N'+no,cut=2)
    k.box((W0,y1,H-.01),(W1,y1+w,z),s,'NEWB',cut=2)
    k.quad((W0,y0,z),(W0,y0,0),(W0,y1,0),(W0,y1,z),s); k.quad((W1,y0,0),(W1,y0,z),(W1,y1,z),(W1,y1,0),s); k.quad((W1,y1,z),(W0,y1,z),(W0,y1,0),(W1,y1,0),s)
    if y0: k.box((W0,y0-w,0),(W1,y0,z),s,'NEW')
ARCH=((0,2.45),(.25,2.45+.4*math.sin(math.pi/4)),(.75,2.45+.4*math.sin(math.pi/4)),(1,2.45))   # dans la courbe de l'arche du western : jamais de trou entre les deux
for out in(False,True):
    pre='facade' if out else 'mur'
    piece(pre)(lambda k:skin(k,0,1,out))
    for name,(y0,y1) in OPEN.items():
        def go(k,y0=y0,y1=y1):
            skin(k,0,W0,out); skin(k,W1,2,out); skin(k,W0,W1,out,y1)
            if y0: skin(k,W0,W1,out,0,y0)
            frame(k,out,y0,y1)
        piece(pre+'-'+name)(go)
    @piece(pre+'-arche')
    def _(k):   # un passage a pans coupes
        s='casing' if out else 'trim'; m='siding' if out else 'high'; w,z=.055,H+.022; X=[(W0+(W1-W0)*t,y) for t,y in ARCH]; X.insert(2,(1,ARCH[1][1]))
        skin(k,0,W0,out); skin(k,W1,2,out); skin(k,W0,W1,out,2.85)
        for (a,ya),(b,yb) in zip(X,X[1:]):
            k.face([(a,ya,H),(b,yb,H),(b,2.85,H),(a,2.85,H)],m,[(a,T-ya),(b,T-yb),(b,T-2.85),(a,T-2.85)])
            k.face([(b,yb,0),(a,ya,0),(a,2.85,0),(b,2.85,0)],s,[(b,T-yb),(a,T-ya),(a,T-2.85),(b,T-2.85)])   # (son dos : la courbe d'en face est plus haute)
            k.quad((b,yb,z),(a,ya,z),(a,ya,0),(b,yb,0),s); k.quad((a,ya,z),(b,yb,z),(b,yb+w,z),(a,ya+w,z),s); k.quad((a,ya+w,z),(b,yb+w,z),(b,yb+w,H),(a,ya+w,H),s)
        for x0,x1,no in((W0-w,W0,'E'),(W1,W1+w,'W')): k.box((x0,0,H-.01),(x1,2.45+w,z),s,'NB'+no,cut=2)
        k.quad((W0,0,z),(W0,0,0),(W0,2.45,0),(W0,2.45,z),s); k.quad((W1,0,0),(W1,0,z),(W1,2.45,z),(W1,2.45,0),s)
    @piece('angle'+('-facade' if out else ''))
    def _(k):   # un angle sortant (quart x > 0, z > 0) : le mur tourne, sans poteau
        for a,b,slot,e in OUTSIDE if out else INSIDE+((TALL,STOREY,'high',0),):
            r=H+e; u=.4   # (loin du bord de la matiere : pas de joint colle a l'arete)
            side=lambda q:q.wall(u,u+r,a,b,r,slot,cut=1,top=0 if e or b==STOREY else T)
            turned(k,side,lambda x,y,z:(x-u,y,z)); turned(k,side,lambda x,y,z:(z,y,r+u-x))
            if e and b==STOREY: k.quad((0,b,r),(r,b,r),(r,b,0),(0,b,0),slot)   # (au bord d'un toit, on voit le dessus de l'angle)
            elif e: k.quad((0,b,r),(r,b,r),(r,b,H),(0,b,H),slot); k.quad((H,b,H),(r,b,H),(r,b,0),(H,b,0),slot)
            if e and a>1e-6: k.quad((0,a,H),(r,a,H),(r,a,r),(0,a,r),slot); k.quad((H,a,0),(r,a,0),(r,a,H),(H,a,H),slot)
@piece('bande')
def _(k): k.wall(0,1,TALL,STOREY,H,'high',cut=1); k.quad((0,STOREY,H),(1,STOREY,H),(1,STOREY,H+.012),(0,STOREY,H+.012),'skirt',cut=1)
@piece('chaperon')
def _(k): k.box((0,2.98,-H-.03),(1,3.05,H+.03),'wood','EW')                   # une couvertine de metal
@piece('chaperon-angle')
def _(k): k.box((-H-.035,2.975,-H-.035),(H+.035,3.055,H+.035),'wood')
@piece('parapet')
def _(k):   # l'acrotere
    side=lambda q:q.wall(0,1,0,.85,H,'siding',cut=1,top=T-2); side(k); back(k,side,1); k.box((0,.85,-H-.03),(1,.92,H+.03),'corner','EW')
@piece('parapet-angle')
def _(k): k.box((-H-.003,0,-H-.003),(H+.003,.85,H+.003),'siding','TB'); k.box((-H-.035,.845,-H-.035),(H+.035,.925,H+.035),'corner')
@piece('poutre')
def _(k): k.box((0,TALL-.24,-.14),(1,TALL+.01,.14),'beam','TEW')              # du beton
# ---- garde-corps de verre et de metal, poteaux
def pane(k,x0,x1,y0,y1,slope=0):
    """une vitre dans le plan z = 0 : son chant et deux reflets, des deux cotes ; elle monte de « slope » par metre"""
    e=.007; h=y1-y0; up=lambda x:slope*(x-x0); w=.02
    L=[((x0,y0),(x1,y0),(x1,y0+w),(x0,y0+w)),((x0,y1-w),(x1,y1-w),(x1,y1),(x0,y1)),((x0,y0+w),(x0+w,y0+w),(x0+w,y1-w),(x0,y1-w)),((x1-w,y0+w),(x1,y0+w),(x1,y1-w),(x1-w,y1-w))]
    for m,t in((.34,.05),(.46,.02)): a=x0+(x1-x0)*m; c=.36*h; L.append(((a-c/2,y0+.16*h),(a-c/2+t,y0+.16*h),(a+c/2+t,y0+.84*h),(a+c/2,y0+.84*h)))
    for q in L:
        F=[(x,y+up(x),e) for x,y in q]; k.quad(*F,'glass'); k.quad(*[(x,y,-e) for x,y,_ in(F[1],F[0],F[3],F[2])],'glass')
@piece('balustrade')
def _(k):
    k.box((0,.9,-.032),(1,.95,.032),'rail','EW'); k.box((0,.07,-.02),(1,.11,.02),'rail','EW'); pane(k,.05,.95,.13,.88)
@piece('potelet')
def _(k): k.box((-.034,0,-.034),(.034,.956,.034),'rail','B'); k.box((-.07,0,-.07),(.07,.014,.07),'rail','B')
@piece('poteau')
def _(k): k.box((-.1,0,-.1),(.1,TALL,.1),'rail','TB',cut=2); k.box((-.15,0,-.15),(.15,.05,.15),'rail','B'); k.box((-.15,3.35,-.15),(.15,TALL,.15),'rail','T')
@piece('frise')
def _(k): k.box((0,3.2,-.05),(1,TALL,.05),'band','TEW')                       # entre deux poteaux : un simple bandeau
# ---- le battant : une porte de service a hublot ; memes gonds que celui du western
@piece('battant')
def _(k):   # accroche en x = 0, ferme le long de x
    w,y0,y1,z=.8,.02,2.46,.02; cx,cy,r=.4,1.55,.15; O=[(cx+r*math.cos(math.pi*(2*i+1)/8)/math.cos(math.pi/8),cy+r*math.sin(math.pi*(2*i+1)/8)/math.cos(math.pi/8)) for i in range(8)]; V=2.55
    def side(q):
        f=lambda A,s='leaf':(lambda v:q.face([(x,y,z) for x,y in A],s,[(x,v-y) for x,y in A]))(.55 if max(y for _,y in A)<.56 else V)   # (au pied, la matiere recommence)
        for a,b in((y0,.55),(.55,cy-r),(cy+r,y1)): f([(0,a),(w,a),(w,b),(0,b)])
        for a,b in((0,cx-r),(cx+r,w)): f([(a,cy-r),(b,cy-r),(b,cy+r),(a,cy+r)])
        for i,(sx,sy) in((0,(1,1)),(2,(-1,1)),(4,(-1,-1)),(6,(1,-1))): f([(cx+sx*r,cy+sy*r),O[i+1],O[i]])
        for i in range(8): (a,b),(c,d)=O[i],O[(i+1)%8]; g=lambda p,s:(cx+(p[0]-cx)*s,cy+(p[1]-cy)*s,z+.008); q.quad(g((c,d),1),g((a,b),1),g((a,b),1.22),g((c,d),1.22),'iron')
        q.quad((.03,.04,z+.004),(w-.03,.04,z+.004),(w-.03,.32,z+.004),(.03,.32,z+.004),'iron'); q.quad((w-.13,1,z+.004),(w-.04,1,z+.004),(w-.04,1.3,z+.004),(w-.13,1.3,z+.004),'iron')
    side(k); back(k,side,w)
    for i in range(8): (a,b),(c,d)=O[i],O[(i+1)%8]; k.quad((a,b,z+.008),(c,d,z+.008),(c,d,-z-.008),(a,b,-z-.008),'iron')   # l'epaisseur du hublot
    for x,sg in((0,-1),(w,1)): q=[(x,y0,z),(x,y0,-z),(x,y1,-z),(x,y1,z)]; k.quad(*(q if sg>0 else [q[1],q[0],q[3],q[2]]),'iron')
    k.quad((0,y1,z),(w,y1,z),(w,y1,-z),(0,y1,-z),'leaf'); k.quad((0,y0,-z),(w,y0,-z),(w,y0,z),(0,y0,z),'leaf')
# ---- escalier de beton : 2 x 6 m, monte vers le nord (-z), d'un etage ; un nez de marche en metal
N=western.N
@piece('escalier')
def _(k):
    r,t=STOREY/N,6/N; X=(0,.5,1,1.5,2); n=.05
    for i in range(N):
        z=6-i*t; y=i*r
        for a,b in zip(X,X[1:]): k.quad((a,y,z),(b,y,z),(b,y+r,z),(a,y+r,z),'low'); k.quad((a,y+r,z-n),(b,y+r,z-n),(b,y+r,z-t),(a,y+r,z-t),'step')
        k.quad((0,y+r,z),(2,y+r,z),(2,y+r,z-n),(0,y+r,z-n),'rail',cut=1)
        for x,sg in((0,-1),(2,1)): q=[(x,y,z),(x,y+r,z-t),(x,y+r,z)]; u=[(p[2]%1,y+r-p[1]) for p in q]; k.face(q if sg>0 else q[::-1],'low',u if sg>0 else u[::-1])   # (le cote de chaque marche)
    k.quad((2,0,0),(0,0,0),(0,STOREY-.01,0),(2,STOREY-.01,0),'low')   # le dos, sous le palier
    for x,sg in((0,-1),(2,1)):   # les flancs, en bandes d'un metre
        for m in range(6):
            z1=6-m; y1=m*STOREY/6; y2=y1+STOREY/6; q=[(x,0,z1),(x,0,z1-1),(x,y2,z1-1),(x,y1,z1)] if m else [(x,0,z1),(x,0,z1-1),(x,y2,z1-1)]
            U=[(abs(p[2]-6)-2*(m//2),(3.8-p[1])/1.95) for p in q]; k.face(q if sg>0 else q[::-1],'low',U if sg>0 else U[::-1])
for n,x in(('rampe-o',.06),('rampe-e',1.94)):
    @piece(n)
    def _(k):   # une main courante et deux lisses, un poteau par metre
        up=STOREY/6
        for m in range(6):
            z1,z2=6-m,5-m; y1=m*up
            for lo,hi,w in((.86,.92,.03),(.6,.63,.012),(.34,.37,.012)):
                a=[(x-w,y1+lo,z1),(x+w,y1+lo,z1),(x+w,y1+hi,z1),(x-w,y1+hi,z1)]; b=[(p[0],p[1]+up,z2) for p in a]
                for i,j in((0,1),(1,2),(2,3),(3,0)): k.quad(a[j],a[i],b[i],b[j],'rail')
                if m==0: k.quad(*a,'rail')
                if m==5: k.quad(b[1],b[0],b[3],b[2],'rail')
            z=z1-.5; y=y1+.5*up; k.box((x-.022,y,z-.022),(x+.022,y+.87,z+.022),'rail','TB')
# ---- les objets : ce que la bibliotheque n'a pas, ou pas dans le bon sens
def sheet():
    s=importlib.util.spec_from_file_location('tower_atlas',os.path.join(ROOT,'design','tower','atlas.py')); a=importlib.util.module_from_spec(s); s.loader.exec_module(a); return a
OWN=[]
def own(n):
    """un objet fait ici : des boites, chacune d'une matiere, ou d'une image pour sa face sud (« =screen1 »)"""
    def go(f): OWN.append((n,f)); return f
    return go
def made(sc,name,f):
    A=sheet(); V=[];G=[];U=[]
    def put(q,mat):
        X,Y=A.cell(mat); w,h=math.dist(q[0],q[1]),math.dist(q[0],q[3]); u,v=min(62,w*32),min(62,h*32); C=[(X+1+a,Y+1+b) for a,b in((0,v),(u,v),(u,0),(0,0))]
        show(q,C)
    def show(q,C):
        V.extend((x,-z,y) for x,y,z in q); G.append(tuple(range(len(V)-4,len(V)))); U.extend(c for a,b in C for c in(a/1024,1-b/A.HIGH))
    def box(lo,hi,mat,no=''): k=Kit(); k.box(lo,hi,'',no,cut=9); [put(q,mat) for q,_,_ in k.f]
    def image(x0,y0,x1,y1,z,sign): X,Y,w,h=A.SIGNS[sign]; show([(x0,y0,z),(x1,y0,z),(x1,y1,z),(x0,y1,z)],[(X+.5,Y+h-.5),(X+w-.5,Y+h-.5),(X+w-.5,Y+.5),(X+.5,Y+.5)])
    f(box,image)
    me=bpy.data.meshes.new(PRE+name); me.from_pydata(V,[],G); me.uv_layers.new(name='UVMap').data.foreach_set('uv',U); c=me.color_attributes.new('Color','BYTE_COLOR','CORNER'); c.data.foreach_set('color',[1.0]*4*len(V)); me.color_attributes.active_color=c
    me.materials.append(next(m for m in bpy.data.materials if m.name=='planche')); me.update(); sc.collection.objects.link(bpy.data.objects.new(PRE+name,me))
@own('neon')
def _(box,image):
    """un plafonnier de bureau : un caisson et deux tubes ; son dessus est au plafond"""
    box((-.75,-.05,-.2),(.75,0,.2),'white','T'); [box((-.75,-.075,s*.2-.02),(.75,0,s*.2+.02),'metal','T') for s in(-1,1)]; [box((s*.75-.02,-.075,-.22),(s*.75+.02,0,.22),'metal','T') for s in(-1,1)]; [box((-.69,-.085,s*.085-.025),(.69,-.045,s*.085+.025),'lamp','T') for s in(-1,1)]
def computer(sign):
    """un ordinateur de 1990, sans clavier (« bureau-poste » a le sien) : un boitier couche, un gros ecran dessus ; l'image est dans REACTIONS (src/app/craft/reactions.ts)"""
    def go(box,image):
        box((-.22,0,-.2),(.22,.1,.18),'beige','B'); box((.04,.055,.18),(.18,.07,.184),'black','N'); box((.04,.025,.18),(.18,.04,.184),'black','N'); box((-.18,.03,.18),(-.14,.05,.186),'lime','N')
        box((-.1,.1,-.12),(.1,.13,.1),'black','TB'); box((-.2,.13,-.02),(.2,.47,.16),'beige'); box((-.15,.17,-.2),(.15,.43,-.02),'beige','S')   # le pied, la facade, le tube
        [box(lo,hi,'beige','N') for lo,hi in(((-.2,.13,.16),(.2,.17,.175)),((-.2,.44,.16),(.2,.47,.175)),((-.2,.17,.16),(-.16,.44,.175)),((.16,.17,.16),(.2,.44,.175)))]   # le cadre, en saillie
        image(-.16,.17,.16,.44,.163,sign)
    return go
own('ordinateur')(computer('screen1')); own('ordinateur-panne')(computer('screen2'))
@own('telephone')
def _(box,image):
    """un poste a touches, le combine en travers"""
    box((-.11,0,-.11),(.11,.05,.11),'beige','B'); box((-.05,.05,-.02),(.09,.056,.09),'white','B'); [box((-.035+i*.04,.056,-.005+j*.03),(-.01+i*.04,.064,.015+j*.03),'black','B') for i in range(3) for j in range(3)]
    box((-.12,.075,-.1),(.12,.1,-.045),'black'); [box((s*.09-.03,.05,-.105),(s*.09+.03,.075,-.04),'black','TB') for s in(-1,1)]
def straight(sc):
    """la guirlande traverse la piece en biais : elle devient droite, d'est en ouest, son milieu a l'origine"""
    from mathutils import Matrix
    o=bpy.data.objects[PRE+'guirlande']; o.data.transform(o.matrix_world); o.matrix_world=Matrix(); a,b=(min(o.data.vertices,key=lambda v:v.co.x).co.copy(),max(o.data.vertices,key=lambda v:v.co.x).co.copy()); o.data.transform(Matrix.Rotation(-math.atan2(b.y-a.y,b.x-a.x),4,'Z')@Matrix.Translation((-(a.x+b.x)/2,-(a.y+b.y)/2,0)))
def water(sc):
    """la fontaine est vide dans la bibliotheque (la carte a sa propre eau) : une surface dans chaque vasque"""
    o=bpy.data.objects[PRE+'fontaine']; X,Y=sheet().cell('water'); me=bpy.data.meshes.new('eau'); V=[];G=[];U=[]
    for r,y in((1.17,.6),(.72,1.755)):
        a=len(V); P=[(r*math.cos(math.pi*k/6),r*math.sin(math.pi*k/6)) for k in range(12)]; V+=[(x,z,y) for x,z in P]; G.append(tuple(range(a,a+12))); U+=[c for x,z in P for c in((X+33+x*25)/1024,1-(Y+33-z*25)/sheet().HIGH)]
    me.from_pydata(V,[],G); me.uv_layers.new(name=o.data.uv_layers[0].name).data.foreach_set('uv',U); t=o.data.color_attributes[0]; c=me.color_attributes.new(t.name,t.data_type,t.domain); c.data.foreach_set('color',[1.0]*4*len(c.data)); me.materials.append(o.data.materials[0]); e=bpy.data.objects.new('eau',me); sc.collection.objects.link(e)
    bpy.ops.object.select_all(action='DESELECT'); e.select_set(True); o.select_set(True); bpy.context.view_layer.objects.active=o; bpy.ops.object.join()
def more(sc): [made(sc,n,f) for n,f in OWN]; straight(sc); water(sc)
def vignettes(sc):
    """celles de docs/images/decors/tower, en 128 px ; et la meme vue pour les objets faits ici"""
    from mathutils import Vector as V
    out=os.path.join(ROOT,'src','assets','editor','objets','tower'); os.makedirs(out,exist_ok=True); docs=os.path.join(ROOT,'docs','images','decors','tower'); [os.remove(os.path.join(out,f)) for f in os.listdir(out)]
    small=lambda a,b:subprocess.run(['/opt/homebrew/bin/cwebp','-quiet','-q','82','-alpha_q','70','-resize','128','128',a,'-o',b],check=True)
    for n in L: small(os.path.join(docs,n+'.webp'),os.path.join(out,n+'.webp'))
    img=bpy.data.images.load(os.path.join(ROOT,'design','tower','atlas.png')); mt=bpy.data.materials.new('vue'); mt.use_nodes=True; nt=mt.node_tree; tx=nt.nodes.new('ShaderNodeTexImage'); tx.image=img; tx.interpolation='Closest'; nt.links.new(tx.outputs[0],nt.nodes['Principled BSDF'].inputs['Base Color'])
    w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.86,.88,.95,1); w.node_tree.nodes['Background'].inputs[1].default_value=.75; l=bpy.data.objects.new('l',bpy.data.lights.new('l','SUN')); l.data.energy=3; l.rotation_euler=(.75,.15,.55); sc.collection.objects.link(l)
    cam=bpy.data.objects.new('c',bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera=cam; cam.data.type='ORTHO'; r=sc.render; r.engine='BLENDER_EEVEE'; r.film_transparent=True; r.resolution_x=r.resolution_y=256; r.image_settings.file_format='PNG'; r.image_settings.color_mode='RGBA'; sc.view_settings.view_transform='Standard'
    for n,up in[('fontaine',.52),*((n,-.62 if n=='neon' else .52) for n,_ in OWN)]:   # (un plafonnier se regarde d'en bas)
        for o in sc.objects: o.hide_render=o.type=='MESH' and o.name!=PRE+n
        o=bpy.data.objects[PRE+n]; o.data.materials.clear(); o.data.materials.append(mt); d=V((.62,-1,up)).normalized(); q=d.to_track_quat('Z','Y'); X,Y=q@V((1,0,0)),q@V((0,1,0)); P=[v.co for v in o.data.vertices]; u=[p.dot(X) for p in P]; v=[p.dot(Y) for p in P]
        cam.rotation_euler=q.to_euler(); cam.location=X*(max(u)+min(u))/2+Y*(max(v)+min(v))/2+d*60; cam.data.ortho_scale=1.08*max(max(u)-min(u),max(v)-min(v))
        with tempfile.TemporaryDirectory() as t: r.filepath=os.path.join(t,'a.png'); bpy.ops.render.render(write_still=True); small(r.filepath,os.path.join(out,n+'.webp'))
    print('VIGNETTES',len(os.listdir(out)))
ALL=listed('tower-pieces.mjs'); L=[n for n in ALL if n not in dict(OWN)]
if __name__=='__main__':
    bake(P,L,'tower',OUT,PRE,more)
    if 'vignettes' in sys.argv: vignettes(bpy.context.scene)
