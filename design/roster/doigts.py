"""Les six doigts de Veuve Filandre : dix-huit os a part, et la facon de les poser. Le jeu fait le meme calcul en direct (sol, murs, plafonds) ; ici, pour les planches.
Un doigt : racine (elle suit le buste), deux articulations, un ongle. L'ongle choisit sa place, la derniere phalange garde son inclinaison, le reste se plie entre les deux, articulation vers le haut."""
import bpy,math
from mathutils import Vector as V,Matrix
from morts import ss,clamp,smooth,lerp
Z=V((0,0,1)); NOMS=[f'doigt{k+1}{c}' for k in range(6) for c in 'abc']
def lire(o): a=list(o['pattes']); return [(int(a[i]),int(a[i+3]),*(V(a[i+j:i+j+3]) for j in(4,7,10,13))) for i in range(0,len(a),16)]
def os_(rig,o):
    """les os (droits dans le monde au repos) et les poids : tout suit sa phalange, les plis se partagent"""
    D=lire(o); bpy.context.view_layer.objects.active=rig; bpy.ops.object.mode_set(mode='EDIT'); E=rig.data.edit_bones
    for k,(n0,n1,*q) in enumerate(D):
        for i in range(3): e=E.new(NOMS[k*3+i]); e.head=q[i]; e.tail=q[i+1]; e.align_roll(Z.cross(q[i+1]-q[i])); e.parent=E['root']
    bpy.ops.object.mode_set(mode='OBJECT')
    for k,(n0,n1,*q) in enumerate(D):
        for g in o.vertex_groups: g.remove(range(n0,n1))
        G=[o.vertex_groups.new(name=NOMS[k*3+i]) for i in range(3)]
        for v in range(n0,n1):
            p=o.data.vertices[v].co; best=min(((p-a.lerp(b,t)).length,i,(p-a).dot(b-a)/(b-a).length) for i,(a,b) in enumerate(zip(q,q[1:])) for t in[clamp((p-a).dot(b-a)/(b-a).length_squared)]); _,i,d=best; L=(q[i+1]-q[i]).length; w=[0,0,0]
            f=.5*(1-ss(0,.05,d)) if i else 0; g=.5*ss(L-.05,L,d) if i<2 else 0; w[i]=1-f-g
            if f: w[i-1]=f
            if g: w[i+1]=g
            for j in range(3): w[j] and G[j].add([v],w[j],'REPLACE')
def plier(a,e,L,sens,pli=.50,haut=1):
    """les deux articulations, pour une racine a et un ongle e ; pli : de combien la derniere phalange part vers l'exterieur ; haut=-1 : elle agrippe par-dessous"""
    c=e+(sens*pli+Z*haut).normalized()*L[2]; d=c-a; m=d.length; r=(L[0]+L[1])*.995
    if m>r: c=a+d*(r/m); d=c-a; m=r; 
    u=d/m; h=(L[0]**2-L[1]**2+m*m)/(2*m); x=math.sqrt(max(0,L[0]**2-h*h)); n=sens*.35+Z; n=(n-u*n.dot(u)).normalized(); g=a+u*h+n*x; f=e-c; return g,c,c+f.normalized()*L[2]
def ongles(c,t,k,s,rep,T=.62,vit=3.0):
    """ou va l'ongle k (0 devant, 2 derriere ; s : cote), a l'instant t du geste c ; rep : sa place au repos"""
    e=rep.copy(); av=V((0,-1,0)); i=k+(0 if s>0 else 3)
    if c=='Crawl':   # trois au sol, trois en l'air, comme une araignee
        p=(t/T+.5*((k+(s>0))%2)+.05*k)%1; SF=.58; A_=vit*SF*T/2
        if p<SF: e+=av*(A_-2*A_*p/SF)
        else: u=(p-SF)/(1-SF); e+=av*(-A_+2*A_*smooth(u))+Z*.30*math.sin(math.pi*u)
    if c=='Loom' and k==0 and s>0: u=max(0,math.sin(2*math.pi*(t-.2)/.42))*ss(1.7,1.8,t)*(1-ss(2.9,3.,t)); e+=Z*.16*u   # il pianote d'impatience
    if c=='Weave' and k==0: u=ss(.18,.48,t)*(1-ss(1.2,1.5,t)); q=ss(.70,.80,t)*(1-ss(1.2,1.5,t)); e=e.lerp(V((s*(.95-.30*q),-.70-.65*q,1.85-.55*q)),u)
    if c=='Claw' and k==0 and s<0: u=ss(.02,.18,t)*(1-ss(.40,.60,t)); q=ss(.18,.28,t); e=e.lerp(V((s*(.80-.75*q),-.70-.60*q,1.80-1.0*q)),u)
    if c=='Plunge':
        r=.10+.03*i; H=V((s*.035,.10+.035*(k-1),3.25-.13*k-(.06 if s>0 else 0))); o=V((rep.x*.80,rep.y*.80,.75)); e=H.lerp(o,ss(.60,.98,t)); e=e.lerp(rep,ss(1.04,1.18,t)); ec=ss(1.10,1.20,t)*(1-ss(1.4,1.9,t)); e+=V((rep.x,rep.y,0)).normalized()*.28*ec
    if c=='Flop':   # en l'air, ils se referment et tremblent, puis cherchent le sol
        w=math.sin(2*math.pi*(t/.46+i*.29)); F=V((s*(.42+.12*w),-.10+.34*(k-1)+.06*w,1.28+.16*w)); u=ss(0,.22,t)*(1-ss(2.50,2.80,t)); e=e.lerp(F,u)
    if c=='Rise': u=ss(.05+.07*i,.20+.07*i,t); e=e+Z*(-.9*(1-u)+.35*math.sin(math.pi*u))   # un par un, hors de terre
    return e
def poser(rig,o,c,t,sol=True):
    D=lire(o); bpy.context.view_layer.update(); ch=rig.pose.bones['chest']; K=ch.matrix@ch.bone.matrix_local.inverted(); rest=[]
    for k,(_,_,a,g,b,e) in enumerate(D):
        s=1 if a.x>0 else -1; L=[(g-a).length,(b-g).length,(e-b).length]; sens=V((e.x-a.x,e.y-a.y,0)).normalized(); rep=V((e.x,e.y,.085)); A0=K@a; E0=ongles(c,t,k%3,s,rep); H=ss(.05,.22,t)*(1-ss(2.5,2.75,t)) if c=='Flop' else 0; B=2*ss(.62,.90,t)-1 if c=='Plunge' else 1
        q=plier(A0,E0,L,sens,lerp(.50,-.35,H),B if abs(B)>.05 else .05); P=[A0,*q]
        for i,(r0,r1) in enumerate(((a,g),(g,b),(b,e))):
            pb=rig.pose.bones[NOMS[k*3+i]]; R=(r1-r0).rotation_difference(P[i+1]-P[i]).to_matrix().to_4x4(); pb.matrix=Matrix.Translation(P[i])@R@pb.bone.matrix_local.to_3x3().to_4x4()
