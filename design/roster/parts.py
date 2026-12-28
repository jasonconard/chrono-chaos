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
BASQUE=.998                          # un haut porte dehors (.170 x .135 au plus bas) s'arrete la : plus bas le bas suit les cuisses, et le traverserait en roulade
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
TUILES=dict(visage=(0,0,512,512),haut=(512,0,512,512),bas=(512,512,512,512),tenue=(512,0,512,1024),coiffure=(0,512,512,256),chapeau=(0,768,256,256),chaussures=(256,768,256,160),mains=(256,928,256,96),jambes=(1024,0,512,512))   # dans la texture de 1536 x 1024 ; une tenue prend la place du haut et du bas
# Ce qu'une piece pese au plus (triangles) : au-dela, simplifier() l'allege. Le melange le plus lourd reste ainsi vers 11 000
PLAFOND={**dict(haut=3000,tenue=4000,coiffure=1300,chapeau=1100,bas=1400,chaussures=900),'haut-chaudiere':4600,'chapeau-coprin':1802,'tenue-gothique-manteau':5200}   # (le manteau : allege, il perdait les tours qui plient a la hanche, et le pantalon passait au travers)
INTACTES={'haut-chaudiere':('cadran',),'tenue-chevalier':('tabard','jupe')}   # ces matieres gardent toutes leurs faces, et ce qui les borde a moins de 9 cm
def simplifier(o,plafond,garde=()):
    """moins de triangles, meme texture ; ni les anneaux, ni les bords, ni leurs voisins ne bougent, ni les petits morceaux (un cadran, une grille) tant que les grands suffisent"""
    n=tris(o); me=o.data
    if n<=1.05*plafond: return
    faces={}; [faces.__setitem__(e,faces.get(e,0)+1) for p in me.polygons for e in p.edge_keys]; fixe={v.index for v in me.vertices if normale_anneau(v.co)}|{i for e,k in faces.items() if k==1 for i in e}; fixe|={i for e in me.edges if fixe&set(e.vertices) for i in e.vertices}
    pid=me.attributes['pid'].data; pres=[me.vertices[i].co for i in {i for p in me.polygons if round(pid[p.index].value) in garde for i in p.vertices}]; fixe|={v.index for v in me.vertices if any((v.co-q).length<.09 for q in pres)}
    chef=list(range(len(me.vertices)))
    def tete_de(i):
        while chef[i]!=i: chef[i]=chef[chef[i]]; i=chef[i]
        return i
    for e in me.edges: chef[tete_de(e.vertices[0])]=tete_de(e.vertices[1])
    poids={}
    for p in me.polygons: q=tete_de(p.vertices[0]); poids[q]=poids.get(q,0)+len(p.vertices)-2
    reste=n; petits=set()
    for q,k in sorted(poids.items(),key=lambda x:x[1]):   # du plus leger au plus lourd, tant que le reste peut maigrir assez
        if (reste-k)*.5<n-plafond: break
        reste-=k; petits.add(q)
    fixe|={i for i in range(len(chef)) if tete_de(i) in petits}
    o.vertex_groups.new(name='libre').add([v.index for v in me.vertices if v.index not in fixe],1,'REPLACE'); m=o.modifiers.new('leger','DECIMATE'); m.ratio=plafond/n; m.vertex_group='libre'; m.vertex_group_factor=1
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o; bpy.ops.object.modifier_move_to_index(modifier='leger',index=0); bpy.ops.object.modifier_apply(modifier='leger'); o.vertex_groups.remove(o.vertex_groups['libre'])
    lisser(o); print('ALLEGE',o.name,n,'->',tris(o),'morceaux',len(poids),'dont intacts',len(petits),flush=True)
def lisser(o):
    """des aretes vives au-dela de 48 degres, et les memes normales des deux cotes d'un anneau"""
    bpy.ops.object.shade_smooth_by_angle(angle=math.radians(48)); me=o.data; n=[V(c.vector) for c in me.corner_normals]; k=0
    for l in me.loops:
        q=normale_anneau(me.vertices[l.vertex_index].co)
        if q: n[l.index]=q; k+=1
    me.normals_split_custom_set([tuple(q) for q in n]); return k
def fabriquer(nom):
    t0=time.time(); P=PIECES[nom]; reset(); b=Body(K); P['build'](b); W,H=TUILES[P['famille']][2:]; mats=P['mats']; o=maillage(b,nom); me=o.data
    for k,v in (('pid',[float(p) for p in b.p]),('oreille',[float(b.pids[p]=='oreille') for p in b.p])): me.attributes.new(k,'FLOAT','FACE').data.foreach_set('value',v)
    bpy.context.view_layer.objects.active=o; o.select_set(True); k=lisser(o); me=o.data
    # depliage : les petits details gagnent de la place (uvk) ; un cadre deux fois plus large que haut se deplie etire, pour des texels carres
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(P.get("angle",60)),island_margin=.002,scale_to_bounds=False); bpy.ops.uv.average_islands_scale(); bpy.ops.object.mode_set(mode='OBJECT'); uv=me.uv_layers.active.data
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
    rig=make_rig('corps',K); skin(o,rig,b.w); o.data.materials.clear(); simplifier(o,PLAFOND.get(nom,PLAFOND.get(P['famille'],math.inf)),{b.pids.index(m) for m in INTACTES.get(nom,()) if m in b.pids}); O=[o]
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
def tasse(z0,a,h,c,rx=0,ry=0,nuque=None):
    """le creux du chapeau, pour le jeu : au-dessus du bord, les cheveux tiennent dans l'ellipsoide a x h x c ; nuque : (hauteur du bord, a, c) d'un couvre-nuque, ou ils rentrent aussi, derriere"""
    n=incliner(rx,ry)@Z; g=lambda k:round(k*BIG,4); return dict(centre=[0,round(1.66+(z0-1.66)*BIG-LOW,4),-HY],normale=[round(n.x,4),round(n.z,4),round(-n.y,4)],rayons=[g(a),g(h),g(c)],**(dict(nuque=dict(bas=round(1.66+(nuque[0]-1.66)*BIG-LOW,4),rayons=[g(nuque[1]),g(nuque[2])])) if nuque else {}))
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
def pans(l=.075,devant=.022,ventre=.85):
    """long manteau ouvert devant : le genou plie la ou plie celui de la jambe, et chaque pan de devant ne suit que sa cuisse ; tendu entre les deux, il rentrait dans le genou pose au sol. Le ventre reste au bassin : roule en boule, il ressortait par le dos. Derriere, voir fendre"""
    def w(v):
        if v.z>1.03: return K.wT(v)
        m=lerp(l,devant,sst(.03,-.09,v.y)); k=sst(-m,m,v.x); t=(1-sst(.815,.985,v.z))*(1-ventre*sst(.10,.03,abs(v.x))*sst(-.03,-.10,v.y)*sst(.78,.88,v.z)); g=1-sst(.48,.58,v.z); q={'hips':1-t,'thigh.L':t*k*(1-g),'thigh.R':t*(1-k)*(1-g),'shin.L':t*k*g,'shin.R':t*(1-k)*g}; return {n:x for n,x in q.items() if x>1e-3}
    return w
wM=pans()
def genou(z,y,d=.034): return y-d*sst(.30,.43,z)*sst(.70,.58,z)*sst(.02,-.10,y)   # un peu d'aisance devant le genou
def aisance(b,i0,d=.030):
    """la meme aisance pour un manteau ouvert deja pose"""
    for i in range(i0,len(b.v)): x,y,z=b.v[i]; q=y-genou(z,y,1.); b.v[i]=(x*(1+.10*q),y-d*q,z)
PLIS=(.985,.945,.905,.865,.825,.605,.555,.505,.455)   # la ou le tissu plie : il lui faut les memes tours que la jambe, sinon il coupe droit et elle en sort
def tours(rows,Z_=PLIS,ecart=.022):
    """ajoute a un manteau les tours qui manquent aux hanches et aux genoux"""
    r=sorted(rows); q=[i[0] for i in r]; L=list(r)
    for z in Z_:
        if q[0]<z<q[-1] and min(abs(z-i[0]) for i in L)>ecart: L.append((z,*(float(np.interp(z,q,[i[k] for i in r])) for k in range(1,len(r[0])))))
    return sorted(L)
def fendre(b,i0,z1=.80):
    """fente au dos d'un long manteau, sous z1, chaque pan a sa jambe ; d'un seul tenant, la jambe levee tirait la couture du dos devant le genou de l'autre. Il faut un nombre impair de points (n) : la couture est celui du milieu. Pres d'elle, le tissu ne suit le tibia qu'a l'ourlet : tourne avec lui des le genou, il traversait la cuisse et ressortait devant"""
    def pan(i,k): x,y,z=b.v[i]; g=lerp(1-sst(.28,.48,z) if bas<.35 else .6*(1-sst(.42,.56,z)),1-sst(.48,.58,z),sst(.09,.17,abs(x))); b.w[i]={n+k:x for n,x in(('thigh.',1-g),('shin.',g)) if x>1e-3}
    bas=min(v[2] for v in b.v[i0:]); S_=[i for i in range(i0,len(b.v)) if b.v[i][1]>.05 and b.v[i][2]<z1]; C={i for i in S_ if abs(b.v[i][0])<1e-4}; D={}
    for i in S_:
        if i not in C and abs(b.v[i][0])<.17: pan(i,'L' if b.v[i][0]>0 else 'R')
    for i in sorted(C): D[i]=len(b.v); b.v.append(b.v[i]); b.w.append({}); pan(i,'L'); pan(D[i],'R')
    b.f=[[D.get(i,i) for i in f] if f[0]>=i0 and C&set(f) and min(b.v[i][0] for i in f)<-1e-3 else f for f in b.f]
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
def jupe(b):   # Victoria : jupe droite ; les jambes sont une piece a part (parts_tenues.py)
    tour_jupe(b,[(1.016,.137,.107,.004),(.985,.151,.121,.006),(.95,.164,.134,.007),(.90,.172,.137,.007),(.84,.173,.130,.006),(.76,.169,.115,.004),(.68,.164,.101,.002),(.605,.160,.090,.0)]); ceinture(b,'taille')
