import {PORTRAIT,useCanvas,type Canvas} from './canvas';
import type {Collage,CollageNode} from './collage';
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {GraphicMotion, validateGraphic, type GraphicSpec} from './motion-graphics';
import {PaperMotion, validatePaper, type PaperSpec} from './motion-paper';
export type MotionSound={file:string;at:number;gain:number;license:string};
export type MotionEntry={id:string;start:number;end:number;box:[number,number,number,number];sound?:MotionSound}&(GraphicSpec|PaperSpec);
export type Transition={id:string;effect:'color-wipe'|'iris';start:number;cut:number;end:number;color:string;direction?:'left'|'right';center?:[number,number];sound?:MotionSound};
const graphics=new Set(['split','stage-curve','checklist','market-line','threshold']);

export function isWideMotionBox(w:number,h:number):boolean{
 const ratio=w/Math.max(1,h);
 return Math.abs(ratio-2.5)<=0.12;
}
export function isSquareMotionBox(w:number,h:number):boolean{
 const ratio=w/Math.max(1,h);
 return Math.abs(ratio-1)<=0.04;
}

export function validateMotion(e:MotionEntry,canvas:Canvas=PORTRAIT){
 const errors:string[]=[];
 if(!e||typeof e!=='object')return ['motion entry must be object'];
 if(!e.id||!Number.isInteger(e.start)||!Number.isInteger(e.end)||e.start<0||e.end<=e.start)errors.push('Invalid motion identity/interval');
 if(!Array.isArray(e.box)||e.box.length!==4||e.box.some(x=>!Number.isFinite(x))||e.box[0]<0||e.box[1]<0||e.box[2]<=0||e.box[3]<=0||e.box[0]+e.box[2]>canvas.width||e.box[1]+e.box[3]>canvas.height)errors.push('Invalid motion box');
 else if(canvas.width>canvas.height&&e.effect!=='chapter-tint'&&!isSquareMotionBox(e.box[2],e.box[3])&&!isWideMotionBox(e.box[2],e.box[3]))errors.push('landscape motion requires a square box (1:1) or native 2.5:1 widescreen box');
 errors.push(...validateSound(e.sound,e.end-e.start));
 if(errors.length)return errors;
 try{errors.push(...(graphics.has(e.effect)?validateGraphic(e as GraphicSpec,e.end-e.start):validatePaper(e as PaperSpec,e.end-e.start)));}catch{errors.push('Malformed motion data');}
 return errors;
}
export const MotionLayer:React.FC<{entries:MotionEntry[];frame:number;background?:boolean}>=({entries,frame,background=false})=>{const canvas=useCanvas();if(!Array.isArray(entries))throw Error('motion must be array');for(const e of entries){const errors=validateMotion(e,canvas);if(errors.length)throw Error(errors.join('; '));}return <>{entries.filter(e=>(e.effect==='chapter-tint')===background).map(e=>{
 const errors=validateMotion(e,canvas);if(errors.length)throw Error(`${e.id}: ${errors.join('; ')}`);
 if(frame<e.start||frame>=e.end)return null;
 const [x,y,w,h]=e.box;
 if(e.effect==='chapter-tint')return <div key={e.id} style={{position:'absolute',left:x,top:y,width:w,height:h,overflow:'hidden',pointerEvents:'none'}}><PaperMotion spec={e as PaperSpec} frame={frame-e.start} duration={e.end-e.start} wide={canvas.width>canvas.height}/></div>;
 const wide=canvas.width>canvas.height&&isWideMotionBox(w,h);
 const baseW=wide?1600:900, baseH=wide?640:900;
 return <div key={e.id} style={{position:'absolute',left:x,top:y,width:w,height:h,overflow:'hidden',pointerEvents:'none'}}><div style={{position:'absolute',width:baseW,height:baseH,transformOrigin:'0 0',transform:`scale(${w/baseW},${h/baseH})`}}>{graphics.has(e.effect)?<GraphicMotion spec={e as GraphicSpec} frame={frame-e.start} duration={e.end-e.start} wide={wide}/>:<PaperMotion spec={e as PaperSpec} frame={frame-e.start} duration={e.end-e.start} wide={wide}/>}</div></div>;
})}</>;};
export function transitionProgress(t:Transition,frame:number){
 if(!(t.start<t.cut&&t.cut<t.end))throw Error('Transition requires start < cut < end');
 const u=frame<=t.cut?(frame-t.start)/(t.cut-t.start):(t.end-frame)/(t.end-t.cut);return Math.max(0,Math.min(1,u));
}
export const TransitionLayer:React.FC<{items:Transition[];frame:number}>=({items,frame})=>{const canvas=useCanvas();return <>{items.map(t=>{
 if(frame<t.start||frame>=t.end)return null;
 const p=transitionProgress(t,frame);const before=frame<=t.cut;
 if(t.effect==='color-wipe')return <AbsoluteFill key={t.id} style={{background:t.color,transform:`translateX(${(t.direction==='right'?-1:1)*(before?p-1:1-p)*canvas.width}px)`}}/>;
 const [x,y]=t.center??(canvas.width>canvas.height?[canvas.width/2,canvas.height/2]:[540,800]);const radius=Math.max(Math.hypot(x,y),Math.hypot(canvas.width-x,y),Math.hypot(x,canvas.height-y),Math.hypot(canvas.width-x,canvas.height-y));
 return <AbsoluteFill key={t.id} style={{background:t.color,clipPath:`circle(${radius*p}px at ${x}px ${y}px)`}}/>;
})}</>;};

