"""Ce que bougent les tetes de robots, d'animaux et d'aliens dans les menus : chaque air du visage (render/look/airs.ts, et « gaze ») deplace des sommets, jamais la texture.
Ecrit par visages.py dans assets/cast/visages.json. Un geste se regle ici ; le voir : node design/roster/essai/troupe.mjs <dossier> <id>
Reperes du modele : x vers la gauche du personnage, -y vers l'avant, z vers le haut. smileR et lidR : le cote x > 0."""
from manoir import *

class Tete:
    """les pieces d'un seul tenant de la tete, et ce que chaque air leur fait"""
    def __init__(s,b,pieces,part=.9): s.P=np.array([tuple(v) for v in b.v]); s.pieces=[(p,np.array(q)) for p,q in pieces if max(b.w[i].get('head',0) for i in q)>part]; s.G={}
    def prend(s,pid,ou=lambda lo,hi:True):
        """les pieces de cette matiere dont la boite (coin bas, coin haut) convient"""
        return [q for p,q in s.pieces if p in pid.split() and ou(s.P[q].min(0),s.P[q].max(0))]
    def pousse(s,air,pieces,de):
        """de : un deplacement, ou une fonction du point"""
        g=s.G.setdefault(air,{})
        for q in pieces:
            for i in q: d=np.array(de(s.P[i]) if callable(de) else de,float); g[i]=g.get(i,0)+d
    def tourne(s,air,pieces,c,axe,angle,part=lambda p:1):
        """autour de c ; tout droit : au-dela d'un tiers de tour, la piece grossirait"""
        c=np.array(c,float); a=np.array(axe,float); s.pousse(air,pieces,lambda p:np.cross(a,p-c)*angle*part(p))
    def regard(s,yeux,n=12,angle=.30):
        """l'oeil roule dans son orbite : autour du milieu de son premier anneau, enfonce de 12 mm"""
        for q in yeux: o=s.P[q[:n]].mean(0); d=s.P[q[-n:]].mean(0)-o; s.tourne('gaze',[q],o+.012*d/np.linalg.norm(d),(0,0,1),angle)
    def ecarquille(s,part=.34):
        """le bord de chaque paupiere du haut remonte vers son sommet, sans s'elargir"""
        for q in s.prend('paup'):
            if q[0] in s.G.get('lidL',{}) or q[0] in s.G.get('lidR',{}): h=s.P[q][:,2].max(); s.pousse('wide',[q],lambda p:(0,0,(h-p[2])*part))
    def suit(s,air,pieces,force=1):
        """ces pieces suivent le sommet le plus proche parmi ceux qui bougent deja (cils)"""
        g=s.G[air]; k=np.array(list(g))
        for q in pieces: i=k[np.argmin(np.linalg.norm(s.P[k]-s.P[q].mean(0),axis=1))]; s.pousse(air,[q],g[i]*force)

A_X,A_Y,A_Z=(1,0,0),(0,1,0),(0,0,1)
pente=lambda a,b_,v:float(np.clip((v-a)/(b_-a),0,1))
COTES=((-1,'smileL'),(1,'smileR'))
def moustache(t,pid,y,z,angle=.20):
    """chaque moitie se releve par la pointe ; bouche ouverte, elle monte un peu"""
    for s,air in COTES:
        q=t.prend(pid,lambda lo,hi:hi[1]<-.09 and hi[0]-lo[0]>.09 and s*(lo[0]+hi[0])>.08); t.tourne(air,q,(0,y,z),A_Y,-s*angle); t.pousse('jaw',q,(0,0,.005))

def barbotin(t):
    t.tourne('jaw',t.prend('becbas'),(0,-.095,1.708),A_X,.24); t.tourne('jaw',t.prend('bec'),(0,-.095,1.748),A_X,-.07)
def ramier(t):
    bec=t.prend('bec',lambda lo,hi:hi[2]<1.74); t.tourne('jaw',bec,(0,-.100,1.732),A_X,.42); t.tourne('jaw',t.prend('bec cire',lambda lo,hi:hi[2]>1.75),(0,-.098,1.755),A_X,-.12)
def cabriole(t):
    """elle rumine sa lettre"""
    sous=lambda p:pente(.002,-.012,p[2]-(1.664-(p[1]+.215)*.42))*pente(-.10,-.16,p[1])
    c=(0,-.120,1.675); mus=t.prend('poil',lambda lo,hi:lo[1]<-.2); reste=t.prend('barbe papier',lambda lo,hi:lo[1]<-.2)
    t.tourne('jaw',mus,c,A_X,.20,sous); t.tourne('jaw',reste,c,A_X,.20)
    for s,air in COTES: t.tourne(air,t.prend('poil oreille',lambda lo,hi:s*(lo[0]+hi[0])>.2),(.066*s,-.01,1.812),A_Y,-s*.22)
    sourcils(t,t.prend('paup',lambda lo,hi:lo[2]>1.82))