@canaux('tissu1','tissu2')
def peindre_jupe(c): c.tissu('jupe','taille','short'); c.mix(c.M('jupe')&(np.abs(c.ang)<.02)&(c.z<.9),T('tissu1',.55),.6); c.line(c.M('jupe'),c.z-.620,.002,T('tissu1',.55),.7)
AMPLE=[(.835,.100,.120,.004),(.780,.106,.124,.004),(.70,.114,.129,.003),(.640,.119,.133,.002),(.592,.122,.136,.001),(.596,.106,.120,.001)]
def jupe_culotte(b):   # Citoyenne Margot : jupe-culotte a rayures, large ceinture nouee
    pantalon(b,'jupe',[(1.016,.137,.107,.004),(.985,.153,.121,.005),(.935,.172,.133,.006),(.885,.183,.138,.006)],((.050,.846),(.0,.842),(-.044,.846)),AMPLE,h=8); elargir(b,4,8,3,len(AMPLE),AMPLE)
    ceinture(b,'ruban'); b.tube('ruban',[(.128,-.05,1.026),(.162,-.075,.970),(.172,-.085,.915)],[(.018,.008),(.026,.009),(.030,.006)],HP,n=6,up=X); b.ball('ruban',(.132,-.055,1.026),.020,HP,n=7,m=4)
@canaux('tissu1','tissu2')
def peindre_jupe_culotte(c):
    c.tissu('jupe','ruban'); j=c.M('jupe'); q=(np.arctan2(c.x/.215,-c.y/.140)*26/(2*math.pi)+.5)%2; c.mix(j,T('tissu2'),.95*st(.30,.24,np.abs(q-.5))); c.mix(j,'f4eedc',.95*st(.12,.07,np.minimum(np.abs(q-1.),np.minimum(q,2-q)))); c.line(j,c.z-.612,.006,'f4eedc',.9)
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
@canaux('tissu1','tissu2')
def peindre_bermuda(c):
    c.tissu('toile','sangle'); q=c.M('toile'); g=lambda f,s:noise(c.pos*np.array([1,1,1.5]),f,s); c.mix(q,T('tissu1',.62),.95*st(.555,.575,g(11,61))); c.mix(q,T('tissu1',1.45,1.25,1.0),.9*st(.60,.62,g(13,62))); c.mix(q,T('tissu1',.34),.9*st(.67,.69,g(15,63))); c.line(q&(c.z<.70),c.z-.612,.0016,T('tissu1',.4),.8)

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

# ================= pieces venues du corps d'homme =================
HOMME_=[]
def homme():
    """parts_homme.py, charge a part : il remplace les mesures de sa propre copie de parts.py, pas celles-ci"""
    if not HOMME_:
        import importlib; G={k:sys.modules.pop(k,None) for k in('parts','parts_homme')}
        try: HOMME_.append(importlib.import_module('parts_homme'))
        finally:
            for k,m in G.items():
                if m: sys.modules[k]=m
                else: sys.modules.pop(k,None)
    return HOMME_[0]
# de l'homme a la femme, par hauteur : largeur, profondeur, milieu du torse (homme, femme)
MESURES=[(.90,.90,.95,.0,.008),(.985,.90,.90,-.003,.0065),(1.046,.86,.875,-.006,.0035),(1.10,.79,.79,-.010,-.002),(1.16,.755,.755,-.0095,-.0035),(1.20,.75,.765,-.009,-.004),(1.31,.775,.88,-.003,-.0125),(1.355,.785,.94,.002,-.016),(1.41,.785,.85,.008,-.004),(1.485,.83,.785,.016,.010),(1.525,.735,.72,.012,.008),(1.548,.705,.71,.004,.002),(1.566,.0520/.0750,.0540/.0765,-.002,-.002),(1.614,.70,.71,-.012,-.012)]
def au_buste(p,bas=None):
    q=[m[0] for m in MESURES]; f=lambda k:float(np.interp(p.z,q,[m[k] for m in MESURES])); z=float(np.interp(p.z,[1.50,1.525,1.566,1.62],[1.50,1.520,COU[0],1.606])) if p.z>1.50 else p.z
    if bas and p.z<1.10: z=1.10+(p.z-1.10)*(1.10-bas[1])/(1.10-bas[0])
    return V((p.x*f(1),f(4)+(p.y-f(3))*f(2),z))
def au_bras(H,p):
    q=p-H.K.SH; t=q.dot(A); k=lambda *r:float(np.interp(t,(-.08,.0,.10,.275,.50),r)); return K.SH+A*t+U*(q.dot(U)*k(.80,.84,.84,.86,POIGNET[1]/H.POIGNET[1]))+S*(q.dot(S)*k(.80,.84,.84,.86,POIGNET[2]/H.POIGNET[2]))
def a_la_jambe(H,p):
    h,g=H.K.legc(p.z),K.legc(p.z); k=.88; j=V((p.x*g.x/h.x if p.x<h.x else g.x+(p.x-h.x)*k,g.y+(p.y-h.y)*k,p.z)); t=sst(.80,.90,p.z); return j.lerp(au_buste(p),t) if t else j
def au_pied(H,p):
    k=H.K; q=p-k.fb-(k.legc(p.z)-k.legc(0))*1; q.z=0; return K.fb+K.legc(p.z)-K.legc(0)+K.fd*q.dot(k.fd)*.93+K.fs*q.dot(k.fs)*.87+Z*0 if 0 else K.fb+(K.legc(p.z)-K.legc(0))+K.fd*q.dot(k.fd)*.93+K.fs*q.dot(k.fs)*.87
def porter(piece,famille,bas=None,decale={},sans=()):
    """la piece de l'homme aux mesures de la femme -> build, detail ; bas=(hauteur chez lui, chez elle) du bord d'un haut long. decale : matieres a deplacer d'abord ; sans : matieres a retirer. La peinture se fait dans ses coordonnees a lui"""
    M={}; RAIDE=({'thigh.L':1},{'thigh.R':1})   # objet accroche a une cuisse, qui ne se plie pas
    def build(b):
        H=homme(); q=H.Body(H.K); H.PIECES[piece]['build'](q); wj=poids_pantalon(b); F=[(f,p) for f,p in zip(q.f,q.p) if q.pids[p] not in sans]; b.f,b.p,b.pids=[f for f,_ in F],[p for _,p in F],q.pids; cuisse=lambda w:any(n[:5]=='thigh' for n in w)
        for n,o in decale.items(): i=q.pids.index(n); J={j for f,p in zip(q.f,q.p) if p==i for j in f}; q.v=[tuple(V(v)+V(o)) if k in J else v for k,v in enumerate(q.v)]
        M['h']=q.v
        for v,w in zip(q.v,q.w):
            m=-1 if v[0]<0 else 1; p=V((v[0]*m,v[1],v[2]))
            if famille=='haut':
                if any(n[:5] in('upper','forea','hand.') for n in w): r=au_bras(H,p)
                else:
                    r=au_buste(p,bas)
                    if any(n[:5]=='clavi' for n in w): r=r.lerp(au_bras(H,p),sst(.10,.20,p.x))
                r=V((r.x*m,r.y,r.z)); w=wP(r) if cuisse(w) else K.wT(r) if set(w)<={'hips','spine','chest','neck'} and w not in(CH,HP) and r.z<1.50 else w
            elif famille=='tenue':   # chaque partie a sa facon : bras, pied, jambe, buste ; la botte passe de la jambe au pied
                if any(n[:5] in('upper','forea','hand.') for n in w): r=au_bras(H,p)
                elif p.z<.90 and any(n[:5] in('thigh','shin.','foot.') for n in w):
                    r=a_la_jambe(H,p); k=sst(.26,.14,p.z)
                    if k: r=r.lerp(au_pied(H,p),k)
                else:
                    r=au_buste(p)
                    if any(n[:5]=='clavi' for n in w): r=r.lerp(au_bras(H,p),sst(.10,.20,p.x))
                r=V((r.x*m,r.y,r.z)); w=wj(r) if .80<r.z<1.0 and (cuisse(w) or w==HP) and w not in RAIDE else w
            elif famille=='bas': r=a_la_jambe(H,p); r=V((r.x*m,r.y,r.z)); w=wj(r) if .80<r.z<1.0 and (cuisse(w) or w==HP) and w not in RAIDE else w
            else: r=au_pied(H,p); r=V((r.x*m,r.y,r.z))
            b.v.append(tuple(r)); b.w.append(w)
        M['f']=b.v; M['t']=[(f[0],f[i],f[i+1]) for f in b.f for i in range(1,len(f)-1)]; M['c']=None
    def detail(c):
        from mathutils.bvhtree import BVHTree
        from mathutils.geometry import barycentric_transform as passe
        if M['c'] is None:   # ou tombe chaque point peint sur la piece de l'homme
            f=[V(v) for v in M['f']]; h=[V(v) for v in M['h']]; T_=BVHTree.FromPolygons(f,M['t']); P=np.zeros_like(c.pos)
            for i in np.nonzero(np.abs(c.pos).sum(1)>1e-6)[0]:
                p,_,k,_=T_.find_nearest(V(c.pos[i]))
                if k is not None: a=M['t'][k]; P[i]=passe(p,*(f[j] for j in a),*(h[j] for j in a))
            M['c']=np.nan_to_num(P)
        X0=(c.pos,c.x,c.y,c.z,c.ax,c.tarm,c.ang); c.pos=M['c']; c.x,c.y,c.z=c.pos.T; c.ax=np.abs(c.x); c.tarm=(c.ax-.188)*s2-(c.z-1.445)*s2; c.ang=np.arctan2(c.x,-c.y)
        homme().PIECES[piece]['detail'](c); c.pos,c.x,c.y,c.z,c.ax,c.tarm,c.ang=X0
    detail.canaux=('tissu1','tissu2')+(('peau',) if famille in('haut','tenue') else ()); return dict(build=build,detail=detail)

