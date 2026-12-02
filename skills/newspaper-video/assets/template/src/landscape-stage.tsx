import {BrandLockup, type DataComparisonSpec, type EvidenceFocusSpec, type RelationStep} from './analysis-graphics';
import {CollageStage} from './collage';
import type {Editorial} from './editorial';
import {evidenceCamera} from './evidence-camera';
import {MotionLayer} from './motion';
import type {Scene} from './template';
import theme from './theme.json';
import React from 'react';
import {AbsoluteFill, Img, OffthreadVideo, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';

const {ink, red, yellow} = theme.colors;
const cream = '#f4eddb';
const enter = (frame: number, delay = 0, span = theme.motion.enterFrames) =>
  interpolate(frame, [delay, delay + span], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});

/** Broadsheet 16:9 background stage: preserves portrait's vintage newspaper soul with wide 4-column geometry. */
export const LandscapePaper: React.FC<{masthead: string; eyebrow: string; sectionLine: string; paperDeck: string}> = ({
  masthead,
  eyebrow,
  sectionLine,
  paperDeck,
}) => (
  <AbsoluteFill data-stage="landscape-paper" style={{backgroundColor: theme.colors.paper, overflow: 'hidden'}}>
    <div
      style={{
        position: 'absolute',
        inset: '-56px',
        transform: 'rotate(-0.65deg)',
        backgroundColor: theme.colors.paper,
        backgroundImage: `url(${staticFile('paper-texture.svg')}), radial-gradient(ellipse at 50% 48%, transparent 34%, rgba(80,64,42,.19) 100%), repeating-linear-gradient(0deg, rgba(65,54,40,.02) 0px, rgba(65,54,40,.02) 1px, transparent 1px, transparent 4px)`,
      }}
    >
      <div
        style={{
          position: 'absolute',
          left: 68,
          right: 68,
          top: 64,
          borderBottom: '2px solid #807767',
          paddingBottom: 5,
          display: 'flex',
          alignItems: 'baseline',
          justifyContent: 'space-between',
          gap: 32,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            fontFamily: theme.fonts.heading,
            fontSize: 64,
            whiteSpace: 'nowrap',
            letterSpacing: -2,
            color: '#8a8173',
            lineHeight: 1,
          }}
        >
          {masthead.toUpperCase()}
        </div>
        <div
          style={{
            font: 'italic 20px/1.2 Georgia',
            color: '#8c8374',
            opacity: 0.78,
            maxWidth: 680,
            textAlign: 'right',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          {paperDeck}
        </div>
      </div>
      <div
        style={{
          position: 'absolute',
          left: 70,
          right: 70,
          top: 140,
          font: '16px Georgia',
          borderBottom: '1.5px solid #9b9282',
          paddingBottom: 5,
          color: '#81796b',
          display: 'flex',
          justifyContent: 'space-between',
        }}
      >
        <span>{eyebrow}</span>
        <span>BROADSHEET EDITION · 16:9</span>
        <span>{sectionLine}</span>
      </div>
      <div
        style={{
          position: 'absolute',
          left: 70,
          right: 70,
          top: 184,
          bottom: 36,
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          gap: 24,
          opacity: 0.24,
          overflow: 'hidden',
          fontFamily: theme.fonts.heading,
          fontSize: 20,
          lineHeight: '25px',
          textAlign: 'justify',
          color: '#514c41',
        }}
      >
        {[0, 1, 2, 3].map((n) => (
          <div key={n}>
            {Array.from({length: 12}, (_, j) => (
              <p key={j} style={{margin: '0 0 12px'}}>
                A record of change and decisions across the world. People, institutions and ideas meet in events that
                deserve careful attention. Reports and evidence show how the story developed over time.
              </p>
            ))}
          </div>
        ))}
      </div>
      <div
        style={{
          position: 'absolute',
          right: 88,
          width: 760,
          top: 520,
          height: 340,
          border: '1px solid rgba(70,63,53,.22)',
          background: 'rgba(245,240,228,.3)',
          opacity: 0.7,
        }}
      >
        <div style={{font: 'italic 20px Georgia', padding: '10px 14px', color: '#948a7b'}}>Illustrative graphic</div>
        <svg width="100%" height="80%" viewBox="0 0 760 260" aria-hidden="true">
          <path d="M20 220 H740 M20 170 H740 M20 120 H740 M20 70 H740" fill="none" stroke="#a9a092" strokeWidth="1" opacity=".35" />
          {[195, 188, 200, 212, 180, 160, 172, 146, 140, 122, 130, 110, 98, 106, 86, 78, 74, 79, 64, 54].map((y, i) => (
            <g key={i} stroke="#999083" fill={i % 3 ? '#ded6c8' : '#8f887d'} opacity=".6">
              <line x1={48 + i * 34} x2={48 + i * 34} y1={y - 16} y2={y + 22} />
              <rect x={40 + i * 34} y={y - 6} width="16" height="17" />
            </g>
          ))}
        </svg>
      </div>
    </div>
  </AbsoluteFill>
);

type LandscapePhotoProps = {
  src: string;
  label?: string;
  index: number;
  frame: number;
  count: number;
  hasRightColumn: boolean;
  topOffset: number;
  variant?: Scene['layout'];
  attachment: 'pin' | 'tape';
  startVisible?: boolean;
};

const LandscapePhoto: React.FC<LandscapePhotoProps> = ({
  src,
  label,
  index,
  frame,
  count,
  hasRightColumn,
  topOffset,
  variant,
  attachment,
  startVisible = false,
}) => {
  const {fps} = useVideoConfig();
  const a = spring({
    frame: Math.max(0, frame - index * 8),
    fps,
    config: {damping: theme.motion.damping, stiffness: theme.motion.stiffness, mass: theme.motion.mass},
  });
  const availH = 876 - topOffset;
  const pos = hasRightColumn
    ? count > 1
      ? {left: 72 + index * 442, top: topOffset + (index ? 26 : 4), width: 422, height: Math.min(560, availH - 28)}
      : {left: 72, top: topOffset + 4, width: 860, height: Math.min(620, availH - 8)}
    : variant === 'wide'
      ? {left: 200, top: topOffset, width: 1520, height: Math.min(640, availH)}
      : variant === 'stack' && count > 1
        ? {left: index === 0 ? 220 : 870, top: topOffset + (index === 0 ? 0 : 44), width: 790, height: Math.min(580, availH - 44)}
        : count > 1
          ? {left: 96 + index * 888, top: topOffset + 6, width: 840, height: Math.min(612, availH - 10)}
          : {left: 350, top: topOffset + 2, width: 1220, height: Math.min(634, availH - 4)};

  return (
    <div
      style={{
        position: 'absolute',
        ...pos,
        background: theme.colors.photo,
        padding: 13,
        boxSizing: 'border-box',
        boxShadow: '4px 8px 16px #0005',
        transform: `translateY(${(1 - a) * (startVisible ? Math.min(56, theme.motion.photoTravel) : theme.motion.photoTravel)}px) rotate(${index % 2 ? 2.2 : -1.8}deg) scale(${theme.motion.photoScaleFrom + (1 - theme.motion.photoScaleFrom) * a})`,
        opacity: startVisible ? 1 : a,
      }}
    >
      {/\.(mp4|mov|webm)$/i.test(src) ? (
        <OffthreadVideo src={staticFile(src)} muted style={{width: '100%', height: '100%', objectFit: 'cover', background: '#e7e0ce'}} />
      ) : (
        <Img src={staticFile(src)} style={{width: '100%', height: '100%', objectFit: 'contain', background: '#e7e0ce'}} />
      )}
      {attachment === 'pin' ? (
        <Img src={staticFile('pin.svg')} style={{position: 'absolute', width: 40, height: 44, top: -22, left: '48%'}} />
      ) : (
        <>
          <Img src={staticFile('tape.svg')} style={{position: 'absolute', width: 140, height: 42, top: -12, left: -36, transform: 'rotate(-26deg)'}} />
          <Img src={staticFile('tape.svg')} style={{position: 'absolute', width: 140, height: 42, bottom: -12, right: -36, transform: 'rotate(-26deg)'}} />
        </>
      )}
      {label && (
        <div
          style={{
            position: 'absolute',
            bottom: -16,
            left: 14,
            background: red,
            color: 'white',
            padding: '7px 16px',
            font: `bold ${hasRightColumn && count > 1 ? 23 : 28}px Arial`,
            maxWidth: '92%',
            boxSizing: 'border-box',
          }}
        >
          {label}
        </div>
      )}
    </div>
  );
};

const LandscapeDataComparison: React.FC<{data: DataComparisonSpec; frame: number; top: number}> = ({data, frame, top}) => {
  const [lo, hi] = data.domain;
  if (!(lo <= 0 && hi > lo && hi >= 0) || data.rows.some((r) => !Number.isFinite(r.value) || r.value < lo || r.value > hi) || data.rows.length > 4) {
    throw Error('Invalid comparison domain or rows');
  }
  const hasSummary = Boolean(data.summary);
  const cardW = hasSummary ? 1150 : 1760;
  const barW = cardW - 96;
  const zero = ((0 - lo) / (hi - lo)) * barW;
  const rowGap = data.rows.length >= 4 ? 14 : 22;
  const barH = data.rows.length >= 4 ? 42 : 52;

  return (
    <div style={{position: 'absolute', left: 80, top, width: 1760, color: '#18313a', fontFamily: 'Arial', display: 'flex', gap: 32, alignItems: 'flex-start'}}>
      <div style={{width: cardW, boxSizing: 'border-box', background: cream, padding: '22px 28px', boxShadow: '4px 9px 15px #0003'}}>
        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 20}}>
          <div style={{fontSize: 36, fontWeight: 800}}>{data.title}</div>
          <div style={{fontSize: 24, opacity: 0.85}}>{data.period} · {data.unit} · {data.status}</div>
        </div>
        {data.rows.map((row, i) => {
          const p = enter(frame, row.at, 24);
          const target = ((row.value - lo) / (hi - lo)) * barW;
          return (
            <div key={i} style={{marginTop: rowGap, opacity: frame < row.at ? 0 : 1}}>
              <div style={{fontSize: 30, fontWeight: 700, display: 'flex', justifyContent: 'space-between', width: barW}}>
                <span>{row.label}</span>
                <span>{(row.value * p).toFixed(data.precision ?? 1)}{data.unit === '%' ? '%' : ''}</span>
              </div>
              <div style={{position: 'relative', width: barW, height: barH, marginTop: 8, background: '#d8d0bd'}}>
                <div style={{position: 'absolute', left: zero, top: -4, height: barH + 8, borderLeft: '3px solid #18313a'}} />
                <div
                  style={{
                    position: 'absolute',
                    left: Math.min(zero, zero + (target - zero) * p),
                    width: Math.abs(target - zero) * p,
                    height: barH,
                    background: row.color ?? ['#ae342c', '#294f68', '#bd9138'][i % 3],
                  }}
                />
              </div>
            </div>
          );
        })}
        <div style={{fontSize: 23, lineHeight: 1.3, borderTop: '2px solid #b9ad91', marginTop: 16, paddingTop: 12}}>Source: {data.source}</div>
      </div>
      {data.summary && (
        <div
          style={{
            flex: 1,
            padding: '26px 28px',
            background: '#efd164',
            boxShadow: '4px 8px 14px #0003',
            fontSize: 34,
            fontWeight: 700,
            lineHeight: 1.32,
            opacity: frame >= (data.summaryAt ?? Infinity) ? enter(frame, data.summaryAt ?? 0, 16) : 0,
          }}
        >
          <div style={{fontSize: 22, letterSpacing: 1.5, marginBottom: 12}}>KEY TAKEAWAY</div>
          {data.summary}
        </div>
      )}
    </div>
  );
};

