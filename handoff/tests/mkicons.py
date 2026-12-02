from PIL import Image,ImageDraw,ImageFont,ImageFilter
import os
logo=Image.open('proj/art/xtra-vision-logo.png').convert('RGB')
def up(w):
    h=round(logo.height*w/logo.width)
    im=logo.resize((w,h),Image.LANCZOS).filter(ImageFilter.UnsharpMask(radius=2,percent=90,threshold=2))
    return im
def font(sz):
    for f in ['/usr/share/fonts/truetype/google-fonts/ofl/barlowcondensed/BarlowCondensed-SemiBold.ttf','/usr/share/fonts/truetype/google-fonts/ofl/anton/Anton-Regular.ttf']:
        if os.path.exists(f):return ImageFont.truetype(f,sz)
    return ImageFont.load_default()
def bgfill(w,h):
    im=Image.new('RGB',(w,h),(13,17,23));d=ImageDraw.Draw(im)
    for y in range(h):
        t=y/h;d.line([(0,y),(w,y)],fill=(int(13+14*(1-t)),int(17+8*(1-t)),int(23+22*(1-t))))
    return im
# banner 1280x720 (Fire TV home): logo plate + tagline
B=bgfill(1280,720);d=ImageDraw.Draw(B)
L=up(980);x=(1280-L.width)//2;y=250
d.rectangle([x-10,y-10,x+L.width+10,y+L.height+10],fill=(240,199,92))
d.rectangle([x-4,y-4,x+L.width+4,y+L.height+4],fill=(36,26,6))
B.paste(L,(x,y))
f=font(64);t='DUNDALK · AFTER HOURS';w=d.textlength(t,font=f)+len(t)*10
cx=(1280-w)/2
for ch in t:
    d.text((cx,y+L.height+60),ch,font=f,fill=(240,199,92));cx+=d.textlength(ch,font=f)+10
d.rectangle([0,0,1280,10],fill=(214,92,67));d.rectangle([0,710,1280,720],fill=(214,92,67))
os.makedirs('fireicons/res/drawable-xhdpi',exist_ok=True);B.save('fireicons/res/drawable-xhdpi/banner.png');B.save('fireicons/banner-1280x720.png')
# square icon master 512
def icon(S):
    I=bgfill(S,S);d=ImageDraw.Draw(I)
    pad=round(S*.06);d.rectangle([pad,pad,S-pad,S-pad],outline=(240,199,92),width=max(2,S//64))
    w=round(S*.80);L=up(w);x=(S-w)//2;y=round(S*.36)
    d.rectangle([x-S//90-1,y-S//90-1,x+w+S//90+1,y+L.height+S//90+1],fill=(240,199,92))
    I.paste(L,(x,y))
    f=font(max(8,round(S*.11)));t='AFTER HOURS';tw=sum(d.textlength(c,font=f)+S*.012 for c in t);cx=(S-tw)/2
    for c in t:
        d.text((cx,y+L.height+S*.07),c,font=f,fill=(240,199,92));cx+=d.textlength(c,font=f)+S*.012
    f2=font(round(S*.16));d.text((S/2,S*.2),'3D',font=f2,fill=(255,220,105),anchor='mm')
    return I
for n,s in [('mdpi',48),('hdpi',72),('xhdpi',96),('xxhdpi',144),('xxxhdpi',192)]:
    os.makedirs(f'fireicons/res/mipmap-{n}',exist_ok=True)
    icon(s*4).resize((s,s),Image.LANCZOS).save(f'fireicons/res/mipmap-{n}/ic_launcher.png')
icon(2048).resize((512,512),Image.LANCZOS).save('fireicons/ic_launcher-512.png')
# web manifest/app icons too
for s in (180,192,512):
    icon(s*4).resize((s,s),Image.LANCZOS).save(f'fireicons/web-icon-{s}.png')