# ================= hauts, suite =================
def bouton(b,pid,p,r=.0085,w=None,side='C'): disc(b,pid,p,(p.x*3.5,-1,0),[(-.001,r),(.0035,r),(.0055,r*.6)],w or K.wT,side,m=5)
def pave(b,pid,c,h,w,side='C',ax=X,ay=Y,az=Z):
    """boite a aretes vives, douze triangles"""
    c=V(c); b.loft(pid,[[c+ax*x*h[0]+ay*y*h[1]+az*z*h[2] for x,y in((-1,-1),(1,-1),(1,1),(-1,1))] for z in(-1,1)],w,side)
FEM_=[r for r in FEM if r[0]>1.05]
def encolure(b,pid): b.loft(pid,[ring((0,y,z),a,c,NR,e=2.2,ph=.5) for z,a,c,y in((1.474,.146,.090,.010),(1.476,.1535,.0965,.010),(1.488,.1475,.0935,.010),(1.489,.139,.086,.010))],K.wT,caps=(0,0))
def manche(b,pid,poignet=None,k=1.):
    b.arm(pid,[(t,a*k,c*k) for t,a,c in((-.07,.045,.041),(-.035,.076,.071),(.03,.081,.075),(.12,.069,.063),(.20,.062,.057),(.275,.061,.055),(.36,.058,.050),(.455,.050,.043))],caps=(1,0)); b.arm(poignet or pid,[(.446,.040,.034),(.448,.0515,.0445),(.490,.0490,.0420),(.492,.037,.031)]); avant_bras(b,.44)
def col_chemise(b,pid,o=0):
    """col rabattu ; o : ecarte les pointes (m)"""
    w={'chest':.6,'neck':.4}; arcs(b,pid,[(1.529,.065,.0634,.0015),(1.561,.0558,.0587,-.004),(1.575,.0540,.0572,-.006)],3+o*600,357-o*600,n=11,w=w,e=2.05,th=.005); g=lambda x,y,z:V((x*.72,(y-.012)*.72+.008,z-.011))
    for x in(-1,1): b.loft(pid,[[g(q[0]*x,q[1],q[2]) for q in s] for s in(((.005+o,-.0885,1.584),(.005+o,-.0975,1.580),(.022+o,-.1165-o*.3,1.535),(.020+o,-.109-o*.3,1.535)),((.036+o,-.079,1.588),(.040+o,-.087,1.585),(.058+o*1.4,-.124,1.503),(.055+o*1.4,-.116,1.503)),((.068,-.046,1.590),(.076,-.050,1.587),(.103,-.080,1.530),(.097,-.075,1.530)),((.076,.004,1.590),(.084,.004,1.587),(.108,.010,1.546),(.102,.010,1.546)),((.052,.062,1.590),(.057,.069,1.587),(.073,.092,1.550),(.069,.086,1.550)),((.0,.074,1.590),(.0,.082,1.587),(.0,.108,1.550),(.0,.100,1.550)))],w)
def patte(b,pid,J,z0,z1,l,w,d=.004):
    """bande de boutonnage : ferme le devant d'une coque"""
    I=lambda z,k:float(np.interp(z,[q[0] for q in J],[q[k] for q in J])); f=lambda x,z,o:V((x,I(z,3)-I(z,2)*(1-abs(x/I(z,1))**2.4)**(1/2.4)-o,z)); b.loft(pid,[[f(x,z,o) for x,o in((-l,-.002),(-l,d),(0,d+.001),(l,d),(l,-.002))] for z in np.linspace(z0,z1,6)],w)
def jabot(b,pid,D,L):
    for z,l in L:
        P=lambda x,h,o:V((x*l*(1.12 if h<0 else .55),D((0,-.3,z+h),.0).y-o-(.007 if round(abs(x)*4)%2 else 0)*(1 if h<0 else .3),z+h-(.006*(1-abs(x)) if h<0 else 0))); X_=[-1+i_/4 for i_ in range(9)]
        b.loft(pid,[[P(x,h,o) for x in X_]+[P(x,h,o-.007) for x in X_[::-1]] for h,o in((.030,.008),(-.030,.017))],CH)
def rabat(b,pid,D,x,z,l=.030,h=.009,w=None):
    """rabat de poche pose sur l'habit"""
    for s in(-1,1): p=D((x*s,-.25,z),.002); n=V((p.x*3.2,-1,.0)).normalized(); pave(b,pid,p,(l,.005,h),w or K.wT,ax=n.cross(Z).normalized(),ay=n)
def marine(b):   # Margot : veste bleue a revers, gilet, jabot, cocarde ; sans les basques
    buste_commun(b,'chemise',RENTRE+FEM_,1.48); wT=K.wT; encolure(b,'chemise')
    for m in(1,-1): arcs(b,'gilet',[(z,a,c,y,*((g-(1.6 if z<1.3 else 0),84) if m>0 else (-84,-g))) for z,a,c,y,g in((1.040,.154,.123,.003,4),(1.052,.151,.120,.002,.2),(1.10,.133,.104,-.002,.2),(1.19,.138,.108,-.005,.2),(1.29,.156,.127,-.011,.5),(1.355,.169,.145,-.017,9),(1.42,.166,.130,-.004,24))],0,0,n=4,w=wT,th=.008)
    D=draper(b)
    for z in(1.075,1.125,1.175,1.225,1.275): bouton(b,'or_',D((0,-.3,z),.0),.0075,wT)
    J=[(BASQUE,.174,.139,.008,66),(1.03,.163,.132,.005,54),(1.085,.147,.117,-.001,44),(1.15,.146,.116,-.004,41),(1.22,.153,.123,-.008,40),(1.30,.169,.143,-.016,39),(1.37,.181,.152,-.015,38),(1.45,.181,.127,.005,37),(1.515,.131,.094,.011,43),(1.548,.087,.080,.007,54)]
    b.shell('veste',J,w=wP,n=17); [revers(b,'revers',J,[(1.15,.004),(1.22,.026),(1.30,.040),(1.38,.048),(1.45,.046),(1.515,.028)],wT,x,.005) for x in(-1,1)]; arcs(b,'revers',[(1.528,.094,.085,.008),(1.560,.080,.079,.006),(1.582,.082,.082,.008)],52,308,n=9,w={'chest':.7,'neck':.3},th=.009); D=draper(b)
    for z,x in((1.11,.128),(1.19,.128),(1.27,.136)): bouton(b,'or_',D((x,-.18,z),.0),.0085,wT,'B')
    jabot(b,'chemise',D,((1.362,.036),(1.424,.030))); c=D((.092,-.25,1.420),.003); n=V((.45,-1,.12)).normalized()
    for p,r,o in(('rouge',.024,0),('blanc',.017,.004),('bleu',.0095,.007)): disc(b,p,c,n,((o,r),(.004+o,r)),CH,m=8)
    b.arm('veste',[(-.07,.050,.045),(-.04,.083,.078),(.03,.087,.081),(.12,.075,.069),(.20,.067,.062),(.275,.065,.059),(.40,.059,.051)],caps=(1,0)); b.arm('revers',[(.385,.048,.041),(.387,.0655,.0570),(.442,.0640,.0555),(.444,.046,.038)]); b.arm('chemise',[(.440,.043,.036),(.462,.0500,.0430),(.488,.0540,.0465),(.490,.037,.031)]); avant_bras(b,.44)
@canaux('tissu1','tissu2','peau')
def peindre_marine(c):
    c.tissu('veste','revers','gilet','chemise',pli=.14); c.nue('peau'); v=c.M('veste'); c.line(v,c.z-BASQUE-.012,.0022,'e2ac40',.9); c.line(c.M('revers')&(c.ax>.25),c.tarm-.394,.0022,'e2ac40',.9); c.line(v&(c.y>0)&(c.z<1.50),c.x,.0018,T('tissu1',.5),.7); c.line(c.M('gilet')&(c.y<0),c.x-.010,.0014,T('tissu2',.5),.8)
def mariniere(b):   # Katya, sous la veste
    buste_commun(b,'maille',[(BASQUE+.004,.160,.124,.008),(BASQUE,.1680,.1320,.008),(1.012,.166,.1385,.0045),(1.045,.156,.1265,.004)]+FEM_,1.48,wP,fond=False); encolure(b,'bord'); b.arm('manche',[(-.07,.045,.041),(-.035,.076,.071),(.03,.080,.074),(.12,.068,.062),(.20,.061,.056),(.275,.060,.054),(.36,.060,.052),(.468,.053,.046),(.470,.040,.034)],caps=(1,0)); avant_bras(b,.44)
@canaux('tissu1','tissu2','peau')
def peindre_mariniere(c):
    c.tissu('maille','manche','bord',pli=.12); c.nue('peau'); c.stripes(c.M('maille')&(c.z<1.462),c.z*30,.40,T('tissu2'),.97); c.stripes(c.M('manche')&(c.tarm<.455),c.tarm*30,.40,T('tissu2'),.97)
