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
