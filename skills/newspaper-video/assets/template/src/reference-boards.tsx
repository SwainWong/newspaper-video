import React from 'react';

export type BoardSpan = {at:number; settle:number};
export type BoardPoint = {time:number; value:number};
type Theme = {fontFamily?:string; background?:string; text?:string; muted?:string; green?:string; yellow?:string; red?:string; border?:string};
type Axis = {domain:[number,number]; timeDomain:[number,number]; unit:string; timeUnit:string};
type Base = Axis & {title:string; source:string; setup:BoardSpan; theme?:Theme};
type Series = {points:BoardPoint[]; color:string; reveal:BoardSpan; dashed?:boolean; mode?:'line'|'dots'; label?:string};
type Marker = {type:'check'|'clock'|'range'|'arrow'; time:number; value:number; reveal:BoardSpan};
export type ReferenceBoardSpec =
 | (Base & {kind:'stage-board'; schematic:true; segments:Array<{label:string; note:string; color:string; emphasis?:boolean; points:BoardPoint[]; reveal:BoardSpan; caption:BoardSpan; marker?:Marker}>})
 | (Base & {kind:'check-board'; instruction:string; statuses:Array<{label:string; pass:boolean|null; reveal:BoardSpan}>; miniPlots:Array<Axis & {title:string; source:string; reveal:BoardSpan; statusIndex:number; series:Series[]; benchmark?:{value:number; label:string; color:string}; marker?:Marker}>})
 | (Base & {kind:'market-board'; points:BoardPoint[]; line:BoardSpan; endpoint:BoardSpan; benchmark:{value:number; label:string; reveal:BoardSpan}; secondary:{title:string; source:string; points:BoardPoint[]; domain:[number,number]; unit:string; reveal:BoardSpan}; score:{value:number; total:number; label:string; reveal:BoardSpan}; deltas:Array<{value:number; unit:string; label:string; reveal:BoardSpan}>});

const clamp=(v:number)=>Math.max(0,Math.min(1,v));
const progress=(frame:number,s:BoardSpan)=>clamp((frame-s.at)/(s.settle-s.at));
const format=(n:number)=>Number(n.toFixed(2)).toString();
const colors={background:'#252722',text:'#eeeee0',muted:'#a6a79b',green:'#94c78e',yellow:'#dec76b',red:'#b9443e',border:'#b6b3a0'};

