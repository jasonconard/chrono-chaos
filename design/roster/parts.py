"""Createur de personnages : refait des pieces de la troupe, separement, sur un seul corps de reference (Victoria).
Blender -b --factory-startup -P parts.py -- [piece ...]   -> src/assets/parts/<corps>/<piece>.glb, .peinture.webp, .masque1.webp, .masque2.webp ; src/assets/parts/<corps>/pieces.json

Une piece = une fonction build(b), des matieres, une fonction detail(c), une entree dans PIECES (en bas). Une couleur se donne de deux facons :
  'c8302c'            couleur gardee telle quelle (boucle, motif, noir des cils)
  T('tissu1',.8)      couleur que le joueur choisit, ici un peu assombrie ; T('peau',1,.8,.75) la teinte aussi
Couleur finale d'un texel = 2 x peinture x (somme des masques x couleurs choisies), « fixe » valant toujours blanc.

Les anneaux et les enveloppes du gabarit (plus bas) rendent n'importe quel melange possible : toute piece doit les respecter."""
import sys,os; HERE=os.path.dirname(os.path.abspath(__file__)); sys.path[:0]=[HERE,os.path.join(HERE,'chars')]
from tetes import *
import visage as VI, copy, time, tempfile
import victoria,dahlia,ophelia,roxy
SORTIE=os.path.normpath(os.path.join(HERE,'../../src/assets/parts/femme')); K=victoria.K; CORPS='victoria'
CANAUX=('peau','cheveux','iris','levres','paupieres','tissu1','tissu2','fixe')

# ================= gabarit : ce que toutes les pieces partagent =================
CRANE=[r for r in victoria.F.rows if r[0]>=1.755]     # le crane est le meme pour tous les visages : une coiffure va a tous
BIG,LOW,NR=1.05,.010,16
COU=(1.555,.0520,.0540,-.002)        # visage au-dessus, haut au-dessous, memes points
POIGNET=(.500,.0350,.0290)           # haut avant, main apres ; distance depuis l'epaule
CHEVILLE=(.110,.0340,.0415)          # le bas descend jusque-la, dans la chaussure
TAILLE=1.046                         # haut du bas ; un haut rentre passe dedans (demi-largeur .128 au plus)
BASQUE=.985                          # un haut porte dehors (.170 x .135 au plus bas) s'arrete la : plus bas le bas suit les cuisses, et le traverserait en roulade
def anneau_cou(): z,a,c,y=COU; return ring((0,y,z),a,c,NR,ph=.5)
def anneau_poignet(): t,a,c=POIGNET; return ring(K.SH+A*t,a,c,10,U,S,2.0,.5)
def normale_anneau(p):
    """normale imposee sur un anneau : les deux pieces ont la meme, le raccord ne se voit pas"""
    z,a,c,y=COU
    if abs(p.z-z)<1e-5 and abs(math.hypot(p.x/a,(p.y-y)/c)-1)<1e-3: return V((p.x/a/a,(p.y-y)/c/c,.0)).normalized()*.86+Z*.50
    t,a,c=POIGNET; q=V((abs(p.x),p.y,p.z))-K.SH
    if abs(q.dot(A)-t)<1e-5 and abs(math.hypot(q.dot(U)/a,q.dot(S)/c)-1)<1e-3:
        n=U*(q.dot(U)/a/a)+S*(q.dot(S)/c/c); n.normalize(); return V((n.x*(1 if p.x>0 else -1),n.y,n.z))

# ================= couleurs =================
def T(canal,*k): return (canal,np.array((k*3)[:3] if len(k)<3 else k,float) if k else np.ones(3))
rel=lambda canal,col,ref:(canal,hexc(col)/np.maximum(hexc(ref),.02))
SONDE=.35; ESSAI=dict(peau='a86e4a',cheveux='8a3a1c',iris='4f9a5a',levres='b8443f',paupieres='8a6a9a',tissu1='2f6f8f',tissu2='caa86a')
class Sonde(Paint):
    """le peintre habituel, qui ne voit qu'une couleur a la fois : ce qu'elle eclaire donne son masque"""
    def __init__(s,pos,nor,pid,pids,mats,mode):
        s.mode=mode; s.alias={}; super().__init__(pos,nor,pid,pids,{n:('000000',mats[n][1]) for n in pids}); s.hd=np.zeros(len(pos),bool)
        for i,n in enumerate(pids): s.C[pid==i]=s.vue(mats[n][0])
    def vue(s,col):
        if isinstance(col,str):
            col=s.alias.get(col,col)
        if s.mode=='vrai': return np.minimum(col[1]*hexc(ESSAI[col[0]]),1) if isinstance(col,tuple) else hexc(col)
        if isinstance(col,tuple): return col[1]*SONDE if s.mode==col[0] else np.zeros(3)
        return hexc(col) if s.mode=='fixe' else np.full(3,SONDE) if s.mode=='blanc' else np.zeros(3)
    def mix(s,m,col,a=1.0): super().mix(m,s.vue(col) if isinstance(col,(str,tuple)) else col,a)
    def nue(s,*n):
        """toute peau visible hors du visage : meme teint et meme lumiere que lui"""
        m=s.M(*n); s.mix(m,T('peau'),.9); s.glow[m]=.46; s.hd|=m
    def tissu(s,*n,pli=.16):
        g=noise(s.pos*np.array([1,1,.10]),17,7); f=noise(s.pos*np.array([1,1,.16]),38,9)
        for k in n: m=s.M(k); s.mix(m,s.mats_[k][0],1.); B=s.C.copy(); s.mix(m,B*.66,pli*st(.52,.80,g)); s.mix(m,B*1.20,pli*st(.46,.22,g)); s.mix(m,B*.75,pli*.45*st(.60,.82,f))
def ombrer(c,AO,edge):
    """la lumiere peinte de tslib.bake_paint, sans la decoupe a 1 (faite a l'assemblage)"""
    C=c.C; gl=c.kind('glow'); hd=c.hd; soft=c.kind('cloth')|hd; aoc=np.where(hd,np.clip(AO,.62,1),np.where(soft,np.clip(AO,.36,1),np.clip(AO,.20,1)))
    lum=np.clip(aoc**1.05*(.60+.27*c.nz+.13*(-c.ny)+.08*c.nx)*(.80+.20*st(0,1.5,c.z))*1.55,0,1.45)*(.93+.14*c.n2); g=np.maximum(gl*1.0,c.glow); lum=lum*(1-g)+g; k=np.clip(lum,0,1)[:,None]
    C=C*(k+(1-k)*np.array([.40,.33,.46])*k**.5)*np.where(gl[:,None],1,np.array([1.03,1.0,.95])); C=C+C*np.clip(lum-1,0,1)[:,None]*.9
    ed=st(.02,.16,edge)*np.where(hd|c.kind('hair')|c.kind('glow'),.22,1.)*st(.45,.8,AO); C=C+C*.7*(ed*.75*(.5+.5*c.n2))[:,None]; return C-C*.55*(st(.02,.2,edge)*st(.55,.25,AO)*.7*(1-g))[:,None]
def decomposer(pos,nor,pid,AO,edge,pids,mats,detail):
    """-> peinture (n,3) et masques {canal:(n)} ; l'habit se peint une fois par couleur"""
    canaux=[]; 
    for k in CANAUX:
        if k=='fixe' or k in detail.canaux: canaux.append(k)
    def vue(mode): c=Sonde(pos,nor,pid,pids,mats,mode); c.mats_=mats; c.base(); detail(c); return ombrer(c,AO,edge)
    zero=vue('rien'); R={k:np.maximum(vue(k)-zero,0)/(1 if k=='fixe' else SONDE) for k in canaux}; blanc=np.maximum(vue('blanc')-zero,0).max(1)/SONDE
    S_=sum(R[k].max(1) for k in canaux if k!='fixe')+blanc; S_=np.maximum(S_,1e-3); tot=sum(R.values()); mx=tot.max(1); P=np.where(mx[:,None]>1e-3,tot/np.maximum(mx,1e-3)[:,None],1.)*S_[:,None]
    M={k:np.clip(R[k].max(1)/S_,0,1) for k in canaux}; vrai=np.clip(vue('vrai'),0,1); e=np.abs(vrai-np.clip(P*sum(M[k][:,None]*(1 if k=='fixe' else hexc(ESSAI[k])) for k in canaux),0,1)).max(1)[AO>0]
    print('ECART avec la peinture directe, sur 255 : moyen %.1f, 95 %% sous %.1f'%(e.mean()*255,np.quantile(e,.95)*255)); return P,M

# ================= cuisson =================
def maillage(b,nom):
    me=bpy.data.meshes.new(nom); me.from_pydata(b.v,[],b.f); o=bpy.data.objects.new(nom,me); bpy.context.scene.collection.objects.link(o); return o
def cuire(o,W,H):
    """position, normale, matiere, ombre de contact et aretes par texel (comme tslib.simplebake, en rectangle, avec les pieces voisines autour)"""
    sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.device='CPU'; sc.world=sc.world or bpy.data.worlds.new('World')
    mat=bpy.data.materials.new('bake'); mat.use_nodes=True; nt=mat.node_tree; N=nt.nodes; N.clear(); out=N.new('ShaderNodeOutputMaterial'); em=N.new('ShaderNodeEmission'); nt.links.new(em.outputs[0],out.inputs[0]); im=N.new('ShaderNodeTexImage'); N.active=im
    tc=N.new('ShaderNodeTexCoord'); geo=N.new('ShaderNodeNewGeometry'); att=N.new('ShaderNodeAttribute'); att.attribute_name='pid'; bev=N.new('ShaderNodeBevel'); bev.inputs['Radius'].default_value=.007; bev.samples=12
    dot=N.new('ShaderNodeVectorMath'); dot.operation='DOT_PRODUCT'; nt.links.new(bev.outputs[0],dot.inputs[0]); nt.links.new(geo.outputs['True Normal'],dot.inputs[1]); ao=N.new('ShaderNodeAmbientOcclusion'); ao.inputs['Distance'].default_value=.22; ao.samples=16
    o.data.materials.clear(); o.data.materials.append(mat); bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o
    def bake(sock,n):
        img=bpy.data.images.new('b',W,H,float_buffer=True,is_data=True); im.image=img; nt.links.new(sock,em.inputs[0]); sc.cycles.samples=n; bpy.ops.object.bake(type='EMIT',margin=5,use_clear=True); a=np.empty(W*H*4,np.float32); img.pixels.foreach_get(a); return a.reshape(-1,4)[:,:3].astype(np.float64)
    return bake(tc.outputs['Object'],1),bake(geo.outputs['Normal'],1),np.rint(bake(att.outputs['Fac'],1)[:,0]).astype(int),bake(ao.outputs['AO'],24)[:,0],np.clip(1-bake(dot.outputs['Value'],16)[:,0],0,1)
def image(a,W,H,f,q):
    i=bpy.data.images.new('i',W,H,alpha=False); i.pixels.foreach_set(np.concatenate([np.clip(a,0,1),np.ones((len(a),1))],1).astype(np.float32).ravel()); s=bpy.context.scene.render.image_settings; s.file_format='WEBP'; s.color_mode='RGB'; s.quality=q
    i.filepath_raw=f; i.file_format='WEBP'; i.save(quality=q); return os.path.getsize(f)
