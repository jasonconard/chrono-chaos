"""Ou sont l'oeil, la bouche et la peau de chaque visage de la troupe, pour le faire vivre dans les menus (src/app/render/look/troupe-face.ts).
Rien n'est repeint : on relit la fiche du personnage, et on retrouve ses pieces dans le .glb du jeu par leurs positions.
Blender -b --factory-startup -P visages.py            tous ; ecrit src/assets/cast/visages.json
Blender -b --factory-startup -P visages.py -- <id>... seulement ceux-la, les autres gardent leur ligne"""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import ast,struct,importlib
from tslib import *
import visage as V_, gestes as GE
sys.path.insert(0,os.path.join(OUT,'chars'))
JEU=os.path.join(OUT,'..','..','src','assets','cast'); FICHIER=os.path.join(JEU,'visages.json')
# les humains ; ni robots, ni animaux, ni aliens. Personne n'a pas de visage, Dame Rancune porte un masque : pas de fiche
HUMAINS=['cowboy','victoria','bruno','monica','sigrun','grok','alba','rascasse','ada','ophelia','rosa','nyx','dahlia','marlow','donato','kevin','roxy','katya','nefret','itzel','margot','melisande','lucienne','juno','rouille','hana','grabuge',
 'dorian','tibere','goro','gontran','malo','anselme','noel','barnabe','otto','vinnie','eddie','sunny','johnny','lenny','gaston','comete','suaire','compost','canape','rogaton','demesure','girolle','frisson','jun','reiko','wasabi','etirette','filandre','kenji','mika','ronfle']
def appel(cid,nom):
    """les reglages ecrits dans l'appel c.face(...) ou portrait(c,...) de son script"""
    for n in ast.walk(ast.parse(open(os.path.join(OUT,'chars',cid+'.py')).read())):
        if isinstance(n,ast.Call) and (getattr(n.func,'attr',None)==nom or getattr(n.func,'id',None)==nom):
            r={}
            for k in n.keywords:
                try: r[k.arg]=ast.literal_eval(k.value)
                except ValueError: pass
            return r
def fiche(cid,mod):
    """oeil, bouche, et la mise a l'echelle de la tete (tetes.py)"""
    F=getattr(mod,'F',None)
    if hasattr(F,'grandir'):
        g=appel(cid,'gueule'); b=dict(mw=F.mw,mc=F.mc,ms=F.ms,lu=F.lu,ll=F.ll,dents=0,mz=F.mz)
        if g: b.update(mw=g['w'],mc=1.6,ms=0,slant=g['travers'],dents=.0001)   # deux rangees de dents peintes : elles s'ecartent, on n'en ajoute pas
        return dict(ox=F.ox,oz=F.oz,ow=F.ow,oh=F.oh,cap=F.cap,ob=F.ob,tilt=F.tilt),b,F.big,F.low
    if cid=='cowboy': return dict(ox=.034,oz=1.760,ow=.0185,oh=.0063,cap=.0063,ob=.0070,tilt=.0019),dict(mw=.032,mc=0,ms=0,lu=.0022,ll=.0150,dents=0,mz=1.664),1,0
    if cid=='monica': return dict(ox=.0372,oz=1.7440,ow=.0246,oh=.0130,cap=.0101,ob=.0148,tilt=.0026),dict(mw=.0223,mc=6.5,ms=.0046,lu=.0066,ll=.0086,dents=0,mz=1.6805),mod.BIG,mod.LOW
    if cid=='hana': return dict(ox=.0365,oz=1.7455,ow=.0199,oh=.0164,cap=.0164,ob=.0152,tilt=.0014),dict(mw=.0205,mc=13,ms=0,lu=.0052,ll=.0072,dents=0,mz=1.6805+.0205**2*.42*13),mod.BIG,mod.LOW
    p=appel(cid,'portrait')
    if p is not None:
        f=V_.fiche(cid); h=f['eh']*(.76-p.get('half',0)); return dict(ox=f['ex'],oz=f['ez'],ow=f['ew'],oh=h,cap=h,ob=f['eh']*.80,tilt=f['tilt']*f['ew']),dict(mw=f['mw'],mc=f['sm'],ms=0,lu=f['lu'],ll=f['ll'],dents=0,mz=f['mz']),1,0
    p=appel(cid,'face')
    if p is None: return None
    ew,eh=p.get('ew',.0185),p.get('eh',.0088); h=eh*(.72-p.get('half',0)); fem=p.get('fem',False)
    b=dict(mw=.026,mc=0,ms=0,lu=.0085,ll=.0085,dents=0,mz=1.677) if fem else dict(mw=.032,mc=0,ms=0,lu=.0022,ll=.0150,dents=0,mz=1.664)
    if not p.get('mouth',True): b['muette']=1
    return dict(ox=.034,oz=1.760,ow=ew,oh=h,cap=h,ob=eh*.80,tilt=.10*ew),b,1,0