def sourcils(t,q,haut=.007,angle=.28):
    t.pousse('browUp',q,(0,0,haut))
    for k in q: s=1 if t.P[k][:,0].mean()>0 else -1; t.tourne('browTilt',[k],t.P[k].mean(0),A_Y,-s*angle)
def firmin(t):
    """son tiroir a miettes s'ouvre, ses tartines sautent"""
    t.pousse('jaw',t.prend('chrome',lambda lo,hi:hi[1]<-.11),lambda p:(0,-.022*pente(-.116,-.128,p[1]),-.016*pente(1.697,1.683,p[2]))); t.pousse('jaw',t.prend('noir',lambda lo,hi:hi[1]<-.12),(0,-.022,-.010))
    for q,h in((t.prend('pain croute',lambda lo,hi:hi[1]<-.03),.034),(t.prend('pain croute',lambda lo,hi:lo[1]>-.03),.024)): t.pousse('browUp',q,lambda p:(0,0,h*pente(1.866,1.900,p[2])))
def soupape(t):
    """la grille s'ouvre, la pression monte avec la colere"""
    moustache(t,'laiton',-.12,1.692); t.pousse('jaw',t.prend('suie laiton',lambda lo,hi:hi[1]<-.09 and lo[2]>1.63 and hi[2]<1.68),lambda p:(0,-.002,-.014*pente(1.672,1.644,p[2])))
    cad=t.prend('cadran'); o=t.P[cad[0]].mean(0); t.tourne('browTilt',cad,o,np.array(t.axe),.55)
def thermidor(t):
    moustache(t,'ventre',-.12,1.680)
    for s in(-1,1):
        for q in t.prend('ventre',lambda lo,hi:hi[2]<1.66 and s*(lo[0]+hi[0])>0): x=abs(t.P[q][:,0].mean()); t.tourne('jaw',[q],(s*x,-.110,1.652),A_Y,-s*(.25+9*x)); t.tourne('jaw',[q],(s*x,-.110,1.652),A_X,.25)
        a=t.prend('antenne',lambda lo,hi:hi[2]>1.8 and s*(lo[0]+hi[0])>0); o=(.030*s,-.125,1.742); t.tourne('browUp',a,o,A_X,-.10); t.tourne('gaze',a,o,A_Y,.07); t.tourne('browTilt',a,o,A_X,.10)
def cagouille(t):
    """ses yeux sont au bout de ses cornes : elles se tendent, se penchent et se rapprochent"""
    haut=lambda lo,hi:lo[2]>1.86
    for s,air in COTES:
        q=t.prend('chair oeil paup',lambda lo,hi:haut(lo,hi) and s*(lo[0]+hi[0])>0); o=(.046*s,-.07,1.88); t.pousse('browUp',q,lambda p:(0,0,.030*pente(1.89,1.98,p[2]))); t.tourne('browTilt',q,o,A_Y,-s*.14); t.tourne('gaze',q,o,A_Y,.12)
        t.tourne(air,t.prend('chair',lambda lo,hi:lo[1]<-.15 and hi[2]<1.75 and s*(lo[0]+hi[0])>0),(.034*s,-.112,1.722),A_X,-.30)
def broutille(t):
    t.pousse('browUp',t.prend('peau bout',lambda lo,hi:lo[2]>1.83),lambda p:(p[0]*.10*pente(1.85,1.95,p[2]),p[1]*.10*pente(1.85,1.95,p[2]),.018*pente(1.85,1.95,p[2])))
def vrac(t):
    """ses voiles s'ouvrent de surprise et se rabattent de colere"""
    for s in(-1,1): q=t.prend('voile rayon bande',lambda lo,hi:s*(lo[0]+hi[0])>.1); o=(.080*s,.010,1.790); t.tourne('browUp',q,o,A_Z,-s*.22); t.tourne('browTilt',q,o,A_Z,s*.25); t.tourne('browTilt',q,o,A_Y,s*.10)
def hortense(t):
    """son couvercle se souleve ; ses cils suivent ses paupieres"""
    for air in('lidL','lidR'): s=-1 if air=='lidL' else 1; t.suit(air,t.prend('cil',lambda lo,hi:s*lo[0]>0),.8)
    t.tourne('browUp',t.prend('urne levre',lambda lo,hi:lo[2]>1.86),(0,.066,1.945),A_X,-.16)
    for s,air in COTES: t.tourne(air,t.prend('feuille',lambda lo,hi:s*(lo[0]+hi[0])>0),(.070*s,-.05,1.63),A_Y,-s*.30)
