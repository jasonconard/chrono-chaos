"""Les pancartes ou l'on ecrit soi-meme : plantee, qui se lit des deux cotes, et au mur ; une paire par univers.

Ce sont des objets du kit comme les autres, mais vierges : le jeu ecrit le texte par-dessus (src/app/render/signs-view.ts),
aux mesures de src/app/craft/signs.ts. La face a ecrire est claire, unie, et regarde le sud (z > 0) ; une plaque a le dos a z = 0."""
import math
import bpy
from western import Kit

def made(sc,name,f,sheet):
    """un objet fait ici : des boites, chacune d'une matiere, ou d'une image pour sa face sud ; « sheet » : sa planche (cell, SIGNS, HIGH)"""
    V=[];G=[];U=[]; high=getattr(sheet,'HIGH',1024)
    def put(q,mat):
        X,Y=sheet.cell(mat); w,h=math.dist(q[0],q[1]),math.dist(q[0],q[3]); u,v=min(62,w*32),min(62,h*32); C=[(X+1+a,Y+1+b) for a,b in((0,v),(u,v),(u,0),(0,0))]
        show(q,C)
    def show(q,C):
        V.extend((x,-z,y) for x,y,z in q); G.append(tuple(range(len(V)-4,len(V)))); U.extend(c for a,b in C for c in(a/1024,1-b/high))
    def box(lo,hi,mat,no=''): k=Kit(); k.box(lo,hi,'',no,cut=9); [put(q,mat) for q,_,_ in k.f]
    def image(x0,y0,x1,y1,z,sign): X,Y,w,h=sheet.SIGNS[sign]; show([(x0,y0,z),(x1,y0,z),(x1,y1,z),(x0,y1,z)],[(X+.5,Y+h-.5),(X+w-.5,Y+h-.5),(X+w-.5,Y+.5),(X+.5,Y+.5)])
    def stick(q,sign): X,Y,w,h=sheet.SIGNS[sign]; show(q,[(X+.5,Y+h-.5),(X+w-.5,Y+h-.5),(X+w-.5,Y+.5),(X+.5,Y+.5)])
    box.face=put; image.face=stick; f(box,image)   # (« box.face » : une face libre, pour ce qui est rond : fragiles.py ; « image.face » : une image de travers, a b c d dans le sens direct)
    me=bpy.data.meshes.new(name); me.from_pydata(V,[],G); me.uv_layers.new(name='UVMap').data.foreach_set('uv',U); c=me.color_attributes.new('Color','BYTE_COLOR','CORNER'); c.data.foreach_set('color',[1.0]*4*len(V)); me.color_attributes.active_color=c
    me.materials.append(next(m for m in bpy.data.materials if m.name=='planche')); me.update(); sc.collection.objects.link(bpy.data.objects.new(name,me))

def western_post(box,image):
    """un poteau, une planche claire tenue par deux tasseaux"""
    box((-.05,0,-.05),(.05,1.66,.05),'dark','B'); box((-.07,1.66,-.07),(.07,1.7,.07),'wood')
    box((-.56,1,-.075),(.56,1.54,.075),'white'); [box((-.6,y,-.085),(.6,y+.06,.085),'wood') for y in(.96,1.52)]
def western_wall(box,image):
    """la meme planche, a plat contre le mur, un clou a chaque coin"""
    box((-.6,-.27,0),(.6,.27,.045),'white','N'); [box((-.64,y,0),(.64,y+.06,.06),'wood','N') for y in(-.31,.25)]
    [box((x-.015,y-.015,.06),(x+.015,y+.015,.07),'iron','N') for x in(-.58,.58) for y in(-.28,.28)]
def tower_post(box,image):
    """un totem de hall : deux tubes, un panneau blanc sous un bandeau de couleur, un socle"""
    box((-.45,0,-.16),(.45,.03,.16),'metaldark','B'); [box((x-.02,.03,-.02),(x+.02,1.62,.02),'chrome','B') for x in(-.4,.4)]
    box((-.56,1,-.045),(.56,1.54,.045),'white'); box((-.56,1.54,-.05),(.56,1.62,.05),'blue')
