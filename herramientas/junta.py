import sys,glob
from PIL import Image
out,cols=sys.argv[1],int(sys.argv[2]); fs=[f for a in sys.argv[3:] for f in sorted(glob.glob(a))]
im=[Image.open(f).convert('RGB') for f in fs]; w,h=im[0].size; r=(len(im)+cols-1)//cols
o=Image.new('RGB',(w*cols,h*r)); [o.paste(x,((i%cols)*w,(i//cols)*h)) for i,x in enumerate(im)]; o.save(out); print(o.size)
