// Run with: node tests/landscape_runtime.cjs TEMPLATE_PROJECT TIMELINE_JSON
const fs=require('fs'),path=require('path'),Module=require('module'),assert=require('assert/strict');
const root=path.resolve(process.argv[2]),req=Module.createRequire(path.join(root,'package.json'));
const built=req('esbuild').buildSync({stdin:{contents:`
  export * from './src/canvas';
  export * from './src/collage';
  export * from './src/motion';
  export * from './src/motion-graphics';
  export * from './src/motion-paper';
  export * from './src/reference-boards';
  export * from './src/evidence-camera';
  export {NewspaperShort} from './src/template';
  export {createElement} from 'react';
  export {renderToStaticMarkup} from 'react-dom/server';
`,resolveDir:root,loader:'tsx'},bundle:true,platform:'node',format:'cjs',write:false,packages:'external'});
const mod=new Module(path.join(root,'test.cjs'),module);mod.filename=path.join(root,'test.cjs');mod.paths=Module._nodeModulePaths(root);mod._compile(built.outputFiles[0].text,mod.filename);const api=mod.exports;
const {Internals}=req('remotion');
const refs=path.resolve(__dirname,'../skills/newspaper-video/references');
const wide=api.canvasFor('landscape'),portrait=api.canvasFor('portrait'),clone=v=>JSON.parse(JSON.stringify(v));
assert.deepEqual(wide,{width:1920,height:1080});assert.deepEqual(api.canvasFor(),{width:1080,height:1920});assert.throws(()=>api.canvasFor('square'));

function renderFilm(filmProps,frame){
 const duration=Math.max(1,...filmProps.scenes.map(s=>s.end));
 const dims=api.canvasFor(filmProps.format);
 const video={id:'landscape-runtime',width:dims.width,height:dims.height,fps:30,durationInFrames:duration,defaultProps:{},props:{},component:api.NewspaperShort};
 const manager={compositions:[video],folders:[],canvasContent:{type:'composition',compositionId:video.id},currentCompositionMetadata:video,currentAssetMetadata:null};
 return api.renderToStaticMarkup(api.createElement(Internals.CompositionManager.Provider,{value:manager},
  api.createElement(Internals.VideoProvider,null,
   api.createElement(Internals.CanUseRemotionHooks.Provider,{value:true},
    api.createElement(Internals.TimelineContext.Provider,{value:{frame:{[video.id]:frame},audioAndVideoTags:{current:[]},isPlaying:()=>false,isInsideFreeze:false}},
     api.createElement(api.NewspaperShort,filmProps))))));
}

// 1. Validate all 12 widescreen presets & transitions
const fixture=JSON.parse(fs.readFileSync(process.argv[3],'utf8'));
const collageScenes=fixture.scenes.filter(s=>s.collage);
assert.equal(collageScenes.length,12,'expected 12 landscape presets');
for(const s of collageScenes){
 assert.deepEqual(api.validateCollage(s.collage,s.end-s.start,wide),[],s.id);
 const mid=renderFilm({...fixture,scenes:[{...s,start:0,end:s.end-s.start,captions:[]}],transitions:[]},Math.floor((s.end-s.start)/2));
 assert.match(mid,/data-stage="landscape-paper"/);
 assert.doesNotMatch(mid,/\b(?:NaN|Infinity|undefined)\b/);
}
assert.deepEqual(api.validateTransitions(fixture.transitions,fixture.scenes,wide),[]);

// Negative geometry & transition guards
const table=clone(fixture.scenes.find(s=>s.id==='table').collage);table.nodes[1].source='x'.repeat(6000);assert(api.validateCollage(table,150,wide).some(x=>x.includes('source too long')));
const tall=clone(fixture.scenes[0].collage);tall.nodes[0].box[1]=1100;assert(api.validateCollage(tall,150,wide).some(x=>x.includes('invalid box')));
assert(api.validateCollage(fixture.scenes[0].collage,150).length>0,'landscape coords must not pass portrait');
const crossed=clone(fixture.scenes[0].collage);crossed.nodes[1].box[1]=500;assert(api.validateCollage(crossed,150,wide).length>0);
const six=clone(fixture.scenes.find(s=>s.id==='table').collage);six.nodes=six.nodes.slice(1);const n=six.nodes[0];n.box=[80,100,1760,700];n.fontSize=28;n.rows=Array.from({length:6},(_,i)=>({cells:['测'.repeat(25),'测'.repeat(25),'OK'],at:i*15}));six.captionBox=[160,810,1520,130];assert(api.validateCollage(six,150,wide).some(x=>x.includes('too dense')));
const bad=clone(fixture.transitions);bad[0].center=[1900,1300];assert(api.validateTransitions(bad,fixture.scenes,wide).length>0);
const activeOverlap=clone(fixture.scenes);activeOverlap[0].collage.nodes[2].settle=140;
assert(api.validateTransitions(fixture.transitions,activeOverlap,wide).some(x=>x.includes('collage foreground motion')));

