#!/usr/bin/env python3
"""Synthetic landscape coverage, deliberately separate from editorial production."""
import argparse,hashlib,json,shutil
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
def timeline():
 def node(kind,id,box,**kw):return dict(dict(kind=kind,id=id,box=box,at=0,settle=0,end=150,role='primary',meaning='Synthetic landscape capability test'),**kw)
 def title(text):return node('text','heading',[80,60,1760,100],text=text,style={'fontSize':56,'background':'#dac17c','padding':12})
 groups=[
 ('photo',[title('LANDSCAPE · PHOTO AND CONTEXT'),node('photo','photo',[100,220,920,610],file='template-example.svg',fit='contain',attachment='tape'),node('text','context',[1140,270,650,400],at=18,settle=30,entry={'kind':'slide-x','distance':60},text='One image.\nOne clear idea.',style={'fontSize':64})]),
 ('table',[title('COMPARE CLAIMS WITH EVIDENCE'),node('table','table',[100,230,1720,600],headers=['Question','Evidence','Status'],columnWidths=[.32,.42,.26],fontSize=32,source='Synthetic fixture — no factual claims',rows=[{'cells':['What changed?','Original statement','Observed'],'at':15},{'cells':['Why changed?','Further evidence','Unresolved'],'at':40}])]),
 ('timeline',[title('FOLLOW THE SEQUENCE'),node('timeline','timeline',[140,330,1640,400],fontSize=48,items=[{'label':'FIRST','detail':'Original position','at':15},{'label':'THEN','detail':'New context','at':40},{'label':'NOW','detail':'What we know','at':65}])]),
 ('compare',[title('TWO SIDES, ONE QUESTION'),node('compare','compare',[100,240,1720,550],variant='hero',left={'title':'CLAIM','detail':'Stated position','color':'#b92729'},right={'title':'ACTION','detail':'Observed behavior','color':'#294f68'},relation='VS',relationMeaning='Compare statements with observed actions',leftAt=5,leftSettle=20,rightAt=25,rightSettle=40,relationAt=45,relationSettle=60,titleSize=70,detailSize=40,badgeSize=100)]),
 ('chart',[title('OBSERVATIONS BEFORE CONCLUSIONS'),node('line-chart','chart',[100,220,1720,630],title='Synthetic observations',source='Synthetic fixture',unit='index',points=[{'x':0,'y':20},{'x':.5,'y':60},{'x':1,'y':40}],domain=[0,100],drawAt=5,drawSettle=80,axisFontSize=28,titleFontSize=36,sourceFontSize=28,footerFontSize=28,connectionLabel='Illustrative points')]),
 ('reposition',[title('MOVE THE FOCUS'),node('photo','moving-photo',[1100,240,600,600],file='template-example.svg',fit='contain',reposition={'at':20,'settle':50,'from':[160,240]}),node('text','label',[150,300,750,250],at=60,settle=75,text='Make room for\nthe next idea.',style={'fontSize':60})])]
 scenes=[]
 for i,(name,nodes) in enumerate(groups):
  start=i*150;scenes.append(dict(id=name,start=start,end=start+150,title='',kicker='',collage={'preset':'landscape-'+name,'nodes':nodes,'captionBox':[160,900,1520,130],'captionSize':44,'translationSize':30},captions=[{'start':start,'end':start+150,'text':'Synthetic layout validation','translation':'横屏合成示例，不是节目内容'}]))
 for scene in scenes:
  if scene['id']=='reposition':scene['collage']['allowOverlaps']=[{'a':'moving-photo','b':'label','reason':'Label starts at 60 after photo settles at 50; only historical swept bounds overlap.'}]
 # Independent brand interval reserves transition windows away from collages.
 for i in range(3):
  start=900+i*90;scenes.append(dict(id=f'brand-{i}',kind='brand',start=start,end=start+90,title='',kicker='',captions=[]))
 return {'format':'landscape','masthead':'LANDSCAPE TEST','eyebrow':'SYNTHETIC','brandProfile':'swaintalk-v1','scenes':scenes,'transitions':[{'id':'wide-wipe','effect':'color-wipe','start':975,'cut':990,'end':1005,'color':'#b92729'},{'id':'wide-iris','effect':'iris','start':1065,'cut':1080,'end':1095,'color':'#22211f'}]}
def create(dest):
 dest=Path(dest);shutil.copytree(ROOT/'assets/template',dest,ignore=shutil.ignore_patterns('node_modules','out','__pycache__'))
 data=timeline();p=dest/'src/timeline.json';p.write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n')
 events=[dict(id=s['id']+':collage',effect='collage',start=s['start'],settle=s['end']-1,end=s['end'],bbox=[0,0,1920,1080],focus=True,meaning='Synthetic landscape coverage',sound={'kind':'none','reason':'Silent geometry fixture'}) for s in data['scenes'] if s.get('collage')]
 events.extend(dict(id=t['id'],effect=t['effect'],start=t['start'],settle=t['end']-1,end=t['end'],bbox=[0,0,1920,1080],focus=True,meaning='Landscape transition coverage',sound={'kind':'none','reason':'Silent geometry fixture'}) for t in data['transitions'])
 (dest/'motion-plan.json').write_text(json.dumps({'format':'landscape','duration_frames':1170,'timeline_sha256':hashlib.sha256(p.read_bytes()).hexdigest(),'events':events},indent=2))
 (dest/'FIXTURE.md').write_text('Synthetic silent fixture. No narration, factual claims, music or sensory approval. Frames 0/30/75/149 in each content scene plus transition start/cut/end. Brand uses actual bundled assets. Production must use approved script and normal gates.\n')
 return dest
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('destination');a=p.parse_args();print(create(a.destination))
