import {evidenceCamera,type Crop} from './evidence-camera';
import {PORTRAIT,useCanvas,type Canvas} from './canvas';
import React, {CSSProperties} from 'react';
import {AbsoluteFill, Img, OffthreadVideo, spring, staticFile} from 'remotion';
import {GraphicMotion, type GraphicSpec} from './motion-graphics';
import {PaperMotion, type PaperSpec} from './motion-paper';
import {isSquareMotionBox, isWideMotionBox, validateMotion} from './motion';
import {ReferenceBoard, validateReferenceBoard, type ReferenceBoardSpec} from './reference-boards';

export type Box=[number,number,number,number];
export type Entry={kind:'none'|'fade'|'slide-x'|'slide-y'|'scale'|'wipe-x'|'spring';distance?:number;damping?:number;stiffness?:number};
export type TypeStyle={fontFamily?:string;fontSize:number;fontWeight?:number;color?:string;align?:'left'|'center'|'right';background?:string;lineHeight?:number;padding?:number;shadow?:string;boxShadow?:string;stroke?:number;letterSpacing?:number;scaleX?:number};
export type CollageRelationStep={heading:string;detail:string;at:number;color?:string;image?:string;imageFit?:'cover'|'contain';edgeFromPrevious?:string};
type Base={id:string;box:Box;at:number;settle:number;end:number;rotation?:number;entry?:Entry;focus?:boolean;reposition?:{at:number;settle:number;from:[number,number]};group?:string;role:'primary'|'support'|'decoration';meaning:string};
export type CollageNode=Base & (
 | {kind:'text';text:string;style:TypeStyle;inkReveal?:{at:number;settle:number;outlineColor:string}}
 | {kind:'photo';file:string;fit?:'cover'|'contain';border?:number;paper?:string;label?:string;labelSize?:number;labelStyle?:'inline'|'badge';attachment?:'pin'|'tape'|'double-tape'|'none';grayscale?:boolean;video?:boolean;ambient?:boolean}
 | {kind:'compare';variant:'strip'|'hero';left:{title:string;detail:string;color:string};right:{title:string;detail:string;color:string};relation:'VS'|'+'|'<'|'>'|'=';relationMeaning:string;leftAt:number;leftSettle:number;rightAt:number;rightSettle:number;relationAt:number;relationSettle:number;titleSize:number;detailSize:number;badgeSize:number;badgeColor?:string;fontFamily?:string;badgeRotation?:number;clipToBox?:boolean}
 | {kind:'evidence';file:string;publisher:string;published:string;documentLabel?:string;sourceUrl:string;imageWidth:number;imageHeight:number;crop:Crop;focusAt:number;zoomFrames:number;marks:{x:number;y:number;width:number;height:number;at:number}[];showOutline?:boolean;summary?:string;summaryAt?:number}
 | {kind:'table';headers:string[];rows:{cells:string[];at:number}[];columnWidths:number[];fontSize:number;source:string}
 | {kind:'entity-item';name:string;detail:string;image:{file:string;kind:'logo'|'portrait'|'icon';identity:string;sourceUrl:string;license:string};fontSize?:number;detailSize?:number;imageWidth?:number}
 | {kind:'icon';symbol:'wallet'|'television'|'ballot';tile:string;ink?:string;caption?:string;captionColor?:string}
 | {kind:'timeline';items:{label:string;detail:string;at:number}[];fontSize:number;color?:string}
 | {kind:'relations';steps:CollageRelationStep[];direction?:'auto'|'vertical'|'horizontal'|'grid';headingSize?:number;detailSize?:number}
 | {kind:'line-chart';points:{x:number;y:number}[];domain:[number,number];source:string;title:string;unit:string;color?:string;drawAt:number;drawSettle:number;revealStops?:{at:number;x:number}[];xLabels?:{x:number;label:string;row?:0|1}[];eventMarkers?:{pointIndex:number;label:string;date:string;at:number;row?:0|1}[];connectionLabel?:string;axisFontSize?:number;titleFontSize?:number;sourceFontSize?:number;footerFontSize?:number;annotation?:string}
 | {kind:'board';spec:ReferenceBoardSpec}
 | {kind:'motion';spec:GraphicSpec|PaperSpec}
);
export type CollageSound={nodeId:string;anchor:'entry'|'settle'|'leftEntry'|'rightEntry'|'relation'|'ink'|'reposition'|'draw';kind:'paper'|'tick'|'whoosh';file:string;gain:number;tailFrames:number;license:string};
export function soundAt(n:CollageNode,anchor:CollageSound['anchor']):number{
 if(anchor==='entry')return n.at;if(anchor==='settle')return n.settle;
 if(anchor==='leftEntry'&&n.kind==='compare')return n.leftAt;if(anchor==='rightEntry'&&n.kind==='compare')return n.rightAt;
 if(anchor==='relation'&&n.kind==='compare')return n.relationSettle;
 if(anchor==='relation'&&n.kind==='relations')return n.steps[n.steps.length-1]?.at+14;
 if(anchor==='ink'&&n.kind==='text'&&n.inkReveal)return n.inkReveal.settle;if(anchor==='reposition'&&n.reposition)return n.reposition.settle;if(anchor==='draw'&&n.kind==='line-chart')return n.drawSettle;return NaN;
}
export type Collage={preset:string;sounds?:CollageSound[];background?:{file?:string;color?:string;opacity?:number};tint?:{color:string;opacity:number;at:number;duration:number};nodes:CollageNode[];captionBox:Box;captionSize?:number;translationSize?:number;captionFont?:string;captionOverlay?:{nodeIds:string[];reason:string};allowOverlaps?:{a:string;b:string;reason:string}[]};
const serif='"Songti SC", "Noto Serif CJK SC", serif';
const sans='"PingFang SC", "Heiti SC", "Noto Sans CJK SC", sans-serif';
const clamp=(v:number)=>Math.max(0,Math.min(1,v));
const progress=(f:number,a:number,b:number)=>a===b?(f>=a?1:0):clamp((f-a)/(b-a));
const ease=(v:number)=>1-Math.pow(1-v,3);
// Stop times are scene-local frames, like drawAt/drawSettle. Equal x values hold the reveal.
const chartProgress=(n:Extract<CollageNode,{kind:'line-chart'}>,frame:number):number=>{
 const stops=n.revealStops;if(!stops)return ease(progress(frame,n.drawAt,n.drawSettle));
 if(frame<=stops[0].at)return stops[0].x;
 for(let i=1;i<stops.length;i++)if(frame<=stops[i].at){const a=stops[i-1],b=stops[i];return a.x+(b.x-a.x)*progress(frame,a.at,b.at);}
 return stops[stops.length-1].x;
};
// Shared with callers placing observed-point markers; coordinates are local to the chart box.
export function lineChartLayout(n:Extract<CollageNode,{kind:'line-chart'}>){
 const axis=n.axisFontSize??17,title=n.titleFontSize??28,source=n.sourceFontSize??20,footer=n.footerFontSize??21;
 const sourceExtra=Math.max(0,source-20)*1.25,footerExtra=Math.max(0,footer-21)*1.25;
 const left=n.axisFontSize===undefined?55:Math.max(55,16+Math.max(...n.domain.map(v=>String(v).length))*axis*.65);
 const extraRows=Math.max(0,...(n.xLabels??[]).map(t=>t.row??0),...(n.eventMarkers??[]).map(t=>t.row??0));
 const top=70+Math.max(0,title-28),bottom=n.box[3]-(n.xLabels?124:100)-(n.xLabels?Math.max(0,axis-17)*1.2:0)-sourceExtra-footerExtra-extraRows*(axis+8)-(n.eventMarkers?.length?(2+Math.max(0,...n.eventMarkers.map(t=>t.row??0)))*(axis+8):0);
 return {left,right:n.box[2]-35,top,bottom,axis,title,source,footer,titleY:36+Math.max(0,title-28),tickY:bottom+axis+7,footerY:n.box[3]-62-sourceExtra,sourceY:n.box[3]-26};
}
const labelWidth=(text:string,size:number)=>Array.from(text).reduce((sum,c)=>sum+(c.charCodeAt(0)>255?1:.65)*size,0);
const local=(s:unknown):s is string=>typeof s==='string'&&s.trim().length>0&&!/^(?:[a-z][a-z0-9+.-]*:|[./\\]|public\/)/i.test(s)&&!s.split('/').some(x=>!x||x.startsWith('.'))&&!/[\\\x00-\x1f]/.test(s);
const finite=(v:unknown):v is number=>typeof v==='number'&&Number.isFinite(v);
const boxOK=(b:unknown,canvas:Canvas=PORTRAIT):b is Box=>Array.isArray(b)&&b.length===4&&b.every(finite)&&b[0]>=0&&b[1]>=0&&b[2]>0&&b[3]>0&&b[0]+b[2]<=canvas.width&&b[1]+b[3]<=canvas.height;
const rectOverlap=(a:Box,b:Box)=>Math.max(a[0],b[0])<Math.min(a[0]+a[2],b[0]+b[2])&&Math.max(a[1],b[1])<Math.min(a[1]+a[3],b[1]+b[3]);
export function movingEnd(n:CollageNode):number{
 if(n.reposition)return Math.max(n.reposition.settle,movingEnd({...n,reposition:undefined}));
 if(n.kind==='text'&&n.inkReveal)return Math.max(n.settle,n.inkReveal.settle);
 if(n.kind==='compare')return n.relationSettle;
 if(n.kind==='line-chart')return Math.max(n.drawSettle,...(n.eventMarkers??[]).map(m=>m.at+1));
 if(n.kind==='evidence')return Math.max(n.settle,n.focusAt+n.zoomFrames,...n.marks.map(m=>m.at+16),n.summaryAt!==undefined?n.summaryAt+12:0);
 if(n.kind==='table')return Math.max(n.settle,...n.rows.map(r=>r.at+12));
 if(n.kind==='timeline')return Math.max(n.settle,...n.items.map(i=>i.at+12));
 if(n.kind==='relations')return Math.max(n.settle,...n.steps.map(s=>s.at+14));
 if(n.kind==='motion'&&n.spec.effect==='chapter-tint')return n.settle;
 // Complex boards, inner motion and non-ambient video have their own timed reveals: reserve whole lifetime conservatively.
 if(n.kind==='board'||n.kind==='motion'||(n.kind==='photo'&&n.video&&!n.ambient))return n.end;
 return n.settle;
}
export function motionBounds(n:CollageNode,canvas:Canvas=PORTRAIT):Box{
 if(n.reposition){const a=motionBounds({...n,reposition:undefined},canvas),b=motionBounds({...n,reposition:undefined,box:[...n.reposition.from,n.box[2],n.box[3]]},canvas);const x=Math.min(a[0],b[0]),y=Math.min(a[1],b[1]);return [x,y,Math.max(a[0]+a[2],b[0]+b[2])-x,Math.max(a[1]+a[3],b[1]+b[3])-y];}
 const [x,y,w,h]=n.box;
 if(n.kind==='compare'&&!n.clipToBox)return [0,y,canvas.width,h];
 const r=Math.abs(n.rotation??0)*Math.PI/180;
 const rw=w*Math.cos(r)+h*Math.sin(r),rh=h*Math.cos(r)+w*Math.sin(r);
 const d=n.entry?.distance??(n.entry?.kind==='spring'?56:32),dx=n.entry?.kind==='slide-x'?d:0,dy=n.entry?.kind==='slide-y'||n.entry?.kind==='spring'?d:0;
 const badgeExtra=n.kind==='photo'&&n.label&&n.labelStyle==='badge'?18:0;
 // Bounds include translation and rotation at every point of monotone entrance.
 return [x+(w-rw)/2+Math.min(0,dx),y+(h-rh)/2+Math.min(0,dy),rw+Math.abs(dx),rh+Math.abs(dy)+badgeExtra];
}
export function validateCollage(c:Collage,duration:number,canvas:Canvas=PORTRAIT):string[]{
 const errors:string[]=[];const fail=(s:string)=>errors.push(s);
 if(!c||typeof c!=='object'||!Array.isArray(c.nodes))return ['collage requires nodes'];
 if(!Number.isInteger(duration)||duration<1)return ['collage duration invalid'];
 if(typeof c.preset!=='string'||!c.preset.trim())fail('collage preset required');
 if(!boxOK(c.captionBox,canvas))fail('collage caption box invalid');
 if(c.background?.file&&!local(c.background.file))fail('background must be a local asset');
 if(c.background?.opacity!==undefined&&(!finite(c.background.opacity)||c.background.opacity<0||c.background.opacity>1))fail('background opacity invalid');
 if(c.tint!==undefined){
  const t=c.tint;
  if(!t||typeof t!=='object'||!/^#[0-9a-f]{6}$/i.test(t.color||'')||!finite(t.opacity)||t.opacity<0||t.opacity>0.3||!Number.isInteger(t.at)||!Number.isInteger(t.duration)||t.at<0||t.duration<9||t.duration>18||t.at+t.duration>duration-15)fail('collage tint requires #RRGGBB color, opacity 0..0.3, duration 9..18 and 15 hold frames');
 }
 if(c.captionSize!==undefined&&(!finite(c.captionSize)||c.captionSize<20||c.captionSize>100))fail('caption size invalid');
 const ids=new Set<string>();
 for(const n of c.nodes){
  if(!n||typeof n!=='object'){fail('node must be object');continue;}
  if(typeof n.id!=='string'||!n.id||ids.has(n.id))fail('unique collage node id required');ids.add(n.id);
  if(!boxOK(n.box,canvas)){fail(n.id+': invalid box');continue;}
  if(![n.at,n.settle,n.end].every(Number.isInteger)||!(0<=n.at&&n.at<=n.settle&&n.settle<n.end&&n.end<=duration))fail(n.id+': invalid timing');
  if(n.rotation!==undefined&&(!finite(n.rotation)||Math.abs(n.rotation)>20))fail(n.id+': rotation limited to ±20 degrees');
  if(!['primary','support','decoration'].includes(n.role)||typeof n.meaning!=='string'||!n.meaning.trim())fail(n.id+': role/meaning required');
  if(n.entry&&(!['none','fade','slide-x','slide-y','scale','wipe-x','spring'].includes(n.entry.kind)||(n.entry.distance!==undefined&&(!finite(n.entry.distance)||Math.abs(n.entry.distance)>300))||(n.entry.damping!==undefined&&(!finite(n.entry.damping)||n.entry.damping<=0))||(n.entry.stiffness!==undefined&&(!finite(n.entry.stiffness)||n.entry.stiffness<=0))))fail(n.id+': invalid entrance');
  if(n.reposition){const p=n.reposition;if(!Array.isArray(p.from)||!boxOK([...p.from,n.box[2],n.box[3]],canvas)||![p.at,p.settle].every(Number.isInteger)||!(n.settle<=p.at&&p.at<p.settle&&p.settle<n.end))fail(n.id+': reposition must follow entrance and remain on canvas');}
  try{
   if(n.kind==='text'){
    if(typeof n.text!=='string'||!n.text.trim()||n.text.length>160)fail(n.id+': short text required');
    if(!n.style||!finite(n.style.fontSize)||n.style.fontSize<16||n.style.fontSize>240)fail(n.id+': font size must be16..240');
    for(const key of ['lineHeight','padding','stroke','letterSpacing','scaleX','fontWeight'] as const)if(n.style?.[key]!==undefined&&!finite(n.style[key]))fail(n.id+': nonfinite type style');
    if(n.inkReveal){const p=n.inkReveal;if(!p.outlineColor||![p.at,p.settle].every(Number.isInteger)||!(n.settle<=p.at&&p.at<p.settle&&p.settle<n.end))fail(n.id+': ink fill must follow title entrance');}
    if(n.style.scaleX!==undefined&&(n.style.scaleX<.6||n.style.scaleX>1.5))fail(n.id+': scaleX must be0.6..1.5');
   }else if(n.kind==='evidence'){
    if(!local(n.file)||!n.publisher?.trim()||!n.published?.trim()||!/^https?:\/\//.test(n.sourceUrl))fail(n.id+': evidence source identity required');
    const headerText=n.publisher+(n.documentLabel?' · '+n.documentLabel:'')+' · '+n.published;
    if(typeof n.publisher==='string'&&typeof n.published==='string'&&labelWidth(headerText,28)>n.box[2]-24)fail(n.id+': evidence identity too long for header');
    if(![n.imageWidth,n.imageHeight,n.crop?.x,n.crop?.y,n.crop?.width,n.crop?.height].every(finite))fail(n.id+': finite evidence dimensions required');
    else try{evidenceCamera(n.imageWidth,n.imageHeight,n.crop,0);}catch{fail(n.id+': evidence crop outside source');}
    if(![n.focusAt,n.zoomFrames].every(Number.isInteger)||n.focusAt<n.settle+12||n.zoomFrames<12||n.focusAt+n.zoomFrames>=n.end)fail(n.id+': evidence needs whole-page hold then continuous zoom');
    const minH=n.summary?330:240;
    if(n.box[3]<minH)fail(n.id+': evidence viewport too short');
    if(n.summary!==undefined||n.summaryAt!==undefined){
     if(typeof n.summary!=='string'||!n.summary.trim()||n.summary.length>140||!Number.isInteger(n.summaryAt)||n.summaryAt!<n.focusAt+n.zoomFrames||n.summaryAt!+12>=n.end)fail(n.id+': evidence summary must follow zoom arrival and fit scene');
    }
    if(!Array.isArray(n.marks))fail(n.id+': evidence marks required');
    else for(const m of n.marks)if(![m.x,m.y,m.width,m.height].every(finite)||m.x<0||m.y<0||m.width<=0||m.height<=0||m.x+m.width>n.imageWidth||m.y+m.height>n.imageHeight||!Number.isInteger(m.at)||m.at<n.focusAt+n.zoomFrames||m.at+16>=n.end)fail(n.id+': evidence mark must follow zoom and stay in source');
   }else if(n.kind==='table'){
    if(!Array.isArray(n.headers)||n.headers.length<2||n.headers.length>5||n.headers.some(v=>typeof v!=='string'||!v.trim()))fail(n.id+': table needs 2..5 headers');
    if(!Array.isArray(n.columnWidths)||n.columnWidths.length!==n.headers.length||n.columnWidths.some(v=>!finite(v)||v<=0)||Math.abs(n.columnWidths.reduce((a,b)=>a+b,0)-1)>.001)fail(n.id+': table widths must sum to one');
    if(!finite(n.fontSize)||n.fontSize<28||n.fontSize>64||!n.source?.trim())fail(n.id+': table readable font/source required');
    if(!Array.isArray(n.rows)||n.rows.length<1||n.rows.length>6)fail(n.id+': table needs 1..6 rows');
    else {for(const [i,row] of n.rows.entries()){
     if(!Array.isArray(row.cells)||row.cells.length!==n.headers.length||row.cells.some(v=>typeof v!=='string'||!v.trim()))fail(n.id+': table cell count/content');
     if(!Number.isInteger(row.at)||row.at<n.settle||row.at+12>=n.end||(i>0&&row.at<n.rows[i-1].at+12))fail(n.id+': table row reveal timing');
     for(const [j,cell] of row.cells.entries())if(labelWidth(cell,n.fontSize)>(n.box[2]*n.columnWidths[j]-32)*1.9)fail(n.id+': table cell too long; split content');
    }
    if(n.box[3]<n.rows.length*(n.fontSize*2.6+33)+n.fontSize*1.3+32+60)fail(n.id+': table too dense; paginate');
    if(labelWidth(n.source,24)>n.box[2]-28)fail(n.id+': table source too long');
    for(const [j,header] of n.headers.entries())if(labelWidth(header,n.fontSize)>n.box[2]*n.columnWidths[j]-32)fail(n.id+': table header too long');
    }
   }else if(n.kind==='photo'){
    if(!local(n.file))fail(n.id+': photo asset required');
    if(n.fit&&!['contain','cover'].includes(n.fit))fail(n.id+': invalid media fit');
    if(n.attachment&&!['pin','tape','double-tape','none'].includes(n.attachment))fail(n.id+': invalid photo attachment');
    if(n.labelStyle&&!['inline','badge'].includes(n.labelStyle))fail(n.id+': invalid photo labelStyle');
    if(n.ambient&&!n.video)fail(n.id+': ambient mode only applies to video nodes');
    if(n.border!==undefined&&(!finite(n.border)||n.border<0||n.border>40))fail(n.id+': border invalid');
   }else if(n.kind==='entity-item'){
    const fs=n.fontSize??40,ds=n.detailSize??28,iw=n.imageWidth??180,tw=n.box[2]-iw-72;
    if(!n.name?.trim()||!n.detail?.trim()||!n.image||!local(n.image.file)||!['logo','portrait','icon'].includes(n.image.kind)||!n.image.identity?.trim()||!/^https?:\/\//.test(n.image.sourceUrl)||!n.image.license?.trim())fail(n.id+': entity identity and asset provenance required');
    if(![fs,ds,iw].every(finite)||fs<28||ds<24||iw<144||iw>n.box[2]*.45||n.box[3]<192||iw>n.box[3]-48||tw<180)fail(n.id+': entity text/image geometry unreadable');
    if(labelWidth(n.name,fs)>tw||Math.ceil(labelWidth(n.detail,ds)/tw)*ds*1.3+fs*1.2+56>n.box[3])fail(n.id+': entity text exceeds available geometry');
   }else if(n.kind==='compare'){
    if(!['strip','hero'].includes(n.variant)||!['VS','+','<','>','='].includes(n.relation)||!n.relationMeaning?.trim())fail(n.id+': relation semantics required');
    for(const s of [n.left,n.right])if(!s||typeof s.title!=='string'||!s.title.trim()||typeof s.detail!=='string'||!/^#[0-9a-f]{6}$/i.test(s.color))fail(n.id+': compare side required');
    if(![n.leftAt,n.leftSettle,n.rightAt,n.rightSettle,n.relationAt,n.relationSettle].every(Number.isInteger)||!(n.at<=n.leftAt&&n.leftAt<n.leftSettle&&n.leftAt<=n.rightAt&&n.rightAt<n.rightSettle&&Math.max(n.leftSettle,n.rightSettle)<=n.relationAt&&n.relationAt<n.relationSettle&&n.relationSettle<n.end))fail(n.id+': compare objects must precede relationship');
    if(![n.titleSize,n.detailSize,n.badgeSize].every(v=>finite(v)&&v>0)||n.badgeSize>n.box[3]*1.05)fail(n.id+': comparison sizes invalid');
   }else if(n.kind==='icon'){
    if(!['wallet','television','ballot'].includes(n.symbol))fail(n.id+': unknown symbol');
   }else if(n.kind==='timeline'){
    if(!Array.isArray(n.items)||n.items.length<2||n.items.length>6||!finite(n.fontSize))fail(n.id+': timeline needs2..6 items');
    else for(const item of n.items)if(!item.label||!Number.isInteger(item.at)||item.at<n.at||item.at+12>=n.end)fail(n.id+': timeline anchor invalid');
   }else if(n.kind==='relations'){
    if(n.direction&&!['auto','vertical','horizontal','grid'].includes(n.direction))fail(n.id+': invalid relations direction');
    if(!Array.isArray(n.steps)||n.steps.length<2||n.steps.length>4)fail(n.id+': relations needs 2..4 steps');
    else for(const [i,s] of n.steps.entries()){
     if(!s||!s.heading?.trim()||!s.detail?.trim()||!Number.isInteger(s.at)||s.at<n.settle||s.at+14>=n.end||(i>0&&s.at<n.steps[i-1].at+10))fail(n.id+': relation step text/timing invalid');
     if(i>0&&!s.edgeFromPrevious?.trim())fail(n.id+': relation connector needs semantic label');
     if(s.image!==undefined&&!local(s.image))fail(n.id+': relation step image must be local asset');
     if(s.imageFit!==undefined&&!['contain','cover'].includes(s.imageFit))fail(n.id+': invalid relation imageFit');
     if(s.color!==undefined&&!/^#[0-9a-f]{6}$/i.test(s.color))fail(n.id+': invalid relation step color');
    }
    if(n.headingSize!==undefined&&(!finite(n.headingSize)||n.headingSize<22||n.headingSize>56))fail(n.id+': invalid relations headingSize');
    if(n.detailSize!==undefined&&(!finite(n.detailSize)||n.detailSize<18||n.detailSize>42))fail(n.id+': invalid relations detailSize');
   }else if(n.kind==='line-chart'){
    if(!Array.isArray(n.domain)||n.domain.length!==2||!n.domain.every(finite)||n.domain[0]>=n.domain[1]||!n.title?.trim()||!n.source?.trim()||!n.unit?.trim())fail(n.id+': chart domain/source/title/unit required');
    if(!Array.isArray(n.points)||n.points.length<2||n.points.some((p,i)=>!finite(p.x)||!finite(p.y)||p.x<0||p.x>1||p.y<n.domain[0]||p.y>n.domain[1]||(i>0&&p.x<=n.points[i-1].x)))fail(n.id+': increasing normalized x and bounded observed y required');
    if(!Number.isInteger(n.drawAt)||!Number.isInteger(n.drawSettle)||!(n.at<=n.drawAt&&n.drawAt<n.drawSettle&&n.drawSettle<n.end))fail(n.id+': chart draw time invalid');
    if(n.revealStops!==undefined){
     const stops=n.revealStops;
     if(!Array.isArray(stops)||stops.length<2||stops.length>64||stops.some((s,i)=>!s||!Number.isInteger(s.at)||s.at<n.drawAt||s.at>n.drawSettle||!finite(s.x)||s.x<0||s.x>1||(i>0&&(s.at<=stops[i-1].at||s.x<stops[i-1].x)))||stops[0]?.x!==0||stops[stops.length-1]?.x!==1)fail(n.id+': revealStops need 2..64 increasing frames within draw interval, nondecreasing normalized x, endpoints 0 and 1');
    }
    if(n.connectionLabel!==undefined&&(typeof n.connectionLabel!=='string'||!n.connectionLabel.trim()||n.connectionLabel.length>64||/[\r\n]/.test(n.connectionLabel)))fail(n.id+': connectionLabel needs 1..64 characters on one line');
    for(const [key,min,max] of [['axisFontSize',16,40],['titleFontSize',20,48],['sourceFontSize',16,36],['footerFontSize',16,36]] as const)if(n[key]!==undefined&&(!finite(n[key])||n[key]!<min||n[key]!>max))fail(n.id+': '+key+' must be '+min+'..'+max);
    const layout=lineChartLayout(n);
    if(([n.axisFontSize,n.titleFontSize,n.sourceFontSize,n.footerFontSize].some(v=>v!==undefined)||n.eventMarkers?.length)&&(layout.right-layout.left<120||layout.bottom-layout.top<80))fail(n.id+': chart typography leaves insufficient plot space');
    if(n.eventMarkers!==undefined){
     if(!Array.isArray(n.eventMarkers)||n.eventMarkers.length>8)fail(n.id+': eventMarkers must be an array of at most 8');
     else for(const m of n.eventMarkers){
      if(!Number.isInteger(m.pointIndex)||m.pointIndex<0||m.pointIndex>=n.points.length||!Number.isInteger(m.at)||m.at<n.drawAt||m.at>=n.end||!m.label?.trim()||!m.date?.trim()||/[\r\n]/.test(m.label+m.date)||![0,1].includes(m.row??0))fail(n.id+': marker needs actual point index, label/date, bounded at and row');
      else if(chartProgress(n,m.at)+.0001<n.points[m.pointIndex].x)fail(n.id+': marker precedes observed point reveal');
     }
     const spans=n.eventMarkers.map(m=>{const x=layout.left+(n.points[m.pointIndex]?.x??0)*(layout.right-layout.left),width=Math.max(labelWidth(m.label??'',layout.axis),labelWidth(m.date??'',layout.axis));return {x:x-width/2,end:x+width/2,row:m.row??0};});
     if(spans.some((a,i)=>a.x<0||a.end>n.box[2]||spans.slice(i+1).some(b=>a.row===b.row&&a.x<b.end+8&&b.x<a.end+8)))fail(n.id+': event marker labels overlap or escape chart');
    }
    if(n.xLabels!==undefined){
     const labels=n.xLabels;
     if(!Array.isArray(labels)||labels.length<1||labels.length>8||n.box[2]<240||n.box[3]<260||labels.some((t,i)=>!t||!finite(t.x)||t.x<0||t.x>1||![0,1].includes(t.row??0)||typeof t.label!=='string'||!t.label.trim()||t.label.length>16||/[\r\n]/.test(t.label)||(i>0&&t.x<=labels[i-1].x)))fail(n.id+': xLabels need 1..8 increasing normalized positions and 1..16 character labels in a chart at least 240 by 260');
     else {
      // Legacy bounds remain unchanged; explicit axis size uses script-aware text estimates.
      const spans=labels.map(t=>{const width=n.axisFontSize===undefined?t.label.length*17:labelWidth(t.label,layout.axis),cx=layout.left+t.x*(layout.right-layout.left);return t.x===0?[cx,cx+width]:t.x===1?[cx-width,cx]:[cx-width/2,cx+width/2];});
      if(spans.some((s,i)=>s[0]<0||s[1]>n.box[2]||spans.slice(0,i).some((b,j)=>(labels[j].row??0)===(labels[i].row??0)&&s[0]<b[1]+8)))fail(n.id+': xLabels need readable spacing within chart bounds');
     }
    }
   }else if(n.kind==='board')errors.push(...validateReferenceBoard(n.spec,n.end-n.at).map(x=>n.id+': '+x));
   else if(n.kind==='motion'){
    if(n.spec.effect==='chapter-tint'){
     if(n.role!=='decoration')fail(n.id+': chapter-tint inside collage must declare role decoration');
     errors.push(...validateMotion({id:n.id,start:0,end:n.end-n.at,box:[0,0,900,900],...n.spec}).map(x=>n.id+': '+x));
    }else{
     if(canvas.width>canvas.height&&!isSquareMotionBox(n.box[2],n.box[3])&&!isWideMotionBox(n.box[2],n.box[3]))fail(n.id+': landscape motion requires a square box (1:1) or native 2.5:1 widescreen box');
     const checkBox:[number,number,number,number]=canvas.width>canvas.height&&isWideMotionBox(n.box[2],n.box[3])?[0,0,1600,640]:[0,0,900,900];
     errors.push(...validateMotion({id:n.id,start:0,end:n.end-n.at,box:checkBox,...n.spec},canvas).map(x=>n.id+': '+x));
    }
   }
   else fail('unknown collage node kind');
   if(n.focus===false&&movingEnd(n)>n.at)fail(n.id+': moving content cannot disable focus');
  }catch{fail(n.id+': malformed node data');}
 }
 if(c.sounds!==undefined&&!Array.isArray(c.sounds))fail('sounds must be array');
 else for(const cue of c.sounds??[]){if(!cue||typeof cue!=='object'){fail('sound must be object');continue;}const n=c.nodes.find(n=>n?.id===cue?.nodeId),at=n?soundAt(n,cue.anchor):NaN;if(!n||!finite(at)||!local(cue.file)||!cue.license?.trim()||!finite(cue.gain)||cue.gain<0||cue.gain>1||!Number.isInteger(cue.tailFrames)||cue.tailFrames<1||at+cue.tailFrames>duration)fail('sound needs node anchor, local asset, license, gain and bounded tail');if(!['paper','tick','whoosh'].includes(cue?.kind))fail('unknown sound category');if(['entry','leftEntry','rightEntry'].includes(cue?.anchor)&&cue.kind!=='whoosh')fail('travel cue must use whoosh');if(!['entry','leftEntry','rightEntry'].includes(cue?.anchor)&&cue.kind==='whoosh')fail('landing cue must use paper or tick');}
 const overlaps=c.allowOverlaps??[];
 if(!Array.isArray(overlaps))return [...errors,'allowOverlaps must be array'];
 for(const o of overlaps)if(!o||!ids.has(o.a)||!ids.has(o.b)||o.a===o.b||!o.reason?.trim())fail('overlap exception requires two nodes and reason');
 if(c.captionOverlay&&(!Array.isArray(c.captionOverlay.nodeIds)||!c.captionOverlay.reason?.trim()||c.captionOverlay.nodeIds.some(id=>!ids.has(id)||c.nodes.find(n=>n.id===id)?.kind==='text')))fail('caption overlay must name non-text nodes and explain empty placement area');
 if(errors.length)return errors;
 for(const n of c.nodes){
  if(canvas.width>canvas.height&&!(n.kind==='compare'&&!n.clipToBox)&&!boxOK(motionBounds(n,canvas),canvas))fail(n.id+': landscape motion leaves canvas');
  if(n.role!=='decoration'&&!c.captionOverlay?.nodeIds.includes(n.id)&&rectOverlap(motionBounds(n,canvas),c.captionBox))fail(n.id+': entrance/rotation crosses caption safe area');
  for(const b of c.nodes){
   if(n.id>=b.id||Math.max(n.at,b.at)>=Math.min(n.end,b.end))continue;
   const group=n.group&&n.group===b.group;
   const allow=overlaps.some(o=>(o.a===n.id&&o.b===b.id)||(o.b===n.id&&o.a===b.id));
   if(rectOverlap(motionBounds(n,canvas),motionBounds(b,canvas))&&!group&&!allow&&n.role!=='decoration'&&b.role!=='decoration')fail(n.id+'/'+b.id+': occupied regions collide');
   if(n.focus!==false&&b.focus!==false&&!group&&n.role!=='decoration'&&b.role!=='decoration'&&Math.max(n.at,b.at)<Math.min(movingEnd(n),movingEnd(b)))fail(n.id+'/'+b.id+': competing motion focus');
  }
 }
 return errors;
}
const TextNode:React.FC<{n:Extract<CollageNode,{kind:'text'}>;frame:number}>=({n,frame})=>{
 const s=n.style,p=n.inkReveal?progress(frame,n.inkReveal.at,n.inkReveal.settle):1;return <div style={{width:'100%',height:'100%',boxSizing:'border-box',fontFamily:s.fontFamily??serif,fontSize:s.fontSize,fontWeight:s.fontWeight??600,color:s.color??'#11100d',background:s.background??'transparent',lineHeight:s.lineHeight??1.12,padding:s.padding??0,textAlign:s.align??'left',letterSpacing:s.letterSpacing??0,whiteSpace:'pre-wrap',overflowWrap:'break-word',textShadow:p===1?s.shadow:undefined,WebkitTextFillColor:n.inkReveal?`color-mix(in srgb, ${s.color??'#11100d'} ${p*100}%, transparent)`:undefined,boxShadow:s.boxShadow,WebkitTextStroke:s.stroke?`${s.stroke}px ${n.inkReveal?.outlineColor??s.color??'#11100d'}`:undefined,transform:s.scaleX?`scaleX(${s.scaleX})`:undefined,transformOrigin:'left center'}}>{n.text}</div>;
};
const badgeScale=(p:number)=>{const x=p-1;return .6+.4*(1+3*x*x*x+2*x*x);};
const Comparison:React.FC<{n:Extract<CollageNode,{kind:'compare'}>;frame:number}>=({n,frame})=>{
 const canvas=useCanvas();
 const [,,w,h]=n.box;const badge=Math.max(n.badgeSize,n.variant==='hero'&&w>=900?146:n.badgeSize);
 const titleSz=n.variant==='hero'&&w>=900?Math.max(n.titleSize,66):n.titleSize;
 const detailSz=n.variant==='hero'&&w>=900?Math.max(n.detailSize,34):n.detailSize;
 const travel=n.clipToBox?w*0.55:canvas.width;
 return <div style={{width:w,height:h,position:'relative',fontFamily:n.fontFamily??serif,overflow:n.clipToBox?'hidden':undefined}}>{[n.left,n.right].map((s,i)=>{
  const p=ease(progress(frame,i?n.rightAt:n.leftAt,i?n.rightSettle:n.leftSettle));
  return <div key={i} style={{position:'absolute',left:i?w/2:0,top:0,width:w/2,height:h,transform:`translateX(${(i?1:-1)*(1-p)*travel}px)`,background:`linear-gradient(${i?270:90}deg,#00000038,transparent 78%),${s.color}`,color:'#fffbed',textAlign:'center',display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',padding:n.variant==='hero'?`24px ${i?36:Math.round(badge*.62)}px 24px ${i?Math.round(badge*.62):36}px`:'16px 24px',boxSizing:'border-box'}}><div style={{fontFamily:serif,fontSize:titleSz,fontWeight:900,lineHeight:1.06,letterSpacing:1.0,textTransform:'uppercase',textShadow:'0 4px 12px #0006',whiteSpace:'pre-line'}}>{s.title}</div><div style={{width:88,height:5,background:'#ecc84b',margin:'18px auto 20px',borderRadius:2}}/><div style={{fontFamily:sans,fontSize:detailSz,fontWeight:600,lineHeight:1.28,whiteSpace:'pre-line',opacity:.96}}>{s.detail}</div></div>;
 })}<div style={{position:'absolute',width:badge,height:badge,left:(w-badge)/2,top:(h-badge)/2,borderRadius:'50%',background:n.badgeColor??'#ecc84b',border:`${Math.max(5,badge*.04)}px solid #211b12`,boxSizing:'border-box',boxShadow:'4px 8px 0 #0009',display:'flex',alignItems:'center',justifyContent:'center',fontFamily:serif,fontWeight:900,fontSize:badge*.56,color:'#15120c',opacity:progress(frame,n.relationAt,n.relationSettle),transform:`rotate(${n.badgeRotation??-8}deg) scale(${badgeScale(progress(frame,n.relationAt,n.relationSettle))})`}}>{n.relation}</div></div>;
};
const Icon:React.FC<{n:Extract<CollageNode,{kind:'icon'}>}>=({n})=><div style={{width:'100%',height:'100%',borderRadius:28,background:n.tile,boxShadow:'8px 12px 0 #17140c',position:'relative'}}><svg width="100%" height="100%" viewBox="0 0 300 300" aria-label={n.symbol} style={{color:n.ink??'#18140f'}}>{n.symbol==='wallet'?<g fill="none" stroke="currentColor" strokeWidth="14" strokeLinejoin="round"><rect x="60" y="96" width="180" height="132" rx="14"/><path d="M61 123H237M64 96V81Q64 69 81 69H222Q237 69 237 84V111"/><circle cx="211" cy="164" r="7" fill="currentColor"/></g>:n.symbol==='ballot'?<g fill="none" stroke="currentColor" strokeWidth="12" strokeLinejoin="round" strokeLinecap="round"><path d="M73 140L51 184V244H247V184L225 140H73ZM51 184H247M117 152H184"/><path d="M112 135L84 73L178 36L207 107L148 131"/><path d="M115 79L139 95L170 55"/></g>:<g fill="none" stroke="currentColor" strokeWidth="12" strokeLinejoin="round" strokeLinecap="round"><rect x="55" y="110" width="192" height="130" rx="12"/><path d="M98 61L151 111L204 61"/></g>}</svg>{n.caption&&<div style={{position:'absolute',left:12,top:-50,padding:'10px 20px',background:n.captionColor??'#bb2d20',font:`bold 64px ${sans}`,color:'#fff7dc',transform:'rotate(-5deg)',boxShadow:'4px 6px #0008'}}>{n.caption}</div>}</div>;
const Timeline:React.FC<{n:Extract<CollageNode,{kind:'timeline'}>;frame:number}>=({n,frame})=><div style={{height:'100%',position:'relative',fontFamily:serif}}><div style={{position:'absolute',left:15,right:15,top:75,height:5,background:n.color??'#1e1c14'}}/>{n.items.map((i,k)=><div key={k} style={{position:'absolute',left:`${k*100/(n.items.length-1)}%`,top:0,width:145,marginLeft:k===0?0:k===n.items.length-1?-145:-72,textAlign:'center',opacity:progress(frame,i.at,i.at+12)}}><span style={{fontSize:n.fontSize,background:'#f0e7ce',padding:'3px 9px',border:'1px solid #2c271d'}}>{i.label}</span><div style={{margin:'22px auto 14px',width:14,height:14,background:'#15120c',borderRadius:'50%'}}/><div style={{fontSize:n.fontSize*.7,fontWeight:700}}>{i.detail}</div></div>)}</div>;

const RelationsNode:React.FC<{n:Extract<CollageNode,{kind:'relations'}>;frame:number}>=({n,frame})=>{
 const [,,w,h]=n.box;
 const autoMode=w/Math.max(1,h)>=1.35?(n.steps.length===4?'grid':'horizontal'):'vertical';
 const mode=n.direction==='auto'||!n.direction?autoMode:n.direction;
 const hs=n.headingSize??(mode==='vertical'?34:30), ds=n.detailSize??(mode==='vertical'?25:23);
 const card=(s:CollageRelationStep,horizontalImage=true)=>{
  const p=ease(progress(frame,s.at,s.at+14));
  return <div style={{flex:1,minWidth:0,padding:'16px 20px',boxSizing:'border-box',background:'#f4eddb',border:'2px solid #433a2b',boxShadow:'4px 7px 13px #0003',opacity:p,transform:`translateY(${(1-p)*18}px)`,display:'flex',flexDirection:horizontalImage?'row':'column',gap:14,alignItems:horizontalImage?'center':'stretch'}}>
   {s.image&&<Img src={staticFile(s.image)} style={{width:horizontalImage?112:'100%',height:horizontalImage?104:128,objectFit:s.imageFit??'contain',background:'#ebe2ce',flexShrink:0}}/>}
   <div style={{minWidth:0}}>
    <div style={{fontSize:hs,fontWeight:800,color:s.color??'#18313a',lineHeight:1.18}}>{s.heading}</div>
    <div style={{fontSize:ds,lineHeight:1.28,marginTop:6,color:'#22211f',overflowWrap:'anywhere'}}>{s.detail}</div>
   </div>
  </div>;
 };
 if(mode==='vertical'){
  return <div data-relations-mode="vertical" style={{width:w,height:h,display:'flex',flexDirection:'column',justifyContent:'center',fontFamily:sans}}>
   {n.steps.map((s,i)=><React.Fragment key={i}>
    {i>0&&<div style={{height:52,display:'flex',alignItems:'center',justifyContent:'center',gap:12,opacity:progress(frame,s.at,s.at+14)}}><span style={{fontSize:32,fontWeight:900,color:'#ae342c'}}>↓</span><span style={{background:'#efd164',padding:'3px 14px',fontSize:Math.max(19,ds-3),fontWeight:700}}>{s.edgeFromPrevious}</span></div>}
    {card(s,true)}
   </React.Fragment>)}
  </div>;
 }
 if(mode==='grid'&&n.steps.length===4){
  return <div data-relations-mode="grid" style={{width:w,height:h,display:'flex',flexDirection:'column',justifyContent:'space-between',fontFamily:sans}}>
   <div style={{display:'flex',alignItems:'center',gap:14,flex:1}}>
    {card(n.steps[0],true)}
    <div style={{width:140,textAlign:'center',opacity:progress(frame,n.steps[1].at,n.steps[1].at+14)}}><div style={{background:'#efd164',padding:'4px 10px',fontSize:20,fontWeight:700}}>{n.steps[1].edgeFromPrevious}</div><div style={{fontSize:34,color:'#ae342c',fontWeight:900}}>→</div></div>
    {card(n.steps[1],true)}
   </div>
   <div style={{height:48,display:'flex',alignItems:'center',justifyContent:'center',gap:12,opacity:progress(frame,n.steps[2].at,n.steps[2].at+14)}}><span style={{fontSize:28,color:'#ae342c',fontWeight:900}}>↙</span><span style={{background:'#efd164',padding:'3px 12px',fontSize:20,fontWeight:700}}>{n.steps[2].edgeFromPrevious}</span></div>
   <div style={{display:'flex',alignItems:'center',gap:14,flex:1}}>
    {card(n.steps[2],true)}
    <div style={{width:140,textAlign:'center',opacity:progress(frame,n.steps[3].at,n.steps[3].at+14)}}><div style={{background:'#efd164',padding:'4px 10px',fontSize:20,fontWeight:700}}>{n.steps[3].edgeFromPrevious}</div><div style={{fontSize:34,color:'#ae342c',fontWeight:900}}>→</div></div>
    {card(n.steps[3],true)}
   </div>
  </div>;
 }
 return <div data-relations-mode="horizontal" style={{width:w,height:h,display:'flex',alignItems:'stretch',gap:12,fontFamily:sans}}>
  {n.steps.map((s,i)=><React.Fragment key={i}>
   {i>0&&<div style={{width:132,flexShrink:0,display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',gap:8,opacity:progress(frame,s.at,s.at+14)}}><span style={{background:'#efd164',padding:'5px 10px',fontSize:Math.max(19,ds-3),fontWeight:700,textAlign:'center'}}>{s.edgeFromPrevious}</span><span style={{fontSize:38,color:'#ae342c',fontWeight:900}}>→</span></div>}
   {card(s,false)}
  </React.Fragment>)}
 </div>;
};

export const CollageStage:React.FC<{data:Collage;frame:number;duration:number}>=({data,frame,duration})=>{
 const canvas=useCanvas();const errors=validateCollage(data,duration,canvas);if(errors.length)throw Error(errors.join('; '));
 return <AbsoluteFill>
  {data.background&&<AbsoluteFill style={{background:data.background.color,opacity:data.background.opacity??1}}>{data.background.file&&<Img src={staticFile(data.background.file)} style={{width:'100%',height:'100%',objectFit:'cover'}}/>}</AbsoluteFill>}
  {data.tint&&<AbsoluteFill data-collage-tint="true" style={{background:data.tint.color,opacity:data.tint.opacity*progress(frame,data.tint.at,data.tint.at+data.tint.duration),pointerEvents:'none'}}/>}
  {data.nodes.map(n=>{
  if(frame<n.at||frame>=n.end)return null;
  const kind=n.entry?.kind??'none',distance=n.entry?.distance??(kind==='spring'?56:32);
  const q=kind==='spring'?(frame>=n.settle?1:spring({frame:Math.max(0,frame-n.at),fps:30,durationInFrames:Math.max(1,n.settle-n.at),config:{damping:n.entry?.damping??15,stiffness:n.entry?.stiffness??150,mass:.9}})):ease(progress(frame,n.at,n.settle));
  const [bx,by,w,h]=n.box,rp=n.reposition?ease(progress(frame,n.reposition.at,n.reposition.settle)):1;const x=n.reposition?n.reposition.from[0]+(bx-n.reposition.from[0])*rp:bx,y=n.reposition?n.reposition.from[1]+(by-n.reposition.from[1])*rp:by;const style:CSSProperties={position:'absolute',left:x,top:y,width:w,height:h,transformOrigin:'center',transform:`translate(${kind==='slide-x'?(1-q)*distance:0}px,${kind==='slide-y'||kind==='spring'?(1-q)*distance:0}px) rotate(${n.rotation??0}deg) scale(${kind==='scale'?.85+.15*q:kind==='spring'?.92+.08*q:1})`,opacity:kind==='none'||kind==='wipe-x'?1:clamp(q),clipPath:kind==='wipe-x'?`inset(0 ${100*(1-q)}% 0 0)`:undefined};
  let child:React.ReactNode;
  if(n.kind==='text')child=<TextNode n={n} frame={frame}/>;
  else if(n.kind==='compare')child=<Comparison n={n} frame={frame}/>;
  else if(n.kind==='evidence'){
   const summaryH=n.summary?86:0;
   const viewH=h-70-summaryH;
   const camera=evidenceCamera(n.imageWidth,n.imageHeight,n.crop,(frame-n.focusAt)/n.zoomFrames,{width:w,startHeight:viewH,endHeight:viewH});
   const arrived=n.focusAt+n.zoomFrames;
   const outline=n.showOutline&&frame>=n.focusAt-12&&frame<arrived;
   const headerText=n.publisher+(n.documentLabel?' · '+n.documentLabel:'')+' · '+n.published;
   child=<div style={{width:w,height:h,background:'#f6efd9',boxShadow:'4px 8px 14px #0004'}}><div style={{height:70,padding:12,boxSizing:'border-box',font:'bold 27px Arial',background:'#22211f',color:'white',display:'flex',alignItems:'center'}}>{headerText}</div><div style={{position:'relative',width:w,height:viewH,overflow:'hidden',background:'white'}}><div style={{position:'absolute',width:n.imageWidth,height:n.imageHeight,transformOrigin:'0 0',transform:`translate(${camera.x}px,${camera.y}px) scale(${camera.scale})`}}><Img src={staticFile(n.file)} style={{width:n.imageWidth,height:n.imageHeight}}/>{outline&&<div data-evidence-outline="true" style={{position:'absolute',left:n.crop.x,top:n.crop.y,width:n.crop.width,height:n.crop.height,boxSizing:'border-box',border:`${3/camera.scale}px solid #ae342c`,opacity:1-camera.progress}}/>}{n.marks.map((m,i)=><div key={i} style={{position:'absolute',left:m.x,top:m.y,width:m.width*progress(frame,m.at,m.at+16),height:m.height,background:'#ffd934',opacity:.5,mixBlendMode:'multiply'}}/>)}</div></div>{n.summary&&<div style={{height:summaryH,padding:'12px 18px',boxSizing:'border-box',background:'#efd164',font:'bold 25px/1.25 Arial',color:'#18313a',opacity:frame>=(n.summaryAt??arrived)?progress(frame,n.summaryAt??arrived,(n.summaryAt??arrived)+12):0}}><span style={{fontSize:17,letterSpacing:1.2,display:'block',marginBottom:4}}>KEY POINT</span>{n.summary}</div>}</div>;
  }
  else if(n.kind==='table'){
   const badgeCell=(v:string)=>{
    const u=v.trim().toUpperCase();
    if(['ALLOWED','PASS','YES','OPEN','ACTIVE'].includes(u))return <span style={{display:'inline-flex',alignItems:'center',gap:8,padding:'6px 18px',borderRadius:8,background:'#1f6f4a',color:'#fffdf5',border:'3px solid #134a30',fontWeight:900,letterSpacing:1.2,fontSize:Math.max(22,n.fontSize*.86),transform:'rotate(-1.5deg)',boxShadow:'2px 4px 0 #0003'}}>✓ {u}</span>;
    if(['BANNED','FAIL','NO','BLOCKED','CANCELLED','HALTED'].includes(u))return <span style={{display:'inline-flex',alignItems:'center',gap:8,padding:'6px 18px',borderRadius:8,background:'#b92729',color:'#fffdf5',border:'3px solid #7a1416',fontWeight:900,letterSpacing:1.2,fontSize:Math.max(22,n.fontSize*.86),transform:'rotate(-1.5deg)',boxShadow:'2px 4px 0 #0003'}}>✕ {u}</span>;
    return v;
   };
   child=<div style={{width:w,height:h,fontFamily:sans,fontSize:n.fontSize,background:'#f6efd9',boxSizing:'border-box'}}><div style={{display:'grid',gridTemplateColumns:n.columnWidths.map(v=>`${v*100}%`).join(' '),background:'#29251f',color:'#fff6dc'}}>{n.headers.map((v,i)=><div key={i} style={{padding:16,fontWeight:700,lineHeight:1.3}}>{v}</div>)}</div>{n.rows.map((r,i)=><div key={i} style={{display:'grid',gridTemplateColumns:n.columnWidths.map(v=>`${v*100}%`).join(' '),alignItems:'center',opacity:progress(frame,r.at,r.at+12),background:i%2?'#e8ddc4':'#f6efd9',borderBottom:'1px solid #baae95',minHeight:n.fontSize*2.6+33}}>{r.cells.map((v,j)=><div key={j} style={{padding:16,lineHeight:1.3,overflowWrap:'anywhere'}}>{badgeCell(v)}</div>)}</div>)}<div style={{padding:14,fontSize:24,lineHeight:1.3}}>{n.source}</div></div>;
  }
  else if(n.kind==='entity-item')child=<div style={{display:'flex',alignItems:'center',gap:24,padding:24,boxSizing:'border-box',width:w,height:h,background:'#f6efd9',border:'2px solid #554b38',fontFamily:serif}}><div style={{flex:1,minWidth:0}}><div style={{fontSize:n.fontSize??40,fontWeight:700,lineHeight:1.2}}>{n.name}</div><div style={{fontSize:n.detailSize??28,lineHeight:1.3,marginTop:8,overflowWrap:'anywhere'}}>{n.detail}</div></div><Img src={staticFile(n.image.file)} alt={n.image.identity} style={{width:n.imageWidth??180,height:n.imageWidth??180,objectFit:'contain',flexShrink:0}}/></div>;
  else if(n.kind==='icon')child=<Icon n={n}/>;
  else if(n.kind==='timeline')child=<Timeline n={n} frame={frame}/>;
  else if(n.kind==='relations')child=<RelationsNode n={n} frame={frame}/>;
  else if(n.kind==='line-chart'){
   const layout=lineChartLayout(n),{left,top,bottom}=layout,p=chartProgress(n,frame);
   const xy=(pt:{x:number;y:number})=>[left+pt.x*(w-left-35),bottom-(pt.y-n.domain[0])/(n.domain[1]-n.domain[0])*(bottom-top)];
   const pts=n.points.map(pt=>xy(pt).join(',')).join(' ');
   child=<svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} style={{background:'#f6efd9',fontFamily:serif}}><text x={20} y={layout.titleY} fontSize={layout.title} fontWeight={700}>{n.title}</text>{[0,.25,.5,.75,1].map(q=><line key={q} x1={left} x2={w-35} y1={top+q*(bottom-top)} y2={top+q*(bottom-top)} stroke="#c7c0af" strokeDasharray="3 5"/>)}<path d={`M${left} ${top}V${bottom}H${w-35}`} fill="none" stroke="#6f6655"/><svg data-chart-reveal="true" x={left} y={top} width={(w-left-35)*p} height={bottom-top+4} viewBox={`${left} ${top} ${(w-left-35)*p||.001} ${bottom-top+4}`} overflow="hidden"><polyline points={pts} fill="none" stroke={n.color??'#b7241c'} strokeWidth={7} strokeLinejoin="round"/></svg><text x={n.axisFontSize===undefined?4:left-8} textAnchor={n.axisFontSize===undefined?undefined:'end'} y={top+layout.axis-1} fontSize={layout.axis}>{n.domain[1]}</text><text x={n.axisFontSize===undefined?10:left-8} textAnchor={n.axisFontSize===undefined?undefined:'end'} y={bottom} fontSize={layout.axis}>{n.domain[0]}</text><g>{n.xLabels?.map((tick,i)=><g key={i}><line x1={left+tick.x*(w-left-35)} x2={left+tick.x*(w-left-35)} y1={bottom} y2={bottom+5} stroke="#6f6655"/><text x={left+tick.x*(w-left-35)} y={layout.tickY+(tick.row??0)*(layout.axis+8)} fontSize={layout.axis} textAnchor={tick.x===0?'start':tick.x===1?'end':'middle'}>{tick.label}</text></g>)}</g>{n.eventMarkers?.map((m,i)=>{if(frame<m.at)return null;const [mx,my]=xy(n.points[m.pointIndex]),ty=layout.tickY+(Math.max(0,...(n.xLabels??[]).map(t=>t.row??0))+1+(m.row??0)*2)*(layout.axis+8);return <g key={i} data-event-point={m.pointIndex}><line x1={mx} x2={mx} y1={bottom} y2={my} stroke={n.color??'#b7241c'} strokeDasharray="7 6" strokeWidth={2}/><circle cx={mx} cy={my} r={7} fill={n.color??'#b7241c'}/><text x={mx} y={ty} textAnchor="middle" fontSize={layout.axis}>{m.label}</text><text x={mx} y={ty+layout.axis+5} textAnchor="middle" fontSize={layout.axis}>{m.date}</text></g>;})}<text x={20} y={layout.footerY} fontSize={layout.footer}>{n.unit} · {n.connectionLabel??'观测点直线连接'}</text><text x={20} y={layout.sourceY} fontSize={layout.source}>{n.source}</text>{n.annotation&&frame>=n.drawSettle&&<g transform={`translate(${w-170} 40) rotate(-5)`}><rect width={150} height={75} fill="#b5281e"/><text x={75} y={54} fontSize={48} fill="#fff3d8" textAnchor="middle">{n.annotation}</text></g>}</svg>;
  }
  else if(n.kind==='board')child=<ReferenceBoard spec={n.spec} frame={frame-n.at} width={w} height={h}/>;
  else if(n.kind==='motion'){
   if(n.spec.effect==='chapter-tint')child=<div style={{width:w,height:h}}><PaperMotion spec={n.spec as PaperSpec} frame={frame-n.at} duration={n.end-n.at} wide={canvas.width>canvas.height}/></div>;
   else{
    const wide=canvas.width>canvas.height&&isWideMotionBox(w,h);
    const baseW=wide?1600:900, baseH=wide?640:900;
    child=<div style={{width:baseW,height:baseH,transformOrigin:'0 0',transform:`scale(${w/baseW},${h/baseH})`}}>{['split','stage-curve','checklist','market-line','threshold'].includes(n.spec.effect)?<GraphicMotion spec={n.spec as GraphicSpec} frame={frame-n.at} duration={n.end-n.at} wide={wide}/>:<PaperMotion spec={n.spec as PaperSpec} frame={frame-n.at} duration={n.end-n.at} wide={wide}/>}</div>;
   }
  }
  else{
   const isBadge=n.label&&n.labelStyle==='badge';
   child=<div style={{width:'100%',height:'100%',boxSizing:'border-box',padding:n.border??10,paddingBottom:n.label&&!isBadge?(n.labelSize??28)+15:n.border??10,background:n.paper??'#f1ead5',boxShadow:'3px 6px 10px #0005',position:'relative'}}>{n.video?<OffthreadVideo src={staticFile(n.file)} muted style={{width:'100%',height:'100%',objectFit:n.fit??'cover',filter:n.grayscale?'grayscale(1)':undefined}}/>:<Img src={staticFile(n.file)} style={{width:'100%',height:'100%',objectFit:n.fit??'cover',filter:n.grayscale?'grayscale(1)':undefined}}/>}{n.label&&(isBadge?<div style={{position:'absolute',bottom:-16,left:14,background:'#b92729',color:'white',padding:'6px 15px',font:`bold ${n.labelSize??26}px Arial`,maxWidth:'92%',boxSizing:'border-box'}}>{n.label}</div>:<div style={{font:`bold ${n.labelSize??28}px ${serif}`,paddingTop:3,whiteSpace:'nowrap'}}>{n.label}</div>)}{n.attachment==='pin'&&<Img src={staticFile('pin.svg')} style={{position:'absolute',width:40,height:44,top:-25,left:'48%'}}/>}{(n.attachment==='tape'||n.attachment==='double-tape')&&<Img src={staticFile('tape.svg')} style={{position:'absolute',width:140,height:42,top:-12,left:-20,transform:'rotate(-18deg)'}}/>}{n.attachment==='double-tape'&&<Img src={staticFile('tape.svg')} style={{position:'absolute',width:140,height:42,bottom:-12,right:-20,transform:'rotate(-18deg)'}}/>}</div>;
  }
  return <div key={n.id} style={style}>{child}</div>;
  })}
 </AbsoluteFill>;
};