// 2. Evidence with outline & summary + camera math
const ev={id:'document',kind:'evidence',box:[80,150,1200,680],at:0,settle:0,end:150,role:'primary',meaning:'Inspect same source',file:'template-example.svg',publisher:'Synthetic',documentLabel:'Filing',published:'test',sourceUrl:'https://example.org',imageWidth:800,imageHeight:1000,crop:{x:100,y:100,width:500,height:300},focusAt:20,zoomFrames:24,showOutline:true,marks:[{x:100,y:100,width:400,height:30,at:50}],summary:'Key clause verified',summaryAt:70};
assert.deepEqual(api.validateCollage({preset:'evidence',captionBox:[160,900,1520,130],nodes:[ev]},150,wide),[]);
const invalid=clone(ev);invalid.marks[0].at=22;assert(api.validateCollage({preset:'evidence',captionBox:[160,900,1520,130],nodes:[invalid]},150,wide).length>0);
const earlySummary=clone(ev);earlySummary.summaryAt=30;assert(api.validateCollage({preset:'evidence',captionBox:[160,900,1520,130],nodes:[earlySummary]},150,wide).some(x=>x.includes('summary')));
const longIdentity=clone(ev);longIdentity.publisher='X'.repeat(6000);assert(api.validateCollage({preset:'evidence',captionBox:[160,900,1520,130],nodes:[longIdentity]},150,wide).some(x=>x.includes('identity too long')));
const cam=api.evidenceCamera(800,1000,ev.crop,0,{width:1200,startHeight:580,endHeight:580});assert.equal(cam.scale,.58);

// 3. Motion aspect ratios: distorted rejected, square (1:1) and widescreen (2.5:1) accepted, chapter-tint supported
const squareNode={id:'square',kind:'motion',box:[100,200,1720,600],at:0,settle:0,end:150,role:'primary',meaning:'Aspect ratio regression',spec:{effect:'date-tiles',data:{date:'2026-11-18',format:'iso',at:0}}};
const squareScene={preset:'square-motion',captionBox:[160,900,1520,130],nodes:[squareNode]};
assert(api.validateCollage(squareScene,150,wide).some(x=>x.includes('square box')),'distorted wide box must be rejected');
squareNode.box=[100,100,700,700];assert.deepEqual(api.validateCollage(squareScene,150,wide),[]);
squareNode.box=[210,200,1500,600];assert.deepEqual(api.validateCollage(squareScene,150,wide),[]);
const tint={id:'bg-tint',kind:'motion',box:[0,0,1920,1080],at:0,settle:0,end:150,role:'decoration',focus:false,meaning:'Chapter mood tint',spec:{effect:'chapter-tint',data:{color:'#afc9d2',opacity:.2,at:6,duration:12}}};
assert.deepEqual(api.validateCollage({...squareScene,nodes:[tint,squareNode]},150,wide),[]);
const badTint=clone(tint);badTint.role='primary';
assert(api.validateCollage({...squareScene,nodes:[badTint]},150,wide).some(x=>x.includes('decoration')));

// 4. All 11 motion components render in widescreen 1600x640 without NaN/undefined
const graphics=JSON.parse(fs.readFileSync(path.join(refs,'graphics-fixtures.json'),'utf8'));
const papers=JSON.parse(fs.readFileSync(path.join(refs,'paper-fixtures.json'),'utf8'));
for(const spec of [...graphics,...papers]){
 const e=spec.effect==='chapter-tint'
  ? {id:'m-'+spec.effect,start:0,end:180,box:[0,0,1920,1080],...spec}
  : {id:'m-'+spec.effect,start:0,end:180,box:[160,220,1600,640],...spec};
 assert.deepEqual(api.validateMotion(e,wide),[],spec.effect);
 const html=renderFilm({format:'landscape',masthead:'MOTION',eyebrow:'WIDE',scenes:[{id:'s',start:0,end:180,title:'Wide Motion',kicker:'16:9',motion:[e],captions:[]}]},90);
 assert.match(html,/data-layout="wide"/,spec.effect+' wide layout');
 assert.doesNotMatch(html,/\b(?:NaN|Infinity|undefined)\b/);
}