def aviateur(b):   # Otto : cuir, col de fourrure bas, echarpe de soie
    buste_commun(b,'pull',[(1.19,.124,.094,-.004)]+[r for r in FEM if 1.2<r[0]]); wT=K.wT
    J=[(BASQUE,.176,.141,.008,3.5),(1.045,.161,.132,.004,1.5),(1.10,.147,.119,-.002,1.5),(1.19,.151,.121,-.005,1.5),(1.29,.169,.141,-.013,3),(1.36,.183,.153,-.015,8),(1.45,.184,.129,.005,20),(1.515,.133,.096,.011,36),(1.548,.090,.082,.006,50)]
    b.shell('cuir',J,w=wP,n=21); patte(b,'cuir',J,BASQUE+.004,1.300,.018,wP,.005); D=draper(b); b.belt('sangle',1.062,.1575,.1290,h=.017,y=.002,n=18,th=.008); b.box('or_',(0,-.143,1.062),(.024,.006,.021),wT); b.box('sangle',(0,-.1455,1.062),(.014,.006,.012),wT)
    for z in(1.115,1.175,1.235,1.290): bouton(b,'or_',D((.010,-.3,z),.0),.0085,wT)
    rabat(b,'cuir',D,.185,1.330,.032,.011); rabat(b,'cuir',D,.190,1.022,.034,.010,wP)
    F=[(1.492,.104,.086,.011,.0),(1.490,.142,.112,.012,1),(1.522,.148,.117,.013,1),(1.560,.118,.105,.012,1),(1.582,.088,.090,.008,.0)]; t=lambda j:math.radians(25+310*j/18); k=lambda j,q:1+.045*(j%2)*q; b.loft('fourrure',[[V((a*k(j,q)*sp(math.sin(t(j)),2.2),y-c*k(j,q)*sp(math.cos(t(j)),2.2),z)) for j in range(19)]+[V(((a-.022)*sp(math.sin(t(j)),2.2),y-(c-.022)*sp(math.cos(t(j)),2.2),z-.002)) for j in range(18,-1,-1)] for z,a,c,y,q in F],{'chest':.85,'neck':.15})
    b.loft('soie',[ring((0,-.004+o,z),r,r*1.08,12) for z,r,o in((1.520,.050,.002),(1.524,.070,.002),(1.548,.0735,.0),(1.572,.062,-.003),(1.578,.050,-.005))],{'chest':.7,'neck':.3},caps=(0,0)); b.tube('soie',[(.010,-.074,1.545),(.018,-.112,1.480),(.012,-.142,1.400),(.004,-.150,1.330)],[(.022,.010),(.036,.009),(.028,.008),(.010,.004)],CH,n=6,up=Y,e=3)
    b.arm('cuir',[(-.07,.050,.046),(-.04,.086,.081),(.03,.090,.084),(.12,.080,.074),(.20,.072,.067),(.275,.070,.064),(.36,.067,.059),(.445,.060,.052)],caps=(1,0),n=11)
    b.loft('fourrure',[ring(K.SH+A*t_,a_*(1+.0),c_,12,U,S,2,.5) if i in(0,4) else [q+(q-(K.SH+A*t_))*(.07*(j%2)) for j,q in enumerate(ring(K.SH+A*t_,a_,c_,12,U,S,2,.5))] for i,(t_,a_,c_) in enumerate(((.425,.050,.042),(.427,.066,.057),(.455,.070,.061),(.484,.064,.055),(.487,.037,.031)))],K.wA,'B',caps=(0,0)); avant_bras(b,.44)
@canaux('tissu1','tissu2','peau')
def peindre_aviateur(c):
    c.nue('peau'); c.tissu('pull','soie'); k=c.M('cuir'); c.tissu('cuir',pli=.12); c.mix(k,T('tissu1',1.45),.28*st(.52,.85,c.n1)); c.mix(k,T('tissu1',1.5),.25*st(.5,.95,c.nz)); b=k&(c.ax<.2); c.line(b&(c.y<0),c.x+.020,.0016,T('tissu1',.42),.85); c.line(b&(c.y>0),c.ax-.070,.0018,T('tissu1',.45),.7); c.line(b,c.z-BASQUE-.012,.0016,T('tissu1',.45),.7); c.line(k&(c.tarm>.04)&(c.ax>.2),c.tarm-.215,.0018,T('tissu1',.45),.7)
    f=c.M('fourrure'); c.mix(f,T('tissu2',1.25),.5*st(.50,.78,noise(c.pos*np.array([1,1,.4]),95,12))); c.mix(f,T('tissu2',.55),.45*st(.50,.22,noise(c.pos*np.array([1,1,.4]),80,13)))
def cuisinier(b):   # Gaston : veste croisee, manches retroussees, foulard
    R=[(BASQUE+.005,.162,.128,.008),(BASQUE,.1725,.1370,.008),(1.045,.160,.1300,.004),(1.10,.141,.1135,-.002),(1.19,.145,.1155,-.005),(1.29,.160,.1310,-.012),(1.355,.172,.1470,-.016),(1.41,.172,.1290,-.004),(1.48,.155,.0995,.010),(1.525,.094,.0760,.008)]
    buste_commun(b,'veste',R,None,wP,fond=False); D=draper(b); wT=K.wT
    for z in(1.060,1.130,1.200,1.270,1.340): bouton(b,'bouton',D((.046,-.3,z),.0),.0098,wP,'B')
    w={'chest':.7,'neck':.3}; b.loft('foulard',[ring((0,-.003+o,z),r,r*1.08,12) for z,r,o in((1.528,.050,.002),(1.531,.0705,.002),(1.552,.0745,.0),(1.575,.0600,-.004),(1.580,.049,-.005))],w,caps=(0,0)); b.ball('foulard',(0,-.084,1.540),.0155,CH,n=7,m=4)
    for P,r in(([(.004,-.084,1.536),(.024,-.108,1.500),(.040,-.128,1.452)],.021),([(-.004,-.084,1.536),(-.026,-.106,1.504),(-.034,-.124,1.468)],.019)): b.tube('foulard',P,[(.009,.007),(r*.8,.006),(r,.004)],CH,n=6,up=Y,e=3)
    b.arm('veste',[(-.07,.049,.045),(-.04,.082,.077),(.03,.088,.082),(.12,.080,.074),(.20,.070,.064),(.262,.066,.060)],caps=(1,0),n=11); b.arm('revers',[(.248,.052,.047),(.250,.0710,.0650),(.306,.0680,.0615),(.309,.048,.042)],n=11); avant_bras(b,.30)
    q=D((.120,-.25,1.375),.001); [b.tube('acier' if i else 'bois',[q+X*o,q+Z*(.052-.008*i)+X*o-Y*.004],[(.0046,.0046)]*2,CH,n=5,up=Y) for i,o in enumerate((-.006,.010))]
@canaux('tissu1','tissu2','peau')
def peindre_cuisinier(c):
    c.tissu('veste','revers','foulard',pli=.20); c.nue('peau'); v=c.M('veste')&(c.ax<.2); c.line(v&(c.y<0)&(c.z<1.50),c.x+.072-.03*st(1.30,1.48,c.z)*0,.0018,T('tissu1',.55),.85); c.line(v,c.z-BASQUE-.012,.0014,T('tissu1',.6),.7); c.line(v&(c.y>0),c.ax-.060,.0014,T('tissu1',.62),.6); q=np.maximum(np.abs(c.x-.058)-.026,np.abs(c.z-1.352)-.030); c.mix(v&(c.y<0),T('tissu1',.90),.8*st(.001,-.001,q)); c.line(v&(c.y<0),q,.0015,T('tissu1',.5),.85); c.line(v&(c.y<0)&(q<0),c.z-1.372,.0014,T('tissu1',.55),.7)
def majordome(b):   # Anselme, sans l'habit : gilet raye, noeud papillon, brassards
    buste_commun(b,'chemise',RENTRE+FEM_+[(1.541,.0665,.0640,.002)]); col_chemise(b,'chemise',.006); wT=K.wT
    J=[(.992,.170,.137,.008,1.5),(1.045,.159,.130,.004,.5),(1.10,.138,.110,-.002,.5),(1.19,.142,.112,-.005,.8),(1.265,.153,.125,-.010,5),(1.355,.170,.145,-.016,17),(1.42,.169,.125,-.002,27),(1.485,.150,.100,.010,38),(1.520,.100,.081,.009,54)]
    b.shell('gilet',J,w=wP,n=19,dz=lambda k,j,n:(-.007 if min(j,n-1-j)==2 else 0) if k==0 else 0); patte(b,'gilet',J,.996,1.240,.012,wP); E=draper(b)
    for x in(-1,1): revers(b,'satin',J,[(1.225,.005),(1.285,.024),(1.355,.034),(1.42,.034),(1.485,.026),(1.512,.018)],wT,x,.004)
    for z in(1.030,1.080,1.130,1.180,1.228): bouton(b,'or_',E((0,-.3,z),.0),.0078,wT)
    for z in(1.34,1.40,1.455): bouton(b,'or_',E((0,-.3,z),.0),.0052,wT)
    rabat(b,'satin',E,.185,1.105,.027,.0065); b.tube('or_',[E((x,-.25,z),.004) for x,z in((.012,1.130),(.050,1.106),(.100,1.092),(.150,1.096),(.190,1.108))],.0036,wT,n=4)
    c=V((0,-.0885,1.532))
    for x in(-1,1): b.loft('noeud',[[c+V((x*a,o,z+h)) for h,o in((-w,-.005),(-w,.006),(w,.006),(w,-.005))] for a,w,z,o in((.004,.0085,0,0),(.026,.0185,.002,0),(.050,.0245,.003,.0),(.055,.0205,.003,.0))],CH)
    pave(b,'noeud',c-Y*.002,(.0105,.009,.012),CH)
    c=E((.150,-.25,1.372),.009); n_=V((.45,-1,.15)).normalized(); u=n_.cross(Z).normalized(); v=n_.cross(u)
    for i,(k,h) in enumerate(((1.0,.2),(.55,.75))): r=.022; P=lambda q,d:[c+n_*r*d+(u*math.cos(a)+v*math.sin(a))*r*q*(1+.12*math.cos(5*(a+i*.55))) for a in(2*math.pi*j/10 for j in range(10))]; b.loft('noeud' if i==1 else 'rose',[P(k*.35,-.1),P(k*.85,h*.5),P(k,h),P(k*.6,h*.7)],CH)
    b.plate('feuille',[c+u*q+Z*z for q,z in((.012,-.016),(-.014,-.014),(-.002,-.050))],.005,n_,CH)
    b.arm('chemise',[(-.07,.045,.041),(-.035,.078,.073),(.03,.086,.080),(.12,.078,.072),(.20,.072,.066),(.275,.070,.064),(.36,.067,.059),(.42,.060,.052),(.458,.050,.043)],caps=(1,0),n=11); b.arm('chemise',[(.446,.040,.034),(.448,.0535,.0465),(.491,.0510,.0440),(.493,.037,.031)]); b.arm('noeud',[(.150,.064,.058),(.152,.0795,.0735),(.172,.0780,.0720),(.174,.062,.056)],n=11); b.ball('or_',b.at(.470,0,-.046),.0058,K.wA,'B',n=5,m=2); avant_bras(b,.44)