TUILES=dict(visage=(0,0,512,512),haut=(512,0,512,512),bas=(0,512,512,512),coiffure=(512,512,512,256),chapeau=(512,768,256,256),chaussures=(768,768,256,160),mains=(768,928,256,96))   # dans la texture de 1024
def fabriquer(nom):
    t0=time.time(); P=PIECES[nom]; reset(); b=Body(K); P['build'](b); W,H=TUILES[P['famille']][2:]; mats=P['mats']; o=maillage(b,nom); me=o.data
    for k,v in (('pid',[float(p) for p in b.p]),('oreille',[float(b.pids[p]=='oreille') for p in b.p])): me.attributes.new(k,'FLOAT','FACE').data.foreach_set('value',v)
    bpy.context.view_layer.objects.active=o; o.select_set(True); bpy.ops.object.shade_smooth_by_angle(angle=math.radians(48))
    for m in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=m.name)
    me=o.data; n=[V(c.vector) for c in me.corner_normals]; k=0
    for l in me.loops:
        q=normale_anneau(me.vertices[l.vertex_index].co)
        if q: n[l.index]=q; k+=1
    me.normals_split_custom_set([tuple(q) for q in n])
    # depliage : les petits details gagnent de la place (uvk) ; un cadre deux fois plus large que haut se deplie etire, pour des texels carres
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(60),island_margin=.002,scale_to_bounds=False); bpy.ops.uv.average_islands_scale(); bpy.ops.object.mode_set(mode='OBJECT'); uv=me.uv_layers.active.data
    for p in me.polygons:
        s=P.get('uvk',{}).get(b.pids[b.p[p.index]],1.0)
        for l in p.loop_indices: uv[l].uv=(uv[l].uv.x*s,uv[l].uv.y*s*W/H)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(margin=.006,rotate=W==H,scale=True); bpy.ops.object.mode_set(mode='OBJECT')
    for v in P.get('voisins',()): q=Body(K); PIECES[v]['build'](q); nu=not P.get('regles',{}).get('oreilles',True); q.f=[f for f,p in zip(q.f,q.p) if not(nu and q.pids[p]=='oreille')]; maillage(q,'v_'+v)
    pos,nor,pid,AO,edge=cuire(o,W,H)
    peint,M=decomposer(pos,nor,np.clip(pid,0,len(b.pids)-1),AO,edge,b.pids,mats,P['detail']); os.makedirs(SORTIE,exist_ok=True); f=os.path.join(SORTIE,nom); L=list(M); L+=[None]*(6-len(L)); z_=np.zeros(W*H); ko={}
    ko['peinture']=image(peint/2,W,H,f+'.peinture.webp',86)
    for i in(0,1): ko['masque%d'%(i+1)]=image(np.stack([np.rint(M[c]*32)/32 if c else z_ for c in L[3*i:3*i+3]],1),W,H,f+'.masque%d.webp'%(i+1),100)
    # export : le squelette de reference et la piece seule ; les oreilles a part, une coiffure peut les couvrir
    for q in list(bpy.data.objects):
        if q is not o: bpy.data.objects.remove(q)
    rig=make_rig('corps',K); skin(o,rig,b.w); o.data.materials.clear(); O=[o]
    if 'oreille' in b.pids:
        bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o; q=b.pids.index('oreille'); w=[b.p[p.index]==q for p in o.data.polygons]
        bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_mode(type='FACE'); bpy.ops.mesh.select_all(action='DESELECT'); bpy.ops.object.mode_set(mode='OBJECT'); o.data.polygons.foreach_set('select',w); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.separate(type='SELECTED'); bpy.ops.object.mode_set(mode='OBJECT')
        e=next(x for x in bpy.data.objects if x.type=='MESH' and x is not o); e.name=nom+'_oreilles'; O.append(e)
    for x in O:
        for a in('pid','oreille'): x.data.attributes.remove(x.data.attributes[a])
    bpy.ops.object.select_all(action='DESELECT')
    for x in O+[rig]: x.select_set(True)
    bpy.ops.export_scene.gltf(filepath=f+'.glb',export_format='GLB',use_selection=True,export_animations=False,export_image_format='NONE',export_materials='NONE',export_influence_nb=4); alleger(f+'.glb')
    if P['famille']=='mains': corps(f+'.glb')
    ko['glb']=os.path.getsize(f+'.glb'); tri=sum(tris(x) for x in O)
    fiche=dict(famille=P['famille'],nom=P['nom'],de=P['de'],canaux=[c for c in L if c],**(dict(tissus=['#'+k for k in P['tissus']]) if 'tissus' in P else {}),triangles=tri,octets=sum(ko.values()),**P.get('regles',{})); print('PIECE',nom,tri,'triangles',ko,'anneaux',k,'canaux',fiche['canaux'],round(time.time()-t0),'s',flush=True); return fiche

# ================= .glb =================
def lire(f): b=open(f,'rb').read(); n=int.from_bytes(b[12:16],'little'); return json.loads(b[20:20+n]),b[28+n:]
def ecrire(f,j,out):
    while len(out)%4: out.append(0)
    j['buffers']=[dict(byteLength=len(out))]; t=json.dumps(j,separators=(',',':')).encode(); t+=b' '*(-len(t)%4); le=lambda x:x.to_bytes(4,'little'); open(f,'wb').write(b'glTF'+le(2)+le(28+len(t)+len(out))+le(len(t))+b'JSON'+t+le(len(out))+b'BIN\0'+bytes(out))
def alleger(f):
    """UV et poids sur moins d'octets (meme idee que game.squeeze, pour un fichier sans animation)"""
    j,raw=lire(f); out=bytearray(); NB=dict(SCALAR=1,VEC2=2,VEC3=3,VEC4=4,MAT4=16); TY={5126:'<f4',5123:'<u2',5121:'u1',5125:'<u4'}; att=[p['attributes'] for m in j['meshes'] for p in m['primitives']]; wei={a['WEIGHTS_0'] for a in att}; tex={a['TEXCOORD_0'] for a in att}; views=[]
    for i,a in enumerate(j['accessors']):
        v=j['bufferViews'][a.pop('bufferView')]; o=v.get('byteOffset',0)+a.pop('byteOffset',0); d=np.frombuffer(raw,TY[a['componentType']],a['count']*NB[a['type']],o)
        if i in wei: w=d.reshape(-1,4).astype(float); w/=w.sum(1,keepdims=True); q=np.floor(w*255).astype(int); r=np.argsort(-(w*255-q),1); miss=255-q.sum(1); [q.__setitem__((np.arange(len(q)),r[:,k]),q[np.arange(len(q)),r[:,k]]+(miss>k)) for k in range(4)]; d=q.astype('u1').ravel(); a.update(componentType=5121,normalized=True)
        elif i in tex: d=np.round(np.clip(d,0,1)*65535).astype('<u2'); a.update(componentType=5123,normalized=True)
        while len(out)%4: out.append(0)
        views.append(dict(buffer=0,byteOffset=len(out),byteLength=d.nbytes)); out.extend(d.tobytes()); a['bufferView']=len(views)-1
    j['bufferViews']=views; ecrire(f,j,out)
def corps(f):
    """le corps : squelette, mains et toutes les animations deja calculees pour ce personnage (game/<corps>.glb)"""
    j,raw=lire(f); g,big=lire(os.path.join(HERE,'game',CORPS+'.glb')); out=bytearray(raw); ici={n['name']:i for i,n in enumerate(j['nodes'])}; ici[CORPS+'_rig']=ici['corps']; new={}
    def prendre(i):
        if i not in new:
            a=dict(g['accessors'][i]); v=g['bufferViews'][a['bufferView']]
            while len(out)%4: out.append(0)
            j['bufferViews'].append(dict(buffer=0,byteOffset=len(out),byteLength=v['byteLength'])); out.extend(big[v['byteOffset']:v['byteOffset']+v['byteLength']]); a['bufferView']=len(j['bufferViews'])-1; j['accessors'].append(a); new[i]=len(j['accessors'])-1
        return new[i]
    j['animations']=[dict(name=a['name'],channels=[dict(sampler=c['sampler'],target=dict(path=c['target']['path'],node=ici[g['nodes'][c['target']['node']]['name']])) for c in a['channels']],samplers=[dict(s,input=prendre(s['input']),output=prendre(s['output'])) for s in a['samplers']]) for a in g['animations']]
    ecrire(f,j,out)

# ================= pieces ouvertes =================
def tube_ouvert(b,pid,rings,w,side='C'):
    """loft sans fond ni couvercle, face tournee vers l'exterieur : tslib ne peut pas le deviner, et l'ombre peinte serait celle du dedans"""
    i=len(b.f); b.loft(pid,rings,w,side,caps=(0,0)); n=(len(b.f)-i)//(2 if side=='B' else 1); c=[sum(q,V())/len(q) for q in rings]
    for k in range(i,len(b.f),n):
        m=-1 if side=='B' and k>i else 1; F=b.f[k:k+n]; d=0
        for f in F: p=[V(b.v[j]) for j in f]; q=sum(p,V())/len(p); g=min((V((o.x*m,o.y,o.z)) for o in c),key=lambda o:(o-q).length); d+=(p[1]-p[0]).cross(p[2]-p[0]).dot(q-g)
        if d<0: b.f[k:k+n]=[f[::-1] for f in F]
# ================= visages =================
def cou(b):
    def w(v): t=sst(1.60,1.655,v.z); return {'neck':1-t,'head':t} if v.z>1.60 else K.wT(v)
    tube_ouvert(b,'peau',[anneau_cou()]+[ring((0,y,z),a,c,NR,ph=.5) for z,a,c,y in((1.572,.0462,.0492,-.0055),(1.595,.0432,.0470,-.010),(1.630,.0425,.0468,-.016),(1.668,.0425,.0468,-.021))],w)
def oreilles(b): b.loft('oreille',[[V((.074+o,HY+.012+dy*m,1.742+dz*m)) for dy,dz in((-.014,-.028),(-.018,.022),(.004,.036),(.022,.022),(.010,-.020))] for o,m in((0,.7),(.020,.88),(.015,.5))],HD,'B')
def canaux(*k):
    def d(f): f.canaux=k; return f
    return d
def visage_tete(F0,plus=None):
    """visage de la famille tetes.py : meme fiche, sur le crane commun ; plus(c,x,z,ax,m) ajoute des details"""
    F=copy.copy(F0); F.rows=[r for r in F0.rows if r[0]<1.755]+CRANE; F.big,F.low,F.oreilles,F.cou=BIG,LOW,0,0; g=F0
    def build(b): F.visage(b); oreilles(b); cou(b); F.grandir(b)
    @canaux('peau','cheveux','iris','levres','paupieres')
    def detail(c):
        q=lambda k,r,ref:rel(k,getattr(g,r),getattr(g,ref)); F.teint=T('peau'); F.rose=q('peau','rose','teint'); F.ombre=q('peau','ombre','teint'); F.clair=q('peau','clair','teint'); F.fard=T('paupieres'); F.lip=T('levres'); F.reflet=T('levres',1.35,1.45,1.45); F.trl=T('levres',.42,.34,.36)
        F.iris=(rel('iris',g.iris[0],g.iris[1]),T('iris'),rel('iris',g.iris[2],g.iris[1])); F.bc=T('cheveux',.62); F.lum=.46; F.ta=.9; F.grain=None
        c.alias={'6a4658':T('peau',.55,.45,.55)}; c.nue('peau','oreille'); hd=c.hd.copy(); q=F.portrait(c)
        if plus: plus(c,*q)
        c.hd|=hd; c.nue('peau','oreille')
    return dict(build=build,detail=detail,mats=dict(face=(T('peau'),'skin'),skin=(T('peau'),'skin'),peau=(T('peau'),'skin'),oreille=(T('peau'),'skin'),cil=('1a1218','plain')),uvk=dict(face=2.4,cil=.35,oreille=1.2,skin=.35))
def visage_fiche(i,**kw):
    """visage de la famille visage.py : sa fiche, sur le crane commun"""
    def build(b):
        c0=VI.coupe; VI.coupe=lambda F:[r for r in c0(F) if r[0]<1.755]+CRANE
        try: VI.visage(b,i,neck=False,ears=False)
        finally: VI.coupe=c0
        oreilles(b); cou(b); victoria.F.grandir(b)
    @canaux('peau','cheveux','iris','levres','paupieres')
    def detail(c):
        c.nue('skin','peau','oreille'); X0=(c.x,c.y,c.z,c.ax); hd=c.hd.copy(); c.x,c.y,c.z=c.x/BIG,HY+(c.y-HY)/BIG,1.66+(c.z+LOW-1.66)/BIG; c.ax=np.abs(c.x)
        p=lambda *k:T('peau',*k); c.alias={'7a3a2c':p(.55,.36,.32),'8a4838':p(.62,.45,.42),'a8583a':p(.72,.50,.40),'4a1614':T('levres',.40,.30,.32)}
        VI.portrait(c,i,iris=T('iris'),lid=p(.36,.22,.20),lip=T('levres'),brow=T('cheveux',.62),shadow=T('paupieres'),blush=p(.98,.72,.68),white='f4f0ec',**kw); c.x,c.y,c.z,c.ax=X0; c.hd=hd
    return dict(build=build,detail=detail,mats=dict(skin=(T('peau'),'skin'),peau=(T('peau'),'skin'),oreille=(T('peau'),'skin')),uvk=dict(skin=2.2))