def piquant(t):
    """il leve les bras"""
    for s,air in COTES: t.tourne(air,t.prend('vert',lambda lo,hi:s*(lo[0]+hi[0])>.2),(.080*s,-.012,1.71),A_Y,-s*.09)
    t.pousse('browUp',t.prend('petale coeur'),lambda p:((p[0]-.012)*.18,(p[1]+.020)*.18,.006))
def coprin(t): sourcils(t,t.prend('encre',lambda lo,hi:hi[1]<-.08 and hi[2]<1.75 and hi[0]-lo[0]>.04),.006)
def brutus(t):
    """sa lumiere balaie la visiere et se ferme en fente ; la grille tombe, le casque se souleve"""
    red=t.prend('red',lambda lo,hi:lo[2]<1.8); t.tourne('gaze',red,(0,HY,1.755),A_Z,.15)
    for s,air in((-1,'lidL'),(1,'lidR')): t.pousse(air,red,lambda p:(0,0,(1.753-p[2])*.86*pente(-.004,.004,s*p[0])))
    t.pousse('wide',red,lambda p:(0,0,(p[2]-1.755)*.35))
    t.pousse('jaw',t.prend('steel dark',lambda lo,hi:lo[2]>1.62 and hi[2]<1.73),(0,-.004,-.017))
    cas=t.prend('yel white steel red',lambda lo,hi:lo[2]>1.77); t.pousse('browUp',cas,(0,0,.012)); t.tourne('browTilt',cas,(0,.05,1.80),A_X,.09)
def planton(t):
    """ses volets lui servent de paupieres, et celui du bas de menton"""
    z0=1.752; t.pousse('gaze',t.prend('lampe'),lambda p:(.017*pente(.086,.056,math.hypot(p[0],p[2]-z0)),0,0))
    for s,air in((-1,'lidL'),(1,'lidR')):
        q=t.prend('volet',lambda lo,hi:lo[2]>1.76 and s*(lo[0]+hi[0])>0); t.pousse(air,q,lambda p:(-p[0]*(abs(p[0])<.01),-.016,z0-.012-p[2] if p[2]-z0<.06 else 0)); t.tourne('browTilt',q,(.05*s,-.16,z0+.07),A_Y,-s*.22); t.pousse('browUp',q,(0,0,.014)); t.pousse('wide',q,(0,0,.010))
    b_=t.prend('volet',lambda lo,hi:hi[2]<1.70); t.pousse('jaw',b_,(0,-.002,-.020))
    for s,air in((-1,'lidL'),(1,'lidR')): t.pousse(air,b_,lambda p:(p[0]*.36*(p[2]-z0>-.09),-.011,pente(-.108,-.062,p[2]-z0)*.070) if s*p[0]>0 else (0,0,0))
    for s,air in COTES: t.pousse(air,b_,lambda p:(0,0,.010*pente(.02,.07,s*p[0])))
def toner(t):
    """son ecran s'eteint comme une vieille tele, son papier sort quand il parle, son capot claque"""
    ZE=1.742; q=t.prend('oeil')[0]; vu=[q[-16:]]
    for s,air in((-1,'lidL'),(1,'lidR')): t.pousse(air,vu,lambda p:(0,0,(ZE-p[2])*.94*pente(-.01,.01,s*p[0])))
    t.pousse('gaze',vu,(.007,0,0)); t.pousse('jaw',t.prend('noir',lambda lo,hi:lo[2]>1.64 and hi[2]<1.70),lambda p:(0,0,-.010 if p[2]<1.664 else .003))
    d=np.array((.12,-1,-.55)); t.pousse('jaw',t.prend('papier',lambda lo,hi:hi[2]<1.70),lambda p:.034*d/np.linalg.norm(d)*pente(-.137,-.160,p[1])+(0,0,-.004))
    cap=t.prend('capot papier',lambda lo,hi:lo[2]>1.82 and hi[2]>1.95); t.tourne('browUp',cap,(0,.088,1.838),A_X,-.16); t.tourne('jaw',cap,(0,.088,1.838),A_X,.10); t.tourne('browTilt',cap,(0,.088,1.838),A_X,.20)
def xzirr(t):
    """mandibules et antennes ; ses yeux a facettes ne ferment pas"""
    for s,air in COTES:
        du=lambda lo,hi:s*(lo[0]+hi[0])>0; m=t.prend('horn',lambda lo,hi:du(lo,hi) and hi[2]<1.70); o=(.036*s,-.082,1.665); t.tourne('jaw',m,o,A_Z,s*.42); t.tourne(air,m,o,A_X,-.16); t.tourne('jaw',t.prend('flesh',lambda lo,hi:du(lo,hi) and hi[2]<1.66),(.018*s,-.09,1.650),A_Y,-s*.35)
        a=t.prend('dark',lambda lo,hi:du(lo,hi) and hi[2]>2.0); o=(.030*s,-.075,1.870); t.tourne('gaze',a,o,A_Y,.12); t.tourne('browUp',a,o,A_X,-.16); t.tourne('browTilt',a,o,A_X,.22); t.tourne('lidR' if s>0 else 'lidL',a,o,A_X,.05)

