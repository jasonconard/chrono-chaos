"""Le desert de la Planete K : plantes, champignons, cristaux, os, cailloux, panneaux de bois, bestiole. Une fonction par piece."""
import math,random
from mathutils import Vector as V
from kit import *
Q=random.Random(41); R=Q.random
@piece('langues','Langues-de-sable (plante grasse)','désert')
def tongues(g,n=7,mat='tongue',r=.34,h=.34):
    for i in range(n):
        a=2*pi*i/n+R()*.4; l=r*(.7+.5*R()); u=V((cos(a),0,sin(a))); s=V((-sin(a),0,cos(a)))*.075; up=h*(.7+.5*R()); P=[V((0,-.03,0)),u*l*.45+V((0,up*.75,0)),u*l*.9+V((0,up,0)),u*l*1.25+V((0,up*.72,0))]; W=(.6,1.25,1,.1); c=V((0,.035,0))
        with g.on(kind='thin'):
            for j in range(3): a0,b0=P[j]-s*W[j],P[j]+s*W[j]; a1,b1=P[j+1]-s*W[j+1],P[j+1]+s*W[j+1]; g.quad(b0,P[j]-c,P[j+1]-c,b1,mat); g.quad(P[j]-c,a0,a1,P[j+1]-c,mat); g.quad(a0,b0,b1,a1,mat)
@piece('touffe','Touffe de crins','désert')
def tuft(g,n=9,h=.3):
    with g.on(kind='thin'):
        for i in range(n): a=2*pi*i/n+R(); l=.10+.16*R(); s=V((-sin(a),0,cos(a)))*.022; b=V((cos(a)*.05,-.02,sin(a)*.05)); t=V((cos(a)*l,h*(.6+.5*R()),sin(a)*l)); g.fan((b-s,b+s,t),'stem'); g.fan((b+s,b-s,t),'stem')
@piece('parasol','Champignon parasol','désert',True)
def parasol(g,h=3.4,r=1.7,mat='cap'):
    g.chain([(0,-.15,0),(.03,h*.3,.02),(-.04,h*.65,-.03),(0,h,0)],[.27,.19,.16,.2],'trunk',7,False); g.lathe((0,h-.06,0),[(.18,.0),(r*.62,-.10),(r,.04),(r*1.02,.13),(r*.80,.38),(r*.42,.58),(.02,.66)],mat,11,caps=(0,0)); g.lathe((0,h-.5,0),[(.17,0),(.40,-.05),(.44,.02),(.17,.09)],'under',8,caps=(0,0))
    with g.on(kind='thin'):
        for i in range(5): a=2*pi*i/5+R(); q=r*(.5+.35*R()); x,z=cos(a)*q,sin(a)*q; g.chain([(x,h-.12,z),(x*1.02,h-.42-.3*R(),z*1.02)],[.018,.03],'under',4,False)
@piece('petit-parasol','Petits parasols','désert')
def parasols(g,n=4,mat='cap'):
    with g.on(kind='thin'):
        for i in range(n): a=2*pi*i/n+R(); q=.10+.18*R(); h=.12+.17*R(); r=.07+.08*R(); x,z=cos(a)*q,sin(a)*q; g.chain([(x*.6,-.03,z*.6),(x,h,z)],[.028,.02],'trunk',4,False); g.lathe((x,h-.02,z),[(r,0),(r*.75,r*.45),(.01,r*.65)],mat,6,caps=(1,0),cap='under')
@piece('tuyaux','Plante à tuyaux','désert')
def pipes(g,n=5,h=1.5,mat='tongue2'):
    for i in range(n): a=2*pi*i/n+R()*.5; q=.10+.14*R(); H=h*(.5+.5*R()); x,z=cos(a)*q,sin(a)*q; g.chain([(x*.6,-.1,z*.6),(x*1.2,H*.5,z*1.2),(x*1.9,H,z*1.9)],[.07,.095,.13],mat,6,False); g.fan([(x*1.9+.125*cos(2*pi*k/6),H-.02,z*1.9-.125*sin(2*pi*k/6)) for k in range(6)],'flesh')
