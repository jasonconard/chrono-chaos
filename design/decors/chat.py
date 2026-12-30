"""Le chat noir : assis sans tete ni queue, que le jeu bouge a part (src/app/render/cats-show.ts). Sert a Bourbon Alley et a Karaoke-cho."""
from kit import *
@piece('chat-ruelle','Chat noir assis (tête et queue mobiles)','animaux')
def alleycat(g): 
    g.chain([(0,.07,-.12),(0,.14,-.07),(0,.26,.0),(0,.36,.05)],[.10,.125,.095,.06],'black',8); [g.chain([(s*.05,.24,.06),(s*.055,.1,.1),(s*.055,.02,.12)],[.04,.027,.03],'black',5) for s in(-1,1)]; [g.ball((s*.09,.07,-.03),.075,'black',6,4) for s in(-1,1)]; g.lathe((0,.34,.05),[(.066,0),(.066,.02)],'red',8,caps=(0,0))
@piece('tete-chat','Tête de chat (mobile)','animaux')
def cathead(g):
    g.ball((0,.06,.02),.085,'black',8,5,.9); [g.spike((s*.05,.1,.0),(s*.07,.2,-.01),.035,'black') for s in(-1,1)]; g.ball((0,.035,.09),.03,'rubber',5,3)
    with g.on(glow=(1.5,1.35,.3)): [g.box((s*.036-.014,.062,.09),(s*.036+.014,.086,.102),'yellow') for s in(-1,1)]
@piece('queue-chat','Queue de chat (mobile)','animaux')
def cattail(g): g.chain([(0,0,0),(.03,-.01,-.12),(.1,.03,-.2),(.14,.12,-.2),(.11,.2,-.17)],[.028,.027,.025,.022,.012],'black',5)
