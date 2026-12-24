"""Ce qu'on voit par les fausses fenetres de Bourbon Alley : seize pieces, et quarante-huit choses posees derriere la vitre.
Le jeu les met en profondeur tout seul (src/app/render/alley-rooms.ts, memes mesures) : aucun triangle de plus.
Une piece, 128 x 128 : le mur du fond (96 x 96, soit 3 m x 3 m), puis une bande de mur de cote (32 x 96), de sol (96 x 32) et de plafond (32 x 32).
Une chose, 64 x 96 : la fenetre y fait 48 x 80, au milieu ; ce qui depasse sert quand on regarde de biais. Vide : transparent.
Premiere rangee : une fenetre fermee, on ne voit rien au travers (5 cm). Seconde : contre la vitre (12 cm). Troisieme : dans la piece (75 cm).
Un batiment ou l'on entre n'a que des fenetres fermees : sa vraie piece dirait autre chose. Et jamais personne a une fenetre."""
import math,random
TOP=1504; ROOMS=('salon livres cuisine chambre bureau atelier bains entree reserve musique alambic grenier diner barbier cabine tableaux').split()
CLOSED='rouge vert bleu ocre prune voile baisse baisse2 lames lames2 volets volets2 volets3 planches journaux blanc'.split()
NEAR='rouges verts lamelles store cafe chat fleurs bouteilles linge cage bleus fils guirlande vitrail chat2 rien'.split()
DEEP='palmier lampadaire globe gramophone bocal malles mobile machine coffre fougere chevalet bateau fauteuil cheval pile rien2'.split()
THINGS=CLOSED+NEAR+DEEP
def spot(n): i=THINGS.index(n); return (i%16*64+8,TOP+i//16*96+8,48,80)   # la fenetre seule, sans ce qui depasse
def draw(im,noise,font):
    """im : la planche (RGBA)"""
    from PIL import Image,ImageDraw
    q=random.Random(41); R=q.random; H=lambda c:tuple(int(c[i:i+2],16) for i in(1,3,5)) if isinstance(c,str) else c; mul=lambda c,k:tuple(max(0,min(255,int(v*k))) for v in H(c)); N=lambda x,y,s=1:noise[int(y//s)%64][int(x//s)%64]; pi=math.pi
    def room(name,wall,low,floor,ceil,furnish,lamp=(48,14),dim=.55):
        """wall(x, y), low (soubassement, 28 px) : couleurs des murs ; furnish(d, rec, ...) : les meubles du fond"""
        i=ROOMS.index(name); X,Y=i%8*128,TOP+288+i//8*128; t=Image.new('RGB',(128,128)); p=t.load(); paper=lambda x,y:mul(low,(1.3 if y in(68,69) else .7 if x%16==0 else .92+.12*N(x//2,y//7))) if low and y>=68 else mul(wall(x,y),.94+.1*N(x,y,2)) if y>5 else mul(ceil,.8)
        for y in range(96):
            for x in range(128): p[x,y]=paper(x if x<96 else x-96,y)
        for y in range(32):
            for x in range(128): p[x,96+y]=mul(floor(x,y),.92+.14*N(x,y,2)) if x<96 else mul(ceil,.72 if x%32 in(0,1) else .95+.07*N(x,y,4))
        d=ImageDraw.Draw(t); furnish(d,lambda a,b,c,e,col:d.rectangle((a,b,c,e),fill=H(col)),lambda a,b,c,e,col:d.ellipse((a,b,c,e),fill=H(col)),lambda P,col,w=1:d.line(P,fill=H(col),width=w),lambda P,col:d.polygon(P,fill=H(col)))
        for y in range(96):   # la lampe : le mur s'assombrit en s'en eloignant
            for x in range(96): k=1-dim*min(1,math.hypot(x-lamp[0],(y-lamp[1])*.8)/72)**1.5; p[x,y]=mul(p[x,y],1.12*k)
        for y in range(96):
            for x in range(96,128): p[x,y]=mul(p[x,y],.92-.3*(y/96))
        im.paste(t.convert('RGBA'),(X,Y))
    plank=lambda c,w=8:lambda x,y:mul(c,.62 if y%w==0 or (x+y//w*23)%48==0 else .9+.16*N(x//7,y//w)); tiles=lambda a,b,s=8:lambda x,y:a if (x//s+y//s)%2 else b
    stripes=lambda a,b,s=6:lambda x,y:a if x//s%2 else b; dots=lambda a,b:lambda x,y:b if (x%12-6)**2+(y%12-(3 if x//12%2 else 9))**2<4 else a
    def framed(d,rec,x,y,w,h,back,ink): rec(x,y,x+w,y+h,'#c89a4a'); rec(x+2,y+2,x+w-2,y+h-2,back); d.polygon([(x+3,y+h-3),(x+w/2,y+4),(x+w-3,y+h-3)],fill=H(ink))
    def books(rec,x,y,w,h=9):
        a=x
        while a<x+w-2: k=2+int(R()*3); rec(a,y+int(R()*3),min(x+w,a+k-1),y+h,['#8a3a34','#2f4f6a','#4f6a3a','#c8a040','#5a3a70','#d8ccae'][int(R()*6)]); a+=k+(1 if R()>.8 else 0)
    def salon(d,rec,ell,lin,pol):
        rec(30,48,66,95,'#b9b0a4'); rec(27,45,69,49,'#d8ccae'); rec(36,58,60,95,'#241a1c'); pol([(38,94),(42,74),(46,84),(50,68),(54,84),(58,76),(59,94)],'#ff8a2a'); pol([(43,94),(47,82),(50,88),(54,80),(55,94)],'#ffd060'); framed(d,rec,36,16,24,22,'#5a7a8a','#33503f'); ell(29,38,34,45,'#c8a040'); rec(62,39,66,45,'#3f6a5a'); rec(74,62,95,95,'#6a2434'); rec(72,74,78,95,'#7d2f40'); rec(6,60,20,62,'#8f5f3c'); rec(12,62,14,95,'#8f5f3c'); ell(8,48,18,60,'#5f8a60')
    def livres(d,rec,ell,lin,pol):
        for x in(2,34,66):
            rec(x,20,x+28,95,'#4a3022'); rec(x+2,22,x+26,95,'#241816'); [ (books(rec,x+3,24+j*12,22),rec(x+2,34+j*12,x+26,35+j*12,'#6a4630')) for j in range(6)]
        lin([(60,95),(72,24)],'#c89a5a',2); lin([(66,95),(78,24)],'#c89a5a',2); [lin([(61+j*1.8,88-j*10),(67+j*1.8,88-j*10)],'#c89a5a') for j in range(6)]
    def cuisine(d,rec,ell,lin,pol):
        rec(4,58,40,95,'#2b2b34'); rec(2,56,42,59,'#8a94a4'); rec(9,70,24,84,'#17151d'); rec(11,74,22,82,'#ff8a2a'); [ell(a,64,a+3,67,'#d8d0c0') for a in(8,14,20,28,34)]; rec(8,46,22,56,'#a8623c'); lin([(22,49),(28,47)],'#5a3020',2); rec(28,50,38,56,'#9aa3b4'); rec(12,6,18,46,'#5a5e6a'); rec(48,34,92,36,'#8f5f3c'); [rec(a,34-k,a+5,33,c) for a,k,c in((50,9,'#d8ccae'),(58,7,'#8a3a34'),(66,10,'#5f8a60'),(74,8,'#d8ccae'),(82,11,'#c8a040'))]; [ (lin([(a,37),(a,42)],'#5a5e6a'),ell(a-5,42,a+5,52,c)) for a,c in((54,'#a8623c'),(68,'#3f4652'),(82,'#a8623c'))]; rec(52,70,94,73,'#d8ccae'); rec(54,73,92,95,'#5f8a7c'); [rec(a,78,a+1,80,'#e0d8c4') for a in(70,75)]
    def chambre(d,rec,ell,lin,pol):
        [rec(a,46,a+2,95,'#c89a4a') for a in(18,28,38,48,58,68,76)]; rec(16,44,78,47,'#e0b45a'); rec(16,72,78,95,'#d8ccae'); rec(20,64,42,74,'#efe6cc'); rec(52,64,74,74,'#efe6cc'); rec(16,80,78,95,'#7a4a6a'); framed(d,rec,38,14,20,16,'#d8c8a8','#8a5a50'); rec(82,70,95,95,'#6a4030'); rec(87,58,89,70,'#c8a040'); pol([(82,58),(94,58),(91,48),(85,48)],'#ffe0a0')
    def bureau(d,rec,ell,lin,pol):
        rec(4,42,26,95,'#4f6a5e'); [ (rec(6,44+j*13,24,54+j*13,'#5f7c6e'),rec(13,48+j*13,17,49+j*13,'#d8ccae')) for j in range(4)]; rec(36,72,90,76,'#7a4e34'); rec(38,76,88,95,'#5a3826'); rec(60,60,62,72,'#c8a040'); pol([(52,60),(70,60),(66,53),(56,53)],'#3f8a5c'); rec(74,66,86,72,'#efe6cc'); rec(40,64,50,72,'#26242c'); rec(42,60,48,64,'#efe6cc'); framed(d,rec,36,16,18,24,'#5a7a8a','#33503f'); rec(64,18,90,40,'#a07a4e'); [rec(a,b,a+5,b+6,c) for a,b,c in((66,20,'#efe6cc'),(76,22,'#efe6cc'),(83,30,'#d8a0a0'),(70,30,'#a8c0d0'))]; lin([(68,24),(78,26),(85,33),(72,33)],'#a02a30')
    def atelier(d,rec,ell,lin,pol):
        rec(6,20,90,54,'#8f7a58'); [ (rec(a,24,a+2,24+k,'#8a94a4' if j%2 else '#7d4a30'),rec(a-3,24,a+5,29,'#5a6272' if j%3 else '#a8b2c0')) for j,(a,k) in enumerate(((12,24),(23,18),(34,26),(45,16),(56,24),(67,20),(78,26)))]; rec(2,68,94,72,'#a8804e'); [rec(a,72,a+4,95,'#6a4630') for a in(6,84)]; rec(14,58,30,68,'#8a3a34'); rec(18,55,26,58,'#26242c'); ell(52,58,62,68,'#3f4652'); rec(66,62,82,68,'#c8a040'); rec(20,82,44,95,'#7d5236'); rec(52,80,72,95,'#8f5f3c')
    def bains(d,rec,ell,lin,pol):
        rec(30,18,58,44,'#c89a4a'); rec(32,20,56,42,'#8fb0bc'); pol([(34,40),(46,21),(50,21),(38,40)],'#c8dce0'); rec(34,54,54,60,'#efeee8'); rec(41,60,47,95,'#d8d4cc'); rec(43,49,45,54,'#b8c2d0'); rec(64,70,95,88,'#efeee8'); rec(62,67,95,71,'#ffffff'); [ell(a,60+j%2*3,a+9,69+j%2*3,'#dcecf4') for j,a in enumerate((66,73,81,88))]; rec(4,40,8,62,'#b8c2d0'); rec(3,44,16,66,'#c8788c'); ell(66,86,71,92,'#c8a040')
    def entree(d,rec,ell,lin,pol):
        rec(52,26,86,95,'#4a2c24'); rec(55,29,83,95,'#6a4030'); [rec(a,b,a+10,b+e,'#5a3426') for a in(58,71) for b,e in((33,24),(64,26))]; ell(78,60,82,64,'#d8a540'); rec(20,30,22,95,'#6a4630'); [lin([(21,34),(a,29)],'#6a4630',2) for a in(12,30)]; pol([(11,30),(14,30),(15,58),(9,58)],'#a83a34'); ell(24,24,38,32,'#26222a'); rec(27,18,35,28,'#26222a'); rec(14,84,30,95,'#3a5a7a'); lin([(20,84),(16,66)],'#8a3a34',2); lin([(24,84),(27,68)],'#26242c',2)
    def reserve(d,rec,ell,lin,pol):
        for x,y in((4,70),(30,70),(17,45),(4,20)): rec(x,y,x+24,y+24,'#a8804e'); rec(x+3,y+3,x+21,y+21,'#7d5a34'); lin([(x+3,y+3),(x+21,y+21)],'#a8804e',2)
        for x in(60,78): ell(x,60,x+16,95,'#7d5236'); rec(x,68,x+16,70,'#3e414e'); rec(x,84,x+16,86,'#3e414e')
        rec(66,34,94,36,'#8f5f3c'); [rec(a,24,a+4,33,c) for a,c in((68,'#33604a'),(75,'#5a3a2a'),(82,'#33604a'),(88,'#5a3a2a'))]
    def musique(d,rec,ell,lin,pol):
        rec(4,52,52,95,'#26181a'); rec(2,49,54,53,'#3a2426'); rec(6,72,50,76,'#efe6cc'); [rec(a,72,a+1,74,'#17151d') for a in range(9,50,4)]; rec(18,60,36,70,'#efe6cc'); [lin([(20,62+j*3),(34,62+j*3)],'#6a645c') for j in range(3)]; rec(64,74,90,95,'#6a4630'); rec(68,66,86,74,'#8f5f3c'); pol([(76,66),(60,38),(92,38)],'#d8a540'); ell(60,32,92,44,'#b8842e'); ell(65,34,87,42,'#5a3a1a'); framed(d,rec,18,16,22,18,'#efe6cc','#7a2636'); rec(22,82,32,95,'#741f34')
    def alambic(d,rec,ell,lin,pol):
        ell(8,48,44,88,'#a8623c'); ell(12,52,24,70,'#d08a5a'); rec(20,36,32,50,'#a8623c'); lin([(26,36),(40,24),(62,30),(64,52)],'#c87a4a',4); rec(54,52,76,90,'#7d5236'); rec(54,58,76,60,'#3e414e'); rec(54,80,76,82,'#3e414e'); rec(12,86,40,95,'#3a3434'); pol([(16,94),(22,86),(26,92),(32,86),(36,94)],'#ff8a2a'); rec(80,70,94,95,'#a8804e'); [rec(a,60,a+4,70,'#5f8a60') for a in(81,88)]; rec(72,20,95,34,'#efe6cc'); lin([(75,24),(92,24)],'#8a2f3a',2); lin([(75,29),(88,29)],'#3a2a2a')
    def grenier(d,rec,ell,lin,pol):
        ell(34,18,62,46,'#4a3426'); ell(37,21,59,43,'#2f4a78'); ell(48,24,56,32,'#efe6cc'); lin([(48,21),(48,43)],'#4a3426',2); lin([(37,32),(59,32)],'#4a3426',2); rec(6,66,44,95,'#5e3426'); rec(4,62,46,68,'#7a4632'); rec(22,70,28,78,'#c8a040'); [lin([(95,6),(95-a,30-a*.6)],'#b8b0a4') for a in(8,18,28)]; lin([(88,12),(76,12)],'#b8b0a4'); rec(64,54,66,95,'#8f5f3c'); rec(56,50,90,86,'#c89a4a'); rec(59,53,87,83,'#5a5e6a'); rec(82,54,84,95,'#8f5f3c')
    def diner(d,rec,ell,lin,pol):
        lin([(48,6),(48,18)],'#c8a040',2); lin([(32,26),(48,18),(64,26)],'#c8a040',2); [ (rec(a,20,a+3,26,'#fff0c0')) for a in(30,46,62)]; rec(18,68,78,72,'#efeee8'); rec(18,72,78,80,'#d8d4cc'); [rec(a,80,a+4,95,'#5a3826') for a in(26,66)]; [ (rec(a,52,a+12,56,'#5a3826'),rec(a,56,a+2,95,'#5a3826'),rec(a+10,56,a+12,95,'#5a3826')) for a in(4,80)]; ell(40,60,56,69,'#c8a040'); ell(42,56,48,62,'#a83a34'); ell(48,57,54,63,'#5f8a60'); rec(26,60,28,68,'#5f8a60'); rec(66,62,70,68,'#b8c2d0'); rec(4,20,22,44,'#5a3826'); [ell(6+j%2*8,23+j//2*10,12+j%2*8,29+j//2*10,'#efeee8') for j in range(4)]
    def barbier(d,rec,ell,lin,pol):
        rec(28,18,72,52,'#8f5f3c'); rec(31,21,69,49,'#8fb0bc'); pol([(36,48),(50,22),(56,22),(42,48)],'#c8dce0'); rec(24,54,76,57,'#efeee8'); [rec(a,46,a+3,54,c) for a,c in((34,'#8a3a34'),(40,'#5f8a60'),(58,'#c8a040'),(64,'#3a5a7a'))]; rec(82,24,90,58,'#efeee8'); [pol([(82,30+j*9),(90,25+j*9),(90,29+j*9),(82,34+j*9)],'#a83a34' if j%2 else '#3a5a9a') for j in range(4)]; rec(80,21,92,24,'#c8a040'); rec(80,58,92,61,'#c8a040'); rec(38,64,62,82,'#8a2f3a'); rec(42,56,58,64,'#8a2f3a'); rec(47,82,53,95,'#b8c2d0')
    def cabine(d,rec,ell,lin,pol):
        rec(36,54,64,78,'#3e414e'); ell(26,22,50,46,'#26242c'); ell(48,28,74,54,'#26242c'); [ell(a,b,a+5,b+5,'#8a94a4') for a,b in((30,27),(40,27),(30,36),(40,36),(53,33),(64,33),(53,44),(64,44))]; rec(64,60,76,70,'#8a94a4'); pol([(76,62),(95,50),(95,80),(76,68)],'#fff0c0'); lin([(50,78),(36,95)],'#5a5e6a',3); lin([(50,78),(64,95)],'#5a5e6a',3); rec(4,30,20,95,'#4a3226'); [ell(5,33+j*12,19,43+j*12,'#9aa3b4') for j in range(5)]
    def tableaux(d,rec,ell,lin,pol):
        framed(d,rec,6,16,26,32,'#c8a878','#7a4e34'); framed(d,rec,38,20,22,18,'#3a5a7a','#efe6cc'); framed(d,rec,66,14,26,36,'#c8a040','#33503f'); framed(d,rec,38,44,20,20,'#33503f','#c8788c'); rec(18,68,40,95,'#c89a4a'); rec(21,71,37,95,'#5a4a6a'); rec(60,58,62,95,'#8f5f3c'); rec(86,58,88,95,'#8f5f3c'); rec(62,56,88,80,'#efe6cc'); lin([(66,76),(72,64),(78,70),(84,60)],'#8a2f3a',2)
    WB,WD='#8f5f3c','#7a4e34'
    for a in(('salon',dots('#8a3040','#b85a4a'),'#5c3828',plank(WD),'#d8ccae',salon),('livres',lambda x,y:'#3f5a4a','#4a3022',plank(WD),'#c8b898',livres),('cuisine',lambda x,y:'#c8d4c8' if x%8 and y%8 else '#8aa09a',None,tiles('#d8d4c8','#4a5a5e'),'#e0dccc',cuisine),('chambre',dots('#c8b084','#c9704f'),None,plank(WB),'#d8ccae',chambre),
        ('bureau',lambda x,y:'#a89a78','#5c3828',plank(WD),'#c8bca0',bureau),('atelier',lambda x,y:mul('#94604a',.75) if y%5==4 or (x+y//5%2*5)%10==9 else '#94604a',None,plank('#6a5240',10),'#8a7058',atelier),('bains',lambda x,y:'#d8e0dc' if x%8 and y%8 else '#a0b0ae','#5f8a94',tiles('#e8e8e0','#6a8a94',6),'#e8e6dc',bains),('entree',stripes('#7f8f74','#96a285'),'#5c3828',tiles('#cfc4ae','#5a4a44'),'#d8ccae',entree),
        ('reserve',lambda x,y:mul('#7d6a58',.72) if y%6==5 or (x+y//6%2*6)%12==11 else '#7d6a58',None,plank('#5d4a3a',10),'#6a5a4a',reserve),('musique',stripes('#3f5a7a','#4a6688',8),'#4a3022',plank(WB),'#d8ccae',musique),('alambic',lambda x,y:'#a08c70',None,lambda x,y:'#6d6a70','#8a7a64',alambic),('grenier',plank('#7a5a42',8),None,plank('#6a4e3a',10),'#6a4e3a',grenier),
        ('diner',dots('#c8a860','#e0c888'),'#6a4030',plank(WD),'#e0d4b8',diner),('barbier',lambda x,y:'#a8c4b8','#4f7a70',tiles('#e8e4d8','#3a3a40'),'#e0dccc',barbier),('cabine',lambda x,y:'#5a4a5a',None,plank('#4a3a3a'),'#4a3e4a',cabine),('tableaux',lambda x,y:'#8a94a0','#5a5e6a',plank(WB),'#d0ccc4',tableaux)): room(*a)
    # ---- les choses : (0, 0) est le coin haut gauche de la fenetre ; elles debordent de 8 px
    def thing(n,f):
        t=Image.new('RGBA',(64,96),(58,44,36,0)); d=ImageDraw.Draw(t); O=lambda P:[(a+8,b+8) for a,b in P]; c4=lambda c:(*H(c),255)
        f(lambda a,b,c,e,col:d.rectangle((a+8,b+8,c+8,e+8),fill=c4(col)),lambda a,b,c,e,col:d.ellipse((a+8,b+8,c+8,e+8),fill=c4(col)),lambda P,col,w=1:d.line(O(P),fill=c4(col),width=w),lambda P,col:d.polygon(O(P),fill=c4(col)),t.load()); x,y,_,_=spot(n); im.paste(t,(x-8,y-8))
    def cloth(p,inside,c,fold=5):
        for y in range(96):
            for x in range(64):
                if inside(x-8,y-8): p[x,y]=(*mul(c,.68+.42*abs(math.sin((x+.06*y)*pi/fold))),255)
    def drapes(c,open_=lambda y:9+6*math.cos(y/80*5),rod='#c8a040'):
        def f(rec,ell,lin,pol,p): cloth(p,lambda x,y:x<open_(y) or 47-x<open_(y),c); rec(-8,-8,56,2,rod)
        return f
    tie=lambda y:18-13*math.exp(-((y-48)/13)**2)
    def chat(rec,ell,lin,pol,x,c): ell(x,54,x+18,80,c); ell(x+10,44,x+22,57,c); pol([(x+11,49),(x+12,41),(x+16,46)],c); pol([(x+17,46),(x+21,41),(x+22,50)],c); lin([(x+2,76),(x-5,70),(x-6,60)],c,3); [rec(a,49,a+1,50,'#ffd060') for a in(x+13,x+18)]
    def fils(rec,ell,lin,pol,p): lin([(-8,16),(56,20)],'#a88f60'); [ (rec(a,17+j%2,a+9,17+k,c),rec(a,17+j%2,a+1,20,'#c8a040')) for j,(a,k,c) in enumerate(((-4,26,'#efe6cc'),(9,34,'#c8788c'),(22,20,'#5ab4ff'),(35,30,'#efe6cc')))]
    def rail(rec): rec(-8,-8,56,2,'#c8a040')
    NEARLY=dict(rouges=drapes('#a83a3a',tie),verts=drapes('#4a7a5a',lambda y:16-.02*y),bleus=drapes('#4a5a94',lambda y:20+1.5*math.sin(y/9)),
        lamelles=lambda rec,ell,lin,pol,p:([rec(-8,j*5,56,j*5+2,'#c8a878' if j%4 else '#b89468') for j in range(-1,12)],rec(-8,59,56,62,'#8f6a44'),[lin([(a,0),(a,72)],'#efe6cc') for a in(12,36)]),
        store=lambda rec,ell,lin,pol,p:(rec(-8,-8,56,50,'#d8c48c'),[lin([(-8,j*12),(56,j*12)],'#c4ae78') for j in range(5)],rec(-8,50,56,53,'#a88a54'),lin([(24,53),(24,62)],'#efe6cc'),ell(22,61,26,66,'#c8a040')),
        cafe=lambda rec,ell,lin,pol,p:(cloth(p,lambda x,y:y>40 and y<76+2*math.sin(x),'#efe6da',4),rec(-8,38,56,40,'#c8a040'),[rec(a,54,a+2,56,'#c8788c') for a in range(-6,56,8)]),
        chat=lambda rec,ell,lin,pol,p:chat(rec,ell,lin,pol,12,'#2a2028'),chat2=lambda rec,ell,lin,pol,p:(drapes('#b87a3a',tie)(rec,ell,lin,pol,p),chat(rec,ell,lin,pol,20,'#d8823a')),
        fleurs=lambda rec,ell,lin,pol,p:[ (rec(a,68,a+11,80,'#b8683c'),rec(a-1,66,a+12,69,'#c87a4a'),[ (lin([(a+5,66),(a+5+u,66-v)],'#4a7a4a',2),ell(a+2+u,62-v,a+9+u,69-v,c)) for u,v in((-4,12),(1,18),(6,9))]) for a,c in((-2,'#d8485a'),(18,'#e8c040'),(37,'#c878b8'))],
        bouteilles=lambda rec,ell,lin,pol,p:[ (rec(a,80-k,a+7,80,c),rec(a+2,72-k,a+5,80-k,c),rec(a+1,86-k,a+6,91-k,'#efe6cc')) for a,k,c in((-6,22,'#3f7a5a'),(4,18,'#8a5a2a'),(14,24,'#3f7a5a'),(28,20,'#5a8aa8'),(38,24,'#8a5a2a'),(48,18,'#3f7a5a'))],
        linge=lambda rec,ell,lin,pol,p:(lin([(-8,12),(24,16),(56,12)],'#d8ccae'),pol([(0,14),(16,15),(16,20),(13,20),(13,40),(3,40),(3,20),(0,20)],'#efeee8'),[ (rec(a,15,a+4,34,c),rec(a,32,a+8,36,c)) for a,c in((22,'#a83a34'),(32,'#a83a34'))]),
        cage=lambda rec,ell,lin,pol,p:(lin([(24,-8),(24,10)],'#c8a040',2),lin([(12,24),(14,14),(24,9),(34,14),(36,24)],'#d8a540',2),[lin([(a,14),(a,46)],'#d8a540') for a in(12,18,24,30,36)],rec(10,46,38,49,'#d8a540'),ell(20,28,30,38,'#e8d040'),ell(26,24,33,31,'#e8d040'),pol([(32,27),(36,28),(32,30)],'#e07a2a')),
        fils=fils,guirlande=lambda rec,ell,lin,pol,p:(rail(rec),[ (lin([(a,2),(a,60-abs(24-a))],'#8a6a3a'),[ell(a-2,j,a+2,j+4,c) for j,c in zip(range(8+a%3*3,58-abs(24-a),10),('#e8485a','#ffd060','#5ab4ff','#7dffa0','#e8485a'))]) for a in range(-4,56,9)]),
        vitrail=lambda rec,ell,lin,pol,p:(rec(-8,-8,56,30,'#3a5a9a'),[pol([(a,30),(a+8,-2),(a+16,30)],c) for a,c in((-10,'#c84a4a'),(6,'#e0b040'),(22,'#c84a4a'),(38,'#e0b040'))],[lin([(a,30),(a+8,-2),(a+16,30)],'#26242c',2) for a in(-10,6,22,38)],rec(-8,29,56,32,'#26242c')),
        rien=lambda *a:None)
    def palmier(rec,ell,lin,pol,p): rec(16,66,34,90,'#a8623c'); rec(14,62,36,67,'#c87a4a'); lin([(25,62),(24,34)],'#6a4a2a',3); [ (lin([(24,34),(24+dx*.6,34+dy*.6-6),(24+dx,34+dy)],'#3f7a4a',4),lin([(24,34),(24+dx*.6,34+dy*.6-6),(24+dx,34+dy)],'#6aa860')) for dx,dy in((-22,4),(22,2),(-17,-14),(17,-16),(-4,-24),(6,-22),(-20,18),(20,16))]
    def lampadaire(rec,ell,lin,pol,p): rec(23,30,26,92,'#c8a040'); pol([(8,34),(41,34),(33,10),(16,10)],'#ffd88a'); [lin([(8+i*7,34),(16+i*3.6,10)],'#e0a84a') for i in range(6)]; [lin([(a,34),(a,38)],'#c8503a') for a in range(9,42,4)]
    def globe(rec,ell,lin,pol,p): rec(-8,74,56,78,'#8f5f3c'); rec(-8,78,56,90,'#5a3826'); rec(14,71,36,74,'#c8a040'); ell(7,34,43,70,'#c8a040'); ell(10,36,40,66,'#3a6a94'); pol([(15,42),(24,39),(26,46),(20,54),(16,50)],'#7a9a4a'); pol([(29,44),(37,46),(36,58),(30,62),(27,53)],'#c8a860'); lin([(12,51),(38,51)],'#7ab4d0'); rec(24,69,27,72,'#c8a040')
    def gramophone(rec,ell,lin,pol,p): rec(-8,76,56,80,'#8f5f3c'); rec(-8,80,56,90,'#5a3826'); rec(8,62,36,76,'#7a4632'); rec(10,60,34,62,'#26242c'); lin([(30,60),(36,46),(24,40)],'#c8a040',3); pol([(28,46),(24,36),(-4,16),(-6,50)],'#d8a540'); ell(-12,16,2,50,'#b8842e'); ell(-9,21,-1,45,'#5a3a1a')
    def bocal(rec,ell,lin,pol,p): rec(-8,70,56,74,'#8f5f3c'); rec(2,74,5,90,'#6a4630'); rec(43,74,46,90,'#6a4630'); ell(10,42,40,71,'#5a94b8'); ell(13,45,37,68,'#7ab4d0'); rec(17,40,33,45,'#a8d0e0'); ell(20,53,30,60,'#f08a30'); pol([(30,56),(35,52),(35,61)],'#f08a30'); rec(22,55,23,56,'#17151d'); lin([(17,68),(15,58)],'#3f8a5a',2)
    def malles(rec,ell,lin,pol,p): [ (rec(a,b,c,e,m),rec(a,b+4,c,b+5,mul(m,.6)),[rec(u,b,u+3,e,mul(m,.6)) for u in(a+6,c-9)],rec((a+c)//2-4,b-3,(a+c)//2+4,b-1,mul(m,.5))) for a,b,c,e,m in((2,72,46,92,'#7a4632'),(6,54,42,71,'#5f7c6e'),(10,40,36,53,'#b8843e'))]; rec(12,60,18,65,'#efe6cc'); rec(30,78,38,85,'#c8788c')
    def mobile(rec,ell,lin,pol,p): lin([(24,-8),(24,8)],'#c8a040'); lin([(2,12),(46,6)],'#8f5f3c',2); [ (lin([(a,b),(a,c-r)],'#8a8070'),ell(a-r,c-r,a+r,c+r,m)) for a,b,c,r,m in((3,12,34,6,'#e07a3a'),(15,10,50,5,'#7ab4d0'),(30,8,28,4,'#c8c4c0'),(45,6,42,8,'#d8b060'))]; lin([(33,46),(56,38)],'#efe6cc',2)
    def machine(rec,ell,lin,pol,p): rec(-8,74,56,78,'#a8804e'); rec(-8,78,56,90,'#6a4630'); pol([(4,74),(44,74),(38,58),(10,58)],'#26242c'); rec(6,52,42,59,'#3e414e'); rec(12,34,36,54,'#efe6cc'); [lin([(15,38+j*4),(33-j%2*6,38+j*4)],'#8a8070') for j in range(4)]; [rec(11+i*6-j,62+j*4,14+i*6-j,64+j*4,'#d8ccae') for i in range(5) for j in range(3)]
    def coffre(rec,ell,lin,pol,p): rec(4,40,44,92,'#4a525e'); rec(8,44,40,88,'#6a7484'); ell(17,54,33,70,'#b8c2d0'); [lin([(25-9*math.cos(a),62-9*math.sin(a)),(25+9*math.cos(a),62+9*math.sin(a))],'#e0ad3c',2) for a in(.3,1.35,2.4)]; rec(12,30,30,39,'#e0ad3c'); rec(16,23,36,30,'#e0ad3c'); [rec(a,26,a+1,29,'#8a6420') for a in(20,26,32)]; rec(34,33,42,39,'#6f9a70')
    def fougere(rec,ell,lin,pol,p): [lin([(24,-8),(a,22)],'#c8a040') for a in(14,34)]; [lin([(24,24),(24+dx*.6,18+dy*.2),(24+dx,24+dy)],c,3) for dx,dy,c in((-26,26,'#3f7a4a'),(26,24,'#3f7a4a'),(-18,40,'#5a9a5a'),(18,38,'#5a9a5a'),(-8,46,'#3f7a4a'),(9,48,'#6aa860'),(-24,8,'#5a9a5a'),(24,6,'#6aa860'))]; pol([(12,20),(36,20),(32,34),(16,34)],'#c87a4a')
    def chevalet(rec,ell,lin,pol,p): lin([(24,4),(6,92)],'#8f5f3c',3); lin([(24,4),(42,92)],'#8f5f3c',3); rec(2,18,46,58,'#efe6cc'); rec(4,20,44,56,'#e0a060'); rec(4,42,44,56,'#3a5a7a'); ell(26,34,38,46,'#ffe0a0'); rec(4,43,44,56,'#3a5a7a'); pol([(10,46),(16,30),(18,46)],'#efeee8'); rec(8,46,20,48,'#7a2636'); rec(0,59,48,62,'#6a4630')
    def bateau(rec,ell,lin,pol,p): rec(-8,68,56,72,'#8f5f3c'); rec(-8,72,56,90,'#6a4630'); ell(-2,38,40,68,'#6a94a8'); rec(38,48,54,58,'#6a94a8'); rec(52,47,56,59,'#a8804e'); pol([(6,58),(32,58),(28,63),(10,63)],'#7a2636'); lin([(14,58),(14,43)],'#4a3022'); lin([(23,58),(23,42)],'#4a3022'); pol([(15,44),(21,55),(15,55)],'#efeee8'); pol([(24,43),(31,55),(24,55)],'#efeee8')
    def fauteuil(rec,ell,lin,pol,p): rec(6,48,42,92,'#5f7c4a'); ell(6,40,42,60,'#5f7c4a'); rec(0,64,9,92,'#4a643a'); rec(39,64,48,92,'#4a643a'); [ell(a,b,a+2,b+2,'#c8b060') for a in(14,23,32) for b in(52,62)]; rec(11,76,37,84,'#c8a040')
    def cheval(rec,ell,lin,pol,p): lin([(-2,82),(10,88),(38,88),(52,80)],'#a83a34',3); [lin([(a,66),(b,87)],'#c8a878',4) for a,b in((12,8),(36,40))]; ell(8,52,42,70,'#d8ccae'); pol([(32,58),(38,32),(46,34),(54,44),(50,48),(43,45),(42,62)],'#d8ccae'); pol([(36,32),(32,56),(28,54),(33,34)],'#8a3a34'); rec(44,39,45,40,'#26242c'); lin([(9,58),(0,72)],'#8a3a34',4); pol([(16,52),(30,52),(28,60),(18,60)],'#3a5a9a')
    def pile(rec,ell,lin,pol,p): rec(-8,82,56,90,'#8f5f3c'); [ (rec(6+o,82-6*(j+1),38+o,81-6*j,c),rec(34+o,83-6*(j+1),38+o,80-6*j,'#efe6cc')) for j,(o,c) in enumerate(((0,'#8a3a34'),(4,'#2f4f6a'),(-2,'#4f6a3a'),(3,'#c8a040'),(0,'#5a3a70'),(5,'#8a3a34')))]; rec(14,38,24,45,'#efeee8'); lin([(24,40),(28,41),(25,44)],'#efeee8'); lin([(17,36),(20,30),(17,25)],'#8a94a4')
    # ---- les fenetres fermees : la case est pleine, d'un bord a l'autre
    def tires(c,rod='#c8a040',fold=5):
        def f(rec,ell,lin,pol,p): cloth(p,lambda x,y:True,c,fold); lin([(24,-8),(25,40),(24,96)],mul(c,.45)); [rec(-8,b,56,b+1,mul(c,.62)) for b in(74,)]; rec(-8,-8,56,2,rod)
        return f
    def baisse(c,cord='#efe6cc'):
        def f(rec,ell,lin,pol,p):
            for y in range(96):
                for x in range(64): p[x,y]=(*mul(c,(.93 if y%22==0 else 1)*(.94+.1*N(x,y,3))),255)
            rec(-8,66,56,69,mul(c,.62)); lin([(24,69),(24,73)],cord); ell(22,72,26,76,'#c8a040'); rec(-8,-8,56,1,mul(c,.5))
        return f
    def lames(c,cord='#efe6cc'):
        def f(rec,ell,lin,pol,p): rec(-8,-8,56,88,mul(c,.55)); [rec(-8,j*5,56,j*5+3,mul(c,.9+.14*(j%3==0))) for j in range(-2,18)]; [lin([(a,-8),(a,88)],cord) for a in(10,38)]
        return f
    def volets(c):
        def f(rec,ell,lin,pol,p):
            rec(-8,-8,56,88,mul(c,.8))
            for a in(-6,25):
                for b,e in((2,36),(42,76)): rec(a+4,b,a+25,e,mul(c,.5)); [rec(a+4,y,a+25,y+2,c) for y in range(b,e-1,4)]
            rec(23,-8,24,88,mul(c,.35)); [rec(a,38,a+3,41,'#c8a040') for a in(18,27)]
        return f
    def planches(rec,ell,lin,pol,p): rec(-8,-8,56,88,'#1e1a22'); [ (pol([(-8,b+t),(56,b-t),(56,b+11-t),(-8,b+11+t)],c),lin([(-8,b+4+t),(56,b+4-t)],mul(c,.8)),[rec(a,b+5,a+1,b+6,'#d8d0c0') for a in(-2,2,45,49)]) for b,t,c in((-9,0,'#8f6a44'),(2,1,'#a8804e'),(14,-1,'#8a6640'),(26,1,'#9a744a'),(38,0,'#a8804e'),(50,-1,'#8f6a44'),(61,1,'#a07a4e'),(73,0,'#8a6640'),(84,0,'#9a744a'))]
    def journaux(rec,ell,lin,pol,p):
        for a,b,c in((-8,-8,'#d8ccae'),(17,-8,'#cfc2a0'),(40,-8,'#ddd2b8'),(-8,24,'#cbbd9a'),(12,22,'#e0d6bc'),(36,26,'#d2c6a6'),(-8,54,'#ddd2b8'),(18,52,'#cfc2a0'),(42,56,'#d8ccae')): rec(a,b,a+26,b+42,c); rec(a+2,b+3,a+20,b+6,'#4a443e'); [lin([(a+2+k*10,b+10+j*3),(a+9+k*10,b+10+j*3)],'#9a907c') for j in range(9) for k in(0,1) if (j+k*2+a)%7]; rec(a,b,a,b+42,mul(c,.75))
    def blanc(rec,ell,lin,pol,p):   # le blanc passe sur la vitre d'un local en travaux
        for y in range(96):
            for x in range(64): p[x,y]=(*mul('#c8ccc8',.8+.07*math.sin((x*.9+7*math.sin(y/9)+y*.35)/3.1)+.16*N(x,y,2)),255)
    SHUT=dict(rouge=tires('#a83a3a'),vert=tires('#4a7a5a'),bleu=tires('#4a5a94',fold=7),ocre=tires('#c89a4a','#6a4630'),prune=tires('#7a4a6a',fold=6),voile=tires('#d8ccb4','#8f5f3c',4),baisse=baisse('#d8c48c'),baisse2=baisse('#5f8a70'),lames=lames('#b08a58'),lames2=lames('#c8ccc8','#8a94a4'),volets=volets('#4f7a5e'),volets2=volets('#7a5238'),volets3=volets('#54708a'),planches=planches,journaux=journaux,blanc=blanc)
    DEEPLY=dict(palmier=palmier,lampadaire=lampadaire,globe=globe,gramophone=gramophone,bocal=bocal,malles=malles,mobile=mobile,machine=machine,coffre=coffre,fougere=fougere,chevalet=chevalet,bateau=bateau,fauteuil=fauteuil,cheval=cheval,pile=pile,rien2=lambda *a:None)
    for n in THINGS: thing(n,{**SHUT,**NEARLY,**DEEPLY}[n])
    for n in CLOSED: x,y,_,_=spot(n); assert im.crop((x-8,y-8,x+56,y+88)).getchannel('A').getextrema()==(255,255),n+' : on voit au travers'
