from PIL import Image,ImageDraw,ImageFont,ImageEnhance,ImageFilter
from pathlib import Path
import json,subprocess,hashlib
R=Path.cwd(); O=R/'artifacts/promo-en'; A=O/'design'; A.mkdir(exist_ok=True); (O/'edited').mkdir(exist_ok=True)
W,H=1920,1080
fontpath='C:/Windows/Fonts/bahnschrift.ttf'
def font(n):return ImageFont.truetype(fontpath,n)
def centered(d,text,y,size,color):
 f=font(size); b=d.textbbox((0,0),text,font=f); d.text(((W-(b[2]-b[0]))/2,y),text,font=f,fill=color,stroke_width=0)
def background():
 im=Image.new('RGB',(W,H),(5,8,25)); d=ImageDraw.Draw(im)
 for y in range(H):d.line((0,y,W,y),fill=(5+int(y/H*8),8+int(y/H*5),25+int(y/H*15)))
 for x in range(-600,2100,150):d.line((x,0,x+700,H),fill=(13,24,49),width=2)
 d.line((100,100,380,100),fill='#35e6ff',width=5);d.line((1540,980,1820,980),fill='#ff39bd',width=5)
 return im
logo=Image.open(R/'public/art/title/logo-en.webp').convert('RGBA')
chamber=Image.open(R/'public/art/title/chamber.webp').convert('RGB').resize((W,H)); chamber=ImageEnhance.Brightness(chamber).enhance(.24)
for name,title,sub in [('chapter1','FAIL. LEARN. OUTSMART.','Quick retries. Clever escapes.'),('chapter2','NEW ROOM. NEW RULES.','Lasers. Collapsing floors. Gravity shifts.'),('chapter3',"ONE MORE TRY.",'100 stages. One very stubborn robot.')]:
 im=background();im=Image.blend(im,chamber,.35);d=ImageDraw.Draw(im);centered(d,'NEON TRICKSTER  /  GAMEPLAY TRAILER',260,28,'#7f9db3');centered(d,title,445,92,'#effaff');centered(d,sub,580,42,'#72ecfa');d.line((800,715,1120,715),fill='#ff39bd',width=4);im.save(A/(name+'.png'))
