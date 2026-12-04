import json,os
os.chdir(os.path.dirname(os.path.abspath(__file__)))
t=open('template.html').read()
open('index.html','w').write(t.replace('/*TXT*/',json.dumps(json.load(open('text.json')),ensure_ascii=False)).replace('/*META*/',open('clips/meta.json').read()))