def tete(bas,**k):
    """fiche de visage.py refaite dans la famille de tetes.py (nez et yeux plus fins) : bas du visage (z, avant, demi-largeur), puis ce qui change de Victoria"""
    F=copy.copy(victoria.F); F.__dict__.update(rows=[(z,f,a,o) for (z,f,a),o in zip(bas,(.0,.02,.05,.075,.090,.096))]+CRANE,basym=0,ms=0,narine=.4); F.__dict__.update(k); return F
LUCIENNE=tete([(1.638,.074,.019),(1.6435,.088,.033),(1.657,.0935,.050),(1.681,.0935,.0665),(1.704,.0915,.0775),(1.732,.0895,.0815)],ox=.0372,ow=.0232,oh=.0146,cap=.0118,ob=.0146,tilt=.0002,ri=.98,fa=.45,aile=.8,tl=.95,bz=1.7815,barc=.0050,bt=.0011,binc=.0,mz=1.6800,mw=.0170,mc=7.0,lu=.0070,ll=.0076,lq=.55,nw=1.22,nd=.0092,nz=1.7165,nl=.0215,nb=-.0010,joue=.0105,jz=1.705,mt=.0050,ra_=.42,sillon=0)
JUNO=tete([(1.627,.074,.021),(1.633,.088,.037),(1.651,.0930,.054),(1.679,.0925,.0670),(1.704,.0912,.0760),(1.732,.0900,.0812)],ox=.0378,ow=.0232,oh=.0116,cap=.0086,ob=.0122,tilt=.0026,ri=.90,fa=.40,aile=.6,tl=.85,bz=1.7770,barc=.0028,bt=.0021,binc=.0010,mz=1.6755,mw=.0275,mc=6.0,lu=.0072,ll=.0104,lq=.30,nw=1.80,nd=.0104,nz=1.7095,nl=.0270,narine=.7,joue=.0075,jz=1.710,lv=.0040,mt=.0060,sillon=.25)
ADA=tete([(1.623,.073,.0165),(1.629,.088,.0275),(1.649,.0920,.0375),(1.679,.0905,.0535),(1.704,.0900,.0690),(1.732,.0892,.0785)],ox=.0358,ow=.0216,oh=.0100,cap=.0074,ob=.0100,tilt=-.0010,ri=.80,fa=.42,fh=.0115,aile=.45,tl=.80,bz=1.7790,barc=.0056,bt=.0010,binc=.0,mz=1.6735,mw=.0205,mc=1.0,lu=.0034,ll=.0050,nw=1.05,nd=.0128,nz=1.7070,nl=.0330,nb=.0042,joue=.0095,jz=1.722,mt=.0040,ra_=.20,sillon=.60,rides=1.0,cerne=.55)
KATYA=tete([(1.634,.077,.025),(1.640,.091,.043),(1.655,.0930,.0600),(1.680,.0905,.0705),(1.704,.0900,.0780),(1.732,.0895,.0820)],ox=.0378,ow=.0236,oh=.0092,cap=.0062,ob=.0096,tilt=.0058,ri=.80,fa=.55,fh=.0110,aile=.7,tl=1.0,bz=1.7725,barc=.0008,bt=.0019,binc=.0024,mz=1.6760,mw=.0225,mc=-1.8,lu=.0040,ll=.0060,nw=1.25,nd=.0084,nz=1.7135,nl=.0240,joue=.0110,jz=1.720,creux=.0075,mt=.0050,ra_=.22,sillon=.10)
def rousseurs(c,x,z,ax,m):
    q=np.random.RandomState(8)
    for i in range(34): u,v,r=(1 if i%2 else -1)*(.010+q.rand()*.044),1.7125+q.rand()*.024,.0009+q.rand()*.0007; c.mix(m,T('peau',.72,.50,.40),.62*st(r*1.5,r*.6,np.hypot(x-u,z-v)))

# ================= coiffures =================
def cheveux(build,peindre=None,**k):
    @canaux('cheveux')
    def detail(c):
        if peindre: peindre(c)
    return dict(famille='coiffure',build=lambda b:(build(b),victoria.F.grandir(b)),detail=detail,mats=dict(hair=(T('cheveux'),'hair'),lien=('17171c','leather')),voisins=('visage-victoria',),**k)
def crante(b):   # Dahlia
    n=25; G=[]; L=27; Q=[1.656,1.68,1.72,1.76,1.80,1.84,1.875,1.90,1.914]
    for i in range(L):
        t=i/(L-1); z=1.914-.258*t; g=float(np.interp(z,[1.66,1.70,1.735,1.770,1.800,1.815,1.8255,1.834,1.92],[80,72,65,60,51,40,24,0,0])); a=float(np.interp(z,Q,[.074,.086,.0925,.0945,.0945,.0915,.077,.048,.004])); q=float(np.interp(z,Q,[.088,.103,.113,.1155,.1155,.110,.092,.060,.004])); r=[]
        for j in range(n): th=math.radians(g+(360-2*g)*j/(n-1)); w=.0050*math.sin(2*math.pi*(z/.040)+2.2*math.cos(th))*min(1,t*5); r.append(V(((a+w)*math.sin(th),HY-(q+w)*math.cos(th),z)))
        G.append(r)
    G.append([V((p.x*.90,HY+(p.y-HY)*.90,p.z+.006)) for p in G[-1]]); b.loft('hair',G,HD,caps=(0,0),closed=False)
def peindre_crante(c):
    X_,Z_=victoria.F.local(c); w=np.sin(2*math.pi*(Z_/.040)+2.2*np.cos(np.arctan2(X_,-(c.y-HY)/BIG))); h=c.M('hair'); c.mix(h,T('cheveux',.50),.7*st(-.2,-.9,w)); c.mix(h,T('cheveux',1.5),.60*st(.45,.98,w)); c.mix(h,T('cheveux',1.9),.35*st(.86,1.,w))
def carre(b):   # Lucienne
    b.hair('hair',[(1.878,.084,.106,0,.0),(1.852,.097,.117,0,.0),(1.820,.102,.120,46,.0),(1.760,.106,.126,64,.0),(1.690,.112,.130,72,.004),(1.630,.120,.134,74,.008),(1.595,.108,.118,76,.010)],top=1.922,n=17,wav=-.05)
    # frange balayee d'une seule meche, d'une tempe a l'autre
    b.tube('hair',[fc(-.099,.030,1.772),fc(-.095,.056,1.806),fc(-.070,.088,1.832),fc(-.030,.104,1.846),fc(.014,.106,1.846),fc(.056,.095,1.834),fc(.088,.064,1.808),fc(.099,.030,1.768)],[(.005,.004),(.013,.010),(.016,.014),(.018,.015),(.018,.015),(.016,.014),(.013,.010),(.005,.004)],HD,n=6)
def chignon(b):   # Victoria
    F=victoria.F; couronne(b,F,'hair',[(1.911,.004,0),(1.905,.006,0),(1.890,.0065,0),(1.858,.0070,0),(1.846,.0070,23),(1.826,.0068,38),(1.800,.0066,50),(1.770,.0064,62),(1.740,.0064,70),(1.722,.0062,75),(1.706,.0080,95),(1.692,.0100,106),(1.686,-.002,108)],n=25)
    c=V((0,HY+.126,1.758)); d=V((0,1,-.12)).normalized(); u=X; v=d.cross(u)   # assez bas pour rester sous n'importe quel chapeau
    b.loft('hair',[[c+d*o+(u*math.cos(t)+v*math.sin(t))*r*(1+(.05 if j%2 else -.02)) for j,t in enumerate(2*math.pi*i/14 for i in range(14))] for o,r in((-.036,.030),(-.022,.046),(-.002,.054),(.018,.050),(.034,.034),(.040,.012))],HD); b.loft('lien',[[c+d*o+(u*math.cos(t)+v*math.sin(t))*r for t in(2*math.pi*i/14 for i in range(14))] for o,r in((-.036,.030),(-.036,.040),(-.026,.043),(-.024,.032))],HD,caps=(0,0))

def longue(b):   # Rosa : longue chevelure ondulee dans le dos
    w=lambda v:HD if v.z>1.66 else {'head':.55,'chest':.45} if v.z>1.585 else {'head':.15,'chest':.85} if v.z>1.52 else CH
    b.hair('hair',[(1.892,.070,.094,0,-.002),(1.880,.078,.102,3,-.002),(1.852,.090,.113,28,.0),(1.826,.096,.118,43,.0),(1.765,.100,.124,56,.004),(1.70,.100,.126,66,.008),(1.645,.094,.118,74,.012)],top=1.926,n=19,wav=-.02)
    b.tube('hair',[fc(.034,.074,1.893),fc(-.018,.108,1.857),fc(-.054,.097,1.824),fc(-.084,.060,1.780),fc(-.093,.040,1.725),fc(-.095,.026,1.670)],[(.020,.012),(.028,.017),(.026,.015),(.020,.013),(.015,.011),(.004,.004)],HD,n=6); b.tube('hair',[fc(.002,.076,1.893),fc(.040,.103,1.857),fc(.070,.083,1.820),fc(.090,.050,1.770),fc(.096,.034,1.715),fc(.096,.024,1.665)],[(.020,.012),(.025,.016),(.022,.014),(.018,.012),(.014,.010),(.004,.004)],HD,n=6)
    for i,x in enumerate((-.092,-.050,0,.050,.092)):
        e=1.25+.028*abs(i-2); m=9; b.tube('hair',[(x*(.66+.34*sst(0,3,j)+.16*math.sin(math.pi*j/m))+.012*math.sin(j*1.35+i*1.7),.070+.062*sst(0,4,j)+.020*math.sin(math.pi*j/m)+(.010 if i%2 else 0)-.012*abs(i-2),lerp(1.79,e,j/m)) for j in range(m+1)],[(.024,.018)]+[(.039+.005*(j%2),.025+.004*(j%2)) for j in range(1,m-1)]+[(.026,.018),(.003,.003)],w,n=6,up=X)
def courte(b):   # Juno : courte, en bataille, oreilles degagees
    couronne(b,victoria.F,'hair',[(1.914,.006,0),(1.906,.012,0),(1.886,.014,0),(1.860,.014,0),(1.843,.013,28),(1.815,.011,50),(1.785,.0085,62),(1.755,.0070,72),(1.730,.0064,88),(1.712,.0075,100),(1.698,.0090,110),(1.690,-.002,112)],n=23)
    for x,k in((-.050,.9),(-.012,1.1),(.026,1.0)): b.tube('hair',[fc(x*.6,.050,1.920),fc(x,.094,1.897),fc(x*1.2+.018,.106,1.860+.002*k),fc(x*1.2+.032,.103,1.826)],[(.018,.014),(.027,.018),(.021,.013),(.003,.003)],HD,n=6)
    for i in range(9): t=math.radians(75+26.5*i); r=.052+.022*(i%2); p=V((r*math.sin(t),HY-r*1.15*math.cos(t),1.900-.010*(i%2))); d=V((math.sin(t)*.8+.35,-math.cos(t)*.8,.75)).normalized(); b.tube('hair',[p-d*.022,p+d*.018,p+d*.052],[(.026,.018),(.021,.014),(.003,.003)],HD,n=5,up=X)
