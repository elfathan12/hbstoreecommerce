from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageEnhance
import os
base=r"D:\TUGAS SEMESTER 7\TUGAS SEMESTER 7\E-COMMERCE\TUGAS AKHIR\public\assets"
raw=os.path.join(base,'photos','raw')
out_b=os.path.join(base,'photos','banners')
out_c=os.path.join(base,'photos','categories')
os.makedirs(out_b,exist_ok=True); os.makedirs(out_c,exist_ok=True)

def font(size, bold=False):
    candidates = [
        r"C:\Windows\Fonts\segoeuib.ttf" if bold else r"C:\Windows\Fonts\segoeui.ttf",
        r"C:\Windows\Fonts\arialbd.ttf" if bold else r"C:\Windows\Fonts\arial.ttf",
    ]
    for p in candidates:
        if os.path.exists(p):
            return ImageFont.truetype(p, size)
    return ImageFont.load_default()

def cover(img, size):
    w,h=img.size; tw,th=size
    scale=max(tw/w, th/h)
    nw,nh=int(w*scale), int(h*scale)
    img=img.resize((nw,nh), Image.LANCZOS)
    left=(nw-tw)//2; top=(nh-th)//2
    return img.crop((left,top,left+tw,top+th))

def rounded(img, radius):
    mask=Image.new('L', img.size, 0)
    d=ImageDraw.Draw(mask)
    d.rounded_rectangle([0,0,img.size[0],img.size[1]], radius=radius, fill=255)
    out=Image.new('RGBA', img.size)
    out.paste(img.convert('RGBA'), (0,0), mask)
    return out

def add_shadow(canvas, bbox, radius=20, blur=18, opacity=35):
    shadow=Image.new('RGBA', canvas.size, (0,0,0,0))
    sd=ImageDraw.Draw(shadow)
    sd.rounded_rectangle(bbox, radius=radius, fill=(0,0,0,opacity))
    shadow=shadow.filter(ImageFilter.GaussianBlur(blur))
    canvas.alpha_composite(shadow)

def make_banner(src_name, out_name, size, eyebrow, title1, title2, desc, cta, photo_box, photo_pos, bg=(247,247,248), accent=(91,60,196)):
    W,H=size
    canvas=Image.new('RGBA', size, bg+(255,))
    draw=ImageDraw.Draw(canvas)
    draw.ellipse([W-520, -80, W+120, 560], fill=(91,60,196,10))
    draw.ellipse([W-380, 40, W-20, 400], outline=(91,60,196,28), width=2)
    photo=Image.open(os.path.join(raw,src_name)).convert('RGB')
    photo=cover(photo, photo_box)
    photo=ImageEnhance.Contrast(photo).enhance(1.02)
    photo=ImageEnhance.Color(photo).enhance(0.93)
    photo=rounded(photo, 28)
    x,y=photo_pos
    add_shadow(canvas, [x, y, x+photo_box[0], y+photo_box[1]], radius=28, blur=24, opacity=28)
    canvas.alpha_composite(photo, (x,y))
    draw=ImageDraw.Draw(canvas)
    tx=96
    ty=110 if H>700 else 85
    draw.text((tx,ty), eyebrow.upper(), font=font(18, True), fill=accent)
    draw.rectangle([tx, ty+34, tx+72, ty+38], fill=accent)
    draw.text((tx,ty+70), title1, font=font(76 if H>700 else 60, True), fill=(23,23,23))
    draw.text((tx,ty+150 if H>700 else ty+136), title2, font=font(76 if H>700 else 60, False), fill=(58,58,58))
    maxw = x - tx - 40
    words=desc.split(); line=''; dy=ty+255 if H>700 else ty+225
    for w in words:
        t=(line+' '+w).strip()
        if draw.textlength(t,font=font(24 if H>700 else 20, False))>maxw and line:
            draw.text((tx,dy),line,font=font(24 if H>700 else 20, False),fill=(90,90,90)); dy+=34; line=w
        else: line=t
    if line: draw.text((tx,dy),line,font=font(24 if H>700 else 20, False),fill=(90,90,90))
    btn_y = (ty+340 if H>700 else ty+300)
    bbox = draw.textbbox((0,0), cta, font=font(18,True))
    cta_w = bbox[2]-bbox[0] + 72
    draw.rounded_rectangle([tx,btn_y,tx+cta_w,btn_y+54], radius=27, fill=(23,23,23))
    draw.text((tx+36, btn_y+15), cta, font=font(18, True), fill=(255,255,255))
    draw.text((tx+cta_w+28, btn_y+18), 'Produk Apple pilihan', font=font(16, False), fill=accent)
    draw.text((tx, H-42), 'HBSTORE â€” Visual promosi. Foto produk asli dari sumber berlisensi (lihat ASSET_SOURCES.md).', font=font(13, False), fill=(120,120,120))
    canvas.convert('RGB').save(os.path.join(out_b,out_name), 'WEBP', quality=86, method=6)
    print('banner', out_name)

