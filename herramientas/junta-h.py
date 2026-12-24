import sys
from PIL import Image
l=[Image.open(f) for f in sys.argv[2:]]
h=max(i.height for i in l); o=Image.new('RGB',(sum(i.width+10 for i in l),h),(60,60,70)); x=0
for i in l: o.paste(i,(x,0)); x+=i.width+10
o.save(sys.argv[1])
