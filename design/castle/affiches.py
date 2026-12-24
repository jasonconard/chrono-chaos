"""Les ecriteaux, tentures et portraits ajoutes a Froidecuisse, et quelques matieres. Appele par atlas.py."""
import math
from planche import Painter
WOOD,INK,RED,GOLD='#6a4a36','#3a2418','#a32a34','#e6b24c'
def paint(im,signs,noise,font,cell,mul,h,N):
    slab=lambda s:font(s,'Rockwell.ttc'); p=Painter(im,signs,noise,slab); q=Painter(im,signs,noise,font)
    cell('puddle',lambda x,y:mul(h('#30364e'),1.9 if N(x//7,y//2)>.93 else .9+.14*N(x,y,6))); cell('hide',lambda x,y:mul(h('#8f6a52'),.84+.18*N(x,y,4)+.06*N(x,y))); cell('mane',lambda x,y:mul(h('#3a2a2c'),.72+.5*N(x//2,y//9))); cell('feather',lambda x,y:mul(h('#f0ebe2'),.74 if (x+(y//6%2)*4)%8==0 and y%6>2 else .94+.08*N(x,y,2)))
    cell('web',lambda x,y:mul(h('#c8c6d4'),.9+.1*N(x,y,2))); cell('canvas',lambda x,y:mul(h('#e4dac6'),.9+.07*((x+y)%2)+.06*N(x,y,5))); cell('stone',lambda x,y:mul(h('#8d8a9c'),.86+.2*N(x,y,4)+.06*N(x,y))); cell('track',lambda x,y:mul(h('#5a4a44'),.7+.5*N(x,y,3))); cell('paper',lambda x,y:mul(h('#8a7a62') if y%5 in(1,2) and x%32>2 and N(x,y)>.25 else h('#dccfa8'),.95+.06*N(x,y,4)))
    cell('snow',lambda x,y:mul(h('#dfe8f6'),.92+.10*N(x,y,6)+.03*N(x,y))); cell('carrot',lambda x,y:mul(h('#e0803a'),.72 if y%9==0 and N(x,y)>.3 else .95+.06*N(x,y))); cell('straps',lambda x,y:mul(h('#8a2f3a') if (x//8+y//8)%2 else h('#e8dcc4'),.92+.1*N(x,y,2)))
    def sheet(n,rows,frame='#a88a58',c='#e6d6a8',y0=None,gap=3): p.fill(n,c,.14,3,frame,2); p.worn(n); p.lines(n,rows,y0,gap,INK)
    def board(n,rows,c=WOOD,gap=4,ink='#f6e3b0'): p.planks(n,c,11,'#33221c'); q.lines(n,rows,None,gap,ink,shade='#24140a')
    sheet('garde',[('TOUR DE GARDE',12,RED),('lundi : Gontran',10),('mardi : Gontran',10),('mercredi : Gontran',10),('jeudi : Gontran',10),('(il insiste)',9),('week-end : l’oie',10,RED)]); sheet('quetes',[('QUÊTES DU JOUR',12,RED),('sauver la princesse',10),('(elle ne veut pas)',9),('trouver le Graal',10),('(ou une tasse)',9),('sortir la poubelle',10),('URGENT',11,RED)])
    sheet('ordre',[('AU BANQUET',12,RED),('ne pas jeter les os',9),('sur les invités.',9),('Ni les invités',9),('sur les os.',9)]); sheet('avis',[('AVIS DES HÔTES',11,RED),('« humide »  **',10),('« très calme »  ***',10),('« on reste »  *****',10)])
    p.fill('dragon','#e6d6a8',.14,3,'#a88a58',2); p.worn('dragon'); p.lines('dragon',[('PERDU',16,RED)],6); p.oval('dragon',28,40,66,66,'#5f9a58'); p.oval('dragon',56,28,80,48,'#5f9a58'); p.oval('dragon',66,33,71,38,'#ffffff'); p.rect('dragon',69,35,70,37,'#141010'); [p.poly('dragon',[(32+i*8,42),(36+i*8,32),(40+i*8,42)],'#e8b43a') for i in range(3)]; p.poly('dragon',[(30,56),(12,48),(20,64),(32,64)],'#5f9a58'); [p.rect('dragon',a,64,a+5,72,'#5f9a58') for a in(36,54)]; p.lines('dragon',[('répond à « Kiki »',10),('aime les jambes',10)],78,4)
    board('huile',[('HUILE TIÈDE',18,'#ffd0a0'),('(restrictions)',12)],'#7a2f2a'); board('mer',[('VUE SUR MER',18),('après trois montagnes',12)]); board('secret',[('PASSAGE SECRET',15),('bouché, désolé',12)]); board('cuvee',[('CUVÉE DU ROI',17),('foulée sans chaussettes',11)],'#5a2a3a'); board('assaut',[('ASSAUT REPORTÉ',15),('cause : pluie',12)],'#3a4a6a'); board('fumier',[('ENGRAIS ROYAL',14),('servez-vous',11)])
    board('course',[('CHEVAL DE COURSE',14),('n’a jamais couru',11)]); board('chut',[('CHUT !',20)],'#4a3a6a'); sheet('retard',[('EN RETARD',12,RED),('de 114 ans.',10),('amende :',9),('un royaume',11)]); board('conge',[('FANTÔME',16,'#d8d8ff'),('en congé',13,'#d8d8ff')],'#3a3a5a'); sheet('recette',[('SOUPE',13,RED),('eau',10),('reste de soupe',10),('courage',10)]); sheet('exvoto',[('MERCI',13,RED),('pour la',10),('deuxième part',10)],GOLD)
    board('sortie',[('SORTIE',17),('sur dossier',12)]); board('rat',[('NE PAS NOURRIR',12),('les rats',13),('(ils cuisinent)',11)]); board('soupe',[('SOUPE',17)],'#3a4438'); sheet('labo',[('JOURS SANS',12),('EXPLOSION :',12),('0',26,RED)])
    p.fill('baton','#5a566c',.2,3)
    for k in range(3): [p.line('baton',[(8+k*23+i*4,14+k*2),(7+k*23+i*4,34+k*2)],'#cfc8d8') for i in range(4)]; p.line('baton',[(5+k*23,32+k*2),(24+k*23,16+k*2)],'#cfc8d8')
    p.lines('baton',[('… je crois',9,'#cfc8d8')],46)
    p.fill('cible','#c8a672',.12,2); [p.oval('cible',a,a,63-a,63-a,c) for a,c in((2,'#c83c34'),(10,'#f4efe4'),(18,'#c83c34'),(26,'#ffd84a'))]
    # ---- ecus
    for n,a,b in(('ecu1','#a02a3c','#e0ad3c'),('ecu2','#34549a','#dff2ff'),('ecu3','#4f7a52','#f4efe4')):
        x,y,w,hh=signs[n]; p.fill(n,'#4a4654',.05); P=[(3,3),(52,3),(52,34),(44,50),(28,61),(12,50),(3,34)]; p.poly(n,P,GOLD); p.poly(n,[(6,6),(49,6),(49,33),(42,47),(28,57),(14,47),(6,33)],a)
        if n=='ecu1': p.poly(n,[(20,44),(26,48),(31,34),(26,32)],'#fff4e0'); p.oval(n,14,42,22,50,'#fff4e0'); p.oval(n,20,12,42,36,'#d9803c'); p.oval(n,24,15,31,22,'#f0a868')
        if n=='ecu2': [p.line(n,[(28-18*math.cos(k*math.pi/3+.52),30-18*math.sin(k*math.pi/3+.52)),(28+18*math.cos(k*math.pi/3+.52),30+18*math.sin(k*math.pi/3+.52))],b,3) for k in range(3)]
        if n=='ecu3': p.oval(n,14,28,38,46,b); p.rect(n,32,16,36,34,b); p.oval(n,30,10,41,20,b); p.poly(n,[(40,13),(48,16),(40,18)],'#e8a030')
    # ---- portraits : le cousin, la tante, la cuisse d'honneur
    def head(n,bg,skin): p.fill(n,bg,.3,6); p.poly(n,[(8,80),(14,58),(50,58),(56,80)],'#3a2f4a'); p.oval(n,18,20,46,58,skin)
    head('por7','#3a5a5a','#e2b08a'); p.rect('por7',14,18,50,28,'#a8b2c8'); p.poly('por7',[(18,18),(32,4),(46,18)],'#a8b2c8'); p.rect('por7',30,20,34,46,'#a8b2c8'); [p.rect('por7',a,34,a+4,37,'#141010') for a in(23,38)]; p.oval('por7',28,46,36,52,'#a83a3a')
    head('por8','#5a3a4a','#f0c8a8'); p.oval('por8',8,4,56,30,'#e8e0d0'); p.oval('por8',12,2,30,20,'#e8e0d0'); p.oval('por8',34,2,52,20,'#e8e0d0'); p.oval('por8',19,24,45,56,'#f0c8a8'); [p.line('por8',[(a,34),(a+6,36)],'#141010',2) for a in(23,35)]; p.rect('por8',26,46,38,47,'#a32a34'); [p.oval('por8',22+i*5,58,27+i*5,63,'#f4f0ff') for i in range(4)]
    p.fill('por9','#8a7a4a',.3,6); p.poly('por9',[(16,68),(24,74),(34,54),(28,48)],'#fff4e0'); p.oval('por9',10,64,20,74,'#fff4e0'); p.oval('por9',20,16,54,56,'#c8703a'); p.oval('por9',26,20,38,32,'#e8a060')
    for n in('por7','por8','por9'): x,y,w,hh=signs[n]; p.d.rectangle((x,y,x+w-1,y+hh-1),outline=GOLD,width=3)
    p.fill('nature','#3a2f3a',.2,5,GOLD,4); p.rect('nature',4,46,91,59,'#6a4a36'); p.oval('nature',14,24,48,50,'#c8703a'); p.poly('nature',[(44,40),(64,46),(62,50),(44,46)],'#fff4e0'); p.oval('nature',66,30,84,48,'#8a2f3a'); p.rect('nature',72,22,78,34,'#4f7a52'); p.lines('nature',[('le modèle fut mangé',8,'#e8dcc0')],50)
    # ---- tentures
    def cloth(n,bg): x,y,w,hh=signs[n]; p.fill(n,bg,.22,2); p.d.rectangle((x,y,x+w-1,y+hh-1),outline='#c89a3c',width=4); p.d.rectangle((x+6,y+6,x+w-7,y+hh-7),outline='#7a2f3a')
    cloth('banquet','#4a3a4e'); p.rect('banquet',22,58,202,66,'#8a5f3a'); [p.rect('banquet',a,66,a+5,84,'#6a4a36') for a in(30,108,190)]
    for i,(a,c,t) in enumerate(((30,'#a02a3c',0),(62,'#34549a',1),(98,'#e0ad3c',2),(134,'#4f7a52',0),(168,'#7a4aa0',1))): p.poly('banquet',[(a,58),(a+4,40),(a+20,40),(a+24,58)],c); p.oval('banquet',a+4,22,a+20,42,'#e2b08a'); p.rect('banquet',a+8,30,a+9,31,'#141010'); p.rect('banquet',a+15,30,a+16,31,'#141010'); (p.poly('banquet',[(a+4,24),(a+6,14),(a+12,20),(a+18,14),(a+20,24)],GOLD) if t==2 else p.oval('banquet',a+9,35,a+15,39,'#7a2f2a') if t else p.rect('banquet',a+8,37,a+16,38,'#7a2f2a'))
    [p.oval('banquet',a,48,a+14,58,'#c8703a') for a in(52,122,156)]; [p.rect('banquet',a,50,a+5,58,GOLD) for a in(88,148)]; p.oval('banquet',36,70,58,82,'#9a8a7a'); p.oval('banquet',52,66,64,76,'#9a8a7a')
    cloth('oies','#3f5a5a'); [p.oval('oies',a,20,a+24,34,'#c8dce8') for a in(20,130)]
    for a in(24,66,108): p.oval('oies',a,48,a+30,68,'#f4efe4'); p.line('oies',[(a+26,56),(a+34,34)],'#f4efe4',5); p.oval('oies',a+29,28,a+40,38,'#f4efe4'); p.poly('oies',[(a+39,31),(a+47,34),(a+39,36)],'#e8a030'); p.oval('oies',a+29,24,a+40,31,'#a8b2c8'); p.line('oies',[(a+8,60),(a+44,46)],'#8a5f3a',2); p.rect('oies',a+12,68,a+13,80,'#e8a030'); p.rect('oies',a+19,68,a+20,80,'#e8a030')
    p.rect('oies',164,44,170,80,'#a8b2c8'); p.oval('oies',160,30,174,46,'#e2b08a'); p.poly('oies',[(156,80),(162,58),(172,58),(180,80)],'#a8b2c8')
