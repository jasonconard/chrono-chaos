"""Les affiches, reclames, tableaux et ecriteaux de Trou-les-Mouches, et quelques matieres de plus. Appele par atlas.py."""
import math
from planche import Painter
BROWN,RED,CREAM='#3a2214','#a83226','#ead9ae'
def paint(im,signs,noise,font,cell,mul,h,N):
    p=Painter(im,signs,noise,font)
    # ---- matieres
    cell('hide',lambda x,y:mul(h('#9a5f38'),.84+.18*N(x,y,4)+.06*N(x,y))); cell('mane',lambda x,y:mul(h('#3a2618'),.72+.5*N(x//2,y//9)))
    cell('pig',lambda x,y:mul(h('#e8a08c'),.92+.1*N(x,y,4)) if N(x,y,7)<.84 else mul(h('#8a5a48'),.9+.1*N(x,y))); cell('pink',lambda x,y:mul(h('#d9776e'),(.80 if y%8==0 else .97)+.05*N(x,y)))
    cell('feather',lambda x,y:mul(h('#f4eee0'),.72 if (x+(y//6%2)*4)%8==0 and y%6>2 else .94+.08*N(x,y,2))); cell('melon',lambda x,y:mul(h('#3f7a3c') if (x+int(3*math.sin(y/5)))%16<9 else h('#8fc05a'),.9+.14*N(x,y,2))); cell('rind',lambda x,y:mul(h('#e0503f'),.92+.1*N(x,y,2)) if N(x,y,2)<.93 else h('#2a1a14'))
    cell('paper',lambda x,y:mul(h('#8a7a62') if y%5 in(1,2) and x%32>2 and N(x,y)>.25 else h('#dccfa8'),.95+.06*N(x,y,4))); cell('track',lambda x,y:mul(h('#c4834a'),.90+.12*N(x,y,3)+.05*N(x,y))); cell('jean',lambda x,y:mul(h('#46628a'),.84+.12*((x+y)%2)+.1*N(x,y,4))); cell('web',lambda x,y:mul(h('#d8d2c4'),.9+.1*N(x,y,2)))
    # ---- avis de recherche
    def wanted(n,who,crime,prize,face):
        p.fill(n,CREAM,.14,3,'#a88a58',2); p.worn(n); p.lines(n,[('RECHERCHÉ' if who[-1]!='*' else 'RECHERCHÉE',14)],5); p.rect(n,24,22,71,64,'#c9b184','#6a4a2c'); face(n); at=p.lines(n,[(who.rstrip('*'),12,RED)],68); p.lines(n,[(t,10) for t in crime]+[(prize,13)],at+3,3)
    def pepe(n): p.oval(n,35,30,60,58,'#d9a27a'); p.rect(n,30,32,65,35,'#5a3318'); p.rect(n,37,24,58,32,'#5a3318'); p.oval(n,43,44,52,53,'#e0503f'); p.rect(n,40,40,42,42,'#241c1c'); p.rect(n,53,40,55,42,'#241c1c'); p.rect(n,36,55,59,63,'#e8e0d0')
    def dolly(n): p.oval(n,30,26,65,60,'#c8752f'); p.oval(n,36,32,59,59,'#efc4a0'); p.line(n,[(40,42),(44,43)],'#241c1c',2); p.line(n,[(51,43),(55,42)],'#241c1c',2); p.rect(n,41,49,54,54,'#7a1a1a'); p.rect(n,43,49,45,52,'#ffffff'); p.rect(n,51,49,53,52,'#ffffff')
    def minou(n): p.poly(n,[(33,36),(34,24),(43,33)],'#6a625c'); p.poly(n,[(62,36),(61,24),(52,33)],'#6a625c'); p.oval(n,32,30,63,60,'#7a726a'); p.oval(n,38,40,44,47,'#e8d84a'); p.oval(n,51,40,57,47,'#e8d84a'); p.rect(n,41,41,42,46,'#141010'); p.rect(n,54,41,55,46,'#141010'); p.poly(n,[(45,49),(50,49),(47,52)],'#d9776e'); [p.line(n,[(47,51),(e,49+k)],'#e8e0d0') for e in(27,68) for k in(0,4)]
    def nobody(n): p.line(n,[(24,22),(71,64)],'#8a6a44'); p.line(n,[(71,22),(24,64)],'#8a6a44')
    wanted('pepe','PÉPÉ RHUME',('éternue pendant','les hold-up'),'12 $',pepe); wanted('dolly','DOLLY DEUX-DENTS*',('a mordu','un banquier'),'5 $ + dentier',dolly); wanted('minou','LE CHAT DU MAIRE',('a tout vu,','ne dit rien'),'100 $',minou); wanted('cadre','LE PORTRAIT',('de cette','affiche'),'0,50 $',nobody)
    # ---- le saloon
    p.planks('haricots','#33403a',9,'#8a5a34'); p.lines('haricots',[('CE SOIR',13,'#ffd88a'),('haricots',12,'#f4efe4'),('DEMAIN',13,'#ffd88a'),('haricots',12,'#f4efe4'),('DIMANCHE',13,'#ffd88a'),('surprise',12,'#f4efe4'),('(haricots)',10,'#b8c8b0')],None,4)
    p.fill('crachat','#e8c878',.1,3,RED,3); p.worn('crachat'); p.lines('crachat',[('GRAND',12),('CONCOURS',15,RED),('de crachat',13)],8,3); p.oval('crachat',37,50,58,58,'#8a5a34'); p.rect('crachat',35,56,60,72,'#d9a441'); p.oval('crachat',32,70,63,78,'#d9a441'); p.lines('crachat',[('samedi, 20 h',11),('prévoir',10),('un parapluie',10)],80,2)
    for n,f in(('borgne',1),('fondateur',0)):
        p.fill(n,'#4a5a4a' if f else '#6a4a3a',.2,5,'#d9a441',4)
        if f: p.rect(n,28,28,47,88,'#5f9a4e'); p.oval(n,28,18,47,38,'#5f9a4e'); p.rect(n,14,46,20,62,'#5f9a4e'); p.rect(n,14,58,30,63,'#5f9a4e'); p.rect(n,55,38,61,56,'#5f9a4e'); p.rect(n,45,52,61,57,'#5f9a4e'); [p.line(n,[(x,24),(x,88)],'#3f7038') for x in(33,38,43)]; p.line(n,[(26,26),(50,36)],'#141010',2); p.rect(n,29,29,36,36,'#141010'); p.rect(n,40,31,43,34,'#ffffff'); p.rect(n,42,32,43,34,'#141010'); p.line(n,[(33,46),(42,44)],'#141010',2)
        else: p.poly(n,[(10,92),(18,66),(58,66),(66,92)],'#2a2a3a'); p.oval(n,20,24,56,70,'#4a4a52'); p.oval(n,14,28,36,52,'#a83226'); p.oval(n,40,28,62,52,'#a83226'); [p.line(n,[(a,30),(a,50)],'#d9776e') for a in(20,25,30,46,51,56)]; p.rect(n,24,14,52,24,'#1c1616'); p.rect(n,16,22,60,26,'#1c1616'); p.line(n,[(38,56),(38,68)],'#141010',2)
    p.fill('desert','#e8a868',.08,6,'#d9a441',4); p.rect('desert',4,50,115,79,'#d08a4a'); p.oval('desert',72,14,96,38,'#ffe0a0'); p.poly('desert',[(8,52),(16,28),(36,28),(44,52)],'#a8583a'); p.rect('desert',88,40,93,68,'#4f8a46'); p.lines('desert',[('sable, huile sur toile',8,'#6a3a1c')],70)
    p.fill('bataille','#8fa8b8',.1,6,'#d9a441',4); p.rect('bataille',4,48,115,75,'#7a9a56'); [(p.oval('bataille',a,40,a+16,54,'#f4eee0'),p.oval('bataille',a+11,32,a+20,42,'#f4eee0'),p.rect('bataille',a+14,29,a+17,32,'#c83c34'),p.line('bataille',[(a+7,54),(a+6,62)],'#d9a441'),p.poly('bataille',[(a+20,36),(a+25,38),(a+20,40)],'#d9a441')) for a in(16,46,78)]; p.lines('bataille',[('la charge des 3 poules',8,'#2a3a1c')],66)
    p.fill('roue','#6a4028',.2,4); sx,sy=64,64; T=['PERDU','RIEN','PERDU','1 SOU','PERDU','ZUT','PERDU','PRESQUE']; C=['#c83c34','#ead9ae','#3a6fb8','#e8b43a','#c83c34','#ead9ae','#3a6fb8','#4f9a58']
    for k in range(8): a0=k*math.pi/4-math.pi/8; P=[(sx,sy)]+[(sx+61*math.cos(a0+j*math.pi/16),sy+61*math.sin(a0+j*math.pi/16)) for j in range(5)]; p.poly('roue',P,C[k])
    x,y,_,_=signs['roue']
    from PIL import Image,ImageDraw
    for k in range(8):
        t=Image.new('L',(128,128)); e=ImageDraw.Draw(t); e.fontmode='1'; f=font(11 if len(T[k])<7 else 9); e.text((64+20,64-7),T[k],font=f,fill=255); t=t.rotate(-k*45,resample=Image.NEAREST,center=(64,64)); im.paste('#241c1c',(x,y),t)
    p.d.ellipse((x+2,y+2,x+125,y+125),outline='#e2ac48',width=4); p.oval('roue',54,54,74,74,'#e2ac48','#6a4028')
    # ---- la banque
    p.planks('holdup','#e8dcc0',12,'#5a3318'); p.lines('holdup',[('HOLD-UP :',15,RED),('prenez un ticket',12),('et attendez',12),('votre tour',12)],None,5); p.fill('ticket','#e8b43a',.08,3,'#8a5a1c',2); p.lines('ticket',[('GUICHET',11),('FERMÉ',16,RED),('pour cause de trou',9)],None,4)
    # ---- shérif
    p.fill('peche','#e9dcb4',.12,3,'#a88a58'); p.worn('peche'); p.lines('peche',[('PARTI À LA PÊCHE',11,RED),('soyez sages.',12),('— le shérif',11)],12,6); p.planks('armes','#2f4a5e',9,'#e2ac48'); p.lines('armes',[('ARMES ICI',14,'#f6e3b0'),('(on a confiance)',10,'#c8d4dc')],None,6,shade='#101c26')
    p.fill('liege','#b98a54',.3,2,'#5a3318',4)
    for a,b,w,t,c in((10,10,40,34,'#efe4c8'),(58,14,34,28,'#e9d8a4'),(98,8,32,40,'#efe4c8'),(18,54,44,30,'#dccfa8'),(74,52,30,34,'#efe4c8')): p.rect('liege',a,b,a+w,b+t,c); [p.rect('liege',a+4,b+k,a+w-6,b+k,'#7a6a52') for k in range(6,t-3,5)]
    for A,B in(((30,12),(76,18)),((76,18),(114,12)),((114,12),(88,56)),((88,56),(40,58)),((40,58),(76,18))): p.line('liege',[A,B],'#c83c34')
    [p.rect('liege',a-1,b-1,a+1,b+1,'#c83c34') for a,b in((30,12),(76,18),(114,12),(88,56),(40,58))]
    p.fill('baton','#cfc6b4',.16,3)
    for k in range(3): [p.line('baton',[(8+k*23+i*4,14+k*2),(7+k*23+i*4,34+k*2)],'#4a443c') for i in range(4)]; p.line('baton',[(5+k*23,32+k*2),(24+k*23,16+k*2)],'#4a443c')
    p.lines('baton',[('… environ',9,'#4a443c')],46)
    # ---- barbier, église, hôtel, épicerie, grange, gare
    p.fill('tarifs','#f4efe4',.06,3,'#3a62a0',3); p.lines('tarifs',[('TARIFS',15,RED),('coupe : 2 sous',10),('barbe : 1 sou',10),('dent : 3 sous',10),('la bonne : 5',10),('oreille : offerte',10)],None,6); p.fill('diplome','#efe4c8',.08,3,'#d9a441',4); p.lines('diplome',[('DIPLÔME',13),('de barbier,',10),('mention « presque »',9)],14,5); p.oval('diplome',66,50,80,64,'#c83c34')
    p.planks('cantiques','#4a3222',10,'#8a5a34'); p.lines('cantiques',[('12',18,'#f4efe4'),('7',18,'#f4efe4'),('7 BIS',16,'#f4efe4')],None,6); p.planks('toit','#6a4a30',9,BROWN); p.lines('toit',[('POUR LE TOIT',10,'#f6e3b0'),('(et le bar)',9,'#d8c090')],None,5)
    p.fill('punaise','#f1e6cc',.08,3,'#5a3a72',4); p.lines('punaise',[('PUNAISE',12,'#5a3a72'),('DU MOIS',12,'#5a3a72')],9,3); p.oval('punaise',26,44,62,86,'#8a3a26','#3a1a14'); p.oval('punaise',34,36,54,50,'#5a2418'); [p.line('punaise',[(a,52+k*11),(b,48+k*13)],'#3a1a14',2) for k in range(3) for a,b in((28,14),(60,74))]; p.line('punaise',[(44,48),(44,85)],'#3a1a14'); p.lines('punaise',[('Germaine',11)],93)
    p.fill('comprises','#f1e6cc',.08,3,'#5a3a72',2); p.lines('comprises',[('PUNAISES COMPRISES',10,'#5a3a72'),('petit déjeuner en sus',9)],None,6); p.fill('insecte','#f1e6cc',.08,3,'#8a5a34',2); p.lines('insecte',[('NE PAS',10,RED),('NOURRIR',12,RED),('le matelas',10)],None,5)
    p.fill('presque','#4a6a3a',.14,4,'#e8d8a0',4); p.lines('presque',[('ON A',15,'#f6e3b0'),('PRESQUE TOUT',22,'#ffd88a'),('sauf ce que vous cherchez',10,'#e8e0c0')],None,6,shade='#1c2c14'); p.planks('prix','#e8dcc0',11,BROWN); p.lines('prix',[('HARICOTS',11,RED),('1 sou',10),('sans cailloux',10),('3 sous',10)],None,4)
    p.planks('rosalie','#7a4e2e',10,BROWN); p.lines('rosalie',[('ROSALIE',14,'#f6e3b0'),('mord le jeudi',9,'#d8c090')],None,3,shade=BROWN); p.planks('foin','#d8b060',9,BROWN); p.lines('foin',[('FOIN FRAIS',14),('de la semaine dernière',9)],None,5); p.planks('poules','#e8dcc0',9,BROWN); p.lines('poules',[('POULES EN',10),('LIBERTÉ (hélas)',10)],None,3)
    p.fill('horaires','#efe4c8',.1,3,'#2f4a5e',3); p.lines('horaires',[('HORAIRES',14,'#2f4a5e'),('train de 8 h :',10),('vers midi',11,RED),('train de midi :',10),('demain',11,RED),('train de demain :',10),('demandez à Rosalie',9,RED)],None,5)
    p.planks('compagnie','#8a3a26',12,BROWN); p.lines('compagnie',[('C.F. DU PRESQUE-OUEST',19,'#f6e3b0'),('on arrive quand on arrive',10,'#ffd88a')],None,4,shade='#24100a'); p.fill('greve','#efe4c8',.1,3,BROWN); p.lines('greve',[('CHEVAUX',13,RED),('EN GRÈVE',13,RED),('voir Rosalie',10)],None,5)
    # ---- dehors
    p.planks('sirop','#d8b878',12,'#8a3226'); p.lines('sirop',[('SIROP DU DR FIÈVRE',24,'#8a2f22'),('guérit la toux, la goutte, les dettes',13),('et le lundi',13)],None,8); p.planks('eau','#e8dcc0',14,BROWN); p.lines('eau',[('EAU POTABLE',17,'#2f5a7a'),('(le mardi)',11)],None,5)
    p.planks('occupe','#7a5a3c',10,BROWN); p.lines('occupe',[('OCCUPÉ',14,'#f6e3b0'),('depuis 1874',10,'#ffd88a')],None,5,shade=BROWN); p.planks('reserve','#e8dcc0',9,BROWN); p.lines('reserve',[('PLACE RÉSERVÉE',9),('à qui lit ceci',9,RED)],None,5)
    for n,t in(('mine','MINE : 3 km'),('mer','MER : 1 200 km'),('bar','BAR : 12 pas')): p.planks(n,'#a87a4c',10,BROWN); p.lines(n,[(t,12)])
    p.planks('cloche','#6a4a30',9,BROWN); p.lines('cloche',[('NE PAS SONNER',9,'#f6e3b0'),('le curé dort',9,'#ffd88a')],None,4)
    for n,t in(('rip4',('MAUVAIS','PERDANT')),('rip5',('JE VOUS','L’AVAIS DIT'))): p.fill(n,'#b9b0a4',.18,2); p.lines(n,[(q,10,'#4a443c') for q in t],None,5)
    p.fill('cible','#c8a672',.12,2); [p.oval('cible',a,a,63-a,63-a,c) for a,c in((2,'#c83c34'),(10,'#f4efe4'),(18,'#c83c34'),(26,'#ffd84a'))]
    p.fill('journal','#e4d8b4',.08,3); p.lines('journal',[('LA MOUCHE',12),('RIEN À SIGNALER',8,RED)],4,4); [p.rect('journal',6+c*24,30+k*4,24+c*24,31+k*4,'#8a7a62') for c in range(3) for k in range(7)]
    p.fill('dent','#3a62a0',.1,3); p.poly('dent',[(8,14),(14,6),(24,10),(34,6),(40,14),(38,32),(34,54),(28,54),(24,36),(20,54),(14,54),(10,32)],'#fbf7ec'); p.line('dent',[(16,14),(14,26)],'#d8d0c0',2)
