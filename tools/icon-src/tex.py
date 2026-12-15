from PIL import Image, ImageDraw, ImageFont
W,H=1000,1400; F='/home/lettuceaswell/Projects/poker-coach/fonts/PlayfairDisplay.ttf'; S='/usr/share/fonts/TTF/DejaVuSans.ttf'
import os
if not os.path.exists(S):
    import glob; S=(glob.glob('/usr/share/fonts/**/DejaVuSans.ttf',recursive=True)+glob.glob('/usr/share/fonts/**/NotoSansSymbols2-Regular.ttf',recursive=True))[0]
def font(sz,w=800):
    f=ImageFont.truetype(F,sz)
    try: f.set_variation_by_axes([w])
    except Exception: pass
    return f
GOLD=(214,178,98,255); INK=(18,16,16,255); IVORY=(248,244,234,255)
def card(rank, center, fn):
    im=Image.new('RGBA',(W,H),(0,0,0,0)); d=ImageDraw.Draw(im)
    d.rounded_rectangle((0,0,W-1,H-1),radius=70,fill=GOLD)
    d.rounded_rectangle((12,12,W-13,H-13),radius=60,fill=IVORY)
    d.rounded_rectangle((70,70,W-71,H-71),radius=30,outline=GOLD,width=5)
    rf=font(200); sf=ImageFont.truetype(S,150)
    for flip in (0,1):
        layer=Image.new('RGBA',(W,H),(0,0,0,0)); l=ImageDraw.Draw(layer)
        l.text((105,90),rank,font=rf,fill=INK); l.text((112,320),'♠',font=sf,fill=INK)
        if flip: layer=layer.rotate(180)
        im.alpha_composite(layer)
    center(d,im); im.save(fn)
def ace(d,im):
    f=ImageFont.truetype(S,620); d.text((W/2,H/2+20),'♠',font=f,fill=INK,anchor='mm')
    f2=ImageFont.truetype(S,120); d.text((W/2,H/2+20),'♠',font=f2,fill=GOLD,anchor='mm')
def king(d,im):
    f=font(640,900); d.text((W/2,H/2-30),'K',font=f,fill=GOLD,anchor='mm',stroke_width=6,stroke_fill=(150,116,50,255))

card('A',ace,'ace.png'); card('K',king,'king.png')
