from PIL import Image, ImageDraw
ids=['c1','c2','c3','c4','c5','a1','a2','a3','a4','a5']
sheet=Image.new('RGB',(5*340+20,2*350+20),(30,34,44))
for k,i in enumerate(ids):
    im=Image.open(i+'.png').convert('RGB').resize((320,320),Image.LANCZOS)
    m=Image.new('L',(320,320),0);ImageDraw.Draw(m).rounded_rectangle((0,0,319,319),72,fill=255)
    sheet.paste(im,(20+(k%5)*340,20+(k//5)*350),m)
sheet.save('sheet.png')
