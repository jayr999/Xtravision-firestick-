#!/usr/bin/env python3
# Copies the web files from the APK's www folder into the repo's live/ folder and writes live/manifest.json (v bumps only when something changed).
import os,sys,json,hashlib,shutil,glob
S=os.path.dirname(os.path.abspath(__file__))
W=S+'/fireproj/app/src/main/assets/www'
R='/home/claude/xtravision-firestick-/live'
os.makedirs(R,exist_ok=True)
files={}
SKIP={'glr.js'}   # experimental GPU renderer: not loaded on the stick
for ext in ('js','css','html','webmanifest'):
    for f in sorted(glob.glob(W+'/*.'+ext)):
        n=os.path.basename(f)
        if n in SKIP: continue
        b=open(f,'rb').read()
        files[n]=hashlib.sha256(b).hexdigest(); shutil.copyfile(f,R+'/'+n)
for f in os.listdir(R):
    if f!='manifest.json' and f not in files: os.remove(R+'/'+f)
old={}
try: old=json.load(open(R+'/manifest.json'))
except Exception: pass
if old.get('files')==files: print('no change, v',old.get('v')); sys.exit(0)
v=int(old.get('v',0))+1
json.dump({'v':v,'files':files},open(R+'/manifest.json','w'),indent=1,sort_keys=True)
print('live v',v,len(files),'files')
