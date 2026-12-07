from PIL import Image, ImageDraw, ImageFont, ImageEnhance
import os
base=r"D:\TUGAS SEMESTER 7\TUGAS SEMESTER 7\E-COMMERCE\TUGAS AKHIR\public\assets"
raw=os.path.join(base,'photos','raw')
out=os.path.join(base,'photos','supporting')
os.makedirs(out,exist_ok=True)

def font(size,bold=False):
    p=r"C:\Windows\Fonts\segoeuib.ttf" if bold else r"C:\Windows\Fonts\segoeui.ttf"
    return ImageFont.truetype(p,size) if os.path.exists(p) else ImageFont.load_default()

def cover(img,size):
    w,h=img.size; tw,th=size; scale=max(tw/w,th/h); nw,nh=int(w*scale),int(h*scale)
    img=img.resize((nw,nh),Image.LANCZOS); left=(nw-tw)//2; top=(nh-th)//2
    return img.crop((left,top,left+tw,top+th))

specs=[
 ('ecosystem-pexels-6212801.jpg','empty-cart-photo.webp','Keranjang kamu masih kosong','Temukan produk Apple favoritmu di katalog HBSTORE.'),
 ('macbook-pexels-303383.jpg','empty-orders-photo.webp','Belum ada pesanan','Pesanan kamu akan muncul di sini setelah checkout.'),
 ('iphone-thai-nguyen-AKEt_HWjd34.jpg','empty-wishlist-photo.webp','Wishlist masih kosong','Simpan produk favoritmu untuk dilihat nanti.'),
]
for src,name,title,desc in specs:
    W,H=1200,800
    img=cover(Image.open(os.path.join(raw,src)).convert('RGB'),(W,H))
    img=ImageEnhance.Brightness(img).enhance(0.72)
    img=ImageEnhance.Color(img).enhance(0.65)
    canvas=img.convert('RGBA')
    overlay=Image.new('RGBA',(W,H),(23,23,23,60))
    canvas.alpha_composite(overlay)
    draw=ImageDraw.Draw(canvas)
    cw,ch=760,260; cx,cy=(W-cw)//2,(H-ch)//2
    card=Image.new('RGBA',(W,H),(0,0,0,0))
    cd=ImageDraw.Draw(card)
    cd.rounded_rectangle([cx,cy,cx+cw,cy+ch],radius=20,fill=(255,255,255,235))
    canvas.alpha_composite(card)
    draw=ImageDraw.Draw(canvas)
    draw.text((W//2, cy+70), title, font=font(40,True), fill=(23,23,23), anchor='mm')
    draw.text((W//2, cy+125), desc, font=font(22,False), fill=(90,90,90), anchor='mm')
    draw.rounded_rectangle([W//2-110, cy+165, W//2+110, cy+215], radius=25, fill=(91,60,196))
    draw.text((W//2, cy+190), 'Jelajahi Katalog', font=font(18,True), fill=(255,255,255), anchor='mm')
    canvas.convert('RGB').save(os.path.join(out,name),'WEBP',quality=84,method=6)
    print('support',name)

img=cover(Image.open(os.path.join(raw,'macbook-pexels-12985958.jpg')).convert('RGB'),(1600,700))
img=ImageEnhance.Color(img).enhance(0.9)
canvas=img.convert('RGBA')
overlay=Image.new('RGBA',(1600,700),(23,23,23,95))
canvas.alpha_composite(overlay)
draw=ImageDraw.Draw(canvas)
draw.text((96,180),'HBSTORE',font=font(20,True),fill=(200,190,230))
draw.text((96,230),'Teknologi Apple.',font=font(64,True),fill=(255,255,255))
draw.text((96,305),'Pengalaman premium.',font=font(64,False),fill=(235,235,235))
draw.text((96,390),'Kurasi produk Apple dan aksesoris pilihan untuk kebutuhanmu.',font=font(24,False),fill=(225,225,225))
canvas.convert('RGB').save(os.path.join(out,'about-hero-photo.webp'),'WEBP',quality=86,method=6)
print('support about-hero-photo.webp')
