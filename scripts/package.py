from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED
root=Path(__file__).resolve().parents[1]
dist=root/'dist'
if not (dist/'index.html').is_file(): raise SystemExit('Build the static release first.')
target=root/'artifacts'/'tideglass-canticle.zip'
target.parent.mkdir(exist_ok=True)
with ZipFile(target,'w') as archive:
    for source in sorted(dist.rglob('*')):
        if source.is_file():
            info=ZipInfo(source.relative_to(dist).as_posix(),(2020,1,1,0,0,0))
            info.compress_type=ZIP_DEFLATED;info.external_attr=0o644<<16
            archive.writestr(info,source.read_bytes())
with ZipFile(target) as archive:
    assert archive.testzip() is None
print(target, target.stat().st_size, 'bytes')