@canaux('tissu1','tissu2','peau')
def peindre_majordome(c):
    c.tissu('chemise','gilet','satin','noeud',pli=.14); c.nue('peau'); v=c.M('gilet'); c.stripes(v,c.ang*17/np.pi+.5,.14,T('tissu1',1.6),.75); c.mix(v&(c.y>.015),T('tissu1',.62),.9); c.line(v&(c.y<0)&(c.z<1.25),c.x-.0115,.0013,T('tissu1',.45),.8); s=c.M('chemise')&(c.ax<.075)&(c.y<0)&(c.z<1.52)&(c.z>1.2); c.stripes(s,c.ax*75,.20,'cfc8bc',.8); c.mix(c.M('satin'),T('tissu1',1.3),.4*st(.35,.85,c.n1))
def pourpoint(b):   # Malo : creves aux epaules, fraise basse, basque courte
    R=[(BASQUE+.005,.166,.131,.008),(BASQUE,.1765,.1410,.008),(1.022,.162,.1320,.0055),(1.058,.143,.1160,.002),(1.10,.136,.1080,-.002),(1.19,.142,.1130,-.006),(1.29,.158,.1330,-.014),(1.355,.170,.1470,-.017),(1.41,.170,.1270,-.004),(1.48,.154,.0985,.010),(1.525,.092,.0740,.008)]
    buste_commun(b,'drap',R,None,wP,fond=False); D=draper(b); wT=K.wT
    for i in range(7): bouton(b,'or_',D((0,-.3,1.105+i*.060),.0),.0085,wT)
    b.belt('cuir',1.060,.1460,.1190,h=.014,y=.002,n=18,th=.007); b.box('or_',(0,-.131,1.060),(.022,.006,.019),wT); b.box('cuir',(0,-.1335,1.060),(.012,.006,.010),wT)
    n=30; b.loft('fraise',[[V(((.047+r)*math.sin(t),-.003-(.050+r)*math.cos(t),1.553+h+q*(-1)**j*min(1,r*25)+.018*max(0,-math.cos(t))*r/.08-.008)) for j,t in enumerate(2*math.pi*i/n for i in range(n))] for r,h,q in((.002,.012,0),(.045,.018,.010),(.080,.010,.012),(.081,-.004,.012),(.045,-.004,.010),(.002,-.012,0))],{'chest':.6,'neck':.4},caps=(0,0))
    b.arm('creve',[(-.07,.050,.046),(-.045,.088,.083),(.0,.110,.104),(.05,.112,.106),(.100,.098,.092),(.128,.068,.062)],caps=(1,0),n=12); b.arm('or_',[(.118,.064,.058),(.120,.0745,.0690),(.134,.0735,.0680),(.136,.060,.054)],n=11); b.arm('drap',[(.130,.068,.062),(.20,.066,.061),(.275,.064,.058),(.36,.060,.052),(.455,.051,.044)],n=11)
    m=18; b.loft('fraise',[[K.SH+A*(t+.0055*(-1)**j*q)+U*a*math.cos(2*math.pi*j/m)+S*c*math.sin(2*math.pi*j/m) for j in range(m)] for t,a,c,q in((.446,.044,.037,0),(.452,.066,.058,1),(.464,.068,.060,1),(.478,.036,.030,0))],K.wA,'B',caps=(0,0)); avant_bras(b,.44)
@canaux('tissu1','tissu2','peau')
def peindre_pourpoint(c):
    c.tissu('drap','creve','fraise',pli=.12); c.nue('peau'); k=c.M('drap')&(c.ax<.2)&(c.z<1.47); c.stripes(k,c.ang*180/np.pi/24+.5,.13,T('tissu2'),.9); c.line(k,c.z-BASQUE-.012,.0035,T('tissu2'),.95); u=c.M('creve'); v=np.arctan2((c.ax-K.SH.x)*s2+(c.z-1.445)*s2,.012-c.y); c.stripes(u,v*9/6.2832,.40,T('tissu2'),.97); f=c.M('drap')&(c.ax>.2); c.stripes(f,c.tarm*17,.16,T('tissu1',.55),.8); g=c.M('fraise'); c.glow[g]=.22
def spatial(b):   # Juno : coque, collerette basse, module de poitrine
    wT=K.wT; b.loft('maille',[ring((0,y,z),a,c,NR,e=2.4,ph=.5) for z,a,c,y in RENTRE+[(1.10,.1215,.0935,-.002),(1.16,.125,.096,-.003)]],wT,caps=(1,0)); tube_ouvert(b,'maille',[ring((0,y,z),a,c,NR,e=2.2,ph=.5) for z,a,c,y in((1.47,.150,.094,.009),(1.525,.090,.072,.008))]+[anneau_cou()],wT)
    b.loft('coque',[ring((0,y,z),a,c,18,e=2.4,ph=.5) for z,a,c,y in((1.112,.128,.104,-.002),(1.110,.146,.119,-.002),(1.19,.151,.126,-.006),(1.29,.169,.147,-.014),(1.37,.181,.155,-.014),(1.45,.177,.130,.004),(1.515,.140,.106,.010),(1.517,.120,.090,.010))],wT,caps=(0,0))
    b.loft('coque',[ring((0,.003,z),a,c,18) for z,a,c in((1.498,.106,.092),(1.506,.128,.116),(1.548,.123,.114),(1.574,.106,.103),(1.572,.088,.086),(1.530,.070,.070))],CH,caps=(0,0)); b.loft('bande',[ring((0,.003,z),a,c,18) for z,a,c in((1.518,.118,.106),(1.521,.1315,.1200),(1.540,.1290,.1180),(1.543,.115,.105))],CH,caps=(0,0))
    b.box('sombre',(0,-.171,1.345),(.064,.016,.040),CH,bev=.16); pave(b,'cyan',(-.016,-.1865,1.352),(.036,.003,.019),CH); [bouton(b,p,V((.038,-.186,1.363-.021*i)),.0068,CH) for i,p in enumerate(('bande','cyan'))]
    b.box('coque',(0,.138,1.300),(.088,.024,.092),CH,bev=.16); pave(b,'sombre',(0,.161,1.285),(.062,.006,.044),CH); [pave(b,'cyan',(x,.167,1.285),(.008,.003,.032),CH) for x in(-.036,0,.036)]; pave(b,'bande',(0,.160,1.360),(.058,.007,.014),CH)
    for x in(-1,1): b.tube('maille',[(.074*x,.128,1.235),(.140*x,.090,1.185),(.160*x,-.010,1.180),(.128*x,-.112,1.215),(.050*x,-.158,1.318)],[(.009,.009)]*5,wT,n=5)
    b.belt('bande',1.064,.1430,.1150,h=.019,y=.002,n=18,th=.009); b.box('acier',(0,-.128,1.064),(.026,.008,.018),wT)
    b.arm('maille',[(-.05,.050,.046),(.05,.070,.064),(.12,.064,.058),(.20,.060,.055),(.275,.060,.054),(.36,.058,.050),(.465,.050,.043)],caps=(1,0)); b.arm('coque',[(-.078,.055,.050),(-.060,.094,.089),(.0,.104,.099),(.052,.093,.088),(.054,.066,.060)],caps=(1,0),n=12); b.arm('bande',[(-.018,.094,.089),(-.016,.1085,.1030),(.010,.1075,.1020),(.012,.092,.087)],n=12); b.arm('coque',[(.092,.060,.055),(.094,.0785,.0730),(.180,.0740,.0685),(.182,.056,.050)],n=11); b.arm('coque',[(.320,.052,.046),(.322,.0710,.0630),(.432,.0650,.0570),(.434,.048,.041)],n=11); pave(b,'cyan',b.at(.378,.0680,0),(.024,.010,.005),K.wA,'B',ax=A,ay=S,az=U); b.arm('bande',[(.446,.044,.037),(.448,.0585,.0510),(.484,.0580,.0505),(.487,.037,.031)],n=11); avant_bras(b,.44)
@canaux('tissu1','tissu2','peau')
def peindre_spatial(c):
    c.tissu('maille'); c.nue('peau'); s=c.M('coque'); c.line(s&(c.ax<.2)&(c.z<1.49),np.minimum(np.abs(c.z-1.235),np.abs(c.z-1.405)),.0018,T('tissu1',.5),.85); c.line(s&(c.tarm>.09)&(c.ax>.2),np.minimum(np.abs(c.tarm-.137),np.abs(c.tarm-.405)),.0016,T('tissu1',.5),.8); c.mix(s,T('tissu1',.75),.35*st(.45,.2,c.n1)); c.mix(s,T('tissu1',1.25),.35*st(.4,.95,c.nz)); d=c.M('cyan')&(c.y<-.17); c.mix(d&(np.abs(c.z-1.352-.008*np.sin(c.x*330))<.0022),'0a3a44'); m=c.M('maille'); c.stripes(m,np.where(c.ax>.2,c.tarm,c.z)*60,.24,'2e3440',.6)
