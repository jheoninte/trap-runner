from pathlib import Path
import subprocess,json,hashlib
from PIL import Image,ImageDraw,ImageFont
R=Path.cwd();O=R/'artifacts/promo-en';v=O/'Neon-Trickster-English-Trailer-3min-1080p.mp4'
def call(args):return subprocess.run(args,capture_output=True,text=True)
p=call(['ffprobe','-v','error','-show_entries','format=duration,size:stream=codec_type,codec_name,width,height,r_frame_rate,sample_rate','-of','json',str(v)]);assert p.returncode==0,p.stderr
probe=json.loads(p.stdout);assert abs(float(probe['format']['duration'])-180)<.1
video=next(s for s in probe['streams'] if s['codec_type']=='video');assert(video['width'],video['height'])==(1920,1080);assert video['codec_name']=='h264';assert any(s['codec_type']=='audio' and s['codec_name']=='aac' for s in probe['streams'])
q=call(['ffmpeg','-hide_banner','-v','error','-i',str(v),'-f','null','-']);assert q.returncode==0 and not q.stderr.strip(),q.stderr
metrics=call(['ffmpeg','-hide_banner','-i',str(v),'-af','ebur128=peak=true','-vn','-f','null','-']);(O/'audio-qa.log').write_text(metrics.stderr,encoding='utf-8')
black=call(['ffmpeg','-hide_banner','-i',str(v),'-vf','blackdetect=d=0.5:pix_th=0.10:pic_th=0.98','-an','-f','null','-']);bl=[s for s in black.stderr.splitlines() if 'black_start' in s];assert not bl,bl
sheet=Image.new('RGB',(1600,1200),'#111525');d=ImageDraw.Draw(sheet);font=ImageFont.truetype('C:/Windows/Fonts/segoeui.ttf',22)
for i,t in enumerate([2,6,10,22,38,53,69,88,109,132,155,174]):
 path=O/f'qa-frame-{i:02}.jpg';p=call(['ffmpeg','-hide_banner','-loglevel','error','-y','-ss',str(t),'-i',str(v),'-frames:v','1',str(path)]);assert p.returncode==0,p.stderr
 im=Image.open(path).resize((400,225));x=i%4*400;y=i//4*400;sheet.paste(im,(x,y+40));d.text((x+12,y+8),f'{t//60:02}:{t%60:02}',font=font,fill='white')
sheet.save(O/'review-contact-sheet.jpg',quality=92)
used=json.loads((O/'timeline.json').read_text());assets=sorted(set(s['clip'] for s in used if 'clip'in s));records=[]
for n in assets:
 p=O/'clips'/(n+'.webm');records.append({'file':str(p.relative_to(R)),'sha256':hashlib.sha256(p.read_bytes()).hexdigest()})
report={'durationSeconds':float(probe['format']['duration']),'probe':probe,'decodePassed':True,'blackIntervalsOverHalfSecond':bl,'source':'Actual English GameScene recordings with deterministic recorded inputs; successful runs matched every state-trace tick. Edited speed and transitions; touch deck cropped while preserving entire 1280x720 playfield.','assets':'Existing game title/chamber art; original game effects; public/audio/bgm_stage_1..4.mp3. No external stock footage or music.','clips':records,'videoSha256':hashlib.sha256(v.read_bytes()).hexdigest(),'uploadedToYoutube':False}
(O/'delivery-evidence.json').write_text(json.dumps(report,indent=2))
print(json.dumps({'duration':report['durationSeconds'],'megabytes':round(v.stat().st_size/1e6,1),'decode':'PASS','black_frames':'PASS','audio_summary':metrics.stderr[-650:]},indent=2))