// 5. All 3 ReferenceBoards render native 1600x720 in widescreen and retain 1000xH in portrait
const boards=JSON.parse(fs.readFileSync(path.join(refs,'reference-boards-fixtures.json'),'utf8'));
for(const b of boards.fixtures){
 const wideSvg=api.renderToStaticMarkup(api.createElement(api.ReferenceBoard,{spec:b.spec,frame:b.frame,width:1680,height:756}));
 assert.match(wideSvg,/viewBox="0 0 1600 720"/);
 assert.match(wideSvg,/preserveAspectRatio="xMidYMid meet"/);
 assert.doesNotMatch(wideSvg,/\b(?:NaN|Infinity|undefined)\b/);
 const portraitSvg=api.renderToStaticMarkup(api.createElement(api.ReferenceBoard,{spec:b.spec,frame:b.frame,width:1000,height:b.height}));
 assert.match(portraitSvg,/viewBox="0 0 1000 /);
}

// 6. Dual-format synchronized Collage features (ambient video + sidebar text, relations in portrait & landscape)
const ambientScene={
 preset:'dual-ambient',
 tint:{color:'#d9b26f',opacity:.15,at:4,duration:12},
 captionBox:[160,900,1520,130],
 nodes:[
  {id:'vid',kind:'photo',box:[80,180,820,620],at:0,settle:16,end:150,entry:{kind:'spring'},role:'primary',meaning:'Live clip',file:'template-example.svg',video:true,ambient:true,attachment:'double-tape',label:'ARCHIVE',labelStyle:'badge'},
  {id:'rel',kind:'relations',box:[960,180,880,620],at:20,settle:24,end:150,role:'primary',meaning:'Side causal chain',steps:[
   {heading:'Trigger',detail:'Initial event',at:28},
   {heading:'Effect',detail:'Market response',at:60,edgeFromPrevious:'leads to'}
  ]}
 ]
};
assert.deepEqual(api.validateCollage(ambientScene,150,wide),[]);
const portraitRelScene={
 preset:'portrait-relations',
 tint:{color:'#d9b26f',opacity:.15,at:4,duration:12},
 captionBox:[60,1700,960,140],
 nodes:[
  {id:'rel-v',kind:'relations',box:[80,360,920,1100],at:0,settle:10,end:150,role:'primary',meaning:'Portrait causal chain',steps:[
   {heading:'Step A',detail:'First action',at:16,image:'template-example.svg'},
   {heading:'Step B',detail:'Second action',at:52,edgeFromPrevious:'drives'}
  ]}
 ]
};
assert.deepEqual(api.validateCollage(portraitRelScene,150,portrait),[]);

// 7. Native 16:9 high-level SceneLayer (story photo+metric, analysis data/evidence/relations, editorial)
const highLevelFilm={
 format:'landscape',masthead:'BROADSHEET',eyebrow:'HIGH LEVEL',
 scenes:[
  {id:'story',start:0,end:90,title:'Story Headline',kicker:'FINANCE',images:['template-example.svg'],labels:['SUBJECT'],attachment:'tape',counter:{to:42,suffix:'%',precision:0},detail:'Side column summary',captions:[]},
  {id:'data',start:90,end:180,title:'Data Board',kicker:'METRICS',analysis:{type:'data',data:{title:'Growth',unit:'%',period:'2026',status:'Observed',source:'Fixture',domain:[-10,40],rows:[{label:'Series A',value:25,at:10},{label:'Series B',value:-5,at:30}],summary:'Positive spread',summaryAt:55}},captions:[]},
  {id:'ev',start:180,end:270,title:'Source Zoom',kicker:'FILING',analysis:{type:'evidence',data:{file:'template-example.svg',publisher:'SEC',published:'2026-11-18',documentLabel:'10-Q',imageWidth:800,imageHeight:1000,crop:{x:100,y:100,width:400,height:250},focusAt:16,zoomFrames:20,marks:[{x:120,y:140,width:300,height:30,at:42}],summary:'Verified clause',summaryAt:50}},captions:[]},
  {id:'rel4',start:270,end:360,title:'Causal Grid',kicker:'FLOW',analysis:{type:'relations',steps:[{at:8,heading:'One',detail:'A'},{at:22,heading:'Two',detail:'B',edgeFromPrevious:'feeds'},{at:36,heading:'Three',detail:'C',edgeFromPrevious:'limits'},{at:50,heading:'Four',detail:'D',edgeFromPrevious:'reprices'}]},captions:[]},
  {id:'sched',start:360,end:450,title:'Schedule',kicker:'DATES',editorial:{type:'schedule',items:[{date:'Nov 01',label:'Open',status:'Done'},{date:'Nov 15',label:'Review',status:'Next'}]},captions:[]}
 ]
};
for(const f of [45,155,245,335,415]){
 const html=renderFilm(highLevelFilm,f);
 assert.match(html,/data-stage="landscape-paper"/);
 assert.doesNotMatch(html,/\b(?:NaN|Infinity|undefined)\b/);
}

console.log('PASS landscape 12 presets, dual-format collage upgrades, 11 wide motions, 3 wide boards, transitions and high-level 16:9 scenes');