const LandscapeEvidenceFocus: React.FC<{data: EvidenceFocusSpec; frame: number; top: number}> = ({data, frame, top}) => {
  const duration = data.zoomFrames ?? 24;
  if (duration < 12) throw Error('Evidence zoom must be a visible continuous move');
  const viewW = 1100;
  const viewH = Math.min(548, 868 - top - 72);
  const camera = evidenceCamera(data.imageWidth, data.imageHeight, data.crop, (frame - data.focusAt) / duration, {
    width: viewW,
    startHeight: viewH,
    endHeight: viewH,
  });
  const arrived = data.focusAt + duration;
  const outline = frame >= data.focusAt - 12 && frame < arrived;
  const summaryReady = frame >= Math.max(data.summaryAt, arrived);

  return (
    <div style={{position: 'absolute', left: 72, top, width: 1776, display: 'flex', gap: 36, alignItems: 'flex-start', color: '#18313a', fontFamily: 'Arial'}}>
      <div style={{width: viewW + 24, flexShrink: 0}}>
        <div style={{fontSize: 27, fontWeight: 800, background: '#18313a', color: cream, padding: '14px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 16}}>
          <span>{data.publisher} · {data.documentLabel}</span>
          <span style={{fontSize: 22, fontWeight: 400, opacity: 0.9}}>{data.published}</span>
        </div>
        <div style={{position: 'relative', marginTop: 12, width: viewW, height: viewH, border: '12px solid ' + cream, background: 'white', overflow: 'hidden', boxShadow: '5px 8px 16px #0004'}}>
          <div style={{position: 'absolute', left: 0, top: 0, width: data.imageWidth, height: data.imageHeight, transformOrigin: '0 0', transform: `translate(${camera.x}px,${camera.y}px) scale(${camera.scale})`}}>
            <Img src={staticFile(data.file)} style={{position: 'absolute', left: 0, top: 0, width: data.imageWidth, height: data.imageHeight}} />
            {outline && (
              <div
                style={{
                  position: 'absolute',
                  left: data.crop.x,
                  top: data.crop.y,
                  width: data.crop.width,
                  height: data.crop.height,
                  boxSizing: 'border-box',
                  border: `${3 / camera.scale}px solid #ae342c`,
                  opacity: 1 - camera.progress,
                }}
              />
            )}
            {data.marks.map((m, i) => (
              <div
                key={i}
                style={{
                  position: 'absolute',
                  left: m.x,
                  top: m.y,
                  width: m.width * enter(frame, Math.max(m.at, arrived), 16),
                  height: m.height,
                  background: '#ffd934',
                  opacity: 0.5,
                  mixBlendMode: 'multiply',
                }}
              />
            ))}
          </div>
        </div>
      </div>
      <div style={{flex: 1, paddingTop: 24}}>
        {summaryReady && (
          <div
            style={{
              padding: '26px 28px',
              background: '#efd164',
              boxShadow: '4px 8px 14px #0003',
              fontSize: 36,
              fontWeight: 700,
              lineHeight: 1.32,
              opacity: enter(frame, Math.max(data.summaryAt, arrived), 14),
            }}
          >
            <div style={{fontSize: 22, letterSpacing: 1.5, marginBottom: 12}}>KEY POINT · EDITORIAL SUMMARY</div>
            {data.summary}
          </div>
        )}
      </div>
    </div>
  );
};

const LandscapeRelationSteps: React.FC<{steps: RelationStep[]; frame: number; top: number}> = ({steps, frame, top}) => {
  if (steps.length > 4 || steps.some((s, i) => i > 0 && !s.edgeFromPrevious?.trim())) {
    throw Error('Every relation needs an explicit connecting label');
  }
  if (steps.length <= 3) {
    return (
      <div style={{position: 'absolute', left: 68, top: top + 36, width: 1784, display: 'flex', alignItems: 'stretch', gap: 14, fontFamily: 'Arial', color: '#18313a'}}>
        {steps.map((s, i) => {
          const p = enter(frame, s.at, 18);
          return (
            <React.Fragment key={i}>
              {i > 0 && (
                <div style={{width: 150, flexShrink: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 10, opacity: p}}>
                  <span style={{background: cream, padding: '6px 12px', fontSize: 24, fontWeight: 700, textAlign: 'center', boxShadow: '2px 4px 8px #0002'}}>{s.edgeFromPrevious}</span>
                  <span style={{fontSize: 44, fontWeight: 900, color: red}}>→</span>
                </div>
              )}
              <div
                style={{
                  flex: 1,
                  padding: '24px',
                  background: cream,
                  boxShadow: '4px 8px 14px #0003',
                  opacity: p,
                  transform: `translateY(${(1 - p) * 24}px)`,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 16,
                }}
              >
                {s.image && <Img src={staticFile(s.image)} style={{width: '100%', height: 190, objectFit: s.imageFit ?? 'contain', background: '#ece4d0'}} />}
                <div>
                  <div style={{fontSize: 34, fontWeight: 800, color: s.color ?? '#18313a'}}>{s.heading}</div>
                  <div style={{fontSize: 27, lineHeight: 1.3, marginTop: 10}}>{s.detail}</div>
                </div>
              </div>
            </React.Fragment>
          );
        })}
      </div>
    );
  }
  // 4 steps: 2x2 widescreen flow (0 -> 1 on top row, 2 -> 3 on bottom row)
  const renderCard = (s: RelationStep) => {
    const p = enter(frame, s.at, 18);
    return (
      <div
        style={{
          flex: 1,
          padding: '18px 22px',
          minHeight: 220,
          boxSizing: 'border-box',
          background: cream,
          boxShadow: '4px 7px 13px #0003',
          opacity: p,
          transform: `translateX(${(1 - p) * 24}px)`,
          display: 'flex',
          gap: 20,
          alignItems: 'center',
        }}
      >
        {s.image && <Img src={staticFile(s.image)} style={{width: 150, height: 140, objectFit: s.imageFit ?? 'contain', flexShrink: 0}} />}
        <div>
          <div style={{fontSize: 32, fontWeight: 800, color: s.color ?? '#18313a'}}>{s.heading}</div>
          <div style={{fontSize: 25, lineHeight: 1.28, marginTop: 8}}>{s.detail}</div>
        </div>
      </div>
    );
  };
  return (
    <div style={{position: 'absolute', left: 72, top: top + 8, width: 1776, fontFamily: 'Arial', color: '#18313a'}}>
      <div style={{display: 'flex', alignItems: 'center', gap: 18}}>
        {renderCard(steps[0])}
        <div style={{width: 170, textAlign: 'center', opacity: enter(frame, steps[1].at, 18)}}>
          <div style={{background: cream, padding: '5px 12px', fontSize: 23, fontWeight: 700}}>{steps[1].edgeFromPrevious}</div>
          <div style={{fontSize: 40, color: red}}>→</div>
        </div>
        {renderCard(steps[1])}
      </div>
      <div style={{height: 62, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 14, opacity: enter(frame, steps[2].at, 18)}}>
        <span style={{fontSize: 34, color: red}}>↙</span>
        <span style={{background: cream, padding: '4px 14px', fontSize: 23, fontWeight: 700}}>{steps[2].edgeFromPrevious}</span>
      </div>
      <div style={{display: 'flex', alignItems: 'center', gap: 18}}>
        {renderCard(steps[2])}
        <div style={{width: 170, textAlign: 'center', opacity: enter(frame, steps[3].at, 18)}}>
          <div style={{background: cream, padding: '5px 12px', fontSize: 23, fontWeight: 700}}>{steps[3].edgeFromPrevious}</div>
          <div style={{fontSize: 40, color: red}}>→</div>
        </div>
        {renderCard(steps[3])}
      </div>
    </div>
  );
};

const LandscapeEditorial: React.FC<{data: Editorial; frame: number; top: number}> = ({data, frame, top}) => {
  const font = '"PingFang SC", Arial, sans-serif';
  if (data.type === 'document') {
    const zoom = interpolate(frame, [45, 75], [1, 1.22], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
    return (
      <div style={{position: 'absolute', left: 72, top, width: 1776, display: 'flex', gap: 36, alignItems: 'flex-start', fontFamily: font, color: ink}}>
        <div style={{width: 1120}}>
          <div style={{background: ink, color: 'white', padding: '14px 20px', font: 'bold 28px Arial'}}>{data.publisher} · {data.published}</div>
          <div style={{height: Math.min(545, 868 - top - 70), overflow: 'hidden', background: '#f7f3e9', border: '12px solid #f7f3e9', boxShadow: '8px 12px 18px #0004', marginTop: 12, opacity: enter(frame, 5, 14)}}>
            <Img src={staticFile(data.file)} style={{width: '100%', height: '100%', objectFit: 'contain', transform: `scale(${zoom})`, transformOrigin: 'center center'}} />
          </div>
        </div>
        <div style={{flex: 1, background: yellow, padding: '26px 28px', marginTop: 64, boxShadow: '4px 8px 14px #0003', font: 'bold 34px/1.35 Arial', opacity: enter(frame, 14, 16)}}>
          <div style={{fontSize: 21, letterSpacing: 2, marginBottom: 12, opacity: 0.75}}>DOCUMENT HEADLINE</div>
          {data.headline}
        </div>
      </div>
    );
  }
  if (data.type === 'schedule') {
    const items = data.items.slice(0, 4);
    return (
      <div style={{position: 'absolute', left: 84, right: 84, top: top + 90, height: 460, fontFamily: font, color: ink}}>
        <div style={{position: 'absolute', left: 40, right: 40, top: 112, height: 6, background: ink}} />
        <div style={{display: 'grid', gridTemplateColumns: `repeat(${items.length}, 1fr)`, gap: 28}}>
          {items.map((item, i) => (
            <div key={i} style={{position: 'relative', opacity: enter(frame, 8 + i * 18, 14)}}>
              <div style={{font: 'bold 58px Georgia', color: red, height: 76}}>{item.date}</div>
              <div style={{width: 34, height: 34, borderRadius: '50%', background: red, border: '6px solid #f5ecdc', margin: '14px 0 22px'}} />
              <div style={{font: 'bold 34px/1.25 ' + font}}>{item.label}</div>
              {item.status && <div style={{font: '25px ' + font, marginTop: 10, opacity: 0.85}}>{item.status}</div>}
            </div>
          ))}
        </div>
      </div>
    );
  }
  const nodes = data.nodes.slice(0, 3);
  const pos = [
    {x: 60, y: 20},
    {x: 1320, y: 20},
    {x: 690, y: 420},
  ];
  return (
    <div style={{position: 'absolute', left: 80, top, width: 1760, height: 620, fontFamily: font, color: ink}}>
      <svg width="1760" height="580" style={{position: 'absolute'}}>
        <path d="M250 85 L1510 85 L880 480 Z" fill="none" stroke={ink} strokeWidth="5" strokeDasharray="15 10" opacity={enter(frame, 24, 14)} />
      </svg>
      {nodes.map((label, i) => (
        <div key={i} style={{position: 'absolute', left: pos[i].x, top: pos[i].y, width: 380, padding: '22px 14px', textAlign: 'center', background: i === 1 ? ink : red, color: 'white', font: 'bold 38px ' + font, opacity: enter(frame, 8 + i * 18, 14)}}>
          {label}
        </div>
      ))}
      <div style={{position: 'absolute', left: 560, width: 640, top: 205, padding: '20px 26px', textAlign: 'center', background: yellow, font: 'bold 33px/1.35 ' + font, boxShadow: '3px 6px 12px #0003', opacity: enter(frame, 65, 14)}}>
        {data.center}
      </div>
      {data.disclaimer && <div style={{position: 'absolute', top: 568, left: 0, right: 0, textAlign: 'center', font: '24px ' + font}}>{data.disclaimer}</div>}
    </div>
  );
};

export const LandscapeSceneLayer: React.FC<{scene: Scene; logo?: string; slogan?: string; brandProfile?: 'swaintalk-v1'}> = ({
  scene,
  logo,
  slogan,
  brandProfile,
}) => {
  const frame = useCurrentFrame();
  if (
    scene.kind === 'brand' &&
    ['collage', 'motion', 'analysis', 'editorial', 'images', 'metric', 'comparison', 'timeline', 'detail', 'nestedNotes', 'visualBeats', 'metricBeats', 'counter'].some((k) => {
      const v = (scene as Record<string, unknown>)[k];
      return v && (!Array.isArray(v) || v.length);
    })
  ) {
    throw Error('Landscape brand cannot contain visual scene content');
  }
  if (scene.kind === 'brand') {
    if (brandProfile === 'swaintalk-v1') return <BrandLockup frame={frame} cta={scene.brandCta} />;
    return (
      <AbsoluteFill style={{justifyContent: 'center', alignItems: 'center', gap: 28, opacity: enter(frame), transform: `translateY(${(1 - enter(frame)) * 30}px)`}}>
        {logo && <Img src={staticFile(logo)} style={{width: 720, height: 260, objectFit: 'contain'}} />}
        {slogan && <div style={{font: 'bold 46px Georgia,serif', color: ink, textAlign: 'center', whiteSpace: 'pre-line'}}>{slogan}</div>}
        <div style={{height: 8, width: 220, background: red}} />
        {scene.episodeTitle && <div style={{font: 'bold 40px Arial', letterSpacing: 1, color: ink}}>{scene.episodeTitle}</div>}
      </AbsoluteFill>
    );
  }
  if (scene.collage) {
    return (
      <AbsoluteFill>
        <CollageStage data={scene.collage} frame={frame} duration={scene.end - scene.start} />
        {logo && <Img src={staticFile(logo)} style={{position: 'absolute', width: 130, bottom: 24, right: 55}} />}
      </AbsoluteFill>
    );
  }

  const hasHeader = Boolean(scene.title?.trim() || scene.kicker?.trim());
  const contentTop = hasHeader ? 236 : 166;
  const hasMedia = Boolean((scene.images && scene.images.length) || (scene.visualBeats && scene.visualBeats.length));
  const hasRightColumn = Boolean(
    scene.metric ||
      scene.counter ||
      (scene.metricBeats && scene.metricBeats.length) ||
      scene.detail ||
      (scene.nestedNotes && scene.nestedNotes.length) ||
      scene.comparison ||
      (scene.timeline && scene.timeline.length) ||
      scene.layout === 'compact'
  );
  const rightLeft = hasMedia ? 984 : 110;
  const rightRight = hasMedia ? 72 : 110;

  const renderMetric = (s: Scene, localFrame: number, immediate = false) => {
    const counter = s.counter;
    const delay = counter?.delayFrames ?? 12;
    const duration = counter?.durationFrames ?? 16;
    const amount = counter
      ? interpolate(localFrame, [delay, delay + duration], [0, counter.to], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
          easing: (x) => 1 - Math.pow(1 - x, 3),
        })
      : 0;
    const text = counter ? `${counter.prefix ?? ''}${amount.toFixed(counter.precision ?? 0)}${counter.suffix ?? ''}` : s.metric;
    return (
      <div
        style={{
          position: 'absolute',
          top: contentTop + 18,
          left: rightLeft,
          right: rightRight,
          font: `900 ${s.layout === 'impact' ? 142 : hasMedia ? 104 : 124}px/1 Arial`,
          textAlign: !hasMedia && s.layout === 'impact' ? 'center' : 'left',
          color: red,
          textShadow: '4px 4px #f3e7cf, 7px 7px #28231d',
          opacity: immediate ? 1 : enter(localFrame, 12),
          transform: `scale(${immediate ? 1 : 0.88 + 0.12 * enter(localFrame, 12)})`,
        }}
      >
        {text}
      </div>
    );
  };

  const hasMetricAny = Boolean(scene.metric || scene.counter || (scene.metricBeats && scene.metricBeats.length));
  const detailTop = hasMetricAny ? contentTop + 168 : scene.comparison ? contentTop + 360 : contentTop + 24;
  const notesTop = scene.detail ? detailTop + 150 : hasMetricAny ? contentTop + 175 : contentTop + 30;
  const timelineTop = hasMedia ? contentTop + 430 : contentTop + 360;

  return (
    <AbsoluteFill>
      <MotionLayer entries={scene.motion ?? []} frame={frame} background />
      {hasHeader && (
        <div
          style={{
            position: 'absolute',
            top: 132,
            left: 64,
            right: 64,
            background: yellow,
            padding: '14px 26px',
            boxShadow: '2px 4px 7px #0003',
            color: ink,
            opacity: enter(frame),
            transform: `translateX(${(1 - enter(frame)) * -45}px)`,
            display: 'flex',
            alignItems: 'baseline',
            gap: 20,
          }}
        >
          {scene.kicker && (
            <span style={{font: 'bold 21px Arial', letterSpacing: 2.5, opacity: 0.7, flexShrink: 0}}>{scene.kicker.toUpperCase()}</span>
          )}
          <span style={{font: `bold ${Math.min(44, Math.max(28, Math.floor(1650 / Math.max(1, scene.title.length))))}px/1.12 Georgia`}}>{scene.title}</span>
        </div>
      )}
      <MotionLayer entries={scene.motion ?? []} frame={frame} />
      {scene.analysis?.type === 'data' && <LandscapeDataComparison data={scene.analysis.data} frame={frame} top={contentTop} />}
      {scene.analysis?.type === 'evidence' && <LandscapeEvidenceFocus data={scene.analysis.data} frame={frame} top={contentTop} />}
      {scene.analysis?.type === 'relations' && <LandscapeRelationSteps steps={scene.analysis.steps} frame={frame} top={contentTop} />}
      {scene.editorial && <LandscapeEditorial data={scene.editorial} frame={frame} top={contentTop} />}
      {scene.visualBeats
        ? scene.visualBeats
            .filter((b) => frame >= b.from && frame < b.to)
            .flatMap((beat, j) =>
              beat.images.map((img, i) => (
                <LandscapePhoto
                  key={`${j}-${beat.from}-${img}-${i}`}
                  src={img}
                  label={beat.labels?.[i]}
                  index={i}
                  startVisible={scene.start === 0 && beat.from === 0 && i === 0}
                  frame={frame - beat.from + 8}
                  count={beat.images.length}
                  hasRightColumn={hasRightColumn}
                  topOffset={contentTop}
                  variant={scene.layout}
                  attachment={beat.attachment ?? 'pin'}
                />
              ))
            )
        : (scene.images || []).map((img, i) => (
            <LandscapePhoto
              key={img + i}
              src={img}
              label={scene.labels?.[i]}
              index={i}
              startVisible={scene.start === 0 && i === 0}
              frame={scene.start === 0 ? frame : frame - 6}
              count={(scene.images || []).length}
              hasRightColumn={hasRightColumn}
              topOffset={contentTop}
              variant={scene.layout}
              attachment={scene.attachment ?? 'pin'}
            />
          ))}
      {scene.metricBeats
        ? scene.metricBeats
            .filter((b) => frame >= b.from && frame < b.to)
            .map((beat) => <React.Fragment key={beat.from}>{renderMetric({...scene, metric: beat.metric, counter: beat.counter}, frame - beat.from + 12, true)}</React.Fragment>)
        : (scene.metric || scene.counter) && renderMetric(scene, frame)}
      {scene.detail && (
        <div
          style={{
            position: 'absolute',
            top: detailTop,
            left: rightLeft,
            right: rightRight,
            background: '#f0e4be',
            padding: '20px 26px',
            font: `bold ${hasMedia ? 32 : 36}px/1.28 Arial`,
            boxShadow: '2px 4px 8px #0003',
            opacity: enter(frame, scene.detailDelay ?? 22),
          }}
        >
          {scene.detail}
        </div>
      )}
      {scene.comparison && (
        <div style={{position: 'absolute', top: contentTop + 20, left: rightLeft, right: rightRight}}>
          {scene.comparison.items.map((item, i) => {
            const progress = interpolate(frame, [18 + i * 18, 38 + i * 18], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
              easing: (x) => 1 - Math.pow(1 - x, 3),
            });
            const width = Math.max(0, Math.min(1, item.value / scene.comparison!.maxValue)) * progress * 100;
            return (
              <div key={item.label} style={{marginBottom: 30}}>
                <div style={{font: 'bold 30px Arial', color: ink, marginBottom: 8}}>{item.label}</div>
                <div style={{display: 'flex', alignItems: 'center', gap: 16}}>
                  <div style={{width: '78%', height: 48, background: '#d4c9b7', boxShadow: 'inset 0 1px 3px #0002'}}>
                    <div style={{width: `${width}%`, height: '100%', background: item.color}} />
                  </div>
                  <span style={{font: 'bold 38px Arial', color: ink}}>
                    {(item.value * progress).toFixed(scene.comparison!.precision ?? 0)}
                    {item.unit ?? ''}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
      {scene.nestedNotes && scene.nestedNotes.length > 0 && (
        <div style={{position: 'absolute', top: notesTop, left: rightLeft, right: rightRight, background: '#eadcbd', border: '3px solid #b92729', padding: '16px 22px', opacity: enter(frame, 24)}}>
          {scene.nestedNotes.map((item, i) => (
            <div
              key={item.label}
              style={{
                margin: i ? '12px 0 0 26px' : 0,
                borderLeft: i ? `10px solid ${item.color}` : undefined,
                padding: i ? '8px 14px' : 0,
                background: i ? '#f5edda' : undefined,
                font: `bold ${i ? 24 : 27}px Arial`,
                color: ink,
                opacity: enter(frame, 24 + i * 11),
              }}
            >
              {item.label}
            </div>
          ))}
        </div>
      )}
      {scene.timeline && scene.timeline.length > 0 && (
        <div style={{position: 'absolute', top: timelineTop, left: rightLeft, right: rightRight, opacity: enter(frame, 25)}}>
          <div style={{height: 4, background: ink, position: 'relative', margin: '8px 0 22px'}}>
            {scene.timeline.map((v, i) => (
              <div
                key={v.label}
                style={{
                  position: 'absolute',
                  left: `${scene.timeline!.length === 1 ? 0 : (i * 100) / (scene.timeline!.length - 1)}%`,
                  top: -9,
                  width: 20,
                  height: 20,
                  borderRadius: '50%',
                  background: red,
                  transform: `scale(${enter(frame, 30 + i * 12)})`,
                }}
              />
            ))}
          </div>
          <div style={{display: 'flex', justifyContent: 'space-between', gap: 14}}>
            {scene.timeline.map((v, i) => (
              <div key={v.label} style={{opacity: enter(frame, 30 + i * 12), width: `${Math.floor(100 / scene.timeline!.length)}%`, textAlign: i === 0 ? 'left' : i === scene.timeline!.length - 1 ? 'right' : 'center', font: 'bold 24px/1.25 Arial'}}>
                <strong style={{display: 'inline-block', background: '#222', color: 'white', padding: '5px 10px'}}>{v.label}</strong>
                <span style={{display: 'block', marginTop: 8}}>{v.caption}</span>
              </div>
            ))}
          </div>
        </div>
      )}
      {logo && <Img src={staticFile(logo)} style={{position: 'absolute', width: 130, bottom: 24, right: 55}} />}
    </AbsoluteFill>
  );
};
