"""Ce qui se casse dans les bureaux : ecran, mug, plante, lampe, carafe et cadre.

L'editeur montre ces objets-ci ; en jeu, src/app/render/props-view.ts dessine les siens, qui volent en eclats : memes
formes, memes mesures (BREAKABLES, src/app/craft/breakables.ts), a changer ensemble. Comme la-bas, chacun tient dans un
cube de 1 m centre sur l'origine, mis ensuite a sa taille ; ses pieds sont a y = 0, il a le dos au nord (z < 0)."""
import math

TOWER={}
def fragile(name,w,h,d):
    """« box » : taille puis centre ; « tube » : rayons du haut et du bas, hauteur, centre ; tout dans le cube"""
    def go(f):
        def made(raw,image):
            at=lambda p:(p[0]*w,(p[1]+.5)*h,p[2]*d)
            def quad(q,mat): raw.face([at(p) for p in q],mat)
            def box(size,mid,mat,no=''): raw(at([m-s/2 for m,s in zip(mid,size)]),at([m+s/2 for m,s in zip(mid,size)]),mat,no)
            def tube(top,foot,high,y,mat,n=8,x=0,flat=1,lid=None):
                a,b=y-high/2,y+high/2; ring=lambda r,v:[(x+flat*r*math.sin(2*math.pi*i/n),v,r*math.cos(2*math.pi*i/n)) for i in range(n)]; lo,hi=ring(foot,a),ring(top,b)
                for i in range(n): j=(i+1)%n; quad([lo[i],lo[j],hi[j],hi[i]],mat)
                for i in range(n//2-1): quad([hi[i],hi[i+1],hi[n-2-i],hi[n-1-i]],lid or mat); quad([lo[n-1-i],lo[n-2-i],lo[i+1],lo[i]],mat)
            f(box,tube,quad)
        TOWER[name]=made; return f
    return go
@fragile('ecran',.46,.42,.42)
def _(box,tube,quad):
    box((1,.8,.42),(0,.1,.29),'beige'); box((.72,.6,.55),(0,.08,-.2),'beige','S'); box((.5,.12,.6),(0,-.44,0),'metal')
    box((.82,.6,.02),(0,.13,.5),'black','N'); box((.72,.5,.02),(0,.13,.512),'water','N'); [box((.5-i*.12,.035,.02),(-.08-i*.05,y,.525),'white','N') for i,y in enumerate((.27,.17,.07))]
@fragile('mug',.16,.14,.12)
def _(box,tube,quad):
    tube(.46,.46,.96,-.02,'white',x=-.12,flat=.75); tube(.49,.49,.26,-.06,'red',x=-.12,flat=.75); tube(.38,.38,.04,.48,'brown',x=-.12,flat=.75)
    box((.08,.56,.2),(.45,0,0),'white'); [box((.22,.1,.2),(.33,y,0),'white') for y in(-.24,.24)]
@fragile('plante',.34,.42,.34)
def _(box,tube,quad):
    for i in range(9):   # des feuilles pointues, a trois faces (un peu plus longues qu'en jeu : la boite est pleine)
        t,l=i*2.4,.35+(i%3)*.32
        def go(x,y,z): z*=.4; x,y=x*math.cos(l)+y*math.sin(l),y*math.cos(l)-x*math.sin(l); return(x*math.cos(t)+z*math.sin(t),y-.2,z*math.cos(t)-x*math.sin(t))
        B=[(.11*math.sin(2*math.pi*k/3),0,.11*math.cos(2*math.pi*k/3)) for k in range(3)]; tip=(0,.72,0)
        for k in range(3): p,q=B[k],B[(k+1)%3]; quad([go(*p),go(*q),go(.012,.71,0),go(*tip)],'foliage')
    tube(.3,.22,.34,-.33,'orange'); tube(.34,.34,.07,-.18,'orange',lid='soil')
@fragile('lampe-bureau',.28,.44,.28)
def _(box,tube,quad):
    tube(.24,.3,.08,-.46,'brown',6); tube(.05,.05,.5,-.2,'brass',4); tube(.26,.5,.45,.27,'dough')
@fragile('carafe',.14,.3,.14)
def _(box,tube,quad):
    tube(.5,.42,.4,-.3,'water'); tube(.18,.5,.34,.07,'glass'); tube(.18,.18,.18,.33,'glass'); tube(.3,.2,.08,.46,'white')
@fragile('cadre',.5,.4,.05)
def _(box,tube,quad):
    box((1,1,.8),(0,0,-.1),'gold'); box((.82,.8,.1),(0,0,.34),'white','N'); box((.62,.58,.1),(0,0,.4),'sky','N'); box((.62,.2,.1),(0,-.19,.43),'green','N')