@piece('cristaux','Cristaux luisants','désert',True)
def crystals(g,w=1.2,h=1.2,d=1.2,n=6,mat='crystal',glow=(.55,.30,.95)):
    with g.on(glow=glow):
        for i in range(n):
            a=2*pi*i/n+.6*R(); q=0 if i==0 else .30; H=h*(1 if i==0 else .45+.42*R()); r=min(w,d)*(.17 if i==0 else .11+.05*R()); x,z=cos(a)*q*w,sin(a)*q*d; lean=V((cos(a)*.10*(i>0),0,sin(a)*.10*(i>0))); b=V((x,-.1,z)); t=V((x,H*.80,z))+lean; e=V((x,H,z))+lean*1.3; rows=[[p+V((cos(2*pi*k/5+i),0,-sin(2*pi*k/5+i)))*rr for k in range(5)] for p,rr in((b,r*.85),(t,r))]
            for k in range(5): g.quad(rows[0][k],rows[0][(k+1)%5],rows[1][(k+1)%5],rows[1][k],mat); g.fan((rows[1][k],rows[1][(k+1)%5],e),mat)
@piece('eclats','Éclats de cristal','désert')
def shards(g,n=5,mat='crystal',glow=(.5,.28,.85)):
    with g.on(glow=glow,kind='thin'):
        for i in range(n): a=2*pi*i/n+R(); q=.08+.22*R(); g.spike((cos(a)*q,-.03,sin(a)*q),(cos(a)*q*1.5,.10+.18*R(),sin(a)*q*1.5),.045,mat,4)
@piece('caillou','Caillou','désert')
def pebble(g,r=.22,mat='dirt'):
    P=[V((cos(2*pi*i/6)*r*(.8+.4*R()),-.04,-sin(2*pi*i/6)*r*(.8+.4*R()))) for i in range(6)]; T=[p*.62+V((0,r*(.55+.25*R()),0)) for p in P]
    with g.on(kind='thin'): [g.quad(P[i],P[(i+1)%6],T[(i+1)%6],T[i],mat) for i in range(6)]; g.fan(T,mat)
@piece('cairn','Cairn (repère de chemin)','désert')
def cairn(g):
    y=0
    for r in(.22,.18,.13,.09):
        with g.move(0,y,0,R()*90): g.lathe((0,-.03 if y==0 else 0,0),[(r*.8,0),(r,r*.3),(r*.75,r*.62)],'dirt',6)
        y+=r*.6
@piece('cote','Côte géante','désert',True)
def rib(g,h=2.1,span=3.1):
    """un arceau : ses deux pieds sont a z = -span/2 et +span/2"""
    m=9; g.chain([(.10*sin(pi*i/m),-.15+(h+.15)*sin(pi*i/m)**.6,span/2*cos(pi*i/m)*(1+.02*sin(2*pi*i/m))) for i in range(m+1)],[.17,.15,.125,.115,.12,.12,.115,.125,.15,.17],'bone',6)
@piece('crane','Crâne de bête','désert',True)
def skull(g,w=2.2,h=1.5,d=2.0):
    """le museau vers l'ouest"""
    secs=[(-w/2,.30,.42,.22),(-w*.36,.40,.62,.32),(-w*.12,.46,.78,.42),(w*.12,.86,1.30,.78),(w*.34,.98,1.48,.80),(w*.5,.70,1.05,.60)]; rows=[]
    for x,wd,top,mid in secs: k=d/2*wd; H=h*top/1.48; rows.append([V((x,-.08,k*.8)),V((x,H*.55,k)),V((x,H*.86,k*.72)),V((x,H,0)),V((x,H*.86,-k*.72)),V((x,H*.55,-k)),V((x,-.08,-k*.8))])
    for a,b in zip(rows,rows[1:]): [g.quad(a[i],b[i],b[i+1],a[i+1],'bone') for i in range(6)]
    g.fan(rows[0],'flesh'); g.fan(rows[-1][::-1],'bone')
    for s in(-1,1): g.lathe((w*.02,h*.60,s*d*.34),[(.22,0),(.20,.11),(.12,.05)] if s>0 else [(.12,-.05),(.20,-.11),(.22,0)],'soot',7,'z',caps=(1,1)); g.chain([(w*.38,h*.8,s*d*.34),(w*.48,h*1.02,s*d*.44),(w*.40,h*1.25,s*d*.40)],[.11,.08,.02],'horn',5,False); [g.spike((-w*.46+i*.16,.24,s*(.16+i*.03)*d/2*1.6),(-w*.46+i*.16,.0,s*(.17+i*.03)*d/2*1.6),.045,'horn') for i in range(4)]