/** Pure, defensive JSON-boundary validation. Timings are local frames. No fabricated fallback data. */
export function validateReferenceBoard(spec:ReferenceBoardSpec,duration:number):string[]{
 const errors:string[]=[]; const fail=(v:string)=>errors.push(v);
 const num=(v:unknown):v is number=>typeof v==='number'&&Number.isFinite(v);
 const text=(v:unknown,k:string,max=100)=>{if(typeof v!=='string'||!v.trim()||v.length>max)fail(`${k}: nonempty text up to ${max} characters required`);};
 const span=(s:BoardSpan,k:string)=>{if(!s||![s.at,s.settle].every(v=>Number.isInteger(v)&&v>=0&&v<duration)||s.at>=s.settle)fail(`${k}: ordered integer frames within duration required`);};
 const pair=(a:unknown,k:string):a is [number,number]=>{if(!Array.isArray(a)||a.length!==2||!a.every(num)||a[0]>=a[1]){fail(`${k}: ascending finite pair required`);return false;}return true;};
 const axis=(a:Axis,k:string)=>{if(!a){fail(`${k}: axis required`);return;}pair(a.domain,k+'.domain');pair(a.timeDomain,k+'.timeDomain');text(a.unit,k+'.unit',24);text(a.timeUnit,k+'.timeUnit',24);};
 const points=(ps:BoardPoint[],a:Axis,k:string,min=2)=>{if(!Array.isArray(ps)||ps.length<min||ps.length>2000){fail(`${k}: ${min}–2000 points required`);return;}ps.forEach((p,i)=>{if(!p||!num(p.time)||!num(p.value)){fail(`${k}: finite points required`);return;}if(i&&!(ps[i-1]?.time<p.time))fail(`${k}: times must strictly increase`);if(Array.isArray(a.domain)&&(p.value<a.domain[0]||p.value>a.domain[1]))fail(`${k}: value outside domain`);if(Array.isArray(a.timeDomain)&&(p.time<a.timeDomain[0]||p.time>a.timeDomain[1]))fail(`${k}: time outside domain`);});};
 const color=(v:unknown,k:string)=>{if(typeof v!=='string'||!/^#[\da-f]{6}$/i.test(v))fail(`${k}: six-digit hex required`);};
 const marker=(m:Marker|undefined,a:Axis,k:string)=>{if(!m)return;span(m.reveal,k);if(!['check','clock','range','arrow'].includes(m.type))fail(k+': unknown marker');if(!num(m.time)||!num(m.value)||m.time<a.timeDomain[0]||m.time>a.timeDomain[1]||m.value<a.domain[0]||m.value>a.domain[1])fail(k+': position outside axes');};
 if(!Number.isInteger(duration)||duration<2)fail('duration: integer >= 2 required');
 if(!spec||typeof spec!=='object')return [...errors,'board object required'];
 try {
 text(spec.title,'title',60);text(spec.source,'source',150);axis(spec,'board');span(spec.setup,'setup');
 if(spec.theme){if(spec.theme.fontFamily!==undefined)text(spec.theme.fontFamily,'fontFamily',160);Object.entries(spec.theme).filter(([k])=>k!=='fontFamily').forEach(([k,v])=>color(v,k));}
 if(spec.kind==='stage-board'){
  if(spec.schematic!==true)fail('stage-board requires schematic:true');
  if(!Array.isArray(spec.segments)||spec.segments.length!==4)fail('stage-board requires exactly four divisions');
  let prev:BoardPoint|undefined;let end=spec.setup.settle;
  spec.segments?.forEach((s,i)=>{text(s.label,'label',24);text(s.note,'note',40);color(s.color,'segment color');points(s.points,spec,`segment ${i}`);span(s.reveal,'segment reveal');span(s.caption,'caption');marker(s.marker,spec,'marker');if(s.reveal.at<end||s.caption.at<s.reveal.settle)fail('stages: setup / trace / caption must be sequential');if(prev&&(prev.time!==s.points[0]?.time||prev.value!==s.points[0]?.value))fail('stage segments must share exact boundary points');prev=s.points[s.points.length-1];end=s.caption.settle;});
 }else if(spec.kind==='check-board'){
  text(spec.instruction,'instruction',120);if(!Array.isArray(spec.statuses)||spec.statuses.length!==8)fail('exactly eight statuses required');
  spec.statuses?.forEach(s=>{text(s.label,'status label',60);span(s.reveal,'status reveal');if(![true,false,null].includes(s.pass))fail('pass must be true/false/null');});
  if(!Array.isArray(spec.miniPlots)||spec.miniPlots.length!==4)fail('exactly four miniPlots required');
  spec.miniPlots?.forEach((p,i)=>{axis(p,`plot ${i}`);text(p.title,'plot title',40);text(p.source,'plot source',100);span(p.reveal,'plot reveal');if(!Number.isInteger(p.statusIndex)||p.statusIndex<0||p.statusIndex>7)fail('statusIndex: 0–7 required');if(!Array.isArray(p.series)||!p.series.length||p.series.length>4)fail('miniPlot: 1–4 series required');p.series?.forEach(s=>{points(s.points,p,'series',s.mode==='dots'?1:2);if(s.mode!==undefined&&!['line','dots'].includes(s.mode))fail('series mode: line or dots required');color(s.color,'series color');span(s.reveal,'series reveal');if(s.reveal.at<p.reveal.settle)fail('series reveal must follow panel');if(s.label!==undefined)text(s.label,'series label',24);});if(p.benchmark){if(!num(p.benchmark.value)||p.benchmark.value<p.domain[0]||p.benchmark.value>p.domain[1])fail('benchmark outside domain');text(p.benchmark.label,'benchmark label',30);color(p.benchmark.color,'benchmark color');}marker(p.marker,p,'plot marker');});
 }else if(spec.kind==='market-board'){
  points(spec.points,spec,'market points');span(spec.line,'line');span(spec.endpoint,'endpoint');span(spec.benchmark.reveal,'benchmark');if(spec.line.at<spec.setup.settle||spec.endpoint.at<spec.line.settle)fail('market setup / line / endpoint must be sequential');if(!num(spec.benchmark.value)||spec.benchmark.value<spec.domain[0]||spec.benchmark.value>spec.domain[1])fail('benchmark outside domain');text(spec.benchmark.label,'benchmark label',50);
  text(spec.secondary.title,'secondary title',60);text(spec.secondary.source,'secondary source',150);pair(spec.secondary.domain,'secondary domain');text(spec.secondary.unit,'secondary unit',24);span(spec.secondary.reveal,'secondary reveal');points(spec.secondary.points,{...spec,...spec.secondary},'secondary points');span(spec.score.reveal,'score');text(spec.score.label,'score label',40);if(!num(spec.score.value)||!num(spec.score.total)||spec.score.total<=0||spec.score.value<0||spec.score.value>spec.score.total)fail('score requires 0 <= value <= total');if(!Array.isArray(spec.deltas)||spec.deltas.length>3)fail('0–3 deltas required');spec.deltas?.forEach(d=>{if(!num(d.value))fail('delta must be finite');text(d.unit,'delta unit',12);text(d.label,'delta label',40);span(d.reveal,'delta');});
 }else fail('unknown board kind');
 }catch{fail('malformed board structure');}
 return errors;
}

type Rect={x:number;y:number;w:number;h:number};
const coords=(a:Axis,r:Rect)=>({x:(t:number)=>r.x+(t-a.timeDomain[0])/(a.timeDomain[1]-a.timeDomain[0])*r.w,y:(v:number)=>r.y+r.h-(v-a.domain[0])/(a.domain[1]-a.domain[0])*r.h});
function visiblePoints(ps:BoardPoint[],p:number){const stop=ps[0].time+(ps[ps.length-1].time-ps[0].time)*p;const shown=ps.filter(v=>v.time<=stop);const next=ps.find(v=>v.time>stop);const last=shown[shown.length-1];if(next&&last&&last.time<stop)shown.push({time:stop,value:last.value+(next.value-last.value)*(stop-last.time)/(next.time-last.time)});return shown;}
const Txt=({x,y,size=22,fill,children,anchor='start',weight}:{x:number;y:number;size?:number;fill?:string;children:React.ReactNode;anchor?:'start'|'middle'|'end';weight?:number})=><text x={x} y={y} fontSize={size} fontWeight={weight} fill={fill} textAnchor={anchor}>{children}</text>;
function Trace({points,axis,rect,p,color,width=5,dashed=false,dot=false}:{points:BoardPoint[];axis:Axis;rect:Rect;p:number;color:string;width?:number;dashed?:boolean;dot?:boolean}){const c=coords(axis,rect),ps=visiblePoints(points,p),last=ps[ps.length-1];return <g opacity={p>0?1:0}><polyline fill="none" stroke={color} strokeWidth={width} strokeLinejoin="round" strokeLinecap="round" strokeDasharray={dashed?'8 9':undefined} points={ps.map(v=>`${c.x(v.time)},${c.y(v.value)}`).join(' ')}/>{dot&&last&&<circle cx={c.x(last.time)} cy={c.y(last.value)} r={8} fill={color} stroke="#e7e5d4" strokeWidth={2}/>}</g>;}
function Mark({m,axis,rect,frame,color}:{m?:Marker;axis:Axis;rect:Rect;frame:number;color:string}){if(!m)return null;const c=coords(axis,rect);return <g opacity={progress(frame,m.reveal)} transform={`translate(${c.x(m.time)} ${c.y(m.value)})`} fill="none" stroke={color} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round">{m.type==='check'?<path d="M-20 0 l14 14 30 -36"/>:m.type==='clock'?<><circle r={25} strokeWidth={3}/><path d="M0 -16 V0 L12 8" strokeWidth={3}/></>:m.type==='range'?<><path d="M0 -35 V35 M-10 -25 L0 -35 10 -25 M-10 25 L0 35 10 25" strokeWidth={3}/></>:<path d="M-26 22 L25 -24 M4 -23 L25 -24 24 -3"/>}</g>;}

/** Native rectangular SVG. Uses portrait 1000xH layout for near-square boxes and native 1600x720 layout for widescreen boxes. */
export const ReferenceBoard:React.FC<{spec:ReferenceBoardSpec;frame:number;width:number;height:number}>=({spec,frame,width,height})=>{
 const t={...colors,...spec.theme};const f=Number.isFinite(frame)?frame:0;const p=(s:BoardSpan)=>progress(f,s);
 const isWide=width/Math.max(1,height)>=1.45;

 if(isWide){
  const W=1600, H=720;
  let wideContent:React.ReactNode;
  if(spec.kind==='stage-board'){
   const r={x:56,y:108,w:1488,h:412},c=coords(spec,r);
   wideContent=<>
    <g opacity={p(spec.setup)}>
     <Txt x={44} y={62} size={38} weight={700}>{spec.title}</Txt>
     <Txt x={1556} y={62} size={24} anchor="end" fill={t.yellow}>SCHEMATIC · 阶段模型示意</Txt>
     <path d="M56 520 H1544" stroke={t.border} strokeWidth={2} opacity={.7}/>
     {spec.segments.map((s,i)=>{const start=c.x(s.points[0].time),end=c.x(s.points[s.points.length-1].time);return <g key={i}>
      <rect x={start} y={108} width={end-start} height={412} fill={s.color} opacity={.08*p(s.reveal)}/>
      {s.emphasis&&<rect x={start+6} y={114} width={end-start-12} height={400} fill="none" stroke={s.color} strokeWidth={2.5} opacity={.55*p(s.reveal)}/>}
      {i>0&&<path d={`M${start} 108 V520`} stroke={t.muted} strokeDasharray="4 8" opacity={.3}/>}
     </g>;})}
     <Txt x={44} y={692} size={22} fill={t.muted}>{spec.source} · {spec.unit} / {spec.timeUnit}</Txt>
    </g>
    {spec.segments.map((s,i)=>{const mid=(c.x(s.points[0].time)+c.x(s.points[s.points.length-1].time))/2;return <g key={i}>
     <Trace points={s.points} axis={spec} rect={r} p={p(s.reveal)} color={s.color} width={6} dot={f<s.caption.settle}/>
     <Mark m={s.marker} axis={spec} rect={r} frame={f} color={s.color}/>
     <g opacity={p(s.caption)}>
      <circle cx={mid} cy={562} r={24} stroke={s.color} strokeWidth={2.5} fill="none"/>
      <Txt x={mid} y={571} anchor="middle" fill={s.color} size={26} weight={700}>{i+1}</Txt>
      <Txt x={mid} y={616} anchor="middle" size={30} weight={700}>{s.label}</Txt>
      <Txt x={mid} y={652} anchor="middle" size={23} fill={s.color}>{s.note}</Txt>
     </g>
    </g>;})}
   </>;
  }else if(spec.kind==='check-board'){
   const count=spec.statuses.filter(s=>s.pass===true&&f>=s.reveal.settle).length;
   wideContent=<>
    <g opacity={p(spec.setup)}>
     <Txt x={38} y={60} size={36} weight={700}>{spec.title}</Txt>
     <Txt x={536} y={62} size={42} weight={800} anchor="end" fill={t.green}>{count}/8</Txt>
     <Txt x={38} y={102} size={22} fill={t.muted}>{spec.instruction}</Txt>
     {spec.statuses.map((s,i)=>{
      const col=i%2,row=Math.floor(i/2),sx=38+col*254,sy=128+row*126;
      const mark=s.pass===true?'✓':s.pass===false?'×':'?';
      const mc=s.pass===true?t.green:s.pass===false?t.red:t.yellow;
      return <g key={i}>
       <rect x={sx} y={sy} width={242} height={110} rx={6} fill={s.pass===true&&f>=s.reveal.at?t.green:'none'} fillOpacity={.14} stroke={t.muted} strokeWidth={2}/>
       <Txt x={sx+16} y={sy+42} size={22} fill={t.muted}>{`#${i+1}`}</Txt>
       <Txt x={sx+16} y={sy+82} size={22} weight={700}>{s.label.slice(0,11)}</Txt>
       <g opacity={p(s.reveal)}><Txt x={sx+220} y={sy+56} size={40} weight={800} anchor="end" fill={mc}>{mark}</Txt></g>
      </g>;
     })}
     <Txt x={38} y={692} size={21} fill={t.muted}>{spec.source} · {spec.unit} / {spec.timeUnit}</Txt>
    </g>
    {spec.miniPlots.map((m,i)=>{
     const x=574+(i%2)*500,y=36+Math.floor(i/2)*320,r={x:x+26,y:y+74,w:426,h:186};
     const c=coords(m,r),status=spec.statuses[m.statusIndex];
     return <g key={i} opacity={p(m.reveal)}>
      <rect x={x} y={y} width={482} height={302} rx={6} fill="none" stroke={status.pass===true&&f>=status.reveal.settle?t.green:t.muted} strokeWidth={2} opacity={.8}/>
      <Txt x={x+18} y={y+40} size={26} weight={700}>{m.title}</Txt>
      <g opacity={p(status.reveal)}><Txt x={x+462} y={y+44} anchor="end" size={38} weight={800} fill={status.pass===true?t.green:t.yellow}>{status.pass===true?'✓':status.pass===false?'×':'?'}</Txt></g>
      {m.benchmark&&<><path d={`M${r.x} ${c.y(m.benchmark.value)} H${r.x+r.w}`} stroke={m.benchmark.color} strokeDasharray="5 8" strokeWidth={2.5}/><Txt x={r.x+r.w} y={c.y(m.benchmark.value)-8} size={20} anchor="end" fill={m.benchmark.color}>{m.benchmark.label}</Txt></>}
      {m.series.map((s,j)=><g key={j}>{s.mode==='dots'?<g opacity={p(s.reveal)}>{s.points.map((v,k)=><circle key={k} cx={c.x(v.time)} cy={c.y(v.value)} r={9} fill={s.color}/>)}</g>:<Trace points={s.points} axis={m} rect={r} p={p(s.reveal)} color={s.color} width={4.5} dashed={s.dashed}/>}{s.label&&<Txt x={r.x+r.w} y={c.y(s.points[s.points.length-1].value)+20} size={20} anchor="end" fill={s.color}>{s.label}</Txt>}</g>)}
      <Mark m={m.marker} axis={m} rect={r} frame={f} color={t.yellow}/>
      <Txt x={x+18} y={y+286} size={19} fill={t.muted}>{m.unit} / {m.timeUnit} · {m.source}</Txt>
     </g>;
    })}
   </>;
  }else{
   const r={x:52,y:96,w:880,h:340},c=coords(spec,r),ps=visiblePoints(spec.points,p(spec.line)),last=spec.points[spec.points.length-1];
   const secondaryAxis={...spec,...spec.secondary};const secondaryRect={x:52,y:532,w:940,h:136};
   wideContent=<>
    <rect x={2} y={2} width={1596} height={716} fill={spec.theme?.background||'#e6e2cf'} stroke="#34352d" strokeWidth={3}/>
    <rect x={16} y={16} width={1016} height={456} fill="#efeadd" stroke="#5a5c4f" strokeWidth={2}/>
    <g fill="#33372f" opacity={p(spec.setup)}>
     <Txt x={38} y={58} size={34} weight={700}>{spec.title}</Txt>
     <Txt x={1012} y={56} anchor="end" size={20}>{spec.source}</Txt>
     <Txt x={38} y={454} size={20}>{spec.unit} / {spec.timeUnit} · {format(spec.timeDomain[0])}–{format(spec.timeDomain[1])}</Txt>
    </g>
    {Array.from({length:64},(_,i)=><line key={i} x1={38+i*15.2} x2={38+i*15.2} y1={76} y2={436} stroke="#626759" opacity={.08}/>)}
    <g opacity={p(spec.line)>0?1:0}>{ps.slice(1).map((v,i)=><line key={i} x1={c.x(ps[i].time)} y1={c.y(ps[i].value)} x2={c.x(v.time)} y2={c.y(v.value)} stroke={v.value>=ps[i].value?'#58774a':t.red} strokeWidth={4} strokeLinecap="round"/>)}</g>
    <g opacity={p(spec.endpoint)}>
     <circle cx={c.x(last.time)} cy={c.y(last.value)} r={10} stroke={t.red} strokeWidth={3} fill="none"/>
     <rect x={Math.min(900,c.x(last.time)+14)} y={c.y(last.value)-24} width={118} height={44} rx={3} fill={t.red}/>
     <Txt x={Math.min(900,c.x(last.time)+14)+59} y={c.y(last.value)+7} anchor="middle" size={28} weight={700} fill="#f6eddf">{format(last.value)}</Txt>
    </g>
    <g opacity={p(spec.benchmark.reveal)}>
     <path d={`M52 ${c.y(spec.benchmark.value)} H998`} stroke="#466279" strokeWidth={2.5} strokeDasharray="4 7"/>
     <rect x={44} y={c.y(spec.benchmark.value)-34} width={310} height={32} fill="#446176"/>
     <Txt x={54} y={c.y(spec.benchmark.value)-10} size={21} fill="#f3ebdc">{spec.benchmark.label} {format(spec.benchmark.value)}</Txt>
    </g>
    <g opacity={p(spec.secondary.reveal)}>
     <Txt x={44} y={512} size={24} weight={700} fill="#46493e">{spec.secondary.title}</Txt>
     <Trace points={spec.secondary.points} axis={secondaryAxis} rect={secondaryRect} p={p(spec.secondary.reveal)} color="#61655a" width={3}/>
     <Txt x={1012} y={696} size={20} anchor="end" fill="#585b50">{spec.secondary.source} · {spec.secondary.unit}</Txt>
    </g>
    <g opacity={p(spec.score.reveal)} transform="translate(1086 48) rotate(-3)">
     <rect width={440} height={116} fill={t.red}/>
     <Txt x={220} y={76} anchor="middle" fill="#f5ead5" size={62} weight={800}>{format(spec.score.value)} / {format(spec.score.total)}</Txt>
     <Txt x={220} y={148} anchor="middle" fill="#34372e" size={24} weight={700}>{spec.score.label}</Txt>
    </g>
    {spec.deltas.map((d,i)=><g key={i} opacity={p(d.reveal)} transform={`translate(1086 ${272+i*150})`}>
     <Txt x={0} y={0} size={68} weight={800} fill={t.red}>{d.value>0?'+':''}{format(d.value)}<tspan fontSize={30}>{d.unit}</tspan></Txt>
     <Txt x={0} y={40} size={26} weight={700} fill="#34372e">{d.label}</Txt>
    </g>)}
   </>;
  }
  return <svg width={width} height={height} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet" data-layout="wide" role="img" aria-label={spec.title} style={{display:'block',fontFamily:spec.theme?.fontFamily||'Arial, sans-serif',overflow:'visible'}} fill={t.text}>{spec.kind!=='market-board'&&<><rect x={2} y={2} width={W-4} height={H-4} fill={t.background} stroke="#1c1e1a" strokeWidth={4}/><rect x={12} y={12} width={W-24} height={H-24} fill="none" stroke={t.border} strokeWidth={2}/></>}{wideContent}</svg>;
 }

 const H=spec.kind==='market-board'?1040:spec.kind==='check-board'?900:840;
 const header=<><Txt x={35} y={58} size={34}>{spec.title}</Txt><Txt x={35} y={H-23} size={15} fill={t.muted}>{spec.source} · {spec.unit} / {spec.timeUnit}</Txt></>;
 let content:React.ReactNode;
 if(spec.kind==='stage-board'){
  const r={x:38,y:122,w:924,h:488},c=coords(spec,r);
  content=<><g opacity={p(spec.setup)}>{header}<Txt x={960} y={91} size={16} anchor="end" fill={t.muted}>SCHEMATIC · 示意</Txt><path d="M38 610 H962" stroke={t.border} opacity={.65}/>{spec.segments.map((s,i)=>{const start=c.x(s.points[0].time),end=c.x(s.points[s.points.length-1].time);return <g key={i}><rect x={start} y={122} width={end-start} height={488} fill={s.color} opacity={.07*p(s.reveal)}/>{s.emphasis&&<rect x={start+6} y={126} width={end-start-12} height={480} fill="none" stroke={s.color} strokeWidth={2} opacity={.5*p(s.reveal)}/>}{i>0&&<path d={`M${start} 122 V610`} stroke={t.muted} strokeDasharray="3 9" opacity={.25}/>}</g>;})}</g>{spec.segments.map((s,i)=>{const mid=(c.x(s.points[0].time)+c.x(s.points[s.points.length-1].time))/2;return <g key={i}><Trace points={s.points} axis={spec} rect={r} p={p(s.reveal)} color={s.color} dot={f<s.caption.settle}/><Mark m={s.marker} axis={spec} rect={r} frame={f} color={s.color}/><g opacity={p(s.caption)}><circle cx={mid} cy={652} r={22} stroke={s.color} strokeWidth={2} fill="none"/><Txt x={mid} y={661} anchor="middle" fill={s.color} size={25}>{i+1}</Txt><Txt x={mid} y={700} anchor="middle" size={26}>{s.label}</Txt><Txt x={mid} y={730} anchor="middle" size={18} fill={s.color}>{s.note}</Txt></g></g>;})}</>;
 }else if(spec.kind==='check-board'){
  const count=spec.statuses.filter(s=>s.pass===true&&f>=s.reveal.settle).length;
  content=<><g opacity={p(spec.setup)}>{header}<Txt x={958} y={59} size={39} anchor="end">{count}/8</Txt>{spec.statuses.map((s,i)=><g key={i}><rect x={35+i*119} y={92} width={62} height={61} fill={s.pass===true&&f>=s.reveal.at?t.green:'none'} fillOpacity={.16} stroke={t.muted} strokeWidth={2}/><g opacity={p(s.reveal)}><Txt x={66+i*119} y={139} size={48} anchor="middle" fill={s.pass===true?t.green:s.pass===false?t.red:t.yellow}>{s.pass===true?'✓':s.pass===false?'×':'?'}</Txt></g></g>)}<Txt x={35} y={182} size={18} fill={t.muted}>{spec.instruction}</Txt></g>{spec.miniPlots.map((m,i)=>{const x=35+i%2*474,y=209+Math.floor(i/2)*295,r={x:x+26,y:y+72,w:390,h:168};const c=coords(m,r),status=spec.statuses[m.statusIndex];return <g key={i} opacity={p(m.reveal)}><rect x={x} y={y} width={452} height={276} rx={6} fill="none" stroke={status.pass===true&&f>=status.reveal.settle?t.green:t.muted} opacity={.75}/><Txt x={x+15} y={y+35} size={24}>{m.title}</Txt><g opacity={p(status.reveal)}><Txt x={x+424} y={y+38} anchor="end" size={38} fill={status.pass===true?t.green:t.yellow}>{status.pass===true?'✓':status.pass===false?'×':'?'}</Txt></g>{m.benchmark&&<><path d={`M${r.x} ${c.y(m.benchmark.value)} H${r.x+r.w}`} stroke={m.benchmark.color} strokeDasharray="5 8" strokeWidth={2}/><Txt x={r.x+r.w} y={c.y(m.benchmark.value)-7} size={14} anchor="end" fill={m.benchmark.color}>{m.benchmark.label}</Txt></>}{m.series.map((s,j)=><g key={j}>{s.mode==='dots'?<g opacity={p(s.reveal)}>{s.points.map((v,k)=><circle key={k} cx={c.x(v.time)} cy={c.y(v.value)} r={9} fill={s.color}/>)}</g>:<Trace points={s.points} axis={m} rect={r} p={p(s.reveal)} color={s.color} width={4} dashed={s.dashed}/>}{s.label&&<Txt x={r.x+r.w} y={c.y(s.points[s.points.length-1].value)+17} size={14} anchor="end" fill={s.color}>{s.label}</Txt>}</g>)}<Mark m={m.marker} axis={m} rect={r} frame={f} color={t.yellow}/><Txt x={x+14} y={y+262} size={12} fill={t.muted}>{m.unit} / {m.timeUnit} · {m.source}</Txt></g>;})}</>;
 }else{
  const r={x:50,y:105,w:805,h:398},c=coords(spec,r),ps=visiblePoints(spec.points,p(spec.line)),last=spec.points[spec.points.length-1];const secondaryAxis={...spec,...spec.secondary};const secondaryRect={x:55,y:734,w:875,h:205};
  content=<><rect x={2} y={2} width={996} height={563} fill={spec.theme?.background||'#e6e2cf'} stroke="#34352d" strokeWidth={3}/><g fill="#33372f" opacity={p(spec.setup)}><Txt x={30} y={47} size={28}>{spec.title}</Txt><Txt x={966} y={45} anchor="end" size={14}>{spec.source}</Txt><Txt x={30} y={547} size={15}>{spec.unit} / {spec.timeUnit} · {format(spec.timeDomain[0])}–{format(spec.timeDomain[1])}</Txt></g>{Array.from({length:72},(_,i)=><line key={i} x1={30+i*13.2} x2={30+i*13.2} y1={73} y2={520} stroke="#626759" opacity={.07}/>)}<g opacity={p(spec.line)>0?1:0}>{ps.slice(1).map((v,i)=><line key={i} x1={c.x(ps[i].time)} y1={c.y(ps[i].value)} x2={c.x(v.time)} y2={c.y(v.value)} stroke={v.value>=ps[i].value?'#58774a':t.red} strokeWidth={3} strokeLinecap="round"/>)}</g><g opacity={p(spec.endpoint)}><circle cx={c.x(last.time)} cy={c.y(last.value)} r={10} stroke={t.red} strokeWidth={3} fill="none"/><rect x={c.x(last.time)+17} y={c.y(last.value)-23} width={112} height={43} rx={2} fill={t.red}/><Txt x={c.x(last.time)+73} y={c.y(last.value)+8} anchor="middle" size={27} fill="#f6eddf">{format(last.value)}</Txt></g><g opacity={p(spec.benchmark.reveal)}><path d={`M50 ${c.y(spec.benchmark.value)} H949`} stroke="#466279" strokeWidth={2} strokeDasharray="3 7"/><rect x={36} y={c.y(spec.benchmark.value)-31} width={270} height={30} fill="#446176"/><Txt x={44} y={c.y(spec.benchmark.value)-9} size={19} fill="#f3ebdc">{spec.benchmark.label} {format(spec.benchmark.value)}</Txt></g><g opacity={p(spec.secondary.reveal)}><Txt x={55} y={709} size={18} fill="#66695c">{spec.secondary.title}</Txt><Trace points={spec.secondary.points} axis={secondaryAxis} rect={secondaryRect} p={p(spec.secondary.reveal)} color="#73766b" width={2}/><Txt x={940} y={967} size={14} anchor="end" fill="#686a60">{spec.secondary.source} · {spec.secondary.unit}</Txt></g><g opacity={p(spec.score.reveal)} transform="translate(696 599) rotate(-4)"><rect width={267} height={98} fill={t.red}/><Txt x={133} y={65} anchor="middle" fill="#f5ead5" size={56}>{format(spec.score.value)} / {format(spec.score.total)}</Txt><Txt x={133} y={122} anchor="middle" fill="#34372e" size={17}>{spec.score.label}</Txt></g>{spec.deltas.map((d,i)=><g key={i} opacity={p(d.reveal)} transform={`translate(35 ${645+i*145})`}><Txt x={0} y={0} size={73} fill={t.red}>{d.value>0?'+':''}{format(d.value)}<tspan fontSize={28}>{d.unit}</tspan></Txt><Txt x={0} y={38} size={21} fill="#34372e">{d.label}</Txt></g>)}</>;
 }
 return <svg width={width} height={height} viewBox={`0 0 1000 ${H}`} preserveAspectRatio="none" role="img" aria-label={spec.title} style={{display:'block',fontFamily:spec.theme?.fontFamily||'Arial, sans-serif',overflow:'visible'}} fill={t.text}>{spec.kind!=='market-board'&&<><rect x={2} y={2} width={996} height={H-4} fill={t.background} stroke="#1c1e1a" strokeWidth={4}/><rect x={12} y={12} width={976} height={H-24} fill="none" stroke={t.border} strokeWidth={2}/></>}{content}</svg>;
};