def frisee(b):   # boule de boucles : le volume de Juno, en rond
    c=V((0,HY+.016,1.806)); q=(.108,.120,.104); b.hair('hair',[(1.890,.076,.098,0,.004),(1.846,.100,.122,36,.006),(1.800,.107,.130,56,.008),(1.750,.108,.132,72,.010),(1.705,.100,.126,88,.012),(1.672,.086,.112,100,.014)],top=1.926,n=17,wav=-.03); n=62
    for i in range(n):
        h=1-2*(i+.5)/n; t=i*2.39996; r=math.sqrt(1-h*h); d=V((r*math.sin(t),-r*math.cos(t),h)); a=math.degrees(math.atan2(abs(d.x),-d.y)); p=c+V((d.x*q[0],d.y*q[1],d.z*q[2]))
        if p.z<1.678 or a<(30 if p.z>1.868 else 50 if p.z>1.835 else 72 if p.z>1.76 else 84): continue
        k=.0255+.006*((i*7)%5)/4; b.ball('hair',p,k,HD,n=6,m=3,sq=(1,1,.95))
    for i,(x,y,z) in enumerate(((0,.101,1.880),(-.032,.097,1.875),(.032,.096,1.873),(-.060,.090,1.864),(.060,.090,1.864),(-.080,.070,1.836),(.080,.070,1.836))): b.ball('hair',fc(x,y,z),.0225+.002*(i%3),HD,n=6,m=3,sq=(1,.9,.95))
def peindre_frisee(c):
    h=c.M('hair'); g=noise(c.pos,62,21); w=np.sin(noise(c.pos,30,22)*26+c.z*170)*.5+.5; c.mix(h,T('cheveux',.46),.55*st(.45,.15,w)); c.mix(h,T('cheveux',1.45),.42*st(.60,.95,w)*st(.35,.65,g))
def peindre_lisse(c):   # reflet en couronne et longues meches
    X_,Z_=victoria.F.local(c); h=c.M('hair'); th=np.arctan2(X_,-(c.y-HY)); c.mix(h,T('cheveux',.62),.34*(np.sin(th*40+np.sin(th*9)*2)*.5+.5)**2); c.mix(h,T('cheveux',1.55),.45*st(.020,.003,np.abs(Z_-1.852-.005*np.sin(th*15)))*st(-.6,.4,np.sin(th*31)))

# ================= couvre-chef =================
def incliner(rx,ry): return Matrix.Rotation(rx,3,'X')@Matrix.Rotation(ry,3,'Y')
def poser(b,i,z0,rx=0,ry=0):
    """incline un chapeau, a partir du point i, autour du centre de son bord (hauteur z0)"""
    M,p=incliner(rx,ry),V((0,HY,z0)); b.v[i:]=[tuple(p+M@(V(v)-p)) for v in b.v[i:]]
def tasse(z0,a,h,c,rx=0,ry=0):
    """le creux du chapeau, pour le jeu : au-dessus du bord, les cheveux tiennent dans l'ellipsoide a x h x c"""
    n=incliner(rx,ry)@Z; g=lambda k:round(k*BIG,4); return dict(centre=[0,round(1.66+(z0-1.66)*BIG-LOW,4),-HY],normale=[round(n.x,4),round(n.z,4),round(-n.y,4)],rayons=[g(a),g(h),g(c)])
NB=V((-.15,.16,1)).normalized()   # assiette du beret : plus haut devant
def beret(b):   # Lucienne
    n=NB; u=(X-n*X.dot(n)).normalized(); v=n.cross(u); q=lambda h,k:V((0,HY+.002,1.844))+n*h-u*.018*k+v*.010*k
    b.loft('beret',[ring(q(h,k),a,c,16,u,v) for h,a,c,k in((.016,.070,.086,0),(.012,.092,.112,0),(-.004,.097,.117,0),(-.007,.107,.129,0),(.014,.110,.133,0),(.026,.138,.154,.8),(.050,.146,.160,1.3),(.076,.112,.124,1.5),(.086,.030,.030,1.5))],HD,caps=(0,1)); b.tube('beret',[q(.084,1.5),q(.108,1.5)],.006,HD,n=5); victoria.F.grandir(b)
@canaux('tissu1','tissu2')
def peindre_beret(c):
    p=c.pos-np.array((0,HY+.0021,1.8432)); h=p@np.array(tuple(NB)); c.mix(c.M('beret'),T('tissu2'),st(.0175,.0165,h)*st(-.0145,-.0135,h))
CANOTIER=(1.836,-.10,.07); OUCHANKA=(1.822,-.05,0); HAUTDEFORME=(1.832,-.09,-.09)   # hauteur du bord, bascule en arriere, sur le cote
def canotier(b):   # Miss Ada
    i=len(b.v); z0=CANOTIER[0]; b.hat('paille',[(.094,.110,-.004,0),(.094,.110,.006,0),(.166,.184,.004,0),(.168,.186,-.001,0),(.166,.184,-.006,0),(.094,.110,-.004,0)],[(.100,.116,.003),(.0985,.1145,.078),(.092,.108,.084),(.040,.048,.0855)],('ruban',.006,.036,.1045,.1205),z0=z0,n=24); c=V((.104,HY+.012,z0+.025))
    for s in(-1,1): b.loft('ruban',[[c+V((.004+o,s*x+.004*s,h_+dz)) for o,h_ in((0,-h),(0,h),(.007,h),(.007,-h))] for x,h,dz in((.002,.006,0),(.026,.015,.002),(.040,.013,.000))],HD)
    b.box('ruban',c+V((.008,0,0)),(.006,.008,.009),HD); poser(b,i,*CANOTIER); victoria.F.grandir(b)
@canaux('tissu1','tissu2')
def peindre_canotier(c):
    p=c.M('paille'); r=np.hypot(c.x,(c.y-HY)*.9); c.mix(p,T('tissu1',.66),.42*(np.sin((r+c.z*.9)*640)*.5+.5)); c.mix(p,T('tissu1',1.22),.30*st(.55,.8,c.n3)); c.mix(c.M('ruban'),T('tissu2',.55),.35*(np.abs(((c.z*160)%1)-.5)<.12))
def ouchanka(b):   # Katya, sans l'etoile
    i=len(b.v); r=lambda a,c_,z,o=0,e=2.3:[V((a*sp(math.sin(t),e),HY+o-c_*sp(math.cos(t),e),z)) for t in(2*math.pi*k/20 for k in range(20))]; k_=lambda a,c_,z:[p*1 for p in[V((q.x*(1+.035*(j%2)),HY+(q.y-HY)*(1+.03*(j%2)),q.z)) for j,q in enumerate(r(a,c_,z))]]
    b.loft('bonnet',[r(.094,.114,1.815),r(.106,.126,1.895),r(.103,.121,1.950),r(.070,.085,1.974)],HD,caps=(0,1)); b.loft('fourrure',[r(.095,.115,1.813),k_(.116,.134,1.813),k_(.126,.144,1.850),k_(.124,.140,1.892),r(.104,.124,1.900)],HD,caps=(0,0)); b.box('fourrure',(0,HY-.138,1.862),(.070,.020,.043),HD,bev=.3)
    for x in(-1,1): b.loft('fourrure',chain([(.108*x,.0,1.85),(.121*x,.0,1.915),(.095*x,.0,1.966),(.040*x,.0,1.988)],[(.058,.014),(.060,.017),(.050,.015),(.030,.009)],8,Y,e=2.6),HD)
    b.tube('bonnet',[(-.05,-.0,1.998),(0,-.012,2.010),(.05,.0,1.998)],[(.010,.006)]*3,HD,n=4); poser(b,i,*OUCHANKA); victoria.F.grandir(b)
@canaux('tissu1','tissu2')
def peindre_ouchanka(c): c.tissu('bonnet'); f=c.M('fourrure'); c.mix(f,T('tissu2',1.35),.5*st(.50,.78,noise(c.pos*np.array([1,1,.4]),95,12))); c.mix(f,T('tissu2',.55),.5*st(.50,.22,noise(c.pos*np.array([1,1,.4]),80,13)))
def hautdeforme(b):   # Lady Ophelia : haut-de-forme et lunettes d'atelier
    i=len(b.v); z0=HAUTDEFORME[0]; cu=lambda t:abs(math.sin(t))**2.0
    b.hat('feutre',[(.094,.110,-.004,.0),(.094,.110,.006,.0),(.140,.156,.004,.012),(.152,.166,.010,.026),(.150,.164,.003,.026),(.138,.154,-.004,.012),(.094,.110,-.004,.0)],[(.100,.116,.003),(.096,.111,.060),(.099,.114,.120),(.106,.121,.142),(.103,.118,.149),(.050,.060,.151)],('ruban',.006,.040,.1040,.1200),z0=z0,n=24,curl=cu)
    for x in(-1,1):
        c,n_=V((.040*x,HY-.112,z0+.036)),V((.26*x,-1,.10)); disc(b,'laiton',c,n_,((-.012,.026),(.018,.031),(.026,.030),(.0265,.026)),HD,m=12); disc(b,'verre',c,n_,((.0262,.0245),(.0290,.018)),HD,m=12)
    b.tube('cuir',[V((-.012,HY-.133,z0+.040)),V((.012,HY-.133,z0+.040))],[(.005,.006)]*2,HD,n=5); poser(b,i,*HAUTDEFORME); victoria.F.grandir(b)
@canaux('tissu1','tissu2')
def peindre_hautdeforme(c): c.tissu('feutre'); v=c.M('verre'); c.mix(v,'ffffff',.6*st(.35,.95,c.nz+.5*c.n2))

# ================= hauts =================
def hanches(l,part=.25):
    """tour de hanches et jupe : memes parts que poids_pantalon, pour ne jamais se croiser ; chaque cote suit sa cuisse, le milieu (sur 2 l) suit les deux, et le bassin pour une part"""
    def w(v):
        if v.z>1.03: return K.wT(v)
        k=sst(-l,l,v.x); t=(1-sst(.815,.985,v.z))*(1-part*(1-abs(2*k-1))); return {'hips':1-t,'thigh.L':t*k,'thigh.R':t*(1-k)}
    return w
wP=hanches(.060)
def buste_commun(b,pid,rows,peau=None,w=None,fond=True):
    """le torse ; peau : hauteur ou l'habit s'arrete et ou la peau commence, jusqu'a l'anneau du cou"""
    z,a,c,y=COU; n=NR; e=lambda q:lerp(2.4,2.0,sst(1.47,z,q)); R=[ring((0,y_,z_),a_,c_,n,e=e(z_),ph=.5) for z_,a_,c_,y_ in rows if z_<z-.01]+[anneau_cou()]; k=len(R)-1 if peau is None else next(i for i,q in enumerate(rows) if q[0]>=peau); tube_ouvert(b,pid,R[:k+1],w or K.wT) if not fond else b.loft(pid,R[:k+1],w or K.wT,caps=(1,0))
    if peau: tube_ouvert(b,'peau',R[k:],K.wT)
def avant_bras(b,t0):
    t,a,c=POIGNET; r=[(.22,.046,.042),(.275,.0455,.0425),(.34,.050,.0435),(.42,.043,.0365)]; r=[q for q in r if q[0]>t0-.06]; tube_ouvert(b,'peau',[ring(K.SH+A*t_,a_,c_,10,U,S,2.0,.5) for t_,a_,c_ in r]+[anneau_poignet()],K.wA,'B')
PAN=[(BASQUE+.005,.158,.122,.008),(BASQUE,.1665,.1300,.008),(1.012,.165,.1385,.0045),(1.045,.155,.1265,.004)]   # bas d'un haut porte dehors, ourlet compris
def blouson(b):   # Roxy : tee-shirt porte par-dessus, veste courte ouverte, manches trois quarts
    buste_commun(b,'tee',PAN+[r for r in FEM if r[0]>1.05],1.48,wP,fond=False)
    b.loft('tee',[ring((0,y,z),a,c,NR,e=2.2,ph=.5) for z,a,c,y in((1.474,.146,.090,.010),(1.476,.1535,.0965,.010),(1.488,.1475,.0935,.010),(1.489,.139,.086,.010))],K.wT,caps=(0,0))
    arcs(b,'veste',[(1.095,.146,.112,.0,46,314),(1.115,.150,.116,.0,46,314),(1.16,.146,.114,-.002,44,316),(1.26,.156,.128,-.006,42,318),(1.36,.176,.144,-.010,40,320),(1.45,.180,.128,.006,38,322),(1.515,.150,.103,.012,40,320),(1.550,.100,.090,.010,52,308)],0,0,n=17); arcs(b,'veste',[(1.515,.118,.096,.012),(1.545,.100,.092,.010),(1.578,.106,.098,.012),(1.580,.094,.086,.012)],62,298,n=11,w={'chest':.8,'neck':.2})
    arcs(b,'bord',[(1.088,.148,.114,.0),(1.092,.155,.121,.0),(1.122,.156,.122,.0),(1.126,.148,.115,.0)],45,315,n=17)
    b.arm('veste',[(-.07,.045,.04),(-.05,.090,.084),(.0,.106,.099),(.05,.097,.091),(.14,.080,.074),(.24,.070,.064),(.345,.064,.056)],caps=(1,0)); b.arm('bord',[(.335,.058,.050),(.337,.067,.059),(.366,.064,.056),(.368,.048,.041)]); avant_bras(b,.35)
    for i in range(3): b.spikes('acier',[(b.at(-.02+.030*i,.080,-.045),b.at(-.02+.030*i,.120,-.066),.011)],{'upper_arm.L':.8,'clavicle.L':.2},'B')