def bras(b,t0): tube_ouvert(b,'peau',[ring(K.SH+A*t,a*.80,c*.80,10,U,S,2.0,.5) for t,a,c in((.05,.088,.082),(.13,.076,.070),(.21,.061,.057),(.275,.057,.053),(.34,.0625,.0545),(.42,.0535,.0455)) if t>t0-.06]+[anneau_poignet()],K.wA,'B')
def psychedelique(b):   # Sunny, sans le gilet : tee-shirt teint au noeud, medaillon
    buste_commun(b,'tee',[(BASQUE+.004,.160,.124,.008),(BASQUE,.1690,.1330,.008),(1.012,.166,.1385,.0045),(1.045,.157,.1275,.004)]+FEM_,1.48,wP,fond=False); encolure(b,'bord'); b.arm('manche',[(-.07,.045,.041),(-.035,.077,.072),(.03,.086,.080),(.10,.084,.078),(.165,.083,.077),(.167,.075,.069),(.12,.056,.052)],caps=(1,0),n=11); bras(b,.13); D=draper(b)
    for x in(-1,1): b.tube('cordon',[D((.120*x,-.3,1.478),-.004),D((.100*x,-.3,1.430),.003),D((.052*x,-.3,1.372),.003),D((.006*x,-.3,1.335),.004)],[(.0036,.0036)]*4,CH,n=4,up=X)
    q=D((0,-.3,1.300),.007); P=lambda t,r=.032:q+V((r*math.cos(t),0,r*math.sin(t))); b.loft('or_',[[P(t,r)+Y*o for r,o in((.035,0),(.032,-.0045),(.029,0),(.032,.0045))] for t in(2*math.pi*i/14 for i in range(15))],CH,caps=(0,0)); [b.tube('or_',[q,P(math.radians(d))],[(.0034,.0034)]*2,CH,n=4,up=Y) for d in(90,270,222,318)]
@canaux('tissu1','tissu2','peau')
def peindre_psychedelique(c):
    c.nue('peau'); s=c.M('tee','manche'); d=c.M('manche'); u=np.where(d,c.ax-.34,c.x+.018); v=np.where(d,c.z-1.32,c.z-1.235); r=np.hypot(u,v); w=((np.arctan2(v,u)/6.2832*2+r*9+.14*c.n1)%1)*6
    for i,k in enumerate((T('tissu1'),T('tissu1',1.25,1.7,.9),'f6d23e',T('tissu2'),T('tissu2',.70,.75,1.35),T('tissu1',.85,.55,1.5))): c.mix(s,k,.97*st(.72,.36,np.abs(((w-i+3)%6)-3)))
    c.mix(s,'fff4dc',.55*st(.60,.78,noise(c.pos,40,51))); e=c.M('bord'); c.mix(e,T('tissu1',.7),.6)

# ================= bas, suite =================
def culotte(b,pid,L,elargi=True,remonte=True,k=.052,z0=.21,z1=.10):
    i=len(b.v); pantalon(b,pid,bassin_f(b),((.044,.850),(.0,.847),(-.038,.850)),L,h=8)
    if elargi: elargir(b,4,8,3,len(L),L,i)
    if remonte: ourlet(b,i,k,z0,z1)
def bouffant(b):   # Malo : culotte bouffante a rayures
    L=[(.835,.096,.114,.004),(.785,.114,.130,.003),(.730,.121,.137,.001),(.680,.119,.134,.0),(.630,.103,.116,-.001),(.598,.077,.088,-.001)]; culotte(b,'braies',L,True,False)
    jambe(b,'ruban',[(.606,.058,.068,-.001),(.603,.0795,.0905,-.001),(.578,.0785,.0895,-.002),(.575,.056,.066,-.002)]); g=K.legc(.590); c=V((g.x+.078,-.018,.590)); [b.loft('ruban',[[c+V((.004+o,s*x,h_+dz)) for o,h_ in((0,-h),(0,h),(.007,h),(.007,-h))] for x,h,dz in((.002,.005,0),(.022,.013,.004),(.032,.010,-.002))],K.wL,'B') for s in(-1,1)]
    ceinture(b,'cuir'); b.box('or_',(0,-.112,1.028),(.024,.006,.017),K.wT)
@canaux('tissu1','tissu2')
def peindre_bouffant(c):
    c.tissu('braies','ruban',pli=.12); b=c.M('braies'); g=np.interp(c.z,[.53,.73,.87,.965],[K.knee,K.legc(.73).x,K.legc(.87).x,K.hipx]); u=np.where(c.z>.86,c.ang*13/6.2832,np.arctan2(c.ax-g,-c.y)*10/6.2832+.5); c.stripes(b,np.arctan2(c.ax-.092,-c.y)*10/6.2832+.5,.34,T('tissu2'),.95)
def jupe_carreaux(b):   # Lucienne : jupe ecossaise au genou
    tour_jupe(b,[(1.016,.137,.107,.004),(.985,.152,.121,.006),(.94,.168,.136,.007),(.88,.178,.141,.007),(.80,.183,.135,.005),(.71,.184,.124,.003),(.62,.183,.112,.001),(.575,.182,.106,.0)],n=24,wav=.030,k=8); ceinture(b,'cuir'); b.box('laiton',(0,-.112,1.028),(.022,.006,.016),K.wT)
@canaux('tissu1','tissu2')
def peindre_jupe_carreaux(c):
    c.tissu('jupe','short',pli=.14); j=c.M('jupe'); u=np.arctan2(c.x/.183,-c.y/.13)*11/np.pi; v=c.z*17; d=lambda q,w:st(w+.03,w-.03,np.abs((q%1)-.5)); c.mix(j,T('tissu1',.60),.75*d(u,.20)); c.mix(j,T('tissu1',.60),.75*d(v,.20)); c.mix(j,T('tissu2'),.85*d(u+.5,.045)); c.mix(j,T('tissu2'),.85*d(v+.5,.045)); c.line(j,c.z-.586,.0016,T('tissu1',.45),.8)
COLLANT=[(.835,.080,.100,.004),(.780,.077,.095,.003),(.70,.0705,.083,.001),(.62,.0645,.075,-.001),(.565,.0605,.070,-.003),(.53,.0585,.0685,-.004),(.46,.0550,.0655,.001),(.38,.0545,.0665,.008),(.30,.0475,.0580,.007),(.22,.0385,.0470,.003),(.110,.0350,.0425,.001)]
def raye(b):   # Roxy : pantalon ajuste a zebrures, ceinture cloutee
    culotte(b,'pant',COLLANT,False,False); ceinture(b,'cuir'); disc(b,'acier',(0,-.110,1.028),(0,-1,0),((0,.024),(.008,.024),(.011,.013)),K.wT,m=10)
    for i in range(9): t=math.radians(38+284*i/8); b.ball('acier',(.147*sp(math.sin(t),2.4),.004-.117*sp(math.cos(t),2.4),1.027),.0078,K.wT,n=5,m=2)
@canaux('tissu1','tissu2')
def peindre_raye(c):
    c.tissu('pant',pli=.10); p=c.M('pant'); g=np.interp(c.z,[.13,.53,.965],[K.ank,K.knee,K.hipx]); a=np.arctan2(c.ax-g,-c.y)/6.2832; w=(a*3+c.z*13)%1; c.mix(p,T('tissu2'),.97*st(.115,.085,np.abs(w-.25))); c.mix(p,'30c8e0',.97*st(.085,.060,np.abs(w-.75)))
def dechire(b):   # Lenny : jean droit, genoux ouverts, ourlet roule
    L=[(.835,.086,.106,.004),(.780,.083,.101,.003),(.70,.077,.092,.001),(.60,.071,.083,-.001),(.53,.069,.081,-.004),(.46,.067,.079,.0),(.36,.068,.081,.005),(.25,.067,.081,.005),(.17,.067,.082,.006),(.135,.067,.082,.006)]; culotte(b,'jean',L); i=len(b.v); jambe(b,'ourlet',[(.110,.056,.069,.006),(.107,.0715,.0870,.006),(.148,.0735,.0890,.006),(.151,.060,.074,.006)]); ourlet(b,i); ceinture(b,'cuir'); b.box('laiton',(0,-.112,1.028),(.025,.006,.017),K.wT)
@canaux('tissu1','tissu2','peau')
def peindre_dechire(c):
    c.tissu('jean','ourlet',pli=.22); j=c.M('jean'); c.mix(j,T('tissu1',1.7),.50*st(.35,1,-c.ny)*st(.90,.78,c.z)*st(.38,.60,c.z)); c.mix(j,T('tissu1',.6),.35*st(.5,.8,c.n1)); s=np.arctan2(c.ax-np.interp(c.z,[.13,.53,.965],[K.ank,K.knee,K.hipx]),-c.y); g=T('tissu1',2.2,1.7,.85); c.line(j&(c.z<.90),(np.abs(s-1.55)-.05)*.07,.0014,g,.7); c.line(j&(c.y<0)&(c.z>.90),c.x-.008,.0014,g,.6); c.mix(c.M('ourlet'),T('tissu1',1.75),.75)
    for x,h,w,l in((1,.520,.026,.62),(1,.690,.014,.42),(-1,.505,.020,.55),(-1,.735,.011,.36)):
        q=j&(c.x*x>0)&(c.y<0); e=np.hypot((c.z-h+.004*np.sin(c.x*95))/w,(s+.05)/l)+.16*(c.n2-.5); m=q&(e<1); c.mix(q,T('tissu1',1.9),.8*st(1.30,1.05,e)); c.mix(m,T('peau'),1.); c.mix(m,T('peau',.62,.52,.50),.6*st(.55,.98,e)); c.mix(m&(((c.z*105+.15*np.sin(c.x*70))%1)<.24),'e6ebf2',.9)
def bas_spatial(b):   # Juno : plaques sur maille grise, genouilleres
    L=[(.835,.085,.105,.004),(.780,.081,.099,.003),(.70,.074,.089,.001),(.60,.069,.081,-.001),(.53,.066,.079,-.004),(.46,.065,.077,.0),(.36,.066,.079,.005),(.13,.066,.081,.006)]; culotte(b,'maille',L); i=len(b.v)
    jambe(b,'coque',[(.748,.068,.082,.002),(.745,.0830,.1000,.002),(.68,.0815,.0970,.001),(.620,.0780,.0900,-.001),(.617,.060,.070,-.001)]); jambe(b,'bande',[(.588,.058,.068,-.002),(.585,.0800,.0935,-.002),(.530,.0810,.0965,-.006),(.485,.0785,.0915,-.002),(.482,.056,.066,-.001)]); jambe(b,'coque',[(.455,.058,.068,.001),(.452,.0780,.0915,.001),(.36,.0795,.0955,.006),(.118,.0815,.1000,.008),(.115,.066,.083,.008)]); ourlet(b,i)
    pave(b,'cyan',K.legc(.30)+V((0,-.0925,0)),(.009,.005,.034),K.wL,'B'); ceinture(b,'bande'); b.box('acier',(0,-.112,1.028),(.026,.007,.016),K.wT)