# lunettes, micros, visieres, jugulaires : ils tiennent au casque, pas a la peau
RAIDES={'dark','joint','steel','cyan','cap','black'}
# robots, animaux, aliens : des volumes qui bougent (gestes.py). Ceux-ci ont des yeux en globe sous une paupiere (menagerie.oeil)
GLOBES=['barbotin','broutille','cabriole','cagouille','coprin','firmin','glouglou','hortense','pepin','piquant','ponpon','ramier','soupape','thermidor','vrac']
SANS_PAUPIERES=['brutus','planton','toner','xzirr']
def globes(cid):
    """la demi-coque de chaque paupiere se referme tout autour de son globe : l'ecart de chaque sommet ; puis les gestes de sa tete, en dixiemes de millimetre"""
    mod=importlib.import_module(cid); b=Body(mod.K); W=[]; vrai=b.loft
    def loft(pid,rings,*a,**k):
        i=len(b.v); vrai(pid,rings,*a,**k); R=[[V(p) for p in r] for r in rings]; n=len(R[0])
        if pid!='paup' or n not in(9,10): return
        t=lambda j:math.pi*j/(n-1); m=n//2; r=R[0]; h=m-1 if n%2 else m-2; U_=(r[h]-r[n-1-h])/(2*math.cos(t(h)))   # un anneau = c + u cos t + w sin t, sauf la ou le bord le coupe
        W_=(r[m]-U_*math.cos(t(m))-r[h]+U_*math.cos(t(h)))/(math.sin(t(m))-math.sin(t(h))); F=[]
        if W_.z<0: return   # celle du bas reste en place
        o=R[0][m]-U_*math.cos(t(m))-W_*math.sin(t(m)); q_=U_.cross(W_).normalized()   # les centres sont tous sur l'axe du regard, meme quand le bord coupe un petit anneau
        for r in R:
            k=(r[0]-r[-1]).dot(U_)/(2*U_.length_squared); u=U_*k; w=W_*k; c=o+q_*(r[m]-o).dot(q_); F+=[c+u*math.cos(p)+w*math.sin(p) for p in((t(j)-math.pi/2)*2+math.pi/2 for j in range(n))]
        g=[p for r in R for p in r]; assert max((V(b.v[i+j])-p).length for j,p in enumerate(g))<1e-5
        W.extend((i+j,F[j]-p) for j,p in enumerate(g))
    b.loft=loft; mod.build(b); b.loft=vrai
    for i in getattr(mod,'BARBE',()): x,y,z=b.v[i]; b.v[i]=(x,y+mod.LOIN,z)   # peinte a l'ecart (glouglou) : revenue a sa place
    seul=cid=='pepin'; t=GE.Tete(b,morceaux(b),-1 if seul else .9)   # (sa tete, c'est tout son corps)
    t.axe=getattr(mod,'QG',(0,-1,0))
    for i,d in W:
        if seul: [t.G.setdefault(air,{}).__setitem__(i,np.array(tuple(d))/2) for air in('lidL','lidR')]   # un seul oeil : chaque paupiere en fait la moitie
        else: t.G.setdefault('lidR' if b.v[i][0]>0 else 'lidL',{})[i]=np.array(tuple(d))
    if cid not in SANS_PAUPIERES: t.ecarquille(); t.regard(t.prend('verre' if cid=='soupape' else 'oeil'),dict(vrac=14,soupape=10,pepin=20).get(cid,12),.18 if cid=='soupape' else .30)
    getattr(GE,cid)(t); k_=mod.K.scale; G=glb(cid); from mathutils.kdtree import KDTree
    a=KDTree(len(b.v)); [a.insert(V(p)*k_,i) for i,p in enumerate(b.v)]; a.balance(); pres=[[q[1] for q in a.find_n(g,4) if q[2]<2e-4] for g in G]; o={}
    def places(M): return {i:c[0] for i,q in enumerate(pres) if (c:=[k for k in q if k in M])}
    for air,g in t.G.items():
        g={i:d for i,d in g.items() if np.abs(d).max()>5e-5}; D=places(g)
        seuls=len({tuple(np.round(t.P[i],4)) for i in g})   # (deux pieces peuvent partager un bord)
        if len({tuple(np.round(t.P[i],4)) for i in D.values()})<.9*seuls: print('GESTE PERDU',cid,air,seuls,len(D)); return None
        o[air]=dict(sommets=suites(D),ecarts=[round(x*k_*1e4) for i in sorted(D) for x in(g[D[i]][0],g[D[i]][2],-g[D[i]][1])])
    r=dict(gestes=o)
    if W: r['paupieres']=suites(places({i for i,_ in W}))   # les coques elles-memes, sans les cils
    if cid in GE.BOUCHES: m,tete,q=GE.bouche(cid,t); r.update(bouche=m,tete=[*tete,k_],peau=suites(places(set(q))))
    print('GESTES',cid,{k:len(g['ecarts'])//3 for k,g in o.items()},'peau',sum(r.get('peau',[])[1::2])); return r
def morceaux(b):
    """les pieces d'un seul tenant : (matiere, sommets)"""
    q=list(range(len(b.v)))
    def r(i):
        while q[i]!=i: q[i]=q[q[i]]; i=q[i]
        return i
    for f in b.f:
        for i in f[1:]: q[r(i)]=r(f[0])
    m={}
    for f,p in zip(b.f,b.p): m.setdefault(r(f[0]),[b.pids[p],set()])[1].update(f)
    return [(p,sorted(s)) for p,s in m.values()]
def glb(cid):
    d=open(os.path.join(JEU,cid+'.glb'),'rb').read(); n=struct.unpack('<I',d[12:16])[0]; j=json.loads(d[20:20+n]); a=j['accessors'][j['meshes'][0]['primitives'][0]['attributes']['POSITION']]; w=j['bufferViews'][a['bufferView']]
    p=np.frombuffer(d,'<f4',a['count']*3,28+n+w.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,3); return np.stack([p[:,0],-p[:,2],p[:,1]],1)
def suites(ids):
    """[debut, nombre, ...]"""
    o=[]
    for i in sorted(ids):
        if o and o[-2]+o[-1]==i: o[-1]+=1
        else: o+=[i,1]
    return o
def cowboy():
    """il a son propre script : on n'en joue que la geometrie, avant tout objet Blender"""
    t=open(os.path.join(OUT,'..','characters','cowboy','build_cowboy.py')).read(); n=dict(__file__=os.path.join(OUT,'..','characters','cowboy','build_cowboy.py'),__name__='cowboy'); exec(t[:t.index('# ------------------------------------------------------------ revolver')],n); b=n['B']; b.pids=n['PIDS']
    b.p=[q if isinstance(q,int) else b.pids.index(q) for q in b.p]; return b
def sourcils(cid,o):
    """ou commencent les sourcils : la paupiere ne les emporte pas"""
    f=1.7725 if cid=='hana' else 1.776 if cid=='cowboy' or appel(cid,'face') is not None else 1.779 if appel(cid,'portrait') and not hasattr(importlib.import_module(cid),'F') else 1.7655
    return max(f,o['oz']+min(o['oh'],o['cap'])+.0065)
def lire(cid):
    mod=None if cid=='cowboy' else importlib.import_module(cid); R=fiche(cid,mod)
    if not R: print('SANS FICHE',cid); return None
    oeil,bouche,big,low=R; k_=1 if mod is None else mod.K.scale; b=cowboy() if mod is None else Body(mod.K); mod and mod.build(b); P=np.array([tuple(v) for v in b.v]); L=np.stack([P[:,0]/big,P[:,1],1.66+(P[:,2]+low-1.66)/big],1); tete=np.array([w.get('head',0)>.99 for w in b.w]); ox,oz,mz=oeil['ox'],oeil['oz'],bouche['mz']
    roles=dict(peau=[],poses=[],cils=[]); vu=[]; choix=None
    M=[(p,np.array(s)) for p,s in morceaux(b) if tete[s].all()]
    for k,(p,s) in enumerate(M):   # la peau du visage : la plus grande qui passe par les deux yeux et la bouche
        q=L[s]; f=q[:,1]<-.05
        if p in('skin','face') and q[:,0].min()<-.05 and q[:,0].max()>.05 and q[:,2].min()<mz-.02 and q[:,2].max()>oz+.03 and f.any() and (choix is None or len(s)>len(M[choix][1])): choix=k
    if choix is None: print('SANS PEAU',cid,[(p,len(s)) for p,s in M]); return None
    for k,(p,s) in enumerate(M):
        q=L[s]; lo,hi=q.min(0),q.max(0); av=hi[1]<-.045
        if k==choix: r='peau'
        elif p=='cil': r='cils'
        elif p in RAIDES: continue
        elif av and p!='gold' and lo[2]>oz+.006 and hi[2]<oz+.062 and max(-lo[0],hi[0])<.085: r='poses'          # sourcils
        elif p not in('skin','face') and lo[1]<-.085 and hi[2]<mz+.048 and abs(lo[0]+hi[0])<.16 and lo[2]<mz+.030: r='poses'   # moustache, barbe
        elif p=='skin' and lo[1]<-.07 and hi[2]<mz+.012: r='poses'                                 # double menton
        else: continue
        roles[r]+=list(s); vu.append((r,p,len(s)))
    G=glb(cid); from mathutils.kdtree import KDTree
    t=KDTree(len(P)); [t.insert(V(p)*k_,i) for i,p in enumerate(b.v)]; t.balance(); qui={i:r for r,s in roles.items() for i in s}; D={r:[] for r in roles}; loin=0
    for i,g in enumerate(G):
        c=[q for q in t.find_n(g,4) if q[2]<2e-4]; r=[qui[q[1]] for q in c if q[1] in qui]
        if r: D[r[0]].append(i)
    if len(D['peau'])<.9*len(roles['peau']): print('PEAU PERDUE',cid,len(roles['peau']),len(D['peau'])); return None
    print('VISAGE',cid,{r:len(s) for r,s in D.items()},vu)
    a=lambda q:{k:round(v,5) for k,v in q.items()}
    return dict(oeil=a(oeil),bouche=a(bouche),tete=[big,low,k_],sourcils=round(sourcils(cid,oeil),4),**{r:suites(s) for r,s in D.items()})
if __name__=='__main__':
    ids=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else HUMAINS+GLOBES+SANS_PAUPIERES; J=json.load(open(FICHIER)) if os.path.exists(FICHIER) else {}
    for cid in ids:
        q=globes(cid) if cid in GLOBES+SANS_PAUPIERES else lire(cid)
        if q: J[cid]=q
    open(FICHIER,'w').write('{\n'+',\n'.join(json.dumps(k)+':'+json.dumps(J[k],separators=(',',':')) for k in sorted(J))+'\n}\n'); print('FICHIER',len(J),os.path.getsize(FICHIER)//1024,'Ko')