for name in ['title','end']:
 im=ImageEnhance.Brightness(chamber).enhance(1.6).convert('RGBA'); l=logo.copy();l.thumbnail((1460,510));im.alpha_composite(l,((W-l.width)//2,160));d=ImageDraw.Draw(im)
 if name=='title':centered(d,'TRUST YOUR REFLEXES. QUESTION EVERYTHING ELSE.',750,44,'#f0faff');centered(d,'OFFICIAL ENGLISH GAMEPLAY TRAILER',850,28,'#79f2f7')
 else:centered(d,'HOW FAR WILL YOU GET?',735,64,'#ffffff');centered(d,'FOLLOW FOR LAUNCH UPDATES',850,34,'#77efff')
 im.convert('RGB').save(A/(name+'.png'))
labels={1:('A SIMPLE JUMP. A SNEAKY TWIST.','Learn the trap. Find your opening.'),2:('FAIL. LEARN. OUTSMART.','Every retry is a fresh chance.'),3:('NEW ROOM. NEW RULES.','Keep moving. Keep adapting.'),4:('ONE MORE TRY.','Make the impossible look easy.')}
for g,(title,sub) in labels.items():
 im=Image.new('RGBA',(W,H),(0,0,0,0));d=ImageDraw.Draw(im);d.rounded_rectangle((150,94,1770,1004),radius=10,outline='#24435a',width=2);d.rectangle((160,1004,440,1008),fill='#35e6ff');d.rectangle((1480,1004,1760,1008),fill='#ff39bd');centered(d,title,30,38,'#e5fbff');centered(d,sub,1030,28,'#a9cbd9');im.save(A/f'overlay-{g}.png')
for name,head in [('fail-1','THE FLOOR IS LYING.'),('fail-41',"DON'T TRUST ANYTHING.")]:
 im=Image.new('RGBA',(W,H),(0,0,0,0));d=ImageDraw.Draw(im);centered(d,head,24,50,'#ffffff');centered(d,'NEON TRICKSTER  /  ACTUAL GAMEPLAY',1030,25,'#6beef9');im.save(A/(name+'.png'))
thumb=Image.open(A/'title.png').convert('RGB');d=ImageDraw.Draw(thumb);d.rounded_rectangle((470,935,1450,1040),radius=18,fill='#ed26ab');centered(d,'THIS GAME PLAYS DIRTY.',944,60,'#ffffff');thumb.resize((1280,720),Image.Resampling.LANCZOS).save(O/'youtube-thumbnail.jpg',quality=95)
print('Design assets ready',flush=True)
import sys,shutil
if '--render' not in sys.argv:sys.exit(0)
FF=shutil.which('ffmpeg'); FP=shutil.which('ffprobe')
ids=[1,6,11,16,21,25,29,31,36,41,46,50,56,61,64,67,71,75,81,87,91,94,97,99,100]
rep=json.loads((R/'artifacts/campaign/replays.json').read_text())['replays'];secs={r['id']:len(r['trace'])/60 for r in rep};extra=(142-sum(secs[n] for n in ids))/len(ids)
timeline=[{'clip':'fail-1','duration':4,'overlay':'fail-1'},{'clip':'stage-46','duration':4,'overlay':'fail-6'},{'card':'title','duration':5}]
for i,n in enumerate(ids):
 if i==5:timeline.append({'card':'chapter1','duration':5})
 if i==11:timeline.append({'card':'chapter2','duration':5})
 if i==18:timeline.append({'card':'chapter3','duration':5})
 timeline.append({'clip':f'stage-{n}','duration':secs[n]+extra,'overlay':f'overlay-{1 if i<5 else 2 if i<11 else 3 if i<18 else 4}'})
timeline.append({'card':'end','duration':10})
# The hook uses the second genuine failure, not a fabricated sequence.
(O/'design/fail-6.png').write_bytes((O/'design/fail-41.png').read_bytes())
assert abs(sum(s['duration'] for s in timeline)-180)<.001
cursor=0
for s in timeline:s['start']=round(cursor,3);cursor+=s['duration']
(O/'timeline.json').write_text(json.dumps(timeline,indent=2))
def run(args):
 p=subprocess.run([FF,'-hide_banner','-loglevel','error','-y',*args],capture_output=True,text=True)
 if p.returncode:raise RuntimeError(p.stderr[-5000:])
def duration(path):
 data=subprocess.check_output([FP,'-v','error','-select_streams','v:0','-show_entries','packet=pts_time','-of','csv=p=0',str(path)],text=True)
 return max(float(x.strip().split(',')[0]) for x in data.splitlines() if x.strip())+1/30
for i,s in enumerate(timeline):
 dest=O/'edited'/f'{i:02}.mp4';dur=s['duration']; fade=f'fade=t=in:st=0:d=0.12,fade=t=out:st={max(0,dur-.16):.6f}:d=0.16'
 if 'card'in s:
  run(['-loop','1','-framerate','30','-i',str(A/(s['card']+'.png')),'-f','lavfi','-i','anullsrc=r=48000:cl=stereo','-vf',f'scale=1940:1092,crop=1920:1080:x=10+4*sin(t/2):y=6,{fade},format=yuv420p','-t',f'{dur:.6f}','-c:v','libx264','-preset','fast','-crf','19','-threads','2','-c:a','aac','-b:a','192k','-ar','48000','-ac','2',str(dest)])
 else:
  src=O/'clips'/(s['clip']+'.webm');sourceDur=duration(src);factor=dur/sourceDur;s['sourceDuration']=round(sourceDur,3);s['speed']=round(1/factor,3)
  vf=f'[0:v]setpts={factor:.8f}*(PTS-STARTPTS),crop=1280:720:0:0,scale=1600:900:flags=lanczos,pad=1920:1080:160:104:color=0x080b19,setsar=1[v];[v][1:v]overlay=0:0,{fade},fps=30,format=yuv420p[out]'
  tempo=1/factor;filters=[]
  while tempo>2:filters.append('atempo=2');tempo/=2
  while tempo<.5:filters.append('atempo=0.5');tempo/=.5
  filters.extend([f'atempo={tempo:.8f}',f'apad=whole_dur={dur:.6f}',f'atrim=duration={dur:.6f}','aresample=48000','aformat=channel_layouts=stereo'])
  run(['-i',str(src),'-loop','1','-i',str(A/(s['overlay']+'.png')),'-filter_complex',vf,'-map','[out]','-map','0:a:0','-af',','.join(filters),'-t',f'{dur:.6f}','-c:v','libx264','-preset','fast','-crf','19','-threads','2','-c:a','aac','-b:a','192k','-ar','48000','-ac','2',str(dest)])
 print(f'Edited {i+1}/{len(timeline)}: '+s.get('clip',s.get('card')),flush=True)
concat=O/'edited/concat.txt';concat.write_text('\n'.join("file '"+str((O/'edited'/f'{i:02}.mp4').resolve()).replace('\\','/')+"'" for i in range(len(timeline))))
run(['-f','concat','-safe','0','-i',str(concat),'-c','copy',str(O/'picture-and-sfx.mp4')])
args=[]
for n in [1,2,3,4]:args+=['-stream_loop','-1','-i',str(R/f'public/audio/bgm_stage_{n}.mp3')]
filters=[]
for i in range(4):filters.append(f'[{i}:a]atrim=0:45.75,asetpts=PTS-STARTPTS,aresample=48000,aformat=channel_layouts=stereo[m{i}]')
filters+=['[m0][m1]acrossfade=d=1:c1=tri:c2=tri[x1]','[x1][m2]acrossfade=d=1:c1=tri:c2=tri[x2]','[x2][m3]acrossfade=d=1:c1=tri:c2=tri,afade=t=in:d=1,afade=t=out:st=175:d=5[music]']
run([*args,'-filter_complex',';'.join(filters),'-map','[music]','-t','180','-c:a','pcm_s16le',str(O/'soundtrack.wav')])
final=O/'Neon-Trickster-English-Trailer-3min-1080p.mp4'
run(['-i',str(O/'picture-and-sfx.mp4'),'-i',str(O/'soundtrack.wav'),'-filter_complex','[0:a]volume=0.9[sfx];[1:a]volume=0.30[music];[sfx][music]amix=inputs=2:duration=longest:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=9[a]','-map','0:v:0','-map','[a]','-c:v','copy','-c:a','aac','-b:a','256k','-ar','48000','-t','180','-movflags','+faststart','-metadata','title=Neon Trickster | Trust Nothing. Try Again. | Official Gameplay Trailer','-metadata','comment=Actual English gameplay captured from Neon Trickster. Edited pacing; original game music and effects. No platform availability claims.',str(final)])
(O/'timeline.json').write_text(json.dumps(timeline,indent=2))
(O/'youtube-upload.txt').write_text('TITLE\nNeon Trickster - Trust Nothing. Try Again. | Official Gameplay Trailer\n\nDESCRIPTION\nThe floor is lying. The exit has other plans. And one tiny robot refuses to give up.\n\nMeet Neon Trickster, a trap-filled platform adventure with 100 stages, quick retries, hidden hazards, collapsing floors, lasers, and gravity twists. Learn each room, turn mistakes into experience, and go for one more try.\n\nSome failed attempts leave tombstones that can become footholds on your next run. Watch the room. Find your opening. Outsmart the trap.\n\nFollow for launch updates.\n\nThis trailer features actual English gameplay with edited pacing. Music and sound effects are from the game.\n\n#NeonTrickster #Platformer #IndieGame #GameplayTrailer #RageGame\n',encoding='utf-8')
print('FINAL '+str(final),flush=True)