@piece('vertebre','Vertèbre','désert')
def vertebra(g):
    g.lathe((-.12,.08,0),[(.13,0),(.10,.12),(.13,.24)],'bone',7,'x'); g.spike((0,.14,0),(.05,.34,0),.05,'bone'); [g.spike((0,.09,0),(0,.16,s*.26),.045,'bone') for s in(-1,1)]
@piece('panneau','Panneau de bois','désert')
def board(g,sign='arch',w=1.5,h=.56,y=1.9,double=True):
    [g.bar((x,-.2,0),(x,y+h+.08,0),.045,'wood') for x in(-w*.36,w*.36)]; g.box((-w/2-.04,y-.04,.045),(w/2+.04,y+h+.04,.10),'wood'); g.poster(sign,'z',.10,1,0,y,h,w=w); double and (g.box((-w/2-.04,y-.04,-.10),(w/2+.04,y+h+.04,-.045),'wood'),g.poster(sign,'z',-.10,-1,0,y,h,w=w))
@piece('oeuf','Œufs pondus dans le sable','désert')
def eggs(g,n=4):
    with g.on(kind='thin'): [g.ball((cos(2*pi*i/n)*.16,.08,sin(2*pi*i/n)*.16),.11+.03*R(),'pearl',7,5,1.25) for i in range(n)]
def critter(g):
    """le grignotin : une boule de crin a six pattes, deux yeux au bout de tiges. Pattes : sway > 0 ; tete vers +z"""
    g.lathe((0,.13,0),[(.02,0),(.13,.03),(.19,.11),(.17,.20),(.09,.27),(.01,.29)],'fur',9,caps=(0,0)); g.lathe((0,.16,.12),[(.10,0),(.085,.07),(.03,.10)],'skin',7,'z',caps=(0,1))
    for s in(-1,1): g.chain([(s*.05,.33,.10),(s*.08,.46,.14)],[.017,.013],'skin',4,False); g.ball((s*.08,.49,.145),.045,'white',7,5); g.ball((s*.082,.495,.178),.022,'black',5,4); g.spike((s*.02,.38,-.05),(s*.05,.49,-.12),.03,'fur')
    for i in range(6): s=1 if i%2 else -1; z=(i//2-1)*.11; g.sway=lambda p,i=i:(.1 if i in(0,3,4) else .6)+.3*(p.y<.09); g.chain([(s*.12,.17,z),(s*.23,.20,z*1.3),(s*.27,.0,z*1.5)],[.022,.018,.012],'skin',4,False)
    g.sway=0; g.lathe((0,.155,.215),[(.022,0),(.012,.02)],'black',5,'z')
def glider(g):
    """la raie des vents, loin dans le ciel : sway = distance au corps"""
    g.sway=lambda p:min(1,abs(p.x)/2.2)
    for s in(-1,1):
        P=[V((0,0,1.0)),V((s*.9,.0,.55)),V((s*2.2,.0,-.35)),V((s*.8,0,-.45)),V((0,0,-.8))]; [(g.fan(q,'dark'),g.fan(q[::-1],'membrane2')) for q in((P[0],P[1],P[3]),(P[0],P[3],P[4]),(P[1],P[2],P[3]))]
    g.sway=0; g.chain([(0,.02,1.1),(0,.08,.3),(0,.04,-.8),(0,0,-2.4)],[.05,.16,.09,.01],'dark',5,False)
