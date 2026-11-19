// Run with: node tests/landscape_runtime.cjs TEMPLATE_PROJECT
const fs=require('fs'),path=require('path'),Module=require('module'),assert=require('assert/strict');
const root=path.resolve(process.argv[2]),req=Module.createRequire(path.join(root,'package.json'));
const built=req('esbuild').buildSync({stdin:{contents:"export * from './src/canvas';export * from './src/collage';export * from './src/motion';export * from './src/evidence-camera';export {NewspaperShort} from './src/template';",resolveDir:root,loader:'tsx'},bundle:true,platform:'node',format:'cjs',write:false,packages:'external'});
const mod=new Module(path.join(root,'test.cjs'),module);mod.filename=path.join(root,'test.cjs');mod.paths=Module._nodeModulePaths(root);mod._compile(built.outputFiles[0].text,mod.filename);const api=mod.exports;
const wide=api.canvasFor('landscape'),clone=v=>JSON.parse(JSON.stringify(v));
assert.deepEqual(wide,{width:1920,height:1080});assert.deepEqual(api.canvasFor(),{width:1080,height:1920});assert.throws(()=>api.canvasFor('square'));
const fixture=JSON.parse(fs.readFileSync(process.argv[3],'utf8'));
for(const s of fixture.scenes.filter(s=>s.collage))assert.deepEqual(api.validateCollage(s.collage,s.end-s.start,wide),[],s.id);
const table=clone(fixture.scenes.find(s=>s.id==='table').collage);table.nodes[1].source='x'.repeat(6000);assert(api.validateCollage(table,150,wide).some(x=>x.includes('source too long')));
const tall=clone(fixture.scenes[0].collage);tall.nodes[0].box[1]=1100;assert(api.validateCollage(tall,150,wide).some(x=>x.includes('invalid box')));
assert(api.validateCollage(fixture.scenes[0].collage,150).length>0,'landscape coords must not pass portrait');
const crossed=clone(fixture.scenes[0].collage);crossed.nodes[1].box[1]=500;assert(api.validateCollage(crossed,150,wide).length>0);
const six=clone(fixture.scenes.find(s=>s.id==='table').collage);six.nodes=six.nodes.slice(1);const n=six.nodes[0];n.box=[80,100,1760,700];n.fontSize=28;n.rows=Array.from({length:6},(_,i)=>({cells:['测'.repeat(25),'测'.repeat(25),'OK'],at:i*15}));six.captionBox=[160,810,1520,130];assert(api.validateCollage(six,150,wide).some(x=>x.includes('too dense')));
assert.deepEqual(api.validateTransitions(fixture.transitions,fixture.scenes,wide),[]);
const bad=clone(fixture.transitions);bad[0].center=[1900,1300];assert(api.validateTransitions(bad,fixture.scenes,wide).length>0);
const ev={id:'document',kind:'evidence',box:[80,180,1200,650],at:0,settle:0,end:150,role:'primary',meaning:'Inspect same source',file:'template-example.svg',publisher:'Synthetic',published:'test',sourceUrl:'https://example.org',imageWidth:800,imageHeight:1000,crop:{x:100,y:100,width:500,height:300},focusAt:20,zoomFrames:24,marks:[{x:100,y:100,width:400,height:30,at:50}]};
assert.deepEqual(api.validateCollage({preset:'evidence',captionBox:[160,900,1520,130],nodes:[ev]},150,wide),[]);
const invalid=clone(ev);invalid.marks[0].at=22;assert(api.validateCollage({preset:'evidence',captionBox:[160,900,1520,130],nodes:[invalid]},150,wide).length>0);
const longIdentity=clone(ev);longIdentity.publisher='X'.repeat(6000);assert(api.validateCollage({preset:'evidence',captionBox:[160,900,1520,130],nodes:[longIdentity]},150,wide).some(x=>x.includes('identity too long')));
const cam=api.evidenceCamera(800,1000,ev.crop,0,{width:1200,startHeight:580,endHeight:580});assert.equal(cam.scale,.58);


const squareNode={id:'square',kind:'motion',box:[100,200,1720,600],at:0,settle:0,end:150,role:'primary',meaning:'Aspect ratio regression',spec:{effect:'date-tiles',data:{date:'2026-11-18',format:'iso',at:0}}};
const squareScene={preset:'square-motion',captionBox:[160,900,1520,130],nodes:[squareNode]};
assert(api.validateCollage(squareScene,150,wide).some(x=>x.includes('square box')),'wide box must reject square motion');
squareNode.box=[100,100,700,700];assert.deepEqual(api.validateCollage(squareScene,150,wide),[]);
const tint=clone(squareNode);tint.spec={effect:'chapter-tint',data:{color:'#ff0000',opacity:.3,at:0,duration:20}};
assert(api.validateCollage({...squareScene,nodes:[tint]},150,wide).some(x=>x.includes('chapter-tint')));

console.log('PASS landscape geometry, timing, table, evidence, aspect ratio and unsupported tint checks');
