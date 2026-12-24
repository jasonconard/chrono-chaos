"""Ajoute aux deux corps du createur l'allure des morts-vivants (morts.py) : Shamble, Lurch, Loom, Claw, Rise et Grope.
python3 allures.py        a relancer apres « mains », qui recopie corps.glb sans elles
Les fichiers de Bruno et de Victoria ne changent pas : leurs animations sont recalculees dans un dossier temporaire, puis greffees."""
import json,os,subprocess,tempfile
HERE=os.path.dirname(os.path.abspath(__file__)); B='/Applications/Blender.app/Contents/MacOS/Blender'; CLIPS=('Shamble','Lurch','Loom','Claw','Rise','Grope')
def lire(f): b=open(f,'rb').read(); n=int.from_bytes(b[12:16],'little'); return json.loads(b[20:20+n]),b[28+n:]
def greffer(corps,cid,source):
    f=os.path.join(HERE,'../../src/assets/parts',corps,'corps.glb'); j,raw=lire(f); g,big=lire(source); out=bytearray(raw); ici={n['name']:i for i,n in enumerate(j['nodes'])}; ici[cid+'_rig']=ici['corps']; new={}
    def prendre(i):
        if i not in new:
            a=dict(g['accessors'][i]); v=g['bufferViews'][a['bufferView']]
            while len(out)%4: out.append(0)
            j['bufferViews'].append(dict(buffer=0,byteOffset=len(out),byteLength=v['byteLength'])); out.extend(big[v['byteOffset']:v['byteOffset']+v['byteLength']]); a['bufferView']=len(j['bufferViews'])-1; j['accessors'].append(a); new[i]=len(j['accessors'])-1
        return new[i]
    assert not {a['name'] for a in j['animations']}&set(CLIPS),'deja greffees'
    for a in g['animations']:
        if a['name'] in CLIPS: j['animations'].append(dict(name=a['name'],channels=[dict(sampler=c['sampler'],target=dict(path=c['target']['path'],node=ici[g['nodes'][c['target']['node']]['name']])) for c in a['channels']],samplers=[dict(s,input=prendre(s['input']),output=prendre(s['output'])) for s in a['samplers']]))
    while len(out)%4: out.append(0)
    j['buffers']=[dict(byteLength=len(out))]; t=json.dumps(j,separators=(',',':')).encode(); t+=b' '*(-len(t)%4); le=lambda x:x.to_bytes(4,'little')
    open(f,'wb').write(b'glTF'+le(2)+le(28+len(t)+len(out))+le(len(t))+b'JSON'+t+le(len(out))+b'BIN\0'+bytes(out)); print('CORPS',corps,len(j['animations']),'clips',os.path.getsize(f)//1024,'Ko')
with tempfile.TemporaryDirectory() as d:
    for corps,cid in(('homme','bruno'),('femme','victoria')):
        s=os.path.join(d,cid+'.glb'); subprocess.run([B,'-b','--factory-startup','-P',os.path.join(HERE,'game.py'),'--',cid],env=dict(os.environ,MORT='les deux',SORTIE=s),check=True,stdout=subprocess.DEVNULL); greffer(corps,cid,s)