@canaux('tissu1','tissu2')
def peindre_bas_spatial(c):
    s=c.M('coque'); c.mix(s,T('tissu2'),.97*st(.0125,.0105,np.abs(c.z-.405))); c.line(s,np.minimum(np.abs(c.z-.690),np.abs(c.z-.245)),.0018,T('tissu1',.5),.85); c.mix(s,T('tissu1',.75),.35*st(.45,.2,c.n1)); m=c.M('maille'); c.tissu('maille'); c.stripes(m&(c.z<.86),c.z*55,.24,'2e3440',.6); b=c.M('bande')&(c.z<.9)&(c.z>.45); c.line(b,np.abs(c.z-.535)-.020,.0018,T('tissu2',.5),.8)
def bas_cuisinier(b):   # Gaston : pantalon droit, pied-de-poule
    culotte(b,'pant',[(r[0],r[1]*1.03,r[2]*1.03,r[3]) for r in LARGE]); ceinture(b,'taille')
    for x in(-1,1): b.tube('lien',[(.008*x,-.114,1.028),(.018*x,-.124,.990),(.022*x,-.128,.955)],[(.0040,.0040)]*3,wP,n=5,up=X)
@canaux('tissu1','tissu2')
def peindre_bas_cuisinier(c):
    p=c.M('pant'); c.tissu('pant','taille',pli=.12); g=np.interp(c.z,[.13,.53,.965],[K.ank,K.knee,K.hipx]); a=np.where(c.z>.84,np.arctan2(c.x,-c.y)*1.45,np.arctan2(c.ax-g,-c.y))*.085; k=38.; u,v=(a*k)%1,(c.z*k)%1; q=np.maximum.reduce([(u<.5)&(v<.5),(u>=.5)&(v<.5)&(((u-v)%.5)<.25),(u<.5)&(v>=.5)&(((u-v)%.5)<.25)]); c.mix(p,T('tissu2'),.92*q); c.line(c.M('pant')&(c.z>.90)&(c.y<0),c.x,.0016,T('tissu1',.4),.7)

# ================= chaussures, suite =================
def boucles(b):   # Malo, sans la botte : souliers a languette et grande boucle
    soulier(b,'cuir','talon',k=.90,L=1.05,top=.102,p=.012,talon=.026,bout=.98); f=lambda t,w,z:[K.fb+K.fd*t+K.fs*x*w+Z*z for x in(-1,-.4,.4,1)]; b.loft('cuir',[f(.058,.024,.112)+f(.050,.024,.104)[::-1],f(.046,.027,.136)+f(.036,.027,.132)[::-1],f(.043,.031,.156)+f(.034,.031,.158)[::-1],f(.043,.026,.167)+f(.035,.026,.168)[::-1]],FT,'B')
    n=(K.fd*.42+Z).normalized(); u=(K.fd-n*K.fd.dot(n)).normalized(); c=K.fb+K.fd*.074+Z*.118; b.box('or_',c,(.029,.021,.006),FT,'B',ax=K.fs,ay=u,az=n,bev=.12); b.box('cuir',c+n*.0025,(.018,.0115,.006),FT,'B',ax=K.fs,ay=u,az=n,bev=.12); b.box('or_',c+n*.005,(.003,.016,.005),FT,'B',ax=K.fs,ay=u,az=n)
@canaux('tissu1','tissu2')
def peindre_boucles(c): b=c.M('cuir'); c.mix(b,T('tissu1',1.7),.35*st(.6,.95,c.nz)); c.glow[c.M('or_')]=.15
def spatiales(b):   # Juno : tige coupee a la cheville
    soulier(b,'coque','sole',k=1.0,L=1.10,top=.128,p=.030,talon=.006,bout=1.14,cou=1.04); jambe(b,'coque',[(.214,.037,.044,.003),(.216,.0490,.0580,.003),(.18,.0485,.0580,.003),(.13,.0480,.0580,.003),(.10,.0450,.0570,.002)]); b.box('cyan',K.fb+K.fd*.060+K.fs*.0480+Z*.078,(.004,.024,.006),FT,'B',ax=K.fs,ay=K.fd)
@canaux('tissu1','tissu2')
def peindre_spatiales(c):
    b=c.M('coque'); q=np.stack([c.ax,c.y,c.z],1)-np.array(tuple(K.fb)); al=q@np.array(tuple(K.fd)); c.mix(b,T('tissu2'),.97*st(.0135,.0115,np.abs(al-.092))*(c.z<.14)); c.mix(b,T('tissu2'),.97*st(.0100,.0080,np.abs(c.z-.194))); c.line(b,al-.165,.0018,T('tissu1',.5),.85); c.line(b&(c.z>.05),al+.045,.0016,T('tissu1',.5),.7); c.mix(b,T('tissu1',.75),.35*st(.45,.2,c.n1)); s=c.M('sole'); c.mix(s,T('tissu2'),.9*(np.abs(c.z-.026)<.0045)); c.glow[b]=.12

# ================= mains =================
def mains(b): tube_ouvert(b,'peau',[anneau_poignet()]+[ring(K.SH+A*t,a,c,10,U,S,2.0,.5) for t,a,c in((.520,.0340,.0280),(.540,.0330,.0270))],K.wA,'B'); b.hand('peau')
@canaux('peau')
def peindre_mains(c): c.nue('peau')

