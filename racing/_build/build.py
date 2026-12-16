import os,math,json,shutil,pathlib
from pathlib import Path
os.chdir(Path(__file__).parent)
tracks={f['properties']['id']:f for f in json.load(open('tracks.json'))['features']}
games=[
 ('suzuka-pass','铃鹿超越','Suzuka Rush','jp-1962',0,2910,'senna','McLaren Senna','alps_field','#ff6030','加速超车并夺冠','跟车蓄满尾流。切到空位再按超车，必须在加速时超过一辆车。',1,[[-90,2],[0,0],[485,-14],[690,-8],[995,1],[1200,4],[1570,14],[2020,24],[2200,17],[2520,9],[2740,-4],[3100,-1]]),
 ('spa-attack','斯帕攻时','Eau Rouge Attack','be-1925',0,3500,'lambo','Lamborghini Centenario','victoria_curve_02','#48e5fb','击败 77 秒幽灵车','追蓝色幽灵。三个计时段至少赢两个，总用时也要更快。',77,[[0,0],[240,2],[510,-7],[880,-30],[965,-32],[1260,10],[1800,25],[2250,31],[2600,24],[2840,14],[3060,25],[3300,14],[3670,0]]),
 ('skyline-stunt','空轨特技','Canyon Air','',0,2560,'cento','Bugatti Centodieci','quarry_04','#78ecdc','完成三次特技落地','冲上跳台。空中转方向盘横滚，或按空翻。落地前按稳姿回正。',3,[]),
 ('ring-drift','撞击竞技场','Impact Arena','',0,105,'gemera','Koenigsegg Gemera','quarry_04','#ffb54f','击毁两辆车并活到最后','绕到对手侧面按冲撞。至少击毁两辆，活到最后。倒计时结束时按击毁数决胜。',2,[]),
 ('monza-launch','蒙扎决胜','Monza Launch','it-1922',0,3790,'laf','Ferrari LaFerrari','venice_sunset','#ff554a','把握升挡并夺冠','按住起步，变绿就松手。赛车自动给油，升挡键亮绿时立即点按。',1,[[0,0],[560,1],[910,-2],[1450,2],[1850,-4],[2450,3],[2870,0],[3350,4],[4000,-1]])]
index=[]
for mode,(slug,title,en,key,start,length,car,model,sky,color,mission,hint,goal,profile) in enumerate(games):
 stunt=mode==2
 derby=mode==3
 C=dict(mode=mode,title=title,en=en,slug=slug,start=start,length=length,car=car,model=model,color=color,mission=mission,hint=hint,goal=goal)
 if stunt or derby:
  points=[]
  if stunt:C.update(stunt=True,track='Canyon Air')
  else:C.update(derby=True,track='Impact Arena')
 else:
  f=tracks[key];pts=f['geometry']['coordinates'];x0,y0=pts[0]
  points=[[round((x-x0)*111320*math.cos(math.radians(y0)),3),round((y0-y)*111320,3)] for x,y in pts]
  C.update(track=f['properties']['Name'],profile=profile)
 index.append(C)
 dest=Path('..')/slug
 (dest/'assets').mkdir(exist_ok=True,parents=True)
 for a in ['three.core.js','three.module.js','LICENSE','addons/loaders/GLTFLoader.js','addons/utils/BufferGeometryUtils.js']:
  (dest/'vendor'/a).parent.mkdir(parents=True,exist_ok=True)
  shutil.copy('vendor/'+a,dest/'vendor'/a)
 for a in ['track.js','drive.js','view.js','car-damage.js','tyre-trails.js','race-effects.js','race-formats.js','scenery-clearance.js','ring-shortcuts.js','ring-scene.js','stunt-course.js','stunt-race.js','stunt-scene.js','derby-race.js','derby-scene.js','derby-labels.js','audio.js','haptics.js','locale.js','mobile-lesson.js','main.js','style.css','tracks.LICENSE']:
  if Path(a).exists():shutil.copy(a,dest/a)
 if Path('game.html').exists():(dest/'index.html').write_text(Path('game.html').read_text().replace('TITLE',en))
 (dest/'config.js').write_text('export default '+json.dumps(dict(**C,points=points),ensure_ascii=False))
 credits=['Route centreline adapted from Tomislav Bacinger, MIT (see tracks.LICENSE) https://github.com/bacinger/f1-circuits','Elevation, widths, buildings, surroundings and handling are artistic approximations. No game assets or telemetry from GT7.','Poly Haven (CC0)  /  '+['Andreas Mischok','Greg Zaal','Grzegorz Wronkowski','Greg Zaal','Greg Zaal'][mode]+' https://polyhaven.com/a/'+sky+'  /  Rob Tuytel https://polyhaven.com/a/asphalt_02','Original synthesised race music and vehicle effects in audio.js.','Three.js MIT (vendor/LICENSE)','Artist assets via Objaverse by AllenAI https://huggingface.co/datasets/allenai/objaverse (ODC-By 1.0). Individual credits below. Changes: runtime colour, material, scaling and animation.']
 if stunt:
  credits[0:3]=['Original Canyon Air layout, bridge geometry, markers and terrain.',
    'Poly Haven (CC0) / Sergej Majboroda https://polyhaven.com/a/quarry_04 / Rob Tuytel https://polyhaven.com/a/asphalt_02',
    'Poly Haven (CC0) / Dario Barresi and Greg Zaal https://polyhaven.com/a/rock_face / Rohit Seervi https://polyhaven.com/a/red_sand']
  for asset in ['canyon-rock.jpg','canyon-normal.jpg','canyon-sand.jpg']:shutil.copy('assets/'+asset,dest/'assets')
 if derby:credits[0:3]=['Original Impact Arena layout, steel barriers, grandstands and repair bays.',
  'Poly Haven (CC0) / Sergej Majboroda https://polyhaven.com/a/quarry_04 / Rob Tuytel https://polyhaven.com/a/asphalt_02']
 for n in set([car]+(['cento','laf'] if derby else ['gemera'] if mode in (0,4) else [])):
  a='assets/'+n+'.glb';data=Path(a).read_bytes()
  meta=json.loads(data[20:20+int.from_bytes(data[12:16],'little')])['asset']['extras']
  credits.append(' / '.join(meta[k] for k in ['title','author','source','license']))
  shutil.copy(a,dest/a)
 (dest/'CREDITS.txt').write_text('\n\n'.join(credits))
 shutil.copy('assets/env-'+sky+'.jpg',dest/'assets/sky.jpg')
 shutil.copy('assets/asphalt.jpg',dest/'assets')
Path('../games.json').write_text(json.dumps(index,ensure_ascii=False))
