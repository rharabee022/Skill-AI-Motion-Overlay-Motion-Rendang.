import subprocess,os,json
os.chdir(os.path.dirname(os.path.abspath(__file__)))  # put the source videos in footage/
C=[ # id, file, in, out
 ('c1','IMG_0904',19.8,22.9),   # hook: standing calm
 ('c2','IMG_0904',6.9,8.5),     # hair flip
 ('c3','IMG_0902',3.9,5.7),     # lean in, hands at hairline
 ('c4','IMG_0904',8.4,10.0),    # hand on head pose
 ('c5','IMG_0902',15.4,17.2),   # hair touch
 ('c6','IMG_0902',36.6,41.2),   # close-up ending
]
meta={}
for cid,f,a,b in C:
    d=f'clips/{cid}'; os.makedirs(d,exist_ok=True)
    subprocess.run(['ffmpeg','-v','error','-y','-ss',str(a),'-t',str(b-a),'-i',f'footage/{f}.mov','-vf','scale=1080:1920,fps=30','-q:v','3',f'{d}/%04d.jpg'],check=True)
    meta[cid]=len(os.listdir(d))
json.dump(meta,open('clips/meta.json','w')); print(meta)