@canaux('tissu1','tissu2','peau')
def peindre_blouson(c):
    c.tissu('tee'); c.nue('peau'); m=c.M('tee')&(c.y<0)&(c.z>1.10); a=np.arctan2(c.x,c.z-1.27); c.mix(m,'ffe040',st(.0016,-.0016,np.hypot(c.x,c.z-1.27)-.052*(.64+.36*np.cos(a*5)))); c.mix(m,'c8902a',.8*st(.0024,.0008,np.abs(np.hypot(c.x,c.z-1.27)-.052*(.64+.36*np.cos(a*5))))); v=c.M('veste'); c.line(v&(c.y>0),np.abs(c.x)-.055,.0022,T('tissu1',.55),.8); c.line(v&(c.y>0),c.z-1.40,.0022,T('tissu1',.55),.8)
    q=c.M('bord'); c.mix(q,T('tissu1',.62),.55*(np.abs(((c.ang*46/math.pi)%1)-.5)<.22))
def chemisier(b):   # Ophelia : rentre dans la ceinture, corset court, jabot, camee
    F=[(.99,.124,.098,.004),(1.04,.122,.096,.003)]+[(1.10,.108,.085,-.002),(1.19,.114,.088,-.004),(1.29,.142,.114,-.014),(1.36,.158,.146,-.026),(1.41,.158,.118,-.006),(1.48,.148,.092,.010),(1.525,.088,.071,.008)]
    z,a,c,y=COU; w=lambda v:K.wT(v) if v.z<1.54 else {'chest':1-sst(1.54,1.60,v.z),'neck':sst(1.54,1.60,v.z)}   # le col prolonge le buste, et le cou descend dedans
    b.loft('chemise',[ring((0,y_,z_),a_,c_,NR,e=lerp(2.4,2.0,sst(1.47,z,z_)),ph=.5) for z_,a_,c_,y_ in F+[(1.541,.0690,.0680,.002),(1.562,.0585,.0620,-.004),(1.606,.0530,.0562,-.012),(1.609,.0570,.0605,-.013),(1.604,.0465,.0495,-.012)]],w,caps=(1,0)); G=lambda z,a,c,y:(z,a+.010,c+.010,y); C=[G(1.074,.116,.090,.0),G(1.10,.108,.085,-.002),G(1.19,.114,.088,-.004),G(1.29,.142,.114,-.014),G(1.335,.150,.134,-.022)]
    b.loft('corset',[[V((a*sp(math.sin(t),2.4),y-c*sp(math.cos(t),2.4),z+(.022*abs(math.sin(2*t)) if i>=len(C) else 0))) for t in(2*math.pi*j/20 for j in range(20))] for i,(z,a,c,y) in enumerate([(1.076,.108,.084,.0)]+C+[(1.33,.140,.122,-.020)])],K.wT,caps=(0,0))
    for z,y in((1.115,-.100),(1.165,-.103),(1.215,-.110),(1.265,-.124)): b.box('laiton',(0,y,z),(.018,.006,.009),K.wT)
    n_={'chest':.4,'neck':.6}; b.loft('laiton',[ring((0,-.064,1.572),.019,.023,8,X,Z),ring((0,-.071,1.572),.017,.021,8,X,Z)],n_); b.loft('camee',[ring((0,-.068,1.572),.013,.017,8,X,Z),ring((0,-.075,1.572),.009,.012,8,X,Z)],n_)
    D=draper(b)   # jabot plisse, trois volants
    for i,(z,l) in enumerate(((1.392,.046),(1.440,.038),(1.488,.028))):
        P=lambda x,h,o:V((x*l*(1.12 if h<0 else .55),D((0,-.3,z+h),.0).y-o-(.007 if round(abs(x)*4)%2 else 0)*(1 if h<0 else .3),z+h-(.006*(1-abs(x)) if h<0 else 0))); X_=[-1+i_/4 for i_ in range(9)]
        b.loft('chemise',[[P(x,h,o) for x in X_]+[P(x,h,o-.007) for x in X_[::-1]] for h,o in((.030,.008),(-.030,.017))],CH)
    b.arm('chemise',[(-.07,.04,.036),(-.04,.080,.074),(.0,.096,.090),(.06,.094,.088),(.12,.070,.064),(.20,.056,.051),(.275,.054,.050),(.34,.056,.049),(.43,.049,.042),(.462,.047,.040)],caps=(1,0)); b.arm('corset',[(.450,.040,.034),(.452,.0515,.0445),(.494,.0480,.0410),(.495,.036,.030)]); avant_bras(b,.44)
@canaux('tissu1','tissu2','peau')
def peindre_chemisier(c):
    c.tissu('chemise'); c.nue('peau'); m=c.M('corset')&(c.ax<.2); c.line(m,((c.ang*7/np.pi)%1)-.5,.05,'d39a3a',.75); c.line(c.M('corset')&(c.ax>.2),c.tarm-.458,.002,'d39a3a',.9); c.mix(c.M('camee')&(np.hypot(c.x,c.z-1.574)<.006),'b8705a',.7)

def bras_nus(b):   # toute la peau du bras, de l'epaule au poignet
    tube_ouvert(b,'peau',[ring(K.SH+A*t,a*.80,c*.80,10,U,S,2.0,.5) for t,a,c in((-.07,.05,.045),(-.045,.070,.066),(-.01,.088,.084),(.05,.088,.082),(.13,.076,.070),(.21,.061,.057),(.275,.057,.053),(.34,.0625,.0545),(.42,.0535,.0455))]+[anneau_poignet()],K.wA,'B')
RENTRE=[(.99,.124,.098,.004),(1.04,.122,.096,.003)]   # bas d'un haut rentre dans la ceinture
def tailleur(b):   # Victoria : veste croisee cintree, epaulettes, chemisier a lavalliere
    wT=K.wT; w=lambda v:wT(v) if v.z<1.54 else {'chest':1-sst(1.54,1.60,v.z),'neck':sst(1.54,1.60,v.z)}
    b.loft('chemise',[ring((0,y_,z_),a_,c_,NR,e=lerp(2.4,2.0,sst(1.47,COU[0],z_)),ph=.5) for z_,a_,c_,y_ in [(1.17,.112,.086,-.003),(1.29,.140,.114,-.014),(1.355,.152,.128,-.020),(1.41,.154,.116,-.006),(1.48,.146,.090,.010),(1.525,.088,.071,.008),(1.541,.0690,.0680,.002),(1.562,.0590,.0625,-.004),(1.596,.0545,.0580,-.011),(1.599,.0580,.0615,-.012),(1.594,.0465,.0495,-.011)]],w,caps=(0,0))
    J=[(BASQUE,.168,.1325,.008,3.),(1.022,.158,.126,.003,2.),(1.085,.137,.108,-.002,1.5),(1.15,.138,.109,-.005,3),(1.22,.146,.118,-.010,8),(1.30,.164,.139,-.019,14),(1.37,.178,.143,-.016,20),(1.45,.180,.118,.004,29),(1.515,.128,.090,.010,42),(1.548,.086,.079,.006,52)]
    b.shell('veste',J,w=wT,n=23); D=draper(b)
    for x in(-1,1): revers(b,'revers',J,[(1.150,.006),(1.22,.038),(1.30,.062),(1.365,.080),(1.392,.086),(1.398,.046),(1.418,.058),(1.470,.044),(1.522,.026)],wT,x,.006)
    for z,x in((1.135,.036),(1.045,.042)):
        for s in(-1,1): p=D((x*s,-.3,z),.004); disc(b,'or_',p,(.3*s,-1,0),[(0,.0125),(.005,.0125),(.008,.008)],wT,m=8)
    q=lambda v:(lambda t:{'clavicle.L':.75*(1-t)+.25,'upper_arm.L':.75*t} if v.x>.09 else {'chest':1-.5*sst(.05,.09,v.x),'clavicle.L':.5*sst(.05,.09,v.x)})(sst(.15,.28,v.x))
    b.loft('veste',[ring((x,y,z),ry,rz,12,Y,Z,2.4,.5) for x,y,z,ry,rz in((.050,.012,1.545,.042,.010),(.095,.012,1.541,.060,.016),(.150,.010,1.533,.075,.025),(.200,.008,1.520,.084,.036),(.234,.008,1.504,.083,.041),(.255,.010,1.490,.070,.035),(.264,.010,1.482,.046,.021))],q,'B')
    b.arm('veste',[(-.05,.050,.046),(-.01,.084,.080),(.05,.086,.080),(.12,.078,.072),(.20,.068,.063),(.275,.064,.059),(.36,.063,.055),(.478,.054,.045),(.476,.040,.033)],caps=(1,0),n=12); b.arm('chemise',[(.46,.040,.034),(.462,.046,.039),(.497,.045,.038),(.496,.036,.030)])
    [b.ball('or_',b.at(.462,-.012-.018*i,-.050),.0065,K.wA,'B',n=6,m=3) for i in(0,1)]; c=V((0,-.112,1.515))
    for s in(-1,1):
        b.loft('chemise',[[c+V((s*x,-.004-.012*math.sin(min(1,x/.05)*2.6)+y_,z_+dz)) for y_,z_ in((-t,-h),(-t,h),(t,h),(t,-h))] for x,h,t,dz in((.006,.010,.008,0),(.034,.026,.014,.004),(.060,.024,.010,.0),(.068,.014,.005,-.004))],CH)
        b.tube('chemise',[c+V((.006*s,-.002,-.005)),c+V((.018*s,-.016,-.050)),c+V((.026*s,-.032,-.105)),c+V((.030*s,-.036,-.120))],[(.009,.005),(.016,.005),(.020,.005),(.018,.002)],CH,n=6,up=Y,e=3)
    b.ball('chemise',c+V((0,-.012,0)),.0145,CH,n=8,m=4)
@canaux('tissu1','tissu2')
def peindre_tailleur(c):
    c.tissu('veste','revers','chemise'); c.mix(c.M('veste','revers'),T('tissu1',1.45),.22*st(.3,.95,c.nz)); v=c.M('veste')&(c.ax<.2); c.line(v&(c.y<0)&(c.z<1.14),c.x,.0022,T('tissu1',.5),.8); c.line(v,c.z-BASQUE-.010,.0018,T('tissu1',.55),.7); c.line(v&(c.y>0)&(c.z<1.42),c.x,.0018,T('tissu1',.55),.7)
def gilet(b):   # Sunny : gilet de daim a franges, chemise teinte au noeud, collier de bois
    buste_commun(b,'chemise',RENTRE+[r for r in FEM if r[0]>1.05],1.48); wT=K.wT
    b.loft('chemise',[ring((0,y,z),a,c,NR,e=2.2,ph=.5) for z,a,c,y in((1.474,.146,.090,.010),(1.476,.1535,.0965,.010),(1.488,.1475,.0935,.010),(1.489,.139,.086,.010))],wT,caps=(0,0))
    b.shell('gilet',[(1.060,.152,.120,.0,28),(1.12,.137,.109,-.002,26),(1.20,.143,.113,-.005,25),(1.30,.165,.140,-.014,25),(1.38,.177,.148,-.014,28),(1.45,.176,.124,.006,37),(1.512,.130,.092,.012,52)],w=wT,n=17); D=dict(cut=.018,th=.005)
    around(b,'frange',1.072,.992,.154,.122,.0,21,.034,flare=1.09,t0=31,t1=329,w=wT,**D); around(b,'frange',1.335,1.255,.175,.152,-.012,5,.032,flare=1.02,t0=36,t1=96,w=wT,**D); around(b,'frange',1.335,1.255,.175,.152,-.012,5,.032,flare=1.02,t0=264,t1=324,w=wT,**D)
    b.arm('chemise',[(-.07,.045,.04),(-.035,.074,.068),(.03,.080,.074),(.12,.069,.063),(.20,.062,.056),(.28,.061,.055),(.36,.072,.067),(.445,.094,.088),(.440,.085,.079),(.37,.050,.045)],caps=(1,0),n=12); avant_bras(b,.40)
    for i in range(13): t=math.radians(-78+156*i/12); b.ball('bois' if i%3 else 'perle',(.092*math.sin(t),.014-.138*max(0,math.cos(t))**.55,1.500-.090*max(0,math.cos(t))),.0095,CH,n=6,m=4)