function collageNodeWindows(n:CollageNode):[number,number][]{
 const spans:[number,number][]=[];
 if(n.at<n.settle)spans.push([n.at,n.settle]);
 if(n.reposition)spans.push([n.reposition.at,n.reposition.settle]);
 if(n.kind==='text'&&n.inkReveal)spans.push([n.inkReveal.at,n.inkReveal.settle]);
 if(n.kind==='compare')spans.push([n.leftAt,n.relationSettle]);
 if(n.kind==='line-chart'){spans.push([n.drawAt,n.drawSettle]);for(const m of n.eventMarkers??[])spans.push([m.at,m.at+1]);}
 if(n.kind==='evidence'){spans.push([Math.max(0,n.focusAt-12),n.focusAt+n.zoomFrames]);for(const m of n.marks)spans.push([m.at,m.at+16]);if(n.summaryAt!==undefined)spans.push([n.summaryAt,n.summaryAt+12]);}
 if(n.kind==='table')for(const r of n.rows)spans.push([r.at,r.at+12]);
 if(n.kind==='timeline')for(const i of n.items)spans.push([i.at,i.at+12]);
 if(n.kind==='relations')for(const s of n.steps)spans.push([s.at,s.at+14]);
 if(n.kind==='board'||(n.kind==='motion'&&n.spec.effect!=='chapter-tint')||(n.kind==='photo'&&n.video&&!n.ambient))spans.push([n.at,n.end]);
 return spans;
}

export function validateTransitions(items:Transition[],scenes:{start:number;end:number;motion?:MotionEntry[];collage?:Collage}[],canvas:Canvas=PORTRAIT){
 const errors:string[]=[];if(!Array.isArray(items)||items.some(t=>!t||typeof t!=='object'))return ['transitions must be objects'];const duration=Math.max(0,...scenes.map(s=>s.end));const ids=new Set<string>();
 for(const t of items){
  errors.push(...validateSound(t.sound,t.end-t.start));
  if(!t.id||ids.has(t.id))errors.push('Unique transition id required');ids.add(t.id);
  if(!['iris','color-wipe'].includes(t.effect)||![t.start,t.cut,t.end].every(Number.isInteger)||!(0<=t.start&&t.start<t.cut&&t.cut<t.end&&t.end<=duration)||t.end-t.start<12||t.end-t.start>60)errors.push(`${t.id}: invalid transition interval/effect`);
  if(!/^#[a-f0-9]{6}$/i.test(t.color))errors.push(`${t.id}: opaque hex color required`);
  if(!scenes.some(s=>s.start===t.cut))errors.push(`${t.id}: cut must coincide with an actual scene boundary`);
  if(t.direction&&!['left','right'].includes(t.direction))errors.push(`${t.id}: invalid direction`);
  if(t.center&&(!Array.isArray(t.center)||t.center.length!==2||!t.center.every(Number.isFinite)||t.center[0]<0||t.center[0]>canvas.width||t.center[1]<0||t.center[1]>canvas.height))errors.push(`${t.id}: invalid center`);
  for(const s of scenes){
   for(const e of s.motion||[])if(e.effect!=='chapter-tint'&&Math.max(t.start,s.start+e.start)<Math.min(t.end,s.start+e.end))errors.push(`${t.id}/${e.id}: transition must complete before foreground motion`);
   if(s.collage&&Math.max(t.start,s.start)<Math.min(t.end,s.end)){
    for(const n of s.collage.nodes||[])for(const [a,b] of collageNodeWindows(n))if(Math.max(t.start,s.start+a)<Math.min(t.end,s.start+b)){errors.push(`${t.id}/${n.id}: transition must complete before collage foreground motion`);break;}
   }
  }
 }
 for(let i=0;i<items.length;i++)for(const b of items.slice(i+1))if(Math.max(items[i].start,b.start)<Math.min(items[i].end,b.end))errors.push('Overlapping transitions');return errors;
}

function validateSound(sound:MotionSound|undefined,duration:number){
 if(sound===undefined)return [];
 if(!sound||typeof sound!=='object')return ['sound must be object'];
 const file=sound.file;const valid=typeof file==='string'&&file.length>0&&!/^(?:[a-z]+:|[./\\]|public\/)/i.test(file)&&!file.split('/').some(x=>!x||x.startsWith('.'))&&!/[\\\x00-\x1f]/.test(file);
 return valid&&Number.isInteger(sound.at)&&sound.at>=0&&sound.at<duration&&Number.isFinite(sound.gain)&&sound.gain>=0&&sound.gain<=1&&typeof sound.license==='string'&&sound.license.trim()?[]:['invalid sound asset/time/gain/license'];
}