def ponpon(t):
    """la gueule de la peluche s'ouvre sur l'employe ; ses oreilles et son pompon disent le reste"""
    t.pousse('jaw',t.prend('levre fond'),lambda p:(0,-.003*pente(1.700,1.672,p[2]),-.017*pente(1.700,1.672,p[2])))
    for s,air in COTES:
        t.pousse(air,t.prend('levre fond'),lambda p:(0,0,.004*pente(.045,.110,s*p[0]))); t.pousse(air,t.prend('joue',lambda lo,hi:s*(lo[0]+hi[0])>0),(0,-.003,.008))
        q=t.prend('poil laine',lambda lo,hi:s*(lo[0]+hi[0])>.25 and hi[2]>1.7); o=(.150*s,0,1.955); t.tourne('browUp',q,o,A_Y,-s*.20); t.tourne('browTilt',q,o,A_Y,s*.16); t.tourne('gaze',q,o,A_X,.05)
    q=t.prend('laine poil',lambda lo,hi:lo[2]>1.98 and abs(lo[0]+hi[0])<.12); o=(0,HY,2.0); t.pousse('browUp',q,lambda p:(0,0,.022*pente(2.0,2.07,p[2]))); t.tourne('browTilt',q,o,A_X,.22,lambda p:pente(1.99,2.05,p[2]))
def pepin(t):
    """un parapluie : sa bouche est un pli du papier, sa coiffe lui sert de sourcils"""
    zb=1.335; bo=t.prend('bouche levre'); t.pousse('jaw',bo,lambda p:(0,-.012*pente(zb+.02,zb-.05,p[2]),-.040*pente(zb+.02,zb-.05,p[2]))); t.pousse('jaw',t.prend('dent'),(0,-.002,.004))
    for s,air in COTES: t.pousse(air,bo,lambda p:(0,.006*pente(.05,.15,s*p[0]),.030*pente(.05,.15,s*p[0])))
    q=t.prend('coiffe ficelle bois',lambda lo,hi:lo[2]>1.82); t.pousse('browUp',q,(0,0,.022)); t.tourne('browTilt',q,(0,0,1.84),A_X,.16)
def glouglou(t):
    """son bec claque, ses sourcils et ses moustaches disent le reste"""
    t.tourne('jaw',t.prend('becbas'),(0,-.095,1.668),A_X,.26); t.tourne('jaw',t.prend('bec'),(0,-.095,1.706),A_X,-.06)
    for s,air in COTES:
        t.tourne(air,t.prend('barbe',lambda lo,hi:hi[2]<1.72 and s*(lo[0]+hi[0])>.08),(.042*s,-.180,1.676),A_Y,-s*.22)
        q=t.prend('barbe',lambda lo,hi:lo[2]>1.70 and s*(lo[0]+hi[0])>.08); o=(.060*s,-.15,1.84); t.pousse('browUp',q,(0,0,.014)); t.tourne('browTilt',q,o,A_Y,-s*.26)

# bouches peintes, au modele : hauteur du trait au milieu, demi-largeur, courbure (z = h + c x2), pente, agrandissement du dessin, matieres
BOUCHES=dict(broutille=(1.644,.081,1.15,0,2.1,'peau'),cagouille=(1.662,.062,2.4,.055,1.8,'chair'),coprin=(1.652,.028,-1.2,.10,1.0,'pied'),hortense=(1.690,.032,5.5,0,1.0,'urne'),piquant=(1.690,.038,-5.5,0,1.1,'vert'),vrac=(1.660,.034,3.2,.13,1.0,'peau'))
MZ=1.664   # la meme hauteur pour toutes, une fois a plat
def bouche(cid,t):
    """la fiche d'une bouche peinte (flat-face.ts) et les sommets de sa peau"""
    h,mw,c,k,big,pid=BOUCHES[cid]; mz=h+mw*mw*.42*c; low=1.66-mz+(MZ-1.66)*big
    face=[q for q in t.prend(pid,lambda lo,hi:lo[0]<-.06 and hi[0]>.06 and lo[1]<-.08 and lo[2]<mz and hi[2]>mz-.05)]
    q=[i for s in face for i in s if mz-.16*big<t.P[i][2]<mz+.13*big]
    return dict(mw=round(mw/big,5),mc=round(c*big,3),ms=0,lu=0,ll=0,dents=0,mz=MZ,slant=k),[big,round(low,5)],q