@canaux('tissu1','tissu2','peau')
def peindre_gilet(c):
    c.nue('peau'); s=c.M('chemise'); d=c.ax>.20; u=np.where(d,(c.ax-.36),c.x); v=np.where(d,c.z-1.30,c.z-1.26); r=np.hypot(u,v); w=((np.arctan2(v,u)/6.2832*3+r*8.5+.16*c.n1)%1)*4
    for i,k in enumerate((T('tissu2'),'f4ecd8',T('tissu2',1.5,.72,.62),T('tissu2',.62,.80,1.25))): c.mix(s,k,.95*st(.75,.35,np.abs(((w-i+2)%4)-2)))
    c.mix(s,'fff8e8',.45*st(.62,.80,noise(c.pos,38,51))); g=c.M('gilet'); c.line(g,c.z-1.082,.0020,T('tissu1',1.5),.8); c.mix(g,T('tissu1',1.6),.8*st(.0040,.0024,np.abs(np.hypot(c.ax-.112,c.z-1.41)-.017))*(c.ny<0)); c.line(c.M('frange'),c.z-1.066,.003,T('tissu1',.6),.6)
def neon(b):   # Nyx : blouson court surdimensionne, combinaison, lisieres lumineuses
    w=lambda v:K.wT(v) if v.z<1.54 else {'chest':1-sst(1.54,1.60,v.z),'neck':sst(1.54,1.60,v.z)}
    b.loft('maille',[ring((0,y_,z_),a_,c_,NR,e=lerp(2.4,2.0,sst(1.47,COU[0],z_)),ph=.5) for z_,a_,c_,y_ in RENTRE+[r for r in FEM if 1.05<r[0]<1.53]+[(1.541,.0685,.0675,.002),(1.562,.0585,.0620,-.004),(1.600,.0530,.0562,-.011),(1.603,.0565,.0600,-.012),(1.598,.0465,.0495,-.011)]],w,caps=(1,0))
    J=[(1.150,.150,.122,-.004,30),(1.165,.170,.140,-.004,28),(1.22,.183,.154,-.006,27),(1.32,.188,.164,-.012,26),(1.41,.184,.146,-.002,30),(1.49,.158,.112,.012,40),(1.530,.112,.094,.012,50)]
    b.shell('blouson',J,n=17); arcs(b,'blouson',[(1.515,.118,.098,.012),(1.550,.106,.098,.012),(1.585,.110,.103,.014)],52,308,n=13,w={'chest':.8,'neck':.2},th=.012); arcs(b,'neon',[(1.580,.1115,.1045,.014),(1.591,.1120,.1050,.014)],51,309,n=13,w={'chest':.8,'neck':.2},th=.015)
    arcs(b,'neon',[(1.168,.1725,.1425,-.004),(1.180,.1760,.1460,-.005)],29,331,n=17,th=.006)
    b.arm('blouson',[(-.07,.05,.045),(-.035,.090,.084),(.02,.099,.093),(.10,.091,.085),(.17,.093,.087),(.25,.089,.083),(.33,.085,.078),(.41,.078,.069),(.435,.058,.050),(.43,.05,.043)],caps=(1,0),n=11); b.arm('neon',[(.175,.0915,.0855),(.177,.0960,.0900),(.189,.0960,.0900),(.191,.0905,.0845)],n=11); b.arm('sangle',[(.425,.052,.044),(.43,.060,.052),(.465,.056,.047),(.47,.040,.034)]); avant_bras(b,.44)
    b.box('sangle',(.122,-.142,1.395),(.030,.012,.022),CH,ax=V((1,.55,0)).normalized(),ay=V((-.55,1,0)).normalized()); b.box('neon',(.120,-.155,1.395),(.018,.003,.004),CH,ax=V((1,.55,0)).normalized(),ay=V((-.55,1,0)).normalized())
@canaux('tissu1','tissu2','peau')
def peindre_neon(c):
    c.tissu('blouson'); c.nue('peau'); s=c.M('maille')&(c.z<1.54); gx,gz=(c.x*22+.5)%1,(c.z*22)%1; k=s&(((np.abs(gx-.5)<.07)&(noise(np.floor(c.pos*22+.5),1,71)>.5))|((np.abs(gz-.5)<.07)&(noise(np.floor(c.pos*22),1,72)>.55))); c.mix(k,T('tissu2'),.8); c.glow[k]=.75
    j=c.M('blouson')&(c.ax<.2); r=np.hypot(c.x,c.z-1.345); q=st(.0055,.0035,np.abs(r-.055))*(c.y>.05)*j; c.mix(j,T('tissu2'),q); c.mix(j,T('tissu2'),st(.0042,.0026,np.abs(c.x))*(np.abs(c.z-1.392)<.026)*(c.y>.05)); c.stripes(c.M('blouson')&(c.tarm>.33)&(c.ax>.2),c.tarm*30,.22,T('tissu1',.6),.7)
def tunique(b):   # Itzel : tunique sans manches, grand collier, peau de jaguar, ceinture tissee
    buste_commun(b,'lin',PAN+[r for r in FEM if r[0]>1.05],1.50,wP,fond=False); b.belt('ceinture',1.075,.143,.112,h=.020,y=.0,n=20,th=.008); disc(b,'or_',(0,-.112,1.075),(0,-1,0),((0,.028),(.010,.028),(.015,.016)),K.wT,m=10)
    b.tube('jaguar',[(.118,-.045,1.520),(.095,-.140,1.42),(.010,-.158,1.29),(-.104,-.104,1.15),(-.124,.036,1.12),(-.03,.112,1.23),(.090,.118,1.40),(.126,.030,1.515)],[(.044,.009)]*8,K.wT,n=6,up=X)
    for z,a,c,p in((1.535,.098,.086,'or_'),(1.505,.126,.106,'ceinture'),(1.470,.150,.124,'or_')): b.loft(p,[[V(((a+d)*sp(math.sin(t),2.3),.004-(c+d)*sp(math.cos(t),2.3),z+h)) for t in(2*math.pi*j/20 for j in range(20))] for d,h in((-.030,.012),(.002,.012),(.010,-.012),(-.010,-.018))],CH,caps=(0,0))
    bras_nus(b); cuff(b,'or_',.130,.067,.030); cuff(b,'ceinture',.165,.063,.022); cuff(b,'or_',.440,.0495,.050); cuff(b,'ceinture',.440,.0525,.018)
@canaux('tissu1','tissu2','peau')
def peindre_tunique(c):
    c.tissu('lin'); c.nue('peau'); j=c.M('jaguar'); g=noise(c.pos,34,9); c.mix(j,'2a1810',.95*st(.58,.61,g)*st(.74,.71,g)); c.mix(j,'8a4a18',.8*st(.71,.74,g)); l=c.M('lin')&(c.z<1.022); c.mix(l,T('tissu2'),.95*st(1.021,1.019,c.z)); c.mix(l,'ecb844',.95*(np.abs(((c.ang*11)%1)-.5)*.055>np.abs(c.z-1.004)-.004)*(np.abs(c.z-1.004)<.013))
    b=c.M('ceinture'); a=np.where(c.ax>.25,np.arctan2(c.y,c.z-1.1)*5,c.ang*9); c.mix(b,T('tissu2',.55),.75*st(.20,.15,np.abs((a%1)-.5)))

# ================= bas =================
def ceinture(b,pid,a=.139,c=.109,y=.004): b.loft(pid,[ring((0,y,z),a+d,c+d,20,e=2.4,ph=.5) for z,d in((1.004,-.004),(1.008,.0065),(TAILLE,.001),(TAILLE+.001,-.004),(1.010,-.022))],K.wT,caps=(0,0))
def bassin_f(b): return [(1.016,.137,.107,.004),(.985,.149,.117,.005),(.935,.163,.126,.006),(.885,.171,.127,.006)]
LARGE=[(.835,.088,.108,.004),(.780,.086,.104,.003),(.70,.080,.096,.001),(.60,.074,.087,-.001),(.53,.071,.084,-.004),(.46,.069,.080,.0),(.36,.070,.083,.005),(.25,.069,.082,.005),(.15,.073,.090,.007),(.100,.075,.096,.007),(.104,.060,.080,.007)]   # z, demi-largeur, demi-profondeur, avance
def elargir(b,nb,h,nf,nj,L=None,i0=0):
    """pantalon() aplatit fort l'interieur du mollet, pour des corps aux jambes serrees ; ici une chaussure montante doit y tenir"""
    L=L or LARGE; m=h+1+nf; o=i0+nb*2*h+nf
    for i in range(o,o+2*nj*m):
        x,y,z=b.v[i]; mi=.003+.10*max(0,.80-z)
        if z<.80 and abs(abs(x)-mi)<1e-6: g=b.K.legc(z); r=JAMBE(z,L); b.v[i]=(math.copysign(max(.003+.045*max(0,.80-z),g.x-math.sqrt(max(0,1-((y-g.y-r[2])/r[1])**2))*r[0]),x),y,z)
def JAMBE(z,L=None): L=L or LARGE; q=[r[0] for r in L][::-1]; return [float(np.interp(z,q,[r[k] for r in L][::-1])) for k in(1,2,3)]
def ourlet(b,i,k=.052,z0=.21,z1=.10):
    """l'ourlet remonte sur le cou-de-pied : une chaussure montante ne le traverse plus"""
    for j in range(i,len(b.v)):
        x,y,z=b.v[j]
        if z<z0: g=b.K.legc(z); b.v[j]=(x,y,z+k*max(0,min(1,(g.y+.020-y)/.090))*sst(z0,z1,z))
def pantalon_rouille(b):   # Rouille : genouilleres depareillees, large ceinture ; d'une seule piece
    pantalon(b,'pant',bassin_f(b),((.044,.850),(.0,.847),(-.038,.850)),LARGE,h=8); elargir(b,4,8,3,len(LARGE)); ourlet(b,0)
    ceinture(b,'cuir'); b.box('rouille_',(0,-.112,1.028),(.026,.006,.017),K.wT)
    jambe(b,'genou',[(.600,.066,.078,-.001),(.598,.0805,.0935,-.001),(.530,.0805,.0935,-.005),(.460,.0785,.0905,.0),(.458,.062,.073,.0)])
@canaux('tissu1','tissu2')
def peindre_rouille(c):
    c.tissu('pant',pli=.3); r=c.M('rouille_'); c.mix(r,'d8803a',.7*st(.52,.70,c.n2)); c.mix(r,'4a2418',.7*st(.45,.25,c.n1)); c.mix(c.M('pant'),T('tissu1',.6),.4*(np.abs(np.arctan2(c.ax-.105,-c.y)-1.55)<.04)*(c.z<.90))
def tour_jupe(b,rows,n=22,wav=0,k=8):
    """jupe et doublure. Chaque cote suit sa cuisse et le devant se tend de l'une a l'autre ; la doublure ferme le dessous juste au-dessus de l'ourlet, la jambe la traverse"""
    w=hanches(.075,0); f=lambda a,c,y,z,i:[V((a*(1+wav*i*math.cos(k*t))*sp(math.sin(t),2),y-c*(1+wav*i*math.cos(k*t))*sp(math.cos(t),2),z)) for t in(2*math.pi*(j+.5)/n for j in range(n))]; m=len(rows)-1
    b.loft('jupe',[f(a,c,y,z,i/m) for i,(z,a,c,y) in enumerate(rows)],w,caps=(0,0)); z,a,c,y=rows[-1]; b.loft('short',[f(a,c,y,z+.001,1),f(a-.008,c-.008,y,z+.003,1),f(a-.011,c-.013,y,z+.016,1)],w,caps=(0,1))
