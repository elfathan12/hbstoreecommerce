from PIL import Image, ImageDraw, ImageFont, ImageEnhance, ImageFilter
import os
base=r"D:\TUGAS SEMESTER 7\TUGAS SEMESTER 7\E-COMMERCE\TUGAS AKHIR\public\assets"
raw=os.path.join(base,'photos','raw')
out_b=os.path.join(base,'photos','banners')

def font(size,bold=False):
    p=r"C:\Windows\Fonts\segoeuib.ttf" if bold else r"C:\Windows\Fonts\segoeui.ttf"
    return ImageFont.truetype(p,size) if os.path.exists(p) else ImageFont.load_default()
def cover(img,size):
    w,h=img.size; tw,th=size; scale=max(tw/w,th/h); nw,nh=int(w*scale),int(h*scale)
    img=img.resize((nw,nh),Image.LANCZOS); left=(nw-tw)//2; top=(nh-th)//2
    return img.crop((left,top,left+tw,top+th))
def rounded(img,radius):
    mask=Image.new('L',img.size,0); d=ImageDraw.Draw(mask); d.rounded_rectangle([0,0,img.size[0],img.size[1]],radius=radius,fill=255); out=Image.new('RGBA',img.size); out.paste(img.convert('RGBA'),(0,0),mask); return out
def add_shadow(canvas,bbox,radius=20,blur=18,opacity=30):
    shadow=Image.new('RGBA',canvas.size,(0,0,0,0)); sd=ImageDraw.Draw(shadow); sd.rounded_rectangle(bbox,radius=radius,fill=(0,0,0,opacity)); shadow=shadow.filter(ImageFilter.GaussianBlur(blur)); canvas.alpha_composite(shadow)

def make_ecosystem(size,out_name,mobile=False):
    W,H=size
    canvas=Image.new('RGBA',size,(247,247,248,255))
    draw=ImageDraw.Draw(canvas)
    draw.ellipse([W-520,-80,W+120,560],fill=(91,60,196,10))
    mac=cover(Image.open(os.path.join(raw,'macbook-pexels-303383.jpg')).convert('RGB'), (520,340))
    iphone=cover(Image.open(os.path.join(raw,'iphone-omilaev-lDWTfYhZ85w.jpg')).convert('RGB'), (180,220))
    ipad=cover(Image.open(os.path.join(raw,'ipad-pexels-1334597.jpg')).convert('RGB'), (210,280))
    watch=cover(Image.open(os.path.join(raw,'watch-unsplash-IGO10LkxP_g.jpg')).convert('RGB'), (150,180))
    air=cover(Image.open(os.path.join(raw,'airpods-unsplash-mru38VH7tII.jpg')).convert('RGB'), (150,150))
    for im in [mac,iphone,ipad,watch,air]:
        pass
    mac=ImageEnhance.Color(mac).enhance(0.94); iphone=ImageEnhance.Color(iphone).enhance(0.94); ipad=ImageEnhance.Color(ipad).enhance(0.94); watch=ImageEnhance.Color(watch).enhance(0.94); air=ImageEnhance.Color(air).enhance(0.94)
    mac=rounded(mac,22); iphone=rounded(iphone,20); ipad=rounded(ipad,20); watch=rounded(watch,20); air=rounded(air,20)
    if not mobile:
        placements=[(mac,(780,180)),(ipad,(1285,140)),(iphone,(700,330)),(watch,(1215,430)),(air,(1045,470))]
    else:
        placements=[(mac,(120,520)),(ipad,(560,470)),(iphone,(60,760)),(watch,(520,760)),(air,(320,900))]
    for im,(x,y) in placements:
        add_shadow(canvas,[x,y,x+im.size[0],y+im.size[1]],radius=20,blur=18,opacity=26)
        canvas.alpha_composite(im,(x,y))
    draw=ImageDraw.Draw(canvas)
    tx=96; ty=110 if not mobile else 85
    accent=(91,60,196)
    draw.text((tx,ty),'HBSTORE ECOSYSTEM'.upper(),font=font(18,True),fill=accent)
    draw.rectangle([tx,ty+34,tx+72,ty+38],fill=accent)
    draw.text((tx,ty+70),'One Ecosystem.',font=font(72 if not mobile else 58,True),fill=(23,23,23))
    draw.text((tx,ty+148 if not mobile else ty+132),'Endless Possibilities.',font=font(72 if not mobile else 58,False),fill=(58,58,58))
    desc='iPhone, Mac, iPad, Watch, dan AirPods saling terhubung untuk pengalaman Apple yang seamless.'
    maxw = 620 if not mobile else 720
    words=desc.split(); line=''; dy=ty+250 if not mobile else ty+225
    for w in words:
        t=(line+' '+w).strip()
        if draw.textlength(t,font=font(24 if not mobile else 20,False))>maxw and line:
            draw.text((tx,dy),line,font=font(24 if not mobile else 20,False),fill=(90,90,90)); dy+=34; line=w
        else: line=t
    if line: draw.text((tx,dy),line,font=font(24 if not mobile else 20,False),fill=(90,90,90))
    btn_y=ty+340 if not mobile else ty+300
    draw.rounded_rectangle([tx,btn_y,tx+220,btn_y+54],radius=27,fill=(23,23,23))
    draw.text((tx+38,btn_y+15),'Jelajahi Katalog',font=font(18,True),fill=(255,255,255))
    draw.text((tx+248,btn_y+18),'Semua kategori Apple',font=font(16,False),fill=accent)
    draw.text((tx,H-42),'HBSTORE — Visual promosi. Foto produk asli dari sumber berlisensi (lihat ASSET_SOURCES.md).',font=font(13,False),fill=(120,120,120))
    canvas.convert('RGB').save(os.path.join(out_b,out_name),'WEBP',quality=86,method=6)
    print('ok',out_name)

make_ecosystem((1600,700),'hero-ecosystem.webp',mobile=False)
make_ecosystem((900,1200),'hero-ecosystem-mobile.webp',mobile=True)
