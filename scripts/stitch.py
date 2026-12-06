from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter

root = Path(__file__).resolve().parents[1]
src = root / 'artifacts/bake'
out = root / 'public/art'

def plate(channel):
    canvas = Image.new('RGB', (4096,3072))
    for y in range(4):
        for x in range(4):
            with Image.open(src / f'{channel}-{x}-{y}.png') as tile:
                canvas.paste(tile.convert('RGB'), (x*1024,y*768))
    return canvas

def depth(rgb):
    return rgb[:,:,0].astype('int32')*256 + rgb[:,:,1]

colour = plate('colour')
colour.save(out/'coast.webp',quality=91,method=5)
plate('depth').save(out/'sounding.png',optimize=True)
front = np.asarray(Image.open(out/'sounding.png'))
under = np.asarray(plate('depth-cut'))
changed = (depth(under) - depth(front)) > 2
# The transparent patch contains only the static surfaces exposed by opening the arches.
mask = Image.fromarray((changed*255).astype('uint8'))
lower = plate('colour-cut')
lower.putalpha(mask.filter(ImageFilter.MaxFilter(5)))
lower.save(out/'coast-cut.webp',quality=91,method=5)
sound = np.zeros_like(under)
sound[changed,:2] = under[changed,:2]
sound[changed,2] = 255
Image.fromarray(sound).save(out/'sounding-cut.png',optimize=True)
# Preserve source depths without blending, so the CPU can distinguish a foreground arch.
cover = np.zeros_like(front)
cover[changed,:2] = front[changed,:2]
cover[changed,2] = 255
Image.fromarray(cover).resize((768,576),Image.Resampling.NEAREST).save(out/'cover-field.png',optimize=True)
Image.open(src/'title.png').convert('RGB').save(out/'frontispiece.webp',quality=91,method=5)

water=np.array(Image.open(out/'sounding.png').resize((1024,768),Image.Resampling.NEAREST))[:,:,2]>245
yy,xx=np.mgrid[:768,:1024]
crest=np.maximum(0,np.sin(yy*.73+np.sin(xx*.14+yy*.04)*2.6))**9
patch=np.maximum(0,np.sin(xx*.11+yy*.06)*np.sin(xx*.045-yy*.09))
rgba=np.zeros((768,1024,4),dtype='uint8')
rgba[:,:,:3]=[206,223,187]
rgba[:,:,3]=(water*crest*patch*106).astype('uint8')
Image.fromarray(rgba).save(out/'glints.png',optimize=True)
