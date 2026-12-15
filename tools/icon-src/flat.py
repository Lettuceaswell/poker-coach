from PIL import Image, ImageDraw, ImageFont, ImageFilter
import math
N=4096; im=Image.new('RGB',(N,N),(8,8,8)); d=ImageDraw.Draw(im); c=N/2
# soft warm glow
g=Image.new('L',(N,N),0); ImageDraw.Draw(g).ellipse((c-1500,c-1500,c+1500,c+1500),fill=60); g=g.filter(ImageFilter.GaussianBlur(500))
im=Image.composite(Image.new('RGB',(N,N),(60,44,20)),im,g); d=ImageDraw.Draw(im)
GOLD=(216,178,100); DG=(150,112,52); R=1450
d.ellipse((c-R,c-R,c+R,c+R),fill=GOLD)
for i in range(8):
    a=i*math.pi/4; w=0.17
    pts=[(c,c)]+[(c+(R+5)*math.cos(a+t),c+(R+5)*math.sin(a+t)) for t in [(-w+2*w*k/20) for k in range(21)]]
    d.polygon(pts,fill=(14,14,14))
d.ellipse((c-1080,c-1080,c+1080,c+1080),fill=GOLD)
d.ellipse((c-1000,c-1000,c+1000,c+1000),fill=(14,14,14))
d.ellipse((c-960,c-960,c+960,c+960),outline=DG,width=14)
f=ImageFont.truetype('/usr/share/fonts/noto/NotoSansSymbols2-Regular.ttf',1250)
d.text((c,c-170),'♠',font=f,fill=GOLD,anchor='mm')
pf=ImageFont.truetype('/home/lettuceaswell/Projects/poker-coach/fonts/PlayfairDisplay.ttf',380)
try: pf.set_variation_by_axes([900])
except Exception: pass
d.text((c,c+560),'AK',font=pf,fill=GOLD,anchor='mm')
im.resize((1024,1024),Image.LANCZOS).save('flat.png')