make_banner('iphone-thai-nguyen-AKEt_HWjd34.jpg','hero-iphone.webp',(1600,700),'HBSTORE Collection','iPhone','Collection','Performa canggih. Desain ikonik. Pilih iPhone favoritmu dengan pengalaman premium.','Lihat Koleksi iPhone',(620,560),(860,70))
make_banner('macbook-pexels-303383.jpg','hero-macbook.webp',(1600,700),'HBSTORE Collection','MacBook','Collection','Power untuk kerja. Elegan untuk setiap hari. Temukan MacBook untuk produktivitasmu.','Lihat Koleksi MacBook',(760,500),(760,110))
make_banner('ecosystem-pexels-6212801.jpg','hero-ecosystem.webp',(1600,700),'HBSTORE Ecosystem','One Ecosystem.','Endless Possibilities.','iPhone, Mac, iPad, Watch, dan AirPods saling terhubung untuk pengalaman Apple yang seamless.','Jelajahi Katalog',(760,520),(760,95))
make_banner('iphone-thai-nguyen-AKEt_HWjd34.jpg','hero-iphone-mobile.webp',(900,1200),'HBSTORE Collection','iPhone','Collection','Performa canggih. Desain ikonik untuk setiap momen.','Lihat Koleksi iPhone',(700,700),(100,430))
make_banner('macbook-pexels-303383.jpg','hero-macbook-mobile.webp',(900,1200),'HBSTORE Collection','MacBook','Collection','Power untuk kerja. Elegan untuk setiap hari.','Lihat Koleksi MacBook',(780,520),(60,560))
make_banner('ecosystem-pexels-6212801.jpg','hero-ecosystem-mobile.webp',(900,1200),'HBSTORE Ecosystem','One Ecosystem.','Endless Possibilities.','Perangkat Apple saling terhubung lebih seamless.','Jelajahi Katalog',(780,560),(60,520))
make_banner('iphone-omilaev-lDWTfYhZ85w.jpg','promo-banner.webp',(1600,520),'HBSTORE Promo','Upgrade','Your Setup.','Penawaran pilihan untuk produk Apple. Cek promo aktif di katalog HBSTORE.','Lihat Promo',(620,420),(860,50))
make_banner('macbook-pexels-12985958.jpg','about-banner.webp',(1600,520),'About HBSTORE','Premium Apple','Shopping Experience.','Kurasi produk Apple dan aksesoris pilihan dalam satu toko online yang rapi dan terpercaya.','Tentang Kami',(760,420),(760,50))

cat_specs=[
 ('iphone-omilaev-lDWTfYhZ85w.jpg','category-iphone.webp','iPhone','Smartphone Apple untuk setiap kebutuhan.'),
 ('ipad-pexels-1334597.jpg','category-ipad.webp','iPad','Ringan, powerful, siap untuk kerja dan kreatif.'),
 ('macbook-pexels-12985958.jpg','category-macbook.webp','MacBook','Laptop Apple untuk produktivitas dan kreativitas.'),
 ('watch-unsplash-IGO10LkxP_g.jpg','category-watch.webp','Apple Watch','Teman aktif dengan gaya premium.'),
 ('airpods-pexels-3825517.jpg','category-airpods.webp','AirPods','Audio nirkabel yang simpel dan premium.'),
 ('accessories-pexels-7742585.jpg','category-accessories.webp','Aksesoris','Charger, kabel, dan pelengkap Apple setup.'),
]
for src, outn, title, desc in cat_specs:
    W,H=1200,800
    canvas=Image.new('RGBA',(W,H),(247,247,248,255))
    draw=ImageDraw.Draw(canvas)
    photo=Image.open(os.path.join(raw,src)).convert('RGB')
    photo=cover(photo,(700,640))
    photo=ImageEnhance.Color(photo).enhance(0.93)
    photo=rounded(photo,26)
    add_shadow(canvas,[450,80,1150,720],radius=26,blur=20,opacity=28)
    canvas.alpha_composite(photo,(450,80))
    draw=ImageDraw.Draw(canvas)
    draw.text((72,120),'CATEGORY',font=font(18,True),fill=(91,60,196))
    draw.rectangle([72,150,136,154], fill=(91,60,196))
    draw.text((70,200),title,font=font(72,True),fill=(23,23,23))
    words=desc.split(); line=''; y=295
    for w in words:
        t=(line+' '+w).strip()
        if draw.textlength(t,font=font(24,False))>330 and line:
            draw.text((72,y),line,font=font(24,False),fill=(90,90,90)); y+=36; line=w
        else: line=t
    if line: draw.text((72,y),line,font=font(24,False),fill=(90,90,90))
    draw.text((72,H-48),'HBSTORE â€” Foto produk asli (lisensi sumber tercatat).',font=font(13,False),fill=(120,120,120))
    canvas.convert('RGB').save(os.path.join(out_c,outn),'WEBP',quality=86,method=6)
    print('cat', outn)
