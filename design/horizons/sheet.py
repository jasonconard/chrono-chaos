"""La petite planche d'un lointain : quelques matieres reprises de la grande planche d'une carte, d'autres composees ici.
L'alpha dit ce qui eclaire : 255 ne brille pas, 64 est une fenetre allumee (jamais 0 : une image y perd ses couleurs)."""
import importlib.util,os,subprocess,sys,tempfile
import bpy,numpy as np
sys.dont_write_bytecode=True
HERE=os.path.dirname(os.path.abspath(__file__)); DESIGN=os.path.dirname(HERE)
class Source:
    """la planche d'une carte officielle, lue seulement"""
    def __init__(s,name):
        known=set(sys.modules); sys.path.insert(0,f'{DESIGN}/{name}'); spec=importlib.util.spec_from_file_location('atlas_'+name,f'{DESIGN}/{name}/atlas.py'); s.atlas=importlib.util.module_from_spec(spec); spec.loader.exec_module(s.atlas); sys.path.pop(0)
        for k in set(sys.modules)-known: del sys.modules[k]   # (deux cartes ont chacune leur « rooms »)
        s.pixels=read(f'{DESIGN}/{name}/atlas.png')
    def cell(s,n): x,y=s.atlas.cell(n); return s.pixels[y:y+64,x:x+64].copy()
    def sign(s,n): x,y,w,h=s.atlas.SIGNS[n]; return s.pixels[y:y+h,x:x+w].copy()
def read(path):
    """hauteur x largeur x 4, de 0 a 255, la premiere ligne en haut"""
    im=bpy.data.images.load(path); w,h=im.size; a=np.empty(w*h*4,'f4'); im.pixels.foreach_get(a); bpy.data.images.remove(im); a=np.rint(a.reshape(h,w,4)[::-1]*255); a[...,3]=255; return a
def tone(a,rgb,k=1.0):
    """tire une matiere vers une couleur, sans toucher a ce qui brille"""
    out=a.copy(); out[...,:3]=np.clip(a[...,:3]*(1-k)+a[...,:3]*np.array(rgb)*k,0,255); return out
def lit(a,mask,k=1.0): a[...,3]=np.where(mask,255-191*k,a[...,3]); return a
def grain(h,w,seed,cell=1): r=np.random.default_rng(seed).random(((h+cell-1)//cell,(w+cell-1)//cell)); return np.kron(r,np.ones((cell,cell)))[:h,:w]
def rect(a,x0,y0,x1,y1,rgb,shine=0): a[y0:y1,x0:x1,:3]=rgb; a[y0:y1,x0:x1,3]=255-191*shine
class Nowhere(dict):
    def __missing__(s,n): return 0,0,64,64
class Sheet:
    """range les images par etageres, avec un pixel de garde repete autour des enseignes"""
    def __init__(s,wide): s.wide=wide; s.high=64; s.items={}; s.where=Nowhere()
    def add(s,n,a): s.items[n]=np.clip(np.rint(a),0,255)
    def pack(s):
        s.where={}; x=y=row=0
        for n,a in sorted(s.items.items(),key=lambda q:-q[1].shape[0]):
            h,w=a.shape[:2]
            if x+w>s.wide: x=0; y+=row; row=0
            s.where[n]=(x,y,w,h); x+=w; row=max(row,h)
        s.high=y+row; s.high+=-s.high%4; s.pixels=np.zeros((s.high,s.wide,4)); s.pixels[...]=(60,56,64,255)
        for n,(x,y,w,h) in s.where.items(): s.pixels[y:y+h,x:x+w]=s.items[n]
    def webp(s,quality):
        """cwebp garde les couleurs sous l'alpha (-exact)"""
        with tempfile.TemporaryDirectory() as t:
            im=bpy.data.images.new('planche',s.wide,s.high,alpha=True); im.alpha_mode='CHANNEL_PACKED'; im.pixels.foreach_set((s.pixels[::-1]/255).astype('f4').ravel()); im.filepath_raw=t+'/a.png'; im.file_format='PNG'; im.save(); bpy.data.images.remove(im)
            subprocess.run(['cwebp','-quiet','-exact','-m','6',*(['-lossless','-z','9'] if quality>=100 else ['-q',str(quality),'-alpha_q','100','-sharp_yuv']),t+'/a.png','-o',t+'/a.webp'],check=True,env={**os.environ,'PATH':os.environ.get('PATH','')+':/opt/homebrew/bin:/usr/local/bin'}); return open(t+'/a.webp','rb').read()