t1,t2=T('tissu1'),T('tissu2'); PEAU=(T('peau'),'skin')
def chapeau(nom,de,build,detail,mats,creux,**k): return dict(famille='chapeau',nom=nom,de=de,build=build,detail=detail,mats=mats,voisins=('visage-victoria',),regles=dict(tasse=creux),**k)
def haut(nom,de,build,detail,tissus,**mats): return dict(famille='haut',nom=nom,de=de,build=build,detail=detail,tissus=tissus,mats=dict(peau=PEAU,**mats),voisins=('visage-victoria','corps'))
VOISIN=('haut-blouson',); LAITON=('d39a3a','metal'); OR=('ecb844','metal')
CUIR1,CUIR2,C1,C2=(t1,'leather'),(t2,'leather'),(t1,'cloth'),(t2,'cloth'); ACIER,BLANC,SEMELLE=('b8c0cc','metal'),('f4f1ea','cloth'),('1c1a1a','plain')
def vetement(famille,nom,de,tissus,fait,mats,**k): return dict(famille=famille,nom=nom,de=de,tissus=tissus,mats=mats,**fait,**(dict(voisins=('visage-victoria','corps')) if famille=='haut' else {}),**k)
f_=lambda build,detail:dict(build=build,detail=detail)
JAMBES_A_PART=dict(jambes=True)   # le jeu ajoute la piece « jambes » choisie sous l'ourlet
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
 'haut-marine':vetement('haut','Habit bleu et cocarde','margot',('2a3f8a','b02a34'),f_(marine,peindre_marine),dict(veste=C1,revers=C2,gilet=C2,chemise=BLANC,or_=OR,rouge=('d02a2c','plain'),blanc=('f8f4ea','plain'),bleu=('2450a8','plain'),peau=PEAU)),
 'haut-mariniere':vetement('haut','Marinière','katya',('ece8dc','2a4478'),f_(mariniere,peindre_mariniere),dict(maille=C1,manche=C1,bord=C2,or_=OR,peau=PEAU)),
 'haut-aviateur':vetement('haut',"Blouson d'aviateur",'otto',('8a4a26','e4d2ac'),f_(aviateur,peindre_aviateur),dict(cuir=CUIR1,fourrure=(t2,'fur'),sangle=(T('tissu1',.42),'leather'),pull=('58604a','cloth'),soie=('f2ecdc','cloth'),or_=OR,peau=PEAU)),
 'haut-cuisinier':vetement('haut','Veste de cuisinier','gaston',('f4f0e6','c8302c'),f_(cuisinier,peindre_cuisinier),dict(veste=C1,revers=(T('tissu1',.94),'cloth'),foulard=C2,bouton=('26262c','plain'),bois=('b07a40','wood'),acier=ACIER,peau=PEAU)),
 'haut-majordome':vetement('haut','Gilet et nœud papillon','anselme',('d8578f','1a1920'),f_(majordome,peindre_majordome),dict(gilet=C1,satin=(T('tissu1',.62),'cloth'),noeud=C2,chemise=BLANC,or_=OR,rose=(T('tissu1',1.2),'cloth'),feuille=('4f8f4c','cloth'),peau=PEAU)),
 'haut-pourpoint':vetement('haut','Pourpoint et fraise','malo',('1f5f66','ead9ae'),f_(pourpoint,peindre_pourpoint),dict(drap=C1,creve=C1,fraise=BLANC,cuir=('3a2214','leather'),or_=OR,peau=PEAU)),
 'haut-spatial':vetement('haut','Combinaison spatiale','juno',('eef0f4','f08a28'),f_(spatial,peindre_spatial),dict(coque=(t1,'plain'),bande=(t2,'plain'),maille=('5a6274','cloth'),sombre=('22262f','plain'),cyan=('38e4ff','glow'),acier=ACIER,peau=PEAU)),
 'haut-psychedelique':vetement('haut','Tee-shirt psychédélique','sunny',('e0503a','2f8fc0'),f_(psychedelique,peindre_psychedelique),dict(tee=C1,manche=C1,bord=C1,cordon=('3a2216','leather'),or_=OR,peau=PEAU)),
 'haut-chemise':vetement('haut','Chemise et cravate','marlow',('eee8da','9c2a2e'),porter('haut-chemise','haut'),dict(chemise=C1,col=C1,cravate=C2,peau=PEAU)),
 'haut-sweat':vetement('haut','Sweat à capuche','lenny',('8a2436','e8e2d6'),porter('haut-sweat','haut',(.976,1.000)),dict(sweat=C1,cote=C2,doublure=C2,cordon=C2,peau=PEAU)),
 'haut-veste':vetement('haut','Veste croisée','vinnie',('2c3656','a3241f'),porter('haut-veste','haut',(.930,.998),dict(mouchoir=(.090,.027,0))),dict(veste=C1,revers=C1,cravate=C2,chemise=BLANC,mouchoir=C2,bouton=LAITON,peau=PEAU)),
 'haut-fleurs':vetement('haut','Chemise à fleurs','johnny',('f2b62e','e2483c'),porter('haut-fleurs','haut',(.930,.998),dict(bouton=(.052,.010,0))),dict(chemise=C1,tee=BLANC,bouton=BLANC,peau=PEAU)),
 'haut-perfecto':vetement('haut','Blouson de cuir','eddie',('2a2830','f0ece2'),porter('haut-blouson','haut'),dict(cuir=CUIR1,bord=(T('tissu1',.85),'cloth'),tee=C2,acier=ACIER,peau=PEAU)),
 'haut-gilet-western':vetement('haut','Gilet et chemise','cowboy',('4a5a58','ead9b4'),porter('haut-gilet','haut',(.966,.998)),dict(gilet=C1,revers=C1,chemise=C2,laiton=LAITON,peau=PEAU)),
 'bas-pantalon':dict(famille='bas',nom='Genouillères',de='rouille',tissus=('5a5344','4a3022'),build=pantalon_rouille,detail=peindre_rouille,mats=dict(pant=(t1,'cloth'),cuir=(t2,'leather'),genou=(T('tissu2',1.25),'leather'),rouille_=('a8542a','metal'))),
 'bas-jupe':dict(famille='bas',nom='Jupe droite',de='victoria',tissus=('284bb2','1c2f74'),regles=JAMBES_A_PART,build=jupe,detail=peindre_jupe,mats=dict(jupe=(t1,'cloth'),taille=(t2,'cloth'),short=(T('tissu1',.45),'cloth')),uvk=dict(short=.35)),
 'bas-jupe-culotte':dict(famille='bas',nom='Jupe-culotte rayée',de='margot',tissus=('c8283a','2450a8'),regles=JAMBES_A_PART,build=jupe_culotte,detail=peindre_jupe_culotte,mats=dict(jupe=(t1,'cloth'),ruban=(T('tissu2',.85),'cloth'))),
 'bas-jean':dict(famille='bas',nom='Jean évasé',de='sunny',tissus=('4a6a94','6a3f22'),build=jean,detail=peindre_jean,mats=dict(jean=(t1,'cloth'),cuir=(t2,'leather'),laiton=LAITON)),
 'bas-bermuda':dict(famille='bas',nom='Bermuda de treillis',de='katya',tissus=('6b7444','3a3822'),regles=JAMBES_A_PART,build=bermuda,detail=peindre_bermuda,mats=dict(toile=(t1,'cloth'),sangle=(t2,'cloth'),laiton=LAITON)),
 'bas-bouffant':vetement('bas','Culotte bouffante','malo',('c8922e','7a3018'),f_(bouffant,peindre_bouffant),dict(braies=C1,ruban=C2,cuir=('3a2214','leather'),or_=OR),regles=JAMBES_A_PART),
 'bas-jupe-carreaux':vetement('bas','Jupe à carreaux','lucienne',('5a6a4a','d8a030'),f_(jupe_carreaux,peindre_jupe_carreaux),dict(jupe=C1,short=(T('tissu1',.45),'cloth'),cuir=('5a3420','leather'),laiton=LAITON),uvk=dict(short=.35),regles=JAMBES_A_PART),
 'bas-zebre':vetement('bas','Pantalon zébré','roxy',('2a2440','ffe040'),f_(raye,peindre_raye),dict(pant=C1,cuir=('1c1a22','leather'),acier=ACIER)),
 'bas-dechire':vetement('bas','Jean déchiré','lenny',('3e5a8c','17141a'),f_(dechire,peindre_dechire),dict(jean=C1,ourlet=C1,cuir=CUIR2,laiton=LAITON,peau=PEAU)),
 'bas-spatial':vetement('bas','Bas de combinaison','juno',('eef0f4','f08a28'),f_(bas_spatial,peindre_bas_spatial),dict(coque=(t1,'plain'),bande=(t2,'plain'),maille=('5a6274','cloth'),cyan=('38e4ff','glow'),acier=ACIER)),
 'bas-cuisinier':vetement('bas','Pantalon de cuisinier','gaston',('f0ece0','3a3e4c'),f_(bas_cuisinier,peindre_bas_cuisinier),dict(pant=C1,taille=C2,lien=C1)),
 'bas-raye':vetement('bas','Pantalon rayé','anselme',('5a5a66','24242c'),porter('bas-raye','bas'),dict(pant=C1,satin=C2,laiton=LAITON)),
 'bas-pinces':vetement('bas','Pantalon à pinces','marlow',('54483f','2a1a12'),porter('bas-pinces','bas'),dict(pant=C1,cuir=CUIR2,laiton=LAITON)),
 'bas-treillis':vetement('bas','Treillis','katya',('6a6e48','3c3a28'),porter('bas-treillis','bas'),dict(pant=C1,poche=C1,sangle=C2,acier=ACIER)),
 'bas-short':vetement('bas','Short long','lenny',('26262e','e8e2d6'),porter('bas-short','bas',sans=('peau',)),dict(short=C1,taille=C1,cordon=C2,peau=PEAU),regles=JAMBES_A_PART),
 'chaussures-baskets':dict(famille='chaussures',nom='Baskets',de='victoria',tissus=('f3f3f0','2f55c4'),build=baskets,detail=peindre_baskets,mats=dict(basket=(t1,'leather'),sole=('dcdcd8','plain'),lacet=('f6eee6','plain'),chaussette=('f4f1ea','cloth')),uvk=dict(basket=1.3,sole=.6,chaussette=.7)),
 'chaussures-bottines':dict(famille='chaussures',nom='Bottines lacées',de='katya',tissus=('3a2418','d8c8a0'),build=bottes,detail=peindre_bottes,mats=dict(cuir=(t1,'leather'),sole=('1c1a1a','plain'),lacet=(t2,'plain')),uvk=dict(sole=.6)),
 'chaussures-derbies':dict(famille='chaussures',nom='Derbies, chaussettes',de='lucienne',tissus=('5a3018','e8dcc4'),build=derbies,detail=peindre_derbies,mats=dict(cuir=(t1,'leather'),sole=('1c100a','plain'),lacet=(T('tissu1',.5),'plain'),chaussette=(t2,'cloth')),uvk=dict(cuir=1.2,sole=.6)),
 'chaussures-talons':dict(famille='chaussures',nom='Souliers à talon',de='dahlia',tissus=('d8a63e','3a241a'),build=talons,detail=peindre_talons,mats=dict(cuir=(t1,'leather'),talon=(t2,'plain'),bride=(t1,'leather'),laiton=LAITON),uvk=dict(talon=.7)),
 'chaussures-boucles':vetement('chaussures','Souliers à boucle','malo',('2e1c14','a3241f'),f_(boucles,peindre_boucles),dict(cuir=CUIR1,talon=(t2,'plain'),or_=OR),uvk=dict(talon=.7)),
 'chaussures-spatiales':vetement('chaussures','Bottes spatiales','juno',('eef0f4','f08a28'),f_(spatiales,peindre_spatiales),dict(coque=(t1,'plain'),bande=(t2,'plain'),sole=('1a1c22','plain'),cyan=('38e4ff','glow')),uvk=dict(sole=.6)),
 'chaussures-toile':vetement('chaussures','Baskets montantes','eddie',('2450a0','c8402f'),porter('chaussures-toile','chaussures'),dict(toile=C1,sole=('ece8dc','plain'),lacet=('f6f2ea','plain'),chaussette=BLANC),uvk=dict(sole=.6,chaussette=.7)),
 'chaussures-ville':vetement('chaussures','Richelieus bicolores','donato',('1c1816','efe6d4'),porter('chaussures-ville','chaussures'),dict(cuir=CUIR1,sole=SEMELLE,lacet=(T('tissu1',.8),'plain'),chaussette=(T('tissu1',1.6),'cloth')),uvk=dict(sole=.6,chaussette=.7)),
 'chaussures-santiags':vetement('chaussures','Santiags','cowboy',('6a3a1e','e0b060'),porter('chaussures-santiags','chaussures'),dict(cuir=CUIR1,sole=SEMELLE),uvk=dict(sole=.6)),
 'chaussures-rangers':vetement('chaussures','Rangers','katya',('26221f','8a7a5c'),porter('chaussures-rangers','chaussures'),dict(cuir=CUIR1,bord=(T('tissu1',.7),'cloth'),sole=SEMELLE,lacet=(t2,'plain')),uvk=dict(sole=.6)),
}
def ranger(fiches,ordre=()):
    """ajoute ces fiches a pieces.json ; plusieurs Blender peuvent travailler en meme temps"""
    import fcntl; os.makedirs(SORTIE,exist_ok=True); f=os.path.join(SORTIE,'pieces.json')
    with open(os.path.join(tempfile.gettempdir(),'pieces-%s.verrou'%os.path.basename(SORTIE)),'w') as v:
        fcntl.flock(v,fcntl.LOCK_EX); D=json.load(open(f))['pieces'] if os.path.exists(f) else {}; D.update(fiches); D={n:D[n] for n in [n for n in ordre if n in D]+[n for n in D if n not in ordre]}
        json.dump(dict(texture=(1536,1024),tuiles=TUILES,pieces=D),open(f+'.neuf','w'),ensure_ascii=False,indent=1); os.replace(f+'.neuf',f)
def lancer(pieces):
    noms=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
    # sans nom : tout, sauf ce que refont parts_visage.py et parts_tete.py
    for n in noms or [p for p in pieces if p.split('-')[0] not in('visage','coiffure','chapeau')]: ranger({n:fabriquer(n)},list(pieces))
if __name__=='__main__':
    lancer(PIECES)
