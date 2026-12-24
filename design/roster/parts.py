"""Createur de personnages, essai technique : refait des pieces de la troupe, separement, sur un seul corps de reference (Victoria).
Blender -b --factory-startup -P parts.py -- [piece ...]   -> src/assets/parts/<corps>/<piece>.glb, .peinture.webp, .masque1.webp, .masque2.webp ; src/assets/parts/<corps>/pieces.json

Une piece = une fonction build(b), des matieres, une fonction detail(c), une entree dans PIECES (en bas). Une couleur se donne de deux facons :
  'c8302c'            couleur gardee telle quelle (boucle, motif, noir des cils)
  T('tissu1',.8)      couleur que le joueur choisit, ici un peu assombrie ; T('peau',1,.8,.75) la teinte aussi
Couleur finale d'un texel = 2 x peinture x (somme des masques x couleurs choisies), « fixe » valant toujours blanc.

Les anneaux et les enveloppes du gabarit (plus bas) rendent n'importe quel melange possible : toute piece doit les respecter."""
import sys,os; HERE=os.path.dirname(os.path.abspath(__file__)); sys.path[:0]=[HERE,os.path.join(HERE,'chars')]
from tetes import *
import visage as VI, copy, time
import victoria,dahlia,ophelia,roxy
SORTIE=os.path.normpath(os.path.join(HERE,'../../src/assets/parts/femme')); K=victoria.K; CORPS='victoria'
CANAUX=('peau','cheveux','iris','levres','paupieres','tissu1','tissu2','fixe')

# ================= gabarit : ce que toutes les pieces partagent =================
CRANE=[r for r in victoria.F.rows if r[0]>=1.755]     # le crane est le meme pour tous les visages : une coiffure va a tous
BIG,LOW,NR=1.05,.010,16
COU=(1.555,.0520,.0540,-.002)        # visage au-dessus, haut au-dessous, memes points
POIGNET=(.500,.0350,.0290)           # haut avant, main apres ; distance depuis l'epaule
CHEVILLE=(.110,.0340,.0415)          # le bas descend jusque-la, dans la chaussure
TAILLE=1.046                         # haut du bas ; un haut rentre passe dedans (demi-largeur .128 au plus), un haut porte dehors s'en ecarte (.176 au plus bas)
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
    for i in(0,1): ko['masque%d'%(i+1)]=image(np.stack([M[c] if c else z_ for c in L[3*i:3*i+3]],1),W,H,f+'.masque%d.webp'%(i+1),100)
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
def visage_tete(F0):
    """visage de la famille tetes.py : meme fiche, sur le crane commun"""
    F=copy.copy(F0); F.rows=[r for r in F0.rows if r[0]<1.755]+CRANE; F.big,F.low,F.oreilles,F.cou=BIG,LOW,0,0; g=F0
    def build(b): F.visage(b); oreilles(b); cou(b); F.grandir(b)
    @canaux('peau','cheveux','iris','levres','paupieres')
    def detail(c):
        q=lambda k,r,ref:rel(k,getattr(g,r),getattr(g,ref)); F.teint=T('peau'); F.rose=q('peau','rose','teint'); F.ombre=q('peau','ombre','teint'); F.clair=q('peau','clair','teint'); F.fard=T('paupieres'); F.lip=T('levres'); F.reflet=T('levres',1.35,1.45,1.45); F.trl=T('levres',.42,.34,.36)
        F.iris=(rel('iris',g.iris[0],g.iris[1]),T('iris'),rel('iris',g.iris[2],g.iris[1])); F.bc=T('cheveux',.62); F.lum=.46; F.ta=.9; F.grain=None
        c.alias={'6a4658':T('peau',.55,.45,.55)}; c.nue('peau','oreille'); hd=c.hd.copy(); F.portrait(c); c.hd|=hd; c.nue('peau','oreille')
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
    F=victoria.F; couronne(b,F,'hair',[(1.911,.004,0),(1.905,.006,0),(1.890,.0065,0),(1.858,.0070,0),(1.846,.0070,23),(1.826,.0068,38),(1.800,.0066,50),(1.770,.0064,62),(1.740,.0060,70),(1.722,.0056,75),(1.706,.0052,95),(1.692,.0040,106),(1.686,-.005,108)],n=25)
    c=V((0,HY+.128,1.838)); d=V((0,1,.42)).normalized(); u=X; v=d.cross(u); b.loft('hair',[[c+d*o+(u*math.cos(t)+v*math.sin(t))*r*(1+(.05 if j%2 else -.02)) for j,t in enumerate(2*math.pi*i/14 for i in range(14))] for o,r in((-.036,.030),(-.022,.046),(-.002,.054),(.018,.050),(.034,.034),(.040,.012))],HD); b.loft('lien',[[c+d*o+(u*math.cos(t)+v*math.sin(t))*r for t in(2*math.pi*i/14 for i in range(14))] for o,r in((-.036,.030),(-.036,.040),(-.026,.043),(-.024,.032))],HD,caps=(0,0))

