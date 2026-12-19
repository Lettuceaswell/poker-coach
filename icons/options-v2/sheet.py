from PIL import Image, ImageDraw
ims=[Image.open(f'icon-{i}-1024.png').convert('RGB') for i in range(1,6)]
sheet=Image.new('RGB',(5*420+30,520),(30,34,44))
def rr(im,n,r):
    t=im.resize((n,n),Image.LANCZOS);m=Image.new('L',(n,n),0);ImageDraw.Draw(m).rounded_rectangle((0,0,n-1,n-1),r,fill=255);return t,m
for k,im in enumerate(ims):
    t,m=rr(im,400,90);sheet.paste(t,(30+k*420,30),m)
    t,m=rr(im,60,14);sheet.paste(t,(30+k*420,450),m)
sheet.save('sheet.png')