def tower_wall(box,image):
    """une plaque de service : blanche, un bandeau, quatre entretoises"""
    box((-.6,-.27,.02),(.6,.27,.04),'white'); box((-.6,.27,.018),(.6,.34,.044),'blue'); [box((x-.02,y-.02,0),(x+.02,y+.02,.05),'chrome','N') for x in(-.55,.55) for y in(-.23,.305)]
def castle_post(box,image):
    """un poteau de bois, un panneau de parchemin sous un petit toit"""
    box((-.05,0,-.05),(.05,1.66,.05),'dark','B'); box((-.56,1,-.06),(.56,1.54,.06),'parchment'); [box((-.6,y,-.07),(.6,y+.05,.07),'wood') for y in(.96,1.53)]; box((-.66,1.6,-.13),(.66,1.66,.13),'slate')
def castle_wall(box,image):
    """un parchemin cloue sur une planche de fer"""
    box((-.64,-.31,0),(.64,.31,.03),'dark','N'); box((-.6,-.27,.03),(.6,.27,.045),'parchment','N'); [box((x-.03,y-.03,.03),(x+.03,y+.03,.06),'iron','N') for x in(-.58,.58) for y in(-.25,.25)]
def manor_post(box,image):
    """un ecriteau noir de jardin : deux piquets de fer a boule, un ovale trop serieux"""
    [box((x-.03,0,-.03),(x+.03,1.62,.03),'iron','B') for x in(-.62,.62)]; [box((x-.05,1.62,-.05),(x+.05,1.72,.05),'brass') for x in(-.62,.62)]
    box((-.59,.97,-.03),(.59,1.57,.03),'woodd'); box((-.56,1,-.045),(.56,1.54,.045),'cream')
def manor_wall(box,image):
    """une plaque de cuivre sur du bois sombre, quatre vis"""
    box((-.64,-.31,0),(.64,.31,.025),'woodd','N'); box((-.6,-.27,.025),(.6,.27,.045),'cream','N'); [box((x-.02,y-.02,.025),(x+.02,y+.02,.055),'brass','N') for x in(-.62,.62) for y in(-.29,.29)]
def alley_post(box,image):
    """un panneau de rue emaille : deux tubes, un cadre bleu, le blanc du milieu"""
    [box((x-.03,0,-.03),(x+.03,1.7,.03),'iron','B') for x in(-.5,.5)]; box((-.62,.95,-.03),(.62,1.59,.03),'blue'); box((-.57,1,-.04),(.57,1.54,.04),'white')
def alley_wall(box,image):
    """la meme plaque emaillee, au mur, quatre vis"""
    box((-.63,-.3,0),(.63,.3,.03),'blue','N'); box((-.58,-.25,.03),(.58,.25,.042),'white','N'); [box((x-.02,y-.02,.03),(x+.02,y+.02,.05),'chrome','N') for x in(-.605,.605) for y in(-.275,.275)]
def planet_post(box,image):
    """une tole claire boulonnee sur deux piquets rouilles"""
    [box((x-.035,0,-.035),(x+.035,1.7,.035),'rust','B') for x in(-.48,.48)]; box((-.62,.96,-.03),(.62,1.6,.03),'steel'); box((-.57,1.01,-.045),(.57,1.55,.045),'white')
    [box((x-.02,y-.02,-.06),(x+.02,y+.02,.06),'rust') for x in(-.595,.595) for y in(.99,1.57)]
def planet_wall(box,image):
    """la meme tole, au mur, bordee de rouille"""
    box((-.64,-.31,0),(.64,.31,.03),'rust','N'); box((-.59,-.26,.03),(.59,.26,.045),'white','N'); [box((x-.02,y-.02,.03),(x+.02,y+.02,.055),'steel','N') for x in(-.615,.615) for y in(-.285,.285)]
SIGNS=dict(planet=dict(pancarte=planet_post,plaque=planet_wall),alley=dict(pancarte=alley_post,plaque=alley_wall),manor=dict(pancarte=manor_post,plaque=manor_wall),castle=dict(pancarte=castle_post,plaque=castle_wall),western=dict(pancarte=western_post,plaque=western_wall),tower=dict(pancarte=tower_post,plaque=tower_wall))
