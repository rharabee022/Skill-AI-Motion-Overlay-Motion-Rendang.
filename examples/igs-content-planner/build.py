# build index.html from template.html + text.json (edit text.json after Rhara approves the texts)
import json, os
os.chdir(os.path.dirname(os.path.abspath(__file__)))
t=open('template.html').read(); tx=json.load(open('text.json'))
open('index.html','w').write(t.replace('/*TXT*/',json.dumps(tx,ensure_ascii=False)))