JAMBES=[(.700,.040,.046,.0),(.665,.061,.070,.0),(.62,.0610,.0705,.0),(.565,.0565,.0655,-.002),(.530,.0550,.0650,-.004),(.495,.0510,.0600,-.001),(.440,.0510,.0615,.006),(.380,.0515,.0635,.009),(.300,.0440,.0545,.007),(.220,.0360,.0440,.003),(CHEVILLE[0],CHEVILLE[1],CHEVILLE[2],.001)]   # amincies en haut : cachees sous la jupe
def jupe(b):   # Victoria : jupe droite, collant opaque
    jambe(b,'collant',JAMBES,caps=(1,0)); tour_jupe(b,[(1.016,.137,.107,.004),(.985,.151,.121,.006),(.95,.164,.134,.007),(.90,.172,.137,.007),(.84,.173,.130,.006),(.76,.169,.115,.004),(.68,.164,.101,.002),(.605,.160,.090,.0)]); ceinture(b,'jupe')
@canaux('tissu1','tissu2')
def peindre_jupe(c): c.tissu('jupe','collant','short'); c.mix(c.M('jupe')&(np.abs(c.ang)<.02)&(c.z<.9),T('tissu1',.55),.6); c.line(c.M('jupe'),c.z-.620,.002,T('tissu1',.55),.7)
AMPLE=[(.835,.100,.120,.004),(.780,.106,.124,.004),(.70,.114,.129,.003),(.640,.119,.133,.002),(.592,.122,.136,.001),(.596,.106,.120,.001)]
def jupe_culotte(b):   # Citoyenne Margot : jupe-culotte a rayures, large ceinture nouee
    pantalon(b,'jupe',[(1.016,.137,.107,.004),(.985,.153,.121,.005),(.935,.172,.133,.006),(.885,.183,.138,.006)],((.050,.846),(.0,.842),(-.044,.846)),AMPLE,h=8); elargir(b,4,8,3,len(AMPLE),AMPLE); jambe(b,'collant',JAMBES,caps=(1,0))
    ceinture(b,'ruban'); b.tube('ruban',[(.128,-.05,1.026),(.162,-.075,.970),(.172,-.085,.915)],[(.018,.008),(.026,.009),(.030,.006)],HP,n=6,up=X); b.ball('ruban',(.132,-.055,1.026),.020,HP,n=7,m=4)
@canaux('tissu1','tissu2')
def peindre_jupe_culotte(c):
    c.tissu('jupe','collant','ruban'); j=c.M('jupe'); q=(np.arctan2(c.x/.215,-c.y/.140)*26/(2*math.pi)+.5)%2; c.mix(j,T('tissu2'),.95*st(.30,.24,np.abs(q-.5))); c.mix(j,'f4eedc',.95*st(.12,.07,np.minimum(np.abs(q-1.),np.minimum(q,2-q)))); c.line(j,c.z-.612,.006,'f4eedc',.9)
EVASE=[(.835,.086,.106,.004),(.780,.082,.100,.003),(.70,.075,.090,.001),(.60,.069,.081,-.001),(.53,.067,.079,-.004),(.46,.067,.081,.0),(.36,.073,.089,.004),(.25,.085,.108,.003),(.15,.096,.128,.0),(.060,.104,.144,-.004),(.064,.090,.128,-.004)]
def jean(b):   # Sunny : jean a pattes d'elephant, marguerite et piece
    pantalon(b,'jean',bassin_f(b),((.044,.850),(.0,.847),(-.038,.850)),EVASE,h=8); elargir(b,4,8,3,len(EVASE),EVASE); ourlet(b,0,.034,.24,.06); ceinture(b,'cuir'); b.box('laiton',(0,-.112,1.028),(.024,.006,.017),K.wT)
@canaux('tissu1','tissu2')
def peindre_jean(c):
    c.tissu('jean',pli=.22); j=c.M('jean'); c.mix(j,T('tissu1',1.5,1.45,1.35),.42*st(.45,.85,c.n1)*(c.z<.82)); s=np.arctan2(c.ax-.100,-c.y); g=T('tissu1',2.0,1.6,.9); pt=(np.sin(c.z*640)>-.3); c.line(j&(c.z<.90),np.abs(s-1.55)-.05,.012,g,.7*pt); c.line(j&(c.z<.16),c.z-.092-.034*np.clip((.02-c.y)/.09,0,1),.0018,g,.8)
    for x0,z0,r0 in((.090,.655,.030),(-.115,.300,.026)):
        q=j&(c.y<-.02)&(c.x*x0>0); u,v=c.x-x0,c.z-z0; r=np.hypot(u,v); a=np.arctan2(v,u); c.mix(q,'f8f2e4',st(.0020,-.0020,r-r0*(.72+.28*np.cos(a*6)))); c.mix(q,'f0b02a',st(.0020,-.0020,r-r0*.30))
    q=j&(c.y<-.02)&(c.x<0); u,v=c.x+.092,c.z-.560; k=np.maximum(np.abs(u*.9+v*.3),np.abs(v*.9-u*.3)); c.mix(q,T('tissu2',1.3),st(.0020,-.0020,k-.026)); c.mix(q,'f4ecd8',st(.0016,.0006,np.abs(k-.0225))*(np.sin(a*0+(u+v)*900)>0))
COURT=[(.835,.090,.109,.004),(.780,.091,.108,.003),(.70,.090,.105,.001),(.632,.092,.106,-.001),(.590,.093,.107,-.002),(.594,.078,.092,-.002)]
def bermuda(b):   # Katya : la coupe de son treillis, arretee au genou
    pantalon(b,'toile',bassin_f(b),((.044,.850),(.0,.847),(-.038,.850)),COURT,h=8); elargir(b,4,8,3,len(COURT),COURT); ceinture(b,'sangle'); b.box('laiton',(0,-.112,1.028),(.026,.006,.015),K.wT); g=K.legc(.715)
    b.box('toile',(g.x+.090,.0,.712),(.014,.050,.052),K.wL,'B'); b.box('toile',(g.x+.095,.0,.756),(.014,.054,.013),K.wL,'B')
    tube_ouvert(b,'peau',[ring(K.legc(z)+Y*o,a,c,12,e=2.1,ph=.5) for z,a,c,o in [(.70,.056,.064,.0)]+JAMBES[2:]],K.wL,'B')
@canaux('tissu1','tissu2','peau')
def peindre_bermuda(c):
    c.tissu('toile','sangle'); c.nue('peau'); q=c.M('toile'); g=lambda f,s:noise(c.pos*np.array([1,1,1.5]),f,s); c.mix(q,T('tissu1',.62),.95*st(.555,.575,g(11,61))); c.mix(q,T('tissu1',1.45,1.25,1.0),.9*st(.60,.62,g(13,62))); c.mix(q,T('tissu1',.34),.9*st(.67,.69,g(15,63))); c.line(q&(c.z<.70),c.z-.612,.0016,T('tissu1',.4),.8)

# ================= chaussures =================
def baskets(b):   # Victoria
    jambe(b,'chaussette',[(.252,.0370,.0450,.004),(.250,.0445,.0540,.004),(.232,.0465,.0560,.004),(.222,.0415,.0500,.003),(.204,.0465,.0555,.003),(.192,.0410,.0490,.002),(.172,.0460,.0545,.002),(.158,.0400,.0475,.001),(.115,.0420,.0500,.0)]); soulier(b,'basket','sole',k=.92,L=1.06,top=.118,p=.024,bout=1.08); f=K
    for t in(.050,.074,.098): b.loft('lacet',[[f.fb+f.fd*(t*1.06+o)+f.fs*x*.030+Z*(.147-.36*max(0,t-.045)*1.35+h_*.8-x*x*.014) for x,h_ in((-1,-.010),(-.6,.003),(.6,.003),(1,-.010))] for o in(-.0045,.0045)],FT,'B')
@canaux('tissu1','tissu2')
def peindre_baskets(c):
    b=c.M('basket'); q=np.stack([c.ax,c.y,c.z],1)-np.array(tuple(K.fb)); al=q@np.array(tuple(K.fd)); c.mix(b,T('tissu2'),.95*st(.21,.15,np.abs(((al-c.z*.55)*32)%1-.5))*st(.004,.007,al)*st(.087,.084,al)*(np.abs(c.nz)<.75)*st(.044,.047,c.z)*st(.106,.103,c.z)); c.mix(b,T('tissu2'),.9*(al<-.058)*(c.z>.085)); c.glow[b]=.30
    c.mix(c.M('sole'),T('tissu2'),.9*(np.abs(c.z-.022)<.004)); s=c.M('chaussette'); c.mix(s,T('tissu2'),.9*(np.abs(c.z-.238)<.0045)); c.glow[s]=.25
def bottes(b):   # Katya : tige raccourcie pour tenir sous un pantalon
    soulier(b,'cuir','sole',k=1.0,L=1.10,top=.128,p=.026,talon=.010,bout=1.12,cou=1.02); jambe(b,'cuir',[(.232,.036,.043,.003),(.236,.0490,.0580,.003),(.228,.0530,.0625,.003),(.18,.0510,.0600,.003),(.13,.0490,.0600,.003),(.10,.0440,.0560,.002)])
    for t,h,y in((.066,.156,0),(.040,.170,0),(.012,.186,0)): b.loft('lacet',[[K.fb+K.fd*(t+o)+K.fs*x*.032+Z*(h+h_-x*x*.012) for x,h_ in((-1,-.012),(-.6,.002),(.6,.002),(1,-.012))] for o in(-.004,.004)],FT,'B')
@canaux('tissu1','tissu2')
def peindre_bottes(c): b=c.M('cuir'); c.mix(b&(c.z>.222),T('tissu1',.6),.8); al=(np.stack([c.ax,c.y,c.z],1)-np.array(tuple(K.fb)))@np.array(tuple(K.fd)); c.line(b,al-.140,.0022,T('tissu1',.5),.8)
def derbies(b):   # Lucienne : derbies de ville et chaussettes roulees
    jambe(b,'chaussette',[(.206,.0370,.0450,.003),(.204,.0465,.0555,.003),(.190,.0480,.0570,.003),(.172,.0470,.0555,.002),(.164,.0410,.0490,.002),(.115,.0420,.0500,.0)]); soulier(b,'cuir','sole',k=.90,L=1.05,top=.108,p=.016,talon=.012,bout=1.0)
    for t in(.056,.080): b.loft('lacet',[[K.fb+K.fd*(t+o)+K.fs*x*.024+Z*(.133-.36*max(0,t-.045)*1.35+h_*.7-x*x*.012) for x,h_ in((-1,-.010),(-.6,.003),(.6,.003),(1,-.010))] for o in(-.003,.003)],FT,'B')
@canaux('tissu1','tissu2')
def peindre_derbies(c):
    b=c.M('cuir'); q=np.stack([c.ax,c.y,c.z],1)-np.array(tuple(K.fb)); al=q@np.array(tuple(K.fd)); la=q@np.array(tuple(K.fs)); c.mix(b,T('tissu1',1.7),.45*st(.5,.95,c.nz)*(al>.12)); c.line(b,al-.142-.010*np.cos(la*90),.0022,T('tissu1',.45),.9); c.mix(b,T('tissu1',.45),.8*st(.0024,.0012,np.abs(((la*70)%1)-.5)/70)*(np.abs(al-.136-.010*np.cos(la*90))<.0016)); s=c.M('chaussette'); c.mix(s,T('tissu2',.7),.4*(np.abs(((np.arctan2(c.ax-K.ank,-c.y)*7)%1)-.5)<.16)); c.glow[s]=.2