# ================= couvre-chef =================
NB=V((-.15,.16,1)).normalized()   # assiette du beret : plus haut devant
def beret(b):   # Lucienne
    n=NB; u=(X-n*X.dot(n)).normalized(); v=n.cross(u); q=lambda h,k:V((0,HY+.002,1.844))+n*h-u*.018*k+v*.010*k
    b.loft('beret',[ring(q(h,k),a,c,16,u,v) for h,a,c,k in((.016,.070,.086,0),(.012,.092,.112,0),(-.004,.097,.117,0),(-.007,.107,.129,0),(.014,.110,.133,0),(.026,.138,.154,.8),(.050,.146,.160,1.3),(.076,.112,.124,1.5),(.086,.030,.030,1.5))],HD,caps=(0,1)); b.tube('beret',[q(.084,1.5),q(.108,1.5)],.006,HD,n=5); victoria.F.grandir(b)
@canaux('tissu1','tissu2')
def peindre_beret(c):
    p=c.pos-np.array((0,HY+.0021,1.8432)); h=p@np.array(tuple(NB)); c.mix(c.M('beret'),T('tissu2'),st(.0175,.0165,h)*st(-.0145,-.0135,h))

# ================= hauts =================
def hanches(l):
    """tour de hanches et jupe : memes parts que poids_pantalon, pour ne jamais se croiser ; chaque cote suit sa cuisse, le milieu (sur 2 l) suit les deux"""
    def w(v):
        if v.z>1.03: return K.wT(v)
        k=sst(-l,l,v.x); t=(1-sst(.815,.985,v.z))*(1-.25*(1-abs(2*k-1))); return {'hips':1-t,'thigh.L':t*k,'thigh.R':t*(1-k)}
    return w
wP=hanches(.060)
def buste_commun(b,pid,rows,peau=None,w=None,fond=True):
    """le torse ; peau : hauteur ou l'habit s'arrete et ou la peau commence, jusqu'a l'anneau du cou"""
    z,a,c,y=COU; n=NR; e=lambda q:lerp(2.4,2.0,sst(1.47,z,q)); R=[ring((0,y_,z_),a_,c_,n,e=e(z_),ph=.5) for z_,a_,c_,y_ in rows if z_<z-.01]+[anneau_cou()]; k=len(R)-1 if peau is None else next(i for i,q in enumerate(rows) if q[0]>=peau); tube_ouvert(b,pid,R[:k+1],w or K.wT) if not fond else b.loft(pid,R[:k+1],w or K.wT,caps=(1,0))
    if peau: tube_ouvert(b,'peau',R[k:],K.wT)
def avant_bras(b,t0):
    t,a,c=POIGNET; r=[(.22,.046,.042),(.275,.0455,.0425),(.34,.050,.0435),(.42,.043,.0365)]; r=[q for q in r if q[0]>t0-.06]; tube_ouvert(b,'peau',[ring(K.SH+A*t_,a_,c_,10,U,S,2.0,.5) for t_,a_,c_ in r]+[anneau_poignet()],K.wA,'B')
