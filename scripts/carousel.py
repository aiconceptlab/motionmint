from PIL import Image,ImageDraw,ImageFont,ImageOps
from pathlib import Path
root=Path(__file__).resolve().parents[1]
out=root/'release/carousel';out.mkdir(parents=True,exist_ok=True)
fonts=Path('C:/Windows/Fonts')
mint='#80f4d0';gold='#ffc989';white='#f3f8fa';muted='#a9bec5'
def font(size,face='seguibl.ttf'):return ImageFont.truetype(str(fonts/face),size)
def text(d,xy,s,size,color=white,face='seguibl.ttf'):d.text(xy,s,font=font(size,face),fill=color,anchor='lt')
def base(n,tag,lines,sub):
 im=Image.new('RGB',(1080,1350));d=ImageDraw.Draw(im)
 for y in range(1350):
  a=max(0,1-abs(y-850)/900);d.line((0,y,1080,y),fill=(int(13+9*a),int(21+15*a),int(28+15*a)))
 for x in range(65,1020,48):d.line((x,505,x,1185),fill='#263c42')
 for y in range(505,1185,48):d.line((65,y,1015,y),fill='#263c42')
 d.line((65,103,1015,103),fill='#62777b');d.line((65,1232,1015,1232),fill='#62777b')
 text(d,(65,62),'AI CONCEPT LAB',22,white,'CascadiaMono.ttf');text(d,(858,62),'3D LAB',22,mint,'CascadiaMono.ttf')
 text(d,(65,146),tag,25,mint,'CascadiaMono.ttf')
 y=204
 for i,l in enumerate(lines):
  size=86
  while d.textlength(l,font=font(size))>950:size-=1
  text(d,(62,y),l,size,mint if i==len(lines)-1 else white);y+=95
 text(d,(67,y+17),sub,28,muted,'seguisb.ttf')
 text(d,(65,1263),'MOTIONMINT',21,mint,'CascadiaMono.ttf');text(d,(927,1263),f'{n:02d}/05',21,white,'CascadiaMono.ttf')
 return im,d
def card(im,d,image,box,crop=None):
 x,y,w,h=box;img=Image.open(image).convert('RGB')
 if crop:img=img.crop(crop)
 img=ImageOps.fit(img,(w,h),method=Image.Resampling.LANCZOS)
 mask=Image.new('L',(w,h));ImageDraw.Draw(mask).rounded_rectangle((0,0,w-1,h-1),radius=18,fill=255)
 im.paste(img,(x,y),mask);d.rounded_rectangle((x,y,x+w-1,y+h-1),radius=18,width=2,outline='#537b80')
def save(im,n):im.save(out/n,optimize=True)
start=root/'release/pose-start.png';end=root/'release/pose-end.png'
person=(178,442,461,735);robot=(722,429,1020,750)
im,d=base(1,'WEBCAM → ANIMATION',['Five seconds.','One 3D animation.'],'AI transfers body movement onto a character.')
card(im,d,end,(65,525,455,522),person);card(im,d,end,(558,525,455,522),robot)
text(d,(85,1070),'BODY LANDMARKS',22,white,'CascadiaMono.ttf');text(d,(578,1070),'3D CHARACTER',22,mint,'CascadiaMono.ttf')
text(d,(513,760),'→',36,gold,'seguisb.ttf')
text(d,(68,1168),'Actual tracking and retarget preview.',26,muted,'seguisb.ttf');save(im,'01-cover.png')
im,d=base(2,'01 / CAPTURE',['Record or upload','a short movement.'],'The model finds shoulders, elbows and wrists.')
card(im,d,end,(68,525,944,603),(51,420,565,760))
text(d,(68,1171),'MediaPipe Pose · CDC sample footage',25,muted,'seguisb.ttf');save(im,'02-capture.png')
im,d=base(3,'02 / RETARGET',['Same movement.','Different body.'],'Six quaternion channels drive the robot.')
card(im,d,start,(68,530,459,559),robot);card(im,d,end,(553,530,459,559),robot)
text(d,(85,1115),'0.20 S',30,white,'CascadiaMono.ttf');text(d,(570,1115),'3.65 S',30,mint,'CascadiaMono.ttf')
text(d,(68,1171),'Original MINT-01 rig · actual rendered poses',25,muted,'seguisb.ttf');save(im,'03-retarget.png')
im,d=base(4,'03 / EXPORT',['75 tracked frames.','A reusable asset.'],'The app exports real animation keyframes.')
card(im,d,end,(72,520,385,592),(1155,323,1407,932))
d.rounded_rectangle((484,520,1008,1112),radius=20,fill='#142b36',outline='#537b80',width=2)
text(d,(515,560),'OUTPUT',20,mint,'CascadiaMono.ttf')
text(d,(515,619),'JSON',53,white);text(d,(515,692),'Named quaternion tracks',25,muted,'seguisb.ttf')
d.line((515,757,976,757),fill='#537b80',width=2)
text(d,(515,799),'GLB',53,white);text(d,(515,873),'Robot + animation clip',25,muted,'seguisb.ttf')
text(d,(515,985),'6 channels · 4.93 s',30,mint,'seguisb.ttf')
text(d,(68,1174),'Verified exports from the actual browser app.',24,muted,'seguisb.ttf');save(im,'04-export.png')
im,d=base(5,'FREE SOURCE CODE',['Make characters','move with you.'],'Capture, preview, export. All in your browser.')
card(im,d,end,(68,520,944,500),(34,266,1406,1054))
d.rounded_rectangle((68,1040,1012,1191),radius=20,fill=mint)
text(d,(104,1063),'Comment “CODE”',53,'#0c2527');text(d,(106,1130),'to get the link.    →',35,'#0c2527','seguisb.ttf');save(im,'05-code.png')
preview=Image.new('RGB',(1350,337))
for i,p in enumerate(sorted(out.glob('*.png'))):preview.paste(Image.open(p).resize((270,337)),(i*270,0))
preview.save(root/'release/preview.jpg',quality=94)
