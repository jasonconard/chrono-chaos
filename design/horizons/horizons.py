"""Les lointains des cartes de l'editeur : pour chaque epoque, les objets de son horizon, un par un, et leur petite planche.
Le jeu les dispose lui-meme autour d'une carte de 20 a 80 m (src/app/render/horizon-layout.ts) : rien n'est cale ici.
  Blender -b --factory-startup -P design/horizons/horizons.py [-- castle planet]
ecrit src/assets/horizons/<epoque>.glb. Les matieres viennent des planches des cartes officielles, qui ne sont que lues."""
import json,math,os,random,struct,sys
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE)
import numpy as np
from mathutils import Vector as V
from sheet import Sheet,Source,grain,lit,read,rect,tone
from shapes import Shape,mix
from pubs import PUBS
OUT=os.path.join(HERE,'..','..','src','assets','horizons'); pi=math.pi
YELLOW=(255,214,128)
# ================ des matieres composees : une travee de facade, et sa fenetre
def bay(wall,frame,glass,on,w=22,h=34,x=None,y=12,panes=True):
    a=wall.copy(); x=(64-w)//2 if x is None else x; rect(a,x-3,y-3,x+w+3,y+h+2,frame); rect(a,x-4,y+h+2,x+w+4,y+h+5,[c*.8 for c in frame]); rect(a,x,y,x+w,y+h,YELLOW if on else glass,on)
    if on: rect(a,x,y,x+w,y+h//4,(240,176,92),.85); rect(a,x+w-5,y,x+w,y+h,(214,142,84),.7)
    else: rect(a,x+2,y+2,x+6,y+h-8,[min(255,c*1.5) for c in glass])
    if panes: rect(a,x+w//2-1,y,x+w//2+1,y+h,frame); rect(a,x,y+h//2-1,x+w,y+h//2+1,frame)
    return a
# ================ les montagnes du chateau
def castle(sheet,R):
    s=Source('castle'); C=s.cell; snow=tone(C('snow'),(.98,1.0,1.04)); rock=tone(C('rock'),(1.0,1.02,1.1)); wood=C('dark'); wall=C('plaster')
    sheet.add('rock',rock); sheet.add('snow',snow); n=grain(64,64,3,4); up=np.linspace(1.0,0,64)[:,None]; m=(n*.55+up*.7)>.62; half=rock.copy(); half[m]=snow[m]; sheet.add('ridge',half)
    leaf=C('foliage'); sheet.add('fir',tone(leaf,(.9,1.0,1.05))); m=(grain(64,64,5,4)*.6+np.linspace(.75,.05,64)[:,None])>.60; top=leaf.copy(); top[m]=snow[m]; sheet.add('firsnow',top)
    def timber(a): [rect(a,x,0,x+4,64,wood[8,8,:3]) for x in(0,60)]; rect(a,0,0,64,4,wood[8,8,:3]); rect(a,0,58,64,64,(118,112,120)); return a
    sheet.add('wall',timber(wall.copy())); [sheet.add(k,timber(bay(wall,wood[8,8,:3],(58,70,98),on,20,24,y=18))) for k,on in(('window',0),('lamp',1))]
    sheet.add('thatch',C('thatch')); sheet.add('slate',C('slate')); sheet.add('stone',C('limestone')); roof=C('slate'); m=(grain(64,64,9,4)+np.linspace(.1,.55,64)[:,None])>.45; roof[m]=snow[m]; sheet.add('snowroof',roof); sheet.add('sail',C('canvas'))
    G={}; new=lambda n:G.setdefault(n,Shape(sheet))
    for i in range(5):   # des sapins, sous la neige
        g=new(f'sapin{i}'); h=5.5+i*1.15+R(); w=1.55+i*.18; a=R()*pi; k=.86+.2*R(); g.tint=(k,k,k)
        if i<3: g.cone((0,-.4,0),[(w,.6),(w*.5,h*.62)],['fir'],5,a); g.cone((0,-.4,0),[(w*.74,h*.45),(0,h)],['firsnow'],5,a+.5)
        else: g.cone((0,-.4,0),[(w,.7),(w*.52,h*.46)],['fir'],5,a); g.cone((0,-.4,0),[(w*.8,h*.34),(w*.4,h*.72)],['fir'],5,a+.5); g.cone((0,-.4,0),[(w*.56,h*.62),(0,h)],['firsnow'],5,a+.2)
    for i in range(4):   # des maisons a colombages, une fenetre allumee sur deux
        g=new(f'maison{i}'); x,z,h=2.4+.5*(i%3),1.9+.2*(i%2),3.1+.5*(i%2); k=lambda a,b:('lamp','window','wall')[int(R()*2.6)]
        g.box((-x,-.6,-z),(x,h,z),'wall','BT',3.0,k); g.roof(-x,x,-z,z,h,2.3+.3*i,'snowroof' if i%2 else 'thatch','wall',.4); g.box((x*.4,h,-.35),(x*.4+.7,h+3.0,.35),'stone','B')
    g=new('eglise'); g.box((-5,-.6,-2.4),(3,4.4,2.4),'stone','BT',4); g.roof(-5,3,-2.4,2.4,4.4,3.2,'snowroof','stone',.3); g.box((3,-.6,-1.8),(6.6,9.6,1.8),'stone','BT',4.8); g.cone((4.8,9.6,0),[(3.0,0),(0,6.4)],['slate'],4,pi/4)
    for x in(-3.4,-1,1.4): [g.quad(*q,'lamp') for q in(((x-.5,1.2,2.45),(x+.5,1.2,2.45),(x+.5,3.2,2.45),(x-.5,3.2,2.45)),((x+.5,1.2,-2.45),(x-.5,1.2,-2.45),(x-.5,3.2,-2.45),(x+.5,3.2,-2.45)))]
    g=new('moulin'); g.cone((0,-.6,0),[(3.2,0),(2.3,9.5)],['wall'],8); g.cone((0,8.7,0),[(2.8,0),(0,3.2)],['thatch'],8); g.quad((-.5,3,2.86),(.5,3,2.86),(.5,4.4,2.72),(-.5,4.4,2.72),'lamp'); g.limb((0,8.2,1.5),(0,8.2,3.1),.2,.2,'thatch')
    for i in range(4):
        a=i*pi/2+.35; u=V((math.cos(a),math.sin(a),0)); w=V((-math.sin(a),math.cos(a),0)); o=V((0,8.2,3.1)); q=[o+u*1.2,o+u*6.8,o+u*6.8+w*1.4,o+u*1.2+w*1.4]; g.face(q,[(0,1),(0,0),(1,0),(1,1)],'sail'); g.face(q[::-1],[(1,1),(1,0),(0,0),(0,1)],'sail'); g.limb(o,o+u*6.9,.12,.06,'thatch')
    for i in range(6):   # des sommets enneiges, chacun ses aretes
        g=new(f'mont{i}'); h=(19,25,31,37,44,28)[i]; w=(15,17,20,21,24,22)[i]; n=8; lean=V(((R()-.5)*w*.3,0,(R()-.5)*w*.3)); rows=[]
        for up,r in((-.05,1.0),(.34,.66),(.66,.32)): rows.append([V((math.cos(t)*w*r*q,h*up*(1+(R()-.5)*.24),-math.sin(t)*w*r*q))+lean*up for k in range(n) for t,q in[(2*pi*(k+(R()-.5)*.4)/n,.84+.34*R())]])
        k=.9+.14*R(); g.tint=(k,k,k*1.02); g.rings(rows,['rock','ridge','snow'],lean+V((0,h,0)))
    for i in range(3): g=new(f'bloc{i}'); w=1.1+.5*i; g.rings([[V((math.cos(2*pi*k/6)*w*r*(.8+.4*R()),y*w,-math.sin(2*pi*k/6)*w*r*(.8+.4*R()))) for k in range(6)] for y,r in((-.3,1.0),(.45,.9))],['rock','snow'],V((0,w*.8,0)))
    return G
# ================ les canyons de la planete
def planet(sheet,R):
    s=Source('planet'); rock=read(f'{HERE}/../planet/rock.png') if os.path.exists(f'{HERE}/../planet/rock.png') else None
    sheet.add('rock',rock); sheet.add('sand',read(f'{HERE}/../planet/sand.png')[:64,:64]); G={}; new=lambda n:G.setdefault(n,Shape(sheet))
    def table(g,rx,rz,h,n,rows,c=(0,0,0),off=0):
        """les strates de la planche restent a plat : v ne depend que de la hauteur"""
        q=[.80+.4*R() for _ in range(n)]; q=[(q[k]+q[k-1])/2 for k in range(n)]; a0=R()*6; P=[[V((c[0]+rx*r*q[k]*math.cos(t)*(1+.06*(R()-.5)),c[1]+h*y*(1+(.06*(R()-.5) if y>.9 else 0)),c[2]-rz*r*q[k]*math.sin(t))) for k in range(n) for t in[a0+2*pi*k/n]] for y,r in rows]
        tall=max(26,h*1.05); v=lambda p:min(1,max(0,1-(p.y-c[1]+off)/tall)); W=lambda i:max(.12,min(.95,2*pi*max(rx,rz)/n/11))
        for i in range(len(P)-1):
            for k in range(n):
                a,b,d,e=P[i][k],P[i][(k+1)%n],P[i+1][(k+1)%n],P[i+1][k]; w=W(i); u=(k*.37+i*.13)%(1-w); steep=abs(rows[i+1][1]-rows[i][1])<.2; t=g.tint; f=1 if steep else 1.12; g.tint=tuple(x*f for x in t); g.face([a,b,e],[(u,v(a)),(u+w,v(b)),(u,v(e))],'rock'); g.face([b,d,e],[(u+w,v(b)),(u+w,v(d)),(u,v(e))],'rock'); g.tint=t
        t=g.tint; g.tint=tuple(x*1.15 for x in t); top=V((c[0],c[1]+h*1.012,c[2])); [g.face([P[-1][k],P[-1][(k+1)%n],top],[(0,1),(1,1),(.5,0)],'sand') for k in range(n)]; g.tint=t
    CLIFF=[(-.06,1.62),(.17,1.22),(.36,1.03),(.60,.96),(.63,.86),(1,.77)]
    for i,(w,d,h) in enumerate(((6,4,9),(8,5,13),(7,6,17),(11,7,20),(10,8,26),(15,9,24),(13,9,33),(18,11,38))): g=new(f'table{i}'); k=.88+.2*R(); g.tint=(k,k*(.95+.06*R()),k*(.92+.1*R())); table(g,w,d,h,10 if i>2 else 8,CLIFF)
    for i,(w,h) in enumerate(((1.5,9),(2.1,14),(2.7,20),(2.4,26))):   # des aiguilles, plus larges en haut
        g=new(f'aiguille{i}'); k=.9+.16*R(); g.tint=(k,k*.97,k*.95); table(g,w,w*.85,h,6,[(-.05,1.7),(.2,1.0),(.62,.72),(.70,1.05),(1,.72)])
    g=new('arche'); g.tint=(1.02,1.0,.98)   # une arche : deux piles, et la table qui les relie
    table(g,3.4,3.0,15,7,[(-.05,1.5),(.3,1.0),(1,.92)],(-8,0,0)); table(g,2.8,2.8,15,7,[(-.05,1.6),(.3,1.0),(1,1.0)],(8,0,0)); table(g,12.5,3.5,5.5,10,[(0,.84),(.3,.98),(1,.88)],(0,13.2,0),13)
    for i in range(3): g=new(f'bloc{i}'); k=.95+.15*R(); g.tint=(k,k,k); w=1.0+.7*i; table(g,w,w*.8,w*1.05,6,[(-.3,1.1),(.55,1.0),(1,.6)],off=6+5*i)
    return G
# ================ les rues de Bourbon Alley
def alley(sheet,R):
    s=Source('alley'); C=s.cell; stone=C('limestone')[20,20,:3]; M=('brick','brick2','brick3')
    for m in M: w=C(m); [sheet.add(f'{m}{k}',bay(w,stone,(34,44,66),on)) for k,on in(('_nuit',0),('_lampe',1))]; sheet.add(m,w)
    def shop(tint,on):   # un rez-de-chaussee : une vitrine et son store
        a=C('dark'); rect(a,3,22,42,56,(255,206,120) if on else (52,64,86),on); rect(a,21,22,23,56,(60,44,40)); rect(a,46,20,60,63,(78,54,44)); rect(a,49,24,57,42,(240,180,96) if on else (52,64,86),on*.8); [rect(a,x,8,x+6,20,tint if x//6%2 else (228,220,204)) for x in range(2,60,6)]; rect(a,0,0,64,6,stone); rect(a,3,56,42,62,(92,68,56)); return a
    for i,(t,on) in enumerate((((168,52,48),1),((58,108,84),0),((60,84,140),1))): sheet.add(f'shop{i}',shop(t,on))
    sheet.add('stone',C('limestone')); sheet.add('tar',C('tar')); sheet.add('pave',C('pave')); sheet.add('barrel',C('barrel')); sheet.add('iron',C('iron')); sheet.add('rust',C('rust')); bulb=C('bulb'); lit(bulb,np.ones((64,64),bool)); sheet.add('bulb',bulb); red=C('neonr'); lit(red,np.ones((64,64),bool)); sheet.add('red',red)
    for m in('tower1','tower2'): a=C(m); lit(a,a[...,:3].sum(-1)>330,.9); sheet.add(m,a)
    for n in('hotelv','laundry','bank'): a=s.sign(n); k=2 if a.shape[1]>200 else 1; a=a[::k,::k]; lit(a,a[...,:3].sum(-1)>420,.55); sheet.add(n,a)
    sheet.add('auto',tone(C('red'),(1,1,1))); sheet.add('glass',C('glass')); G={}; new=lambda n:G.setdefault(n,Shape(sheet)); F=3.7
    def house(g,x0,x1,z0,z1,floors,m,no='BTN',shops=False):
        """la facade regarde +z ; une travee fait 3,7 m"""
        pick=lambda i,j:(f'shop{int(R()*3)}' if shops and j==0 else m+('_lampe' if R()<.34 else '_nuit')); h=floors*F; g.box((x0,-.4,z0),(x1,0,z1),'stone','BT',F*4); g.box((x0,0,z0),(x1,h,z1),m,no,F,pick)
        g.box((x0-.25,h,z0-.25),(x1+.25,h+.7,z1+.25),'stone','B',F*3); g.tint=(.8,.8,.86); g.quad((x0,h+.72,z1),(x1,h+.72,z1),(x1,h+.72,z0),(x0,h+.72,z0),'tar'); g.tint=(1,1,1); return h+.7
    for i,(w,d,n) in enumerate(((11,9,2),(11,11,3),(15,11,4),(11,9,5),(18,11,3),(15,13,5),(22,11,4),(11,11,6))):
        g=new(f'immeuble{i}'); k=.92+.14*R(); g.tint=(k,k,k); h=house(g,-w/2,w/2,-d/2,d/2,n,M[i%3],shops=True); g.box((-w/2-2,-.5,d/2),(w/2+2,.16,d/2+2.4),'pave','BNEW',4)
        if i%3==0: x,z=(-w/2+3,0); g.tint=(1,1,1); g.cone((x,h+1.7,z),[(1.5,0),(1.5,2.6),(0,3.9)],['barrel','barrel'],7); [g.limb((x+a,h,z+b),(x+a,h+1.8,z+b),.12,.12,'iron') for a,b in((-.9,-.6),(.9,-.6),(0,1))]
        if i%3==1: g.box((w/2-4,h,-d/2+1),(w/2-1,h+2.4,-d/2+4),M[i%3],'B',9); g.box((-w/2+2,h,-1),(-w/2+3.6,h+1.1,.8),'iron','B')
        if i==3: g.tint=(1,1,1); [g.quad(*q,'hotelv') for q in(((-w/2-1.5,5,d/2+.3),(-w/2-.1,5,d/2+.3),(-w/2-.1,13,d/2+.3),(-w/2-1.5,13,d/2+.3)),)]
        if i==4: g.tint=(1,1,1); g.quad((-5,8.2,d/2+.12),(5,8.2,d/2+.12),(5,10.4,d/2+.12),(-5,10.4,d/2+.12),'laundry')
        if i==6: g.tint=(1,1,1); g.quad((-8,3.9,d/2+.12),(8,3.9,d/2+.12),(8,5.9,d/2+.12),(-8,5.9,d/2+.12),'bank')
    for i,(w,h) in enumerate(((9,26),(11,36),(12,46),(10,54),(14,64),(12,78))):   # des gratte-ciel a degres
        g=new(f'tour{i}'); m='tower1' if i%2 else 'tower2'; k=.9+.2*R(); y=-1
        for a,(f,t) in enumerate(((1,.55),(.74,.8),(.5,.95),(.22,1))): x=w*f/2*(1.1 if a==0 else 1); g.tint=(k,k,k); g.box((-x,y,-x),(x,h*t,x),m,'BT',11); g.tint=(.7,.7,.8); g.quad((-x,h*t,x),(x,h*t,x),(x,h*t,-x),(-x,h*t,-x),'tar'); y=h*t
        if h>40: g.tint=(1,1,1); g.limb((0,h,0),(0,h*1.16,0),.3,.12,'iron'); g.box((-.45,h*1.16,-.45),(.45,h*1.16+.9,.45),'red','B')
    g=new('lampadaire'); g.limb((0,-.2,0),(0,5.2,0),.13,.07,'iron',4); g.box((-.05,5.05,0),(.05,5.15,1.3),'iron','BN'); g.box((-.2,4.8,1.0),(.2,5.05,1.5),'bulb','T')
    for i,t in enumerate(((.86,.9,1.0),(1.0,.62,.5),(.55,.62,.8))):
        g=new(f'auto{i}'); g.tint=t; g.box((-2.1,.35,-.85),(2.1,.95,.85),'auto' if i==1 else 'iron','B'); g.tint=(1,1,1); g.box((-1.2,.95,-.75),(.9,1.5,.75),'glass','B'); g.tint=(.4,.4,.45); [g.box((x-.33,-.05,-.9),(x+.33,.55,.9),'tar','BT') for x in(-1.35,1.35)]; g.tint=(1,1,1); [g.box((-2.16,.55,z-.18),(-2.08,.8,z+.18),'bulb','BTESN') for z in(-.55,.55)]
    g=new('ligne'); g.quad((-1.1,.05,.09),(1.1,.05,.09),(1.1,.05,-.09),(-1.1,.05,-.09),'stone')   # un trait de la chaussee
    g=new('metro')   # douze metres de metro aerien
    for z in(-3,3): [g.box((x-.3,-.4,z-.3),(x+.3,6,z+.3),'iron','BT') for x in(-2.8,2.8)]; g.box((-3.4,5.6,z-.25),(3.4,6.1,z+.25),'rust','T',6)
    for x in(-2.8,2.8): g.box((x-.25,6.1,-6),(x+.25,7.0,6),'iron','BNS',6)
    g.box((-2.6,6.1,-6),(2.6,6.35,6),'rust','NS',6)
    return G
# ================ la ville sous la tour ; y=0 est la rue
def tower(sheet,R):
    s=Source('tower'); C=s.cell; M=('winwarm','wincool','windark')
    for m in M: a=C(m); lit(a,a[...,:3].sum(-1)>330,.9); sheet.add(m,a)
    sheet.add('street',C('street')); sheet.add('roof',C('roof')); sheet.add('metal',C('metaldark')); sheet.add('steel',C('steel')); sheet.add('yellow',C('yellow')); red=C('ledred'); lit(red,np.ones((64,64),bool)); sheet.add('red',red); a=C('street'); G={}; new=lambda n:G.setdefault(n,Shape(sheet))
    P=read(f'{HERE}/pubs.png'); pubs={n:P[y:y+h,x:x+w] for n,(x,y,w,h) in PUBS.items()}   # (celles de la Tour sont en francais)
    for n in range(1,8): a=pubs[f'ad{n}'].copy(); lit(a,a[...,:3].sum(-1)>250,.7); sheet.add(f'ad{n}',a)
    def build(n,w,d,h,m,cap=0,mast=0,ad=None,step=None):
        g=new(n); k=.9+.25*R(); g.tint=(k,k,k*1.03); x,z=w/2,d/2; low=h*step if step else h; g.box((-x,0,-z),(x,low,z),m,'BT',14)
        def flat(x,z,y): t=g.tint; g.tint=(.62,.66,.8); g.quad((-x,y,z),(x,y,z),(x,y,-z),(-x,y,-z),'roof'); g.tint=t
        flat(x,z,low)
        if step: g.box((-x*.7,low,-z*.7),(x*.7,h,z*.7),m,'BT',14); flat(x*.7,z*.7,h)
        top=h
        if cap: g.box((-x*.35,h,-z*.35),(x*.35,h+cap,z*.35),'steel','B'); top+=cap
        if mast: g.tint=(1,1,1); g.limb((0,top,0),(0,top+mast,0),.22,.08,'metal'); g.box((-.4,top+mast,-.4),(.4,top+mast+.8,.4),'red','B')
        if ad:
            name,y,aw,ah=ad; f=z+.5; g.tint=(1,1,1); g.quad((-aw/2,y,f),(aw/2,y,f),(aw/2,y+ah,f),(-aw/2,y+ah,f),name); g.tint=(.5,.5,.6); g.box((-aw/2-.4,y-.4,z),(aw/2+.4,y+ah+.4,f-.06),'metal','BNS')
        return g
    for i,(w,d,h) in enumerate(((10,9,16),(12,10,24),(13,12,32),(11,11,40),(15,12,46))): build(f'bas{i}',w,d,h,M[i%3],2.5 if i%2 else 0)
    for i,(w,d,h) in enumerate(((14,13,56),(16,12,64),(13,13,72),(17,15,60))): build(f'mi{i}',w,d,h,M[(i+1)%3],3,5 if i%2 else 0,step=.8 if i==2 else None)
    for i,(w,d,h) in enumerate(((16,14,92),(18,16,101),(15,15,112),(20,17,97),(17,17,124))): build(f'haut{i}',w,d,h,M[i%2],5 if i%2 else 0,7 if i!=1 else 0,step=(None,.84,.78,None,.72)[i])
    for i,(n,y,aw,ah,w,h,m) in enumerate((('ad1',74,5.4,16.2,18,98,1),('ad2',86,17,5.7,20,99,0),('ad3',72,14,7,19,90,1),('ad4',60,11,11,18,78,0),('ad5',62,6,15,17,84,1),('ad6',70,11,9.2,18,86,1),('ad7',52,5.6,15,18,76,0))): build(f'enseigne{i}',w,w*.85,h,M[m],4,0,ad=(n,y,aw,ah))
    g=new('grue'); [g.limb((a,60,b),(a,98,b),.16,.16,'yellow') for a,b in((-.7,-.7),(.7,-.7),(0,.8))]; [g.limb((-.7,60+k*4.2,-.7),(.7,64.2+k*4.2,-.7),.09,.09,'yellow') for k in range(9)]; g.box((-7,97.2,-.45),(22,98,.45),'yellow','',9); g.box((-7,94.8,-.8),(-4.6,97.2,.8),'steel',''); g.limb((0,98,0),(0,103,0),.4,.1,'yellow'); g.limb((0,102.6,0),(18,98,0),.07,.07,'metal'); g.limb((0,102.6,0),(-6,98,0),.07,.07,'metal'); g.limb((15,97.2,0),(15,84,0),.05,.05,'metal'); g.tint=(.9,.9,1); g.box((-8,0,-7),(8,60,7),'windark','BT',14); g.quad((-8,60,7),(8,60,7),(8,60,-7),(-8,60,-7),'roof')
    g=new('rue'); g.quad((-14,0,14),(14,0,14),(14,0,-14),(-14,0,-14),'street')
    g=new('facade'); [g.quad((-1,0,0),(1,0,0),(1,1,0),(-1,1,0),m) for m in('wincool',)]   # la tour elle-meme : le jeu l'etire d'un etage a l'autre
    street(sheet,s,new); return G
# ================ la meme ville, vue d'en bas : l'avenue (src/app/render/avenue/). y=0 est le trottoir, la chaussee est 15 cm plus bas
def street(sheet,s,new):
    C=s.cell; flat=lambda c,h=64,w=64:np.concatenate([np.full((h,w,3),c,float),np.full((h,w,1),255.)],2); tile=lambda n,m:new(n).quad((-1,0,0),(1,0,0),(1,1,0),(-1,1,0),m)
    # les carreaux : le jeu en couvre les trottoirs, les rez-de-chaussee et la fosse. En bas de l'image : le cote de la rue
    a=tone(C('concrete'),(.98,.98,1.0))[:32]; a=np.concatenate([a,a[:,::-1]],1); j=a[4,4,:3]*.72; [rect(a,x,0,x+1,29,j) for x in range(0,128,16)]; rect(a,0,14,128,15,j); rect(a,0,29,128,32,(196,196,198)); rect(a,0,28,128,29,(120,122,130)); sheet.add('trottoir',a)
    a=tone(C('rawfloor'),(.86,.87,.92)); [rect(a,x,0,x+2,64,(92,94,102)) for x in(0,32)]; [rect(a,x-2,y-2,x+3,y+3,(70,72,80)) or rect(a,x-1,y-1,x+2,y+2,(168,150,120)) for x in(16,48) for y in(14,44)]; rect(a,0,30,64,31,(104,106,114)); sheet.add('paroi',a)
    a=tone(C('soil'),(1.7,1.55,1.3)); m=grain(64,64,31,4)>.72; a[m,:3]=a[m,:3]*.82; m=grain(64,64,32,2)>.93; a[m,:3]=(164,150,128); sheet.add('terre',a); sheet.add('tas',a[20:36,8:24])   # (un tas n'a que trois metres : le meme grain, moins de matiere)
    a=flat((214,216,220),16); [rect(a,x,0,x+1,16,(150,154,164)) for x in range(0,64,4)]; rect(a,0,0,64,2,(120,124,134)); rect(a,0,5,64,9,(196,62,54)); rect(a,0,14,64,16,(92,94,102)); sheet.add('palissade',a)
    a=flat((82,85,97),16,32); [rect(a,x,1,x+4,15,(206,208,212)) for x in range(2,32,8)]; sheet.add('passage',a)
    sheet.add('blanc',flat((206,208,212),8,8)); sheet.add('peinture',flat((232,232,236),8,8)); sheet.add('pneu',flat((34,35,42),8,8)); sheet.add('glace',tone(C('glassdark'),(1.1,1.15,1.2))[:32,:32]); sheet.add('ampoule',lit(flat((255,238,204),8,8),np.ones((8,8),bool))); sheet.add('feu',lit(flat((255,84,62),8,8),np.ones((8,8),bool)))
    def shop(band,on,kind):   # un rez-de-chaussee de 4,5 m : un bandeau, puis une vitrine, une porte ou un rideau de fer
        a=tone(C('metaldark'),(.9,.92,1.0)); frame=(150,154,164); rect(a,0,0,64,3,(60,62,72)); rect(a,0,3,64,14,band,.55 if on and kind!='fer' else 0); rect(a,0,14,64,16,(44,46,56)); rect(a,0,60,64,64,(96,98,108))
        warm,cold=(255,222,160),(38,50,72)
        if kind=='vitrine': rect(a,3,18,44,56,frame); rect(a,4,19,43,55,warm if on else cold,.9*on); [rect(a,x,36,x+6,55,c) for x,c in((8,(168,92,74)),(18,(78,104,140)),(30,(120,132,92)))] if on else rect(a,7,22,11,48,(70,86,112)); rect(a,23,19,24,55,frame); rect(a,48,18,61,60,frame); rect(a,49,19,60,59,warm if on else cold,.8*on)
        if kind=='hall': [rect(a,x,17,x+14,60,frame) or rect(a,x+1,18,x+13,59,(214,232,238) if on else cold,.75*on) for x in(2,18,33,48)]; rect(a,2,30,62,31,frame)
        if kind=='fer': rect(a,3,17,61,60,(122,126,136)); [rect(a,3,y,61,y+1,(88,92,102)) for y in range(19,60,3)]; rect(a,29,56,35,58,(60,62,70))
        return a
    red,blue,lobby,iron,amber,green=((186,52,60),1,'vitrine'),((52,96,160),0,'vitrine'),((60,64,78),1,'hall'),((72,76,88),0,'fer'),((232,176,64),1,'vitrine'),((48,128,96),1,'hall')
    for i,(a,b) in enumerate(((red,iron),(lobby,lobby),(blue,amber),(green,red),(iron,blue))): sheet.add(f'rez{i}',np.concatenate([shop(*a),shop(*b)],1)); tile(f'rez{i}',f'rez{i}')   # deux travees par carreau
    for n in('trottoir','paroi','terre','palissade'): tile(n,n)
    tile('bordure','blanc'); tile('terrasse','roof'); tile('passage','passage'); tile('ligne','blanc')
    a=s.sign('noentry')[::2,::2]; sheet.add('chantier',a); g=new('chantier'); g.quad((-3.1,0,.06),(3.1,0,.06),(3.1,4,.06),(-3.1,4,.06),'chantier')   # la pancarte de la fosse
    for i,(t,k) in enumerate((((.62,.12,.12),0),((.30,.42,.62),0),((.86,.86,.88),0),((.24,.26,.30),0),((1.0,.74,.16),1),((.80,.80,.76),2))):   # des autos carrees, un taxi, une camionnette
        g=new(f'auto{i}'); van=k==2; L=2.45 if van else 2.2; W=.95 if van else .86; H=2.25 if van else 1.42; B=.95 if van else .86; g.tint=t
        g.box((-L,.32,-W),(L,B,W),'peinture','B')
        lo,hi=((-L,L-.35),(-L,L-1.15)) if van else ((-1.75,1.05),(-1.15,.45)); w=W-.08; m='peinture' if van else 'glace'; P=[(lo[0],B,w),(lo[1],B,w),(lo[1],B,-w),(lo[0],B,-w)]; Q=[(hi[0],H,w*.86),(hi[1],H,w*.86),(hi[1],H,-w*.86),(hi[0],H,-w*.86)]
        if not van: g.tint=(1,1,1)
        for j in range(4): n=(j+1)%4; g.tint=(1,1,1) if j==1 or not van else t; g.quad(P[j],P[n],Q[n],Q[j],'glace' if j==1 else m)
        g.tint=t; g.quad(Q[0],Q[1],Q[2],Q[3],'peinture'); g.tint=(1,1,1)
        for x in(-1.35,1.35):
            for z in(W+.01,-W-.01): a,b=(x-.34,x+.34) if z>0 else (x+.34,x-.34); g.quad((a,-.02,z),(b,-.02,z),(b,.64,z),(a,.64,z),'pneu')
        for z in(-.6,.6): e=L+.01; g.tint=(1,1,1); g.quad((e,.55,z+.2),(e,.55,z-.2),(e,.74,z-.2),(e,.74,z+.2),'blanc'); g.tint=(.62,.10,.10); g.quad((-e,.55,z-.2),(-e,.55,z+.2),(-e,.74,z+.2),(-e,.74,z-.2),'peinture')
        g.tint=(1,1,1)
        if k==1: g.box((-.55,H,-.3),(-.2,H+.22,.3),'ampoule','B')
    g=new('lampadaire'); g.tint=(1.1,1.1,1.15); g.limb((0,-.1,0),(0,7.2,.1),.11,.07,'metal'); g.limb((0,7.1,.05),(0,7.7,2.1),.07,.05,'metal'); g.tint=(1,1,1); g.box((-.17,7.52,1.7),(.17,7.72,2.6),'ampoule','T')
    g=new('signal'); g.tint=(1.1,1.1,1.15); g.limb((0,-.1,0),(0,3.6,0),.09,.07,'metal'); g.box((-.2,2.7,-.2),(.2,3.7,.2),'pneu','B'); g.tint=(1,1,1); g.quad((-.12,3.35,.21),(.12,3.35,.21),(.12,3.59,.21),(-.12,3.59,.21),'feu')   # un feu, au rouge
    for i,(n,w,h) in enumerate((('ad1',1.5,4.5),('ad5',1.5,3.75),('ad7',1.4,3.75))): g=new(f'neon{i}'); z=.35; [g.quad(*q,n) for q in(((.05,0,z+w),(.05,0,z),(.05,h,z),(.05,h,z+w)),((-.05,0,z),(-.05,0,z+w),(-.05,h,z+w),(-.05,h,z)))]; g.tint=(.6,.6,.7); g.box((-.05,h*.5,0),(.05,h*.5+.12,z),'metal','NS')   # accroches a une facade, en travers du trottoir
    # la fosse : une grue a tour posee au fond, une pelleteuse, des tas de terre
    g=new('potence'); r=.75; top=46; [g.limb((a,0,b),(a,top,b),.14,.14,'yellow') for a,b in((-r,-r),(r,-r),(0,r))]
    for k in range(9): y=k*top/9; q=top/9; a=r if k%2 else -r; [g.quad(*P,'yellow') for P in(((-a,y,-r),(-a,y+.3,-r),(a,y+q+.3,-r),(a,y+q,-r)),((a,y+q,-r),(a,y+q+.3,-r),(-a,y+.3,-r),(-a,y,-r)))]
    g.box((-1.1,0,-1.1),(1.1,.7,1.1),'steel','B'); g.box((-9,top,-.45),(25,top+.85,.45),'yellow','',12); g.box((-9,top-2.2,-.8),(-6.4,top,.8),'steel',''); g.box((.8,top-2,-.7),(2.3,top,.7),'glace','T'); g.limb((0,top,0),(0,top+5.2,0),.4,.1,'yellow'); [g.limb((0,top+5,0),(x,top+.8,0),.06,.06,'metal') for x in(-8,19)]; g.limb((16,top,0),(16,top-19,0),.05,.05,'metal'); g.tint=(.8,.8,.85); g.box((14.6,top-20,-.5),(17.4,top-19,.5),'steel','')
    g=new('pelleteuse'); [g.box((-1.9,0,z-.3),(1.9,.85,z+.3),'pneu','B') for z in(-1.1,1.1)]; g.box((-2,.85,-1.2),(1.2,2,1.2),'yellow','B'); g.box((-.1,2,-1.15),(1.2,3.1,-.1),'glace','B'); g.limb((1,1.6,.5),(3.9,4.5,.5),.32,.24,'yellow',4); g.limb((3.9,4.5,.5),(5.2,1.5,.5),.24,.16,'yellow',4); g.box((4.6,.5,-.1),(5.6,1.5,1.1),'steel','')
    for i,(w,h) in enumerate(((4.2,2.6),(2.8,1.7))): new(f'tas{i}').cone((0,-.1,0),[(w,0),(w*.55,h*.7),(0,h)],['tas','tas'],7)
# ================ le bois du manoir
def manor(sheet,R):
    s=Source('manor'); C=s.cell; sheet.add('bark',tone(C('bark'),(1.05,1.02,1.0))); sheet.add('hedge',C('hedge')); a=tone(C('hedge'),(1.35,1.25,.8)); sheet.add('moss',a); a=tone(C('hedge'),(.75,.92,.86)); sheet.add('fir',a); sheet.add('stone',C('limed')); sheet.add('slate',C('slateg')); w=C('lime'); sheet.add('window',bay(C('limed'),(70,66,70),(40,52,66),1,16,34,y=14)); G={}; new=lambda n:G.setdefault(n,Shape(sheet))
    for i in range(6):   # des arbres morts, comme autour du manoir
        g=new(f'arbre{i}'); h=7+1.1*i+R(); k=.82+.3*R(); g.tint=(k,k,k); q=lambda:(R()-.5)*.5; P=[V((0,-.6,0)),V((q(),h*.32,q())),V((q()*1.4,h*.66,q()*1.4)),V((q()*2,h,q()*2))]; T=[.45,.31,.18,.02]; [g.limb(P[j],P[j+1],T[j],T[j+1],'bark',4) for j in range(3)]
        for j in range(6):
            a=j*2.4+R(); t=.34+.09*j; o=P[1].lerp(P[2],min(1,(t-.32)/.34)) if t<.66 else P[2].lerp(P[3],(t-.66)/.34); l=h*(.31-.026*j); u=V((math.cos(a),0,math.sin(a))); m=o+u*l*.6+V((0,l*.35,0)); g.limb(o,m,.15,.08,'bark'); g.limb(m,o+u*l+V((0,l*.95,0)),.08,0,'bark'); w=V((math.cos(a+.8),0,math.sin(a+.8))); g.limb(m,o+w*l*.95+V((0,l*.55,0)),.06,0,'bark')
    for i in range(4):   # des sapins noirs
        g=new(f'sapin{i}'); h=9+2.1*i; w=2.0+.28*i; a=R()*3; k=.8+.3*R(); g.tint=(k,k,k); g.cone((0,-.4,0),[(w,1.0),(w*.5,h*.5)],['fir'],5,a); g.cone((0,-.4,0),[(w*.78,h*.36),(w*.34,h*.76)],['fir'],5,a+.6); g.cone((0,-.4,0),[(w*.52,h*.64),(0,h)],['fir'],5,a+.2)
    def crown(g,c,r,h,m,n=6,flat=.55):
        c=V(c); rows=[[c+V((math.cos(t)*r*q*(.84+.3*R()),h*y,-math.sin(t)*r*q*(.84+.3*R()))) for k in range(n) for t in[2*pi*k/n+a]] for y,q,a in((0,.72,.2),(.42,1.0,.5),(.82,.62,.1))]; g.rings(rows,[m]*3,c+V((0,h,0)))
    for i in range(3):   # des chenes, encore feuillus
        g=new(f'chene{i}'); h=8+1.6*i; k=.85+.3*R(); g.tint=(1,1,1); g.limb((0,-.6,0),(.2,h*.45,0),.5,.34,'bark',5); g.tint=(k,k,k); crown(g,(.2,h*.36,0),h*.36,h*.64,'moss' if i==1 else 'hedge'); g.tint=(k*.85,)*3; crown(g,(h*.24,h*.30,h*.12),h*.21,h*.36,'hedge',5)
    for i in range(3): g=new(f'buisson{i}'); k=.8+.35*R(); g.tint=(k,k,k); crown(g,(0,-.5,0),1.2+.5*i,1.7+.45*i,'moss' if i==1 else 'hedge',5)
    for i in range(4):   # la lisiere : des cimes serrees, qu'on ne voit que de loin
        g=new(f'lisiere{i}'); w=11+i
        for j in range(5): k=.62+.4*R(); g.tint=(k,k,k*1.04); x=(j-2)*w*.42+R()*2; z=(R()-.5)*7; h=9+R()*7; (g.cone((x,-1.5,z),[(2.6+R(),0),(1.5,h*.55),(0,h+3)],['fir','fir'],5,R()*3) if (i+j)%2 else crown(g,(x,-1.5,z),3.8+R()*1.6,h,'hedge'))
    g=new('chapelle')   # une chapelle abandonnee, ou quelqu'un a laisse une bougie
    g.box((-4,-.6,-2.3),(4,4,2.3),'stone','BT',4,lambda i,j:'window' if j==0 and R()<.4 else 'stone'); g.roof(-4,4,-2.3,2.3,4,3.4,'slate','stone',.3); g.box((4,-.6,-1.6),(7,7.6,1.6),'stone','BT',4); g.cone((5.5,7.6,0),[(2.6,0),(0,5.2)],['slate'],4,pi/4)
    return G
# ================ le fichier
def write(name,sheet,G,quality):
    J=dict(asset=dict(version='2.0',generator='design/horizons/horizons.py'),scene=0,scenes=[dict(nodes=list(range(len(G))))],nodes=[],meshes=[],materials=[dict(name=name,pbrMetallicRoughness=dict(baseColorTexture=dict(index=0),metallicFactor=0))],textures=[dict(extensions=dict(EXT_texture_webp=dict(source=0)))],images=[],samplers=[],accessors=[],bufferViews=[],extensionsUsed=['EXT_texture_webp','KHR_mesh_quantization'],extensionsRequired=['EXT_texture_webp','KHR_mesh_quantization']); del J['samplers']; body=b''; count=0
    def view(d,**k): nonlocal body; J['bufferViews'].append(dict(buffer=0,byteOffset=len(body),byteLength=len(d),**k)); body+=d+b'\0'*(-len(d)%4); return len(J['bufferViews'])-1
    def accessor(d,**k): J['accessors'].append(dict(bufferView=view(d[0],**d[1]),**k)); return len(J['accessors'])-1
    for n,g in G.items():
        v=np.array([tuple(p) for p in g.v],'f4'); uv=np.rint(np.clip(np.array(g.uv),0,1)*65535).astype('<u2'); c=np.c_[np.rint(np.clip(np.array(g.c)/1.4,0,1)*255),np.full(len(v),255)].astype('u1'); c[:,3]=255; count+=len(v)//3
        J['meshes'].append(dict(name=n,primitives=[dict(attributes=dict(POSITION=accessor((v.astype('<f4').tobytes(),{}),componentType=5126,count=len(v),type='VEC3',min=[float(x) for x in v.min(0)],max=[float(x) for x in v.max(0)]),TEXCOORD_0=accessor((uv.tobytes(),{}),componentType=5123,normalized=True,count=len(v),type='VEC2'),COLOR_0=accessor((c.tobytes(),{}),componentType=5121,normalized=True,count=len(v),type='VEC4')),material=0)])); J['nodes'].append(dict(name=n,mesh=len(J['meshes'])-1)); print(f'  {n:14}{len(v)//3:5} triangles, {np.ptp(v[:,0]):.0f} x {np.ptp(v[:,2]):.0f} x {v[:,1].max():.0f} m')
    im=sheet.webp(quality); J['images']=[dict(bufferView=view(im),mimeType='image/webp')]; J['buffers']=[dict(byteLength=len(body))]; h=json.dumps(J,separators=(',',':')).encode(); h+=b' '*(-len(h)%4)
    os.makedirs(OUT,exist_ok=True); path=os.path.join(OUT,name+'.glb'); open(path,'wb').write(struct.pack('<4sIIII',b'glTF',2,28+len(h)+len(body),len(h),0x4E4F534A)+h+struct.pack('<II',len(body),0x004E4942)+body); print(name,sheet.wide,'x',sheet.high,'planche',len(im)//1024,'Ko,',count,'triangles en',len(G),'objets,',os.path.getsize(path)//1024,'Ko')
ERAS=dict(castle=(castle,256,21),tower=(tower,384,22),alley=(alley,384,23),planet=(planet,256,24),manor=(manor,256,25))
asked=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else list(ERAS)
for name in asked:
    make,wide,seed=ERAS[name]; sheet=Sheet(wide)
    # (un objet demande la place de ses matieres : une premiere passe remplit la planche, la seconde s'en sert)
    make(sheet,random.Random(seed).random); sheet.pack(); write(name,sheet,make(sheet,random.Random(seed).random),100)