def blouson(b):   # Roxy : tee-shirt porte par-dessus, veste courte ouverte, manches trois quarts
    buste_commun(b,'tee',[(.949,.170,.138,.008),(.945,.184,.152,.008),(.990,.174,.142,.007),(1.045,.156,.124,.004)]+[r for r in FEM if r[0]>1.05],1.48,wP,fond=False)
    b.loft('tee',[ring((0,y,z),a,c,NR,e=2.2,ph=.5) for z,a,c,y in((1.474,.146,.090,.010),(1.476,.1535,.0965,.010),(1.488,.1475,.0935,.010),(1.489,.139,.086,.010))],K.wT,caps=(0,0))
    arcs(b,'veste',[(1.095,.146,.112,.0,46,314),(1.115,.150,.116,.0,46,314),(1.16,.146,.114,-.002,44,316),(1.26,.156,.128,-.006,42,318),(1.36,.176,.144,-.010,40,320),(1.45,.180,.128,.006,38,322),(1.515,.150,.103,.012,40,320),(1.550,.100,.090,.010,52,308)],0,0,n=17); arcs(b,'veste',[(1.515,.118,.096,.012),(1.545,.100,.092,.010),(1.578,.106,.098,.012),(1.580,.094,.086,.012)],62,298,n=11,w={'chest':.8,'neck':.2})
    arcs(b,'bord',[(1.088,.148,.114,.0),(1.092,.155,.121,.0),(1.122,.156,.122,.0),(1.126,.148,.115,.0)],45,315,n=17)
    b.arm('veste',[(-.07,.045,.04),(-.05,.090,.084),(.0,.106,.099),(.05,.097,.091),(.14,.080,.074),(.24,.070,.064),(.345,.064,.056)],caps=(1,0)); b.arm('bord',[(.335,.058,.050),(.337,.067,.059),(.366,.064,.056),(.368,.048,.041)]); avant_bras(b,.35)
    for i in range(3): b.spikes('acier',[(b.at(-.02+.030*i,.080,-.045),b.at(-.02+.030*i,.120,-.066),.011)],{'upper_arm.L':.8,'clavicle.L':.2},'B')
@canaux('tissu1','tissu2','peau')
def peindre_blouson(c):
    c.tissu('tee'); c.nue('peau'); m=c.M('tee')&(c.y<0)&(c.z>1.10); a=np.arctan2(c.x,c.z-1.27); c.mix(m&(np.hypot(c.x,c.z-1.27)<.050*(.6+.4*np.cos(a*5))),'ffe040'); v=c.M('veste'); c.line(v&(c.y>0),np.abs(c.x)-.055,.0022,T('tissu1',.55),.8); c.line(v&(c.y>0),c.z-1.40,.0022,T('tissu1',.55),.8)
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

# ================= bas =================
def ceinture(b,pid,a=.139,c=.109,y=.004): b.loft(pid,[ring((0,y,z),a+d,c+d,20,e=2.4,ph=.5) for z,d in((1.004,-.004),(1.008,.0065),(TAILLE,.001),(TAILLE+.001,-.004),(1.010,-.022))],K.wT,caps=(0,0))
def bassin_f(b): return [(1.016,.137,.107,.004),(.985,.149,.117,.005),(.935,.163,.126,.006),(.885,.171,.127,.006)]
LARGE=[(.835,.088,.108,.004),(.780,.086,.104,.003),(.70,.080,.096,.001),(.60,.074,.087,-.001),(.53,.071,.084,-.004),(.46,.069,.080,.0),(.36,.070,.083,.005),(.25,.069,.082,.005),(.15,.071,.086,.006),(.100,.074,.097,.010),(.104,.058,.078,.010)]   # z, demi-largeur, demi-profondeur, avance
def elargir(b,nb,h,nf,nj):
    """pantalon() aplatit fort l'interieur du mollet, pour des corps aux jambes serrees ; ici une chaussure montante doit y tenir"""
    m=h+1+nf; o=nb*2*h+nf
    for i in range(o,o+2*nj*m):
        x,y,z=b.v[i]; mi=.003+.10*max(0,.80-z)
        if z<.80 and abs(abs(x)-mi)<1e-6: g=b.K.legc(z); r=JAMBE(z); b.v[i]=(math.copysign(max(.003+.045*max(0,.80-z),g.x-math.sqrt(max(0,1-((y-g.y-r[2])/r[1])**2))*r[0]),x),y,z)
def JAMBE(z): L=LARGE; q=[r[0] for r in L][::-1]; return [float(np.interp(z,q,[r[k] for r in L][::-1])) for k in(1,2,3)]
def pantalon_rouille(b):   # Rouille : genouilleres depareillees, large ceinture ; d'une seule piece
    pantalon(b,'pant',bassin_f(b),((.044,.850),(.0,.847),(-.038,.850)),LARGE,h=8); elargir(b,4,8,3,len(LARGE))
    ceinture(b,'cuir'); b.box('rouille_',(0,-.112,1.028),(.026,.006,.017),K.wT)
    jambe(b,'genou',[(.606,.066,.078,-.001),(.604,.085,.099,-.001),(.530,.085,.099,-.005),(.456,.081,.094,.0),(.454,.062,.073,.0)])
@canaux('tissu1','tissu2')
def peindre_rouille(c):
    c.tissu('pant',pli=.3); r=c.M('rouille_'); c.mix(r,'d8803a',.7*st(.52,.70,c.n2)); c.mix(r,'4a2418',.7*st(.45,.25,c.n1)); c.mix(c.M('pant'),T('tissu1',.6),.4*(np.abs(np.arctan2(c.ax-.105,-c.y)-1.55)<.04)*(c.z<.90))
