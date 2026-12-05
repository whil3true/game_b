from pathlib import Path
from PIL import Image
root=Path(__file__).resolve().parents[1]
src=root/'artifacts/bake'
out=root/'public/art'
for channel,name in [('colour','coast.webp'),('depth','sounding.png')]:
    image=Image.new('RGB',(4096,3072))
    for y in range(4):
        for x in range(4):
            with Image.open(src/f'{channel}-{x}-{y}.png') as tile:
                image.paste(tile.convert('RGB'),(x*1024,y*768))
    if channel=='depth':image.save(out/name,optimize=True)
    else:image.save(out/name,quality=91,method=5)
Image.open(src/'title.png').convert('RGB').save(out/'frontispiece.webp',quality=91,method=5)
# Subtle glints are composited only over pixels classified as sea in the depth pass.
import numpy as np
water=np.array(Image.open(out/'sounding.png').resize((1024,768),Image.Resampling.NEAREST))[:,:,2]>245
yy,xx=np.mgrid[:768,:1024]
crest=np.maximum(0,np.sin(yy*.73+np.sin(xx*.14+yy*.04)*2.6))**9
patch=np.maximum(0,np.sin(xx*.11+yy*.06)*np.sin(xx*.045-yy*.09))
rgba=np.zeros((768,1024,4),dtype='uint8')
rgba[:,:,:3]=[206,223,187]
rgba[:,:,3]=(water*crest*patch*106).astype('uint8')
Image.fromarray(rgba).save(out/'glints.png',optimize=True)
