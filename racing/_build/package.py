import json,os,re,zipfile
from pathlib import Path
os.chdir(Path(__file__).parent.parent)
names=[c['slug'] for c in json.load(open('games.json'))]+['screens']
with zipfile.ZipFile('racing-en.zip','w',zipfile.ZIP_DEFLATED,compresslevel=3) as z:
 for p in [Path(t) for t in ['README.md','index.html','games.json']]+[p for n in names for p in Path(n).rglob('*') if p.is_file() and not p.name.startswith('.')]:
  if p.name=='index.html' and p.parent==Path('.'):
   s=p.read_text()
   z.writestr('index.html',re.sub(r'<a href="racing-en.zip"[^>]*>[^<]*</a>', '', s))
  else:z.write(p)
with zipfile.ZipFile('racing-en.zip') as z:
 assert not z.testzip()
 print(len(z.namelist()),'files')