def jupe(b):   # Victoria : jupe droite, collant opaque
    z,a,c=CHEVILLE
    jambe(b,'collant',[(.76,.070,.082,.002),(.70,.067,.077,.001),(.62,.061,.070,.0),(.565,.0565,.0655,-.002),(.530,.0550,.0650,-.004),(.495,.0510,.0600,-.001),(.440,.0510,.0615,.006),(.380,.0515,.0635,.009),(.300,.0440,.0545,.007),(.220,.0360,.0440,.003),(z,a,c,.001)],caps=(1,0))
    tour=lambda pid,rows,caps:b.loft(pid,[ring((0,y,z),a,c,22,ph=.5) for z,a,c,y in rows],hanches(.030),caps=caps)
    tour('jupe',[(1.016,.137,.107,.004),(.985,.151,.121,.006),(.95,.164,.136,.007),(.86,.176,.149,.008),(.74,.174,.148,.007),(.63,.166,.142,.006),(.575,.163,.139,.006)],(0,0)); tour('short',[(.576,.163,.139,.006),(.580,.150,.126,.006),(.70,.148,.120,.006),(.80,.140,.110,.004)],(0,1)); ceinture(b,'jupe')
@canaux('tissu1','tissu2')
def peindre_jupe(c): c.tissu('jupe','collant','short'); c.mix(c.M('jupe')&(np.abs(c.ang)<.02)&(c.z<.9),T('tissu1',.55),.6); c.line(c.M('jupe'),c.z-.592,.002,T('tissu1',.55),.7)

# ================= chaussures =================
def baskets(b):   # Victoria
    jambe(b,'chaussette',[(.252,.0370,.0450,.004),(.250,.0445,.0540,.004),(.232,.0465,.0560,.004),(.222,.0415,.0500,.003),(.204,.0465,.0555,.003),(.192,.0410,.0490,.002),(.172,.0460,.0545,.002),(.158,.0400,.0475,.001),(.115,.0420,.0500,.0)]); soulier(b,'basket','sole',k=.92,L=1.06,top=.118,p=.024,bout=1.08); f=K
    for t in(.050,.074,.098): b.loft('lacet',[[f.fb+f.fd*(t*1.06+o)+f.fs*x*.030+Z*(.147-.36*max(0,t-.045)*1.35+h_*.8-x*x*.014) for x,h_ in((-1,-.010),(-.6,.003),(.6,.003),(1,-.010))] for o in(-.0045,.0045)],FT,'B')
@canaux('tissu1','tissu2')
def peindre_baskets(c):
    b=c.M('basket'); q=np.stack([c.ax,c.y,c.z],1)-np.array(tuple(K.fb)); al=q@np.array(tuple(K.fd)); c.mix(b,T('tissu2'),.95*(np.abs(((al-c.z*.55)*32)%1-.5)<.17)*(al>.005)*(al<.085)*(np.abs(c.nz)<.75)*(c.z>.045)*(c.z<.105)); c.mix(b,T('tissu2'),.9*(al<-.058)*(c.z>.085)); c.glow[b]=.30
    c.mix(c.M('sole'),T('tissu2'),.9*(np.abs(c.z-.022)<.004)); s=c.M('chaussette'); c.mix(s,T('tissu2'),.9*(np.abs(c.z-.238)<.0045)); c.glow[s]=.25
def bottes(b):   # Katya : tige raccourcie pour tenir sous un pantalon
    jambe(b,'cuir',[(.236,.034,.042,.003),(.240,.0500,.0600,.003),(.232,.0535,.0640,.003),(.18,.0520,.0610,.002),(.13,.0500,.0570,.001),(.09,.0500,.0550,.0)]); b.shoe('cuir','sole',top=.17,k=.88,heel=.036,toe=.250,tw=1.0,ankle=.050)
    for t,h in((.036,.190),(.062,.178),(.088,.160)): b.loft('lacet',[[K.fb+K.fd*(t+o)+K.fs*x*.032+Z*(h+h_-x*x*.012) for x,h_ in((-1,-.010),(-.6,.002),(.6,.002),(1,-.010))] for o in(-.004,.004)],FT,'B')
@canaux('tissu1','tissu2')
def peindre_bottes(c): b=c.M('cuir'); c.mix(b&(c.z>.222),T('tissu1',.6),.8)