def talons(b):   # Dahlia : souliers a bride, talon large
    soulier(b,'cuir',None,k=.88,L=1.02,top=.086,p=.010,talon=.040,bout=.95); F=lambda t,w,z0,z1:[K.fb+K.fd*t*1.02+K.fs*x*w*.88+Z*h for x,h in((-1,z0),(1,z0),(1,z1),(-1,z1))]
    b.loft('talon',[F(t,w,z0,z1) for t,w,z0,z1 in((-.080,.036,.034,.062),(-.030,.046,.030,.060),(.035,.047,.010,.034),(.060,.050,.0,.020),(.115,.0535,.0,.014),(.172,.0470,.001,.015),(.212,.0290,.006,.020))],FT,'B'); b.loft('talon',[[K.fb+K.fd*t*1.02+K.fs*x*w*.88+Z*z for t,x in((t0,-1),(t0,1),(-.022,1),(-.022,-1))] for z,w,t0 in((0,.034,-.074),(.046,.042,-.082))],FT,'B')
    b.loft('bride',[ring(K.legc(z)+Y*o,a,c,12,e=2.1,ph=.5) for z,a,c,o in((.146,.036,.044,.002),(.147,.0425,.0510,.002),(.165,.0425,.0510,.002),(.166,.036,.044,.002))],FT,'B',caps=(0,0)); b.loft('cuir',[[K.fb+K.fd*t+K.fs*x*w+Z*z for t,x in((-.066,-1),(-.066,1),(-.040,1),(-.040,-1))] for z,w in((.100,.026),(.166,.014))],FT,'B'); b.ball('laiton',K.legc(.156)+V((.043,-.012,0)),.0095,FT,'B',n=6,m=4)
@canaux('tissu1','tissu2')
def peindre_talons(c): b=c.M('cuir'); al=(np.stack([c.ax,c.y,c.z],1)-np.array(tuple(K.fb)))@np.array(tuple(K.fd)); c.mix(b,T('tissu2'),.95*st(.158,.161,al)); c.line(b,al-.154,.0016,T('tissu1',.5),.8); c.glow[b]=.15

# ================= mains =================
def mains(b): tube_ouvert(b,'peau',[anneau_poignet()]+[ring(K.SH+A*t,a,c,10,U,S,2.0,.5) for t,a,c in((.520,.0340,.0280),(.540,.0330,.0270))],K.wA,'B'); b.hand('peau')
@canaux('peau')
def peindre_mains(c): c.nue('peau')

t1,t2=T('tissu1'),T('tissu2'); PEAU=(T('peau'),'skin')
def chapeau(nom,de,build,detail,mats,creux,**k): return dict(famille='chapeau',nom=nom,de=de,build=build,detail=detail,mats=mats,voisins=('visage-victoria',),regles=dict(tasse=creux),**k)
def haut(nom,de,build,detail,tissus,**mats): return dict(famille='haut',nom=nom,de=de,build=build,detail=detail,tissus=tissus,mats=dict(peau=PEAU,**mats),voisins=('visage-victoria','corps'))
VOISIN=('haut-blouson',); LAITON=('d39a3a','metal'); OR=('ecb844','metal')
PIECES={
 'corps':dict(famille='mains',nom='Femme',de='victoria',build=mains,detail=peindre_mains,mats=dict(peau=PEAU),voisins=VOISIN),
 'visage-victoria':dict(famille='visage',nom='Ovale',de='victoria',voisins=VOISIN,**visage_tete(victoria.F)),
 'visage-dahlia':dict(famille='visage',nom='Lèvres pleines',de='dahlia',voisins=VOISIN,**visage_tete(dahlia.F)),
 'visage-lucienne':dict(famille='visage',nom='Taches de rousseur',de='lucienne',voisins=VOISIN,**visage_tete(LUCIENNE,rousseurs)),
 'visage-juno':dict(famille='visage',nom='Grand sourire',de='juno',voisins=VOISIN,**visage_tete(JUNO)),
 'visage-ada':dict(famille='visage',nom='Aquilin et ridé',de='ada',voisins=VOISIN,**visage_tete(ADA)),
 'visage-katya':dict(famille='visage',nom='Pommettes hautes',de='katya',voisins=VOISIN,**visage_tete(KATYA)),
 'coiffure-crantee':dict(nom='Crantée',de='dahlia',**cheveux(crante,peindre_crante,regles=dict(oreilles=False))),
 'coiffure-carre':dict(nom='Carré',de='lucienne',**cheveux(carre,regles=dict(oreilles=False))),
 'coiffure-chignon':dict(nom='Chignon bas',de='victoria',**cheveux(chignon,peindre_lisse,regles=dict(oreilles=True))),
 'coiffure-longue':dict(nom='Longue ondulée',de='rosa',**cheveux(longue,peindre_lisse,regles=dict(oreilles=False))),
 'coiffure-courte':dict(nom='Courte en bataille',de='juno',**cheveux(courte,regles=dict(oreilles=True))),
 'coiffure-frisee':dict(nom='Frisée',de='juno',**cheveux(frisee,peindre_frisee,regles=dict(oreilles=False))),
 # tasse : au-dessus de ce plan, les cheveux rentrent dans cet ellipsoide (repere du jeu : hauteur en y, regard vers +z)
 'chapeau-beret':chapeau('Béret','lucienne',beret,peindre_beret,dict(beret=(t1,'cloth')),dict(centre=[0,1.8432,.0279],normale=[round(NB.x,4),round(NB.z,4),round(-NB.y,4)],rayons=[.0985,.0760,.1185]),tissus=('7a2a34','2a2028')),
 'chapeau-canotier':chapeau('Canotier','ada',canotier,peindre_canotier,dict(paille=(t1,'plain'),ruban=(t2,'cloth')),tasse(CANOTIER[0],.092,.074,.108,*CANOTIER[1:]),tissus=('dcbc74','2a3f7a')),
 'chapeau-ouchanka':chapeau('Bonnet de fourrure','katya',ouchanka,peindre_ouchanka,dict(bonnet=(t1,'cloth'),fourrure=(t2,'fur')),tasse(OUCHANKA[0],.091,.125,.111,*OUCHANKA[1:]),tissus=('57603a','7a6e62')),
 'chapeau-haut-de-forme':chapeau('Haut-de-forme','ophelia',hautdeforme,peindre_hautdeforme,dict(feutre=(t1,'cloth'),ruban=(t2,'cloth'),cuir=('5a2f1e','leather'),laiton=LAITON,verre=('a8dce8','glow')),tasse(HAUTDEFORME[0],.090,.120,.106,*HAUTDEFORME[1:]),tissus=('2c3a40','b5522c'),uvk=dict(verre=1.3)),
 'haut-blouson':dict(haut('Veste et tee-shirt','roxy',blouson,peindre_blouson,('2f6f8f','f2efe6'),veste=(t1,'leather'),bord=(T('tissu1',.85),'cloth'),tee=(t2,'cloth'),acier=('c8d0dc','metal')),uvk=dict(tee=1.25)),
 'haut-chemisier':haut('Chemisier et corset','ophelia',chemisier,peindre_chemisier,('d6dfe8','5a2f1e'),chemise=(t1,'cloth'),corset=(t2,'leather'),laiton=LAITON,camee=('f2e6da','plain')),
 'haut-tailleur':haut('Veste de tailleur','victoria',tailleur,peindre_tailleur,('2c50bc','f6f2ec'),veste=(t1,'cloth'),revers=(T('tissu1',.86),'cloth'),chemise=(t2,'cloth'),or_=('e8b84a','metal')),
 'haut-gilet':haut('Gilet à franges','sunny',gilet,peindre_gilet,('a8642e','3a8fb0'),gilet=(t1,'leather'),frange=(T('tissu1',1.15),'leather'),chemise=(t2,'cloth'),bois=('6a3f22','plain'),perle=('f0c03a','plain')),
 'haut-neon':haut('Blouson lumineux','nyx',neon,peindre_neon,('34384a','2ee6ff'),blouson=(t1,'cloth'),maille=(T('tissu1',.55),'leather'),sangle=(T('tissu1',.42),'leather'),neon=(t2,'glow')),
 'haut-tunique':haut('Tunique et collier','itzel',tunique,peindre_tunique,('c8583a','1fa08c'),lin=(t1,'cloth'),ceinture=(t2,'plain'),or_=OR,jaguar=('e0a040','fur')),
 'bas-pantalon':dict(famille='bas',nom='Genouillères',de='rouille',tissus=('5a5344','4a3022'),build=pantalon_rouille,detail=peindre_rouille,mats=dict(pant=(t1,'cloth'),cuir=(t2,'leather'),genou=(T('tissu2',1.25),'leather'),rouille_=('a8542a','metal'))),
 'bas-jupe':dict(famille='bas',nom='Jupe droite',de='victoria',tissus=('284bb2','4e4a56'),build=jupe,detail=peindre_jupe,mats=dict(jupe=(t1,'cloth'),collant=(t2,'cloth'),short=(T('tissu1',.45),'cloth')),uvk=dict(short=.35)),
 'bas-jupe-culotte':dict(famille='bas',nom='Jupe-culotte rayée',de='margot',tissus=('c8283a','2450a8'),build=jupe_culotte,detail=peindre_jupe_culotte,mats=dict(jupe=(t1,'cloth'),collant=(T('tissu2',.5),'cloth'),ruban=(T('tissu2',.85),'cloth'))),
 'bas-jean':dict(famille='bas',nom='Jean évasé',de='sunny',tissus=('4a6a94','6a3f22'),build=jean,detail=peindre_jean,mats=dict(jean=(t1,'cloth'),cuir=(t2,'leather'),laiton=LAITON)),
 'bas-bermuda':dict(famille='bas',nom='Bermuda de treillis',de='katya',tissus=('6b7444','3a3822'),build=bermuda,detail=peindre_bermuda,mats=dict(toile=(t1,'cloth'),sangle=(t2,'cloth'),laiton=LAITON,peau=PEAU)),
 'chaussures-baskets':dict(famille='chaussures',nom='Baskets',de='victoria',tissus=('f3f3f0','2f55c4'),build=baskets,detail=peindre_baskets,mats=dict(basket=(t1,'leather'),sole=('dcdcd8','plain'),lacet=('f6eee6','plain'),chaussette=('f4f1ea','cloth')),uvk=dict(basket=1.3,sole=.6,chaussette=.7)),
 'chaussures-bottines':dict(famille='chaussures',nom='Bottines lacées',de='katya',tissus=('3a2418','d8c8a0'),build=bottes,detail=peindre_bottes,mats=dict(cuir=(t1,'leather'),sole=('1c1a1a','plain'),lacet=(t2,'plain')),uvk=dict(sole=.6)),
 'chaussures-derbies':dict(famille='chaussures',nom='Derbies, chaussettes',de='lucienne',tissus=('5a3018','e8dcc4'),build=derbies,detail=peindre_derbies,mats=dict(cuir=(t1,'leather'),sole=('1c100a','plain'),lacet=(T('tissu1',.5),'plain'),chaussette=(t2,'cloth')),uvk=dict(cuir=1.2,sole=.6)),
 'chaussures-talons':dict(famille='chaussures',nom='Souliers à talon',de='dahlia',tissus=('d8a63e','3a241a'),build=talons,detail=peindre_talons,mats=dict(cuir=(t1,'leather'),talon=(t2,'plain'),bride=(t1,'leather'),laiton=LAITON),uvk=dict(talon=.7)),
}
def ranger(fiches,ordre=()):
    """ajoute ces fiches a pieces.json ; plusieurs Blender peuvent travailler en meme temps"""
    import fcntl; os.makedirs(SORTIE,exist_ok=True); f=os.path.join(SORTIE,'pieces.json')
    with open(os.path.join(tempfile.gettempdir(),'pieces-%s.verrou'%os.path.basename(SORTIE)),'w') as v:
        fcntl.flock(v,fcntl.LOCK_EX); D=json.load(open(f))['pieces'] if os.path.exists(f) else {}; D.update(fiches); D={n:D[n] for n in [n for n in ordre if n in D]+[n for n in D if n not in ordre]}
        json.dump(dict(texture=1024,tuiles=TUILES,pieces=D),open(f+'.neuf','w'),ensure_ascii=False,indent=1); os.replace(f+'.neuf',f)
def lancer(pieces):
    noms=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
    for n in noms or pieces: ranger({n:fabriquer(n)},list(pieces))
if __name__=='__main__':
    lancer(PIECES)
