import sys,os,numpy as np
from PIL import Image
S='/tmp/claude-0/s/989215842917/scratchpad'; A,B=sys.argv[1:3]
for f in sorted(os.listdir(f'{S}/{A}')):
    if not os.path.exists(f'{S}/{B}/{f}'): print(f,'FALTA'); continue
    a=np.asarray(Image.open(f'{S}/{A}/{f}').convert('RGB'),int); b=np.asarray(Image.open(f'{S}/{B}/{f}').convert('RGB'),int)
    if a.shape!=b.shape: print(f,a.shape,b.shape); continue
    d=np.abs(a-b); print(f'{f:28s} media {d.mean():.3f}  max {d.max()}  >8: {(d.max(2)>8).mean()*100:.2f}%')
