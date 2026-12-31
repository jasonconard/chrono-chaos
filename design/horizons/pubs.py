"""Les enseignes au loin des horizons « Gratte-ciel » et « Avenue », en japonais. python3 design/horizons/pubs.py ecrit pubs.png, que lit horizons.py."""
import glob,os
HERE=os.path.dirname(os.path.abspath(__file__))
PUBS=dict(ad1=(0,0,64,192),ad5=(64,0,64,160),ad7=(128,0,60,160),ad2=(192,0,192,64),ad3=(192,64,128,64),ad4=(192,128,96,96),ad6=(288,128,96,80))   # x, y, largeur, hauteur
if __name__=='__main__':
    from PIL import Image,ImageDraw,ImageFont
    im=Image.new('RGB',(384,224),'#000'); d=ImageDraw.Draw(im); ttc=lambda q:next(f for f in glob.glob('/System/Library/Fonts/*.ttc') if f.endswith(q)); GRAS,FIN=ttc('W8.ttc'),ttc('W6.ttc')
    def fond(n,c,bord=None):
        x,y,w,h=PUBS[n]; d.rectangle((x,y,x+w-1,y+h-1),c,bord,3 if bord else 0)
    def texte(n,t,cy,corps,c,f=GRAS,cx=None):   # centre, reduit s'il deborde
        x,y,w,h=PUBS[n]
        while ImageFont.truetype(f,corps).getlength(t)>w-10: corps-=1
        d.text((x+(w/2 if cx is None else cx),y+cy),t,c,ImageFont.truetype(f,corps),anchor='mm')
    def debout(n,t,haut,pas,corps,c): [texte(n,'丨' if q=='ー' else q,haut+i*pas,corps,c) for i,q in enumerate(t)]
    fond('ad1','#2a0f3a','#ff5ab8'); debout('ad1','ラーメン',26,37,36,'#ff5ab8'); texte('ad1','24時間',172,15,'#ffffff',FIN)
    fond('ad5','#0a2a1a','#6aff9a'); debout('ad5','寿司',44,70,52,'#6aff9a')
    fond('ad7','#3a0f12','#ffb83a'); debout('ad7','ピザ',44,70,48,'#ffb83a')
    fond('ad2','#0f2a3a','#7ae8ff'); texte('ad2','ホテル月',26,38,'#7ae8ff'); texte('ad2','塔が見えます',52,13,'#ffffff',FIN)
    fond('ad3','#3a1f0a','#ffb83a'); texte('ad3','カラオケ',26,30,'#ffb83a'); texte('ad3','防音です、たぶん',51,12,'#ffffff',FIN)
    fond('ad4','#c03a40'); x,y,_,_=PUBS['ad4']; d.ellipse((x+14,y+6,x+82,y+66),'#ffd45a'); texte('ad4','ポフ！',37,27,'#c03a40'); texte('ad4','音の出る',74,12,'#ffffff',FIN); texte('ad4','のみもの',87,12,'#ffffff',FIN)
    fond('ad6','#0f3a4a','#7ae8ff'); x,y,_,_=PUBS['ad6']; [d.ellipse((x+a,y+b,x+a+c,y+b+c),'#7ae8ff') for a,b,c in((9,7,12),(74,9,9),(84,20,5))]; texte('ad6','ザブン',31,28,'#ffffff'); texte('ad6','屋上プール',54,13,'#7ae8ff',FIN); texte('ad6','（屋根なし）',68,11,'#ffffff',FIN)
    im.save(os.path.join(HERE,'pubs.png'))