# ================= mains =================
def mains(b): tube_ouvert(b,'peau',[anneau_poignet()]+[ring(K.SH+A*t,a,c,10,U,S,2.0,.5) for t,a,c in((.520,.0340,.0280),(.540,.0330,.0270))],K.wA,'B'); b.hand('peau')
@canaux('peau')
def peindre_mains(c): c.nue('peau')

t1,t2=T('tissu1'),T('tissu2'); PEAU=(T('peau'),'skin')
PIECES={
 'corps':dict(famille='mains',nom='Femme',de='victoria',build=mains,detail=peindre_mains,mats=dict(peau=PEAU),voisins=('haut-blouson',)),
 'visage-victoria':dict(famille='visage',nom='Ovale',de='victoria',voisins=('haut-blouson',),**visage_tete(victoria.F)),
 'visage-dahlia':dict(famille='visage',nom='Lèvres pleines',de='dahlia',voisins=('haut-blouson',),**visage_tete(dahlia.F)),
 'visage-lucienne':dict(famille='visage',nom='Rond, taches de rousseur',de='lucienne',voisins=('haut-blouson',),**visage_fiche('lucienne')),
 'coiffure-crantee':dict(nom='Crantée',de='dahlia',**cheveux(crante,peindre_crante,regles=dict(oreilles=False))),
 'coiffure-carre':dict(nom='Carré',de='lucienne',**cheveux(carre,regles=dict(oreilles=False))),
 'coiffure-chignon':dict(nom='Chignon',de='victoria',**cheveux(chignon,regles=dict(oreilles=True))),
 # tasse : au-dessus de ce plan, les cheveux rentrent dans cet ellipsoide (repere du jeu : hauteur en y, regard vers +z)
 'chapeau-beret':dict(famille='chapeau',nom='Béret',de='lucienne',build=beret,detail=peindre_beret,mats=dict(beret=(t1,'cloth')),voisins=('visage-victoria',),regles=dict(tasse=dict(centre=[0,1.8432,.0279],normale=[round(NB.x,4),round(NB.z,4),round(-NB.y,4)],rayons=[.0985,.0760,.1185]))),
 'haut-blouson':dict(famille='haut',nom='Veste courte et tee-shirt',de='roxy',build=blouson,detail=peindre_blouson,mats=dict(veste=(t1,'leather'),bord=(T('tissu1',.85),'cloth'),tee=(t2,'cloth'),peau=PEAU,acier=('c8d0dc','metal')),voisins=('visage-victoria','corps')),
 'haut-chemisier':dict(famille='haut',nom='Chemisier et corset',de='ophelia',build=chemisier,detail=peindre_chemisier,mats=dict(chemise=(t1,'cloth'),corset=(t2,'leather'),laiton=('d39a3a','metal'),camee=('f2e6da','plain'),peau=PEAU),voisins=('visage-victoria','corps')),
 'bas-pantalon':dict(famille='bas',nom='Pantalon à genouillères',de='rouille',build=pantalon_rouille,detail=peindre_rouille,mats=dict(pant=(t1,'cloth'),cuir=(t2,'leather'),genou=(T('tissu2',1.25),'leather'),rouille_=('a8542a','metal'))),
 'bas-jupe':dict(famille='bas',nom='Jupe droite et collant',de='victoria',build=jupe,detail=peindre_jupe,mats=dict(jupe=(t1,'cloth'),collant=(t2,'cloth'),short=(T('tissu2',.6),'cloth')),uvk=dict(short=.35)),
 'chaussures-baskets':dict(famille='chaussures',nom='Baskets',de='victoria',build=baskets,detail=peindre_baskets,mats=dict(basket=(t1,'leather'),sole=('dcdcd8','plain'),lacet=('f6eee6','plain'),chaussette=('f4f1ea','cloth')),uvk=dict(sole=.6,chaussette=.8)),
 'chaussures-bottines':dict(famille='chaussures',nom='Bottines lacées',de='katya',build=bottes,detail=peindre_bottes,mats=dict(cuir=(t1,'leather'),sole=('1c1a1a','plain'),lacet=(t2,'plain')),uvk=dict(sole=.6)),
}
if __name__=='__main__':
    noms=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []; f=os.path.join(SORTIE,'pieces.json'); D=json.load(open(f))['pieces'] if os.path.exists(f) else {}
    for n in noms or PIECES: D[n]=fabriquer(n)
    json.dump(dict(texture=1024,tuiles=TUILES,pieces={n:D[n] for n in PIECES if n in D}),open(f,'w'),ensure_ascii=False,indent=1)
