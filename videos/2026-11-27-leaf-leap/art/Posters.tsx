// The title and end posters, and the striped wipe between scenes. Screen
// pixels for the wide format.

import type {FC} from 'react';
import {ease, interpolate} from '../../../lib/anim';
import {FONT, FONT_WEIGHT} from '../../../lib/text';
import {C} from './palette';
import {LeafShape} from './Yard';
import {World} from './World';
import {LEAVES, T, arc, kid, score, YARD} from '../timeline';

const Title: FC<{x: number; y: number; size: number; fill: string; anchor?: 'start' | 'middle' | 'end'; spacing?: number; children: string}> = ({x, y, size, fill, anchor = 'middle', spacing = 0.06, children}) => (
  <text x={x} y={y} fontFamily={FONT} fontWeight={FONT_WEIGHT} fontSize={size} letterSpacing={size * spacing} textAnchor={anchor} fill={fill} stroke={C.ink} strokeWidth={size * 0.08} strokeLinejoin="round" paintOrder="stroke">
    {children}
  </text>
);

/** The title: the whole route seen from afar, the kid mid-leap, and the name. */
export const TitlePoster: FC<{frame: number; width: number; height: number}> = ({frame, width, height}) => {
  const push = interpolate(frame, [0, T.titleWipe], [0, 1]);
  const cam = {x: 1560 + push * 60, y: 600, zoom: 0.6 + push * 0.03};
  // The kid frozen over the fence.
  const leapFrame = 1028;
  const k = kid(leapFrame);
  const z = cam.zoom;
  const gy = height / 2 + cam.y * z;
  const sx = (x: number) => width / 2 + (x - cam.x) * z;
  const sy = (y: number) => gy - y * z;
  // The route, dashed: up the coop, up the garage, across, and the leap.
  const r = [
    [150, 10],
    [760, 10],
    [880, 240],
    [1265, 240],
    [1400, 430],
    [2295, 430],
  ];
  const leap = Array.from({length: 21}, (_, i) => {
    const u = i / 20;
    return [2295 + (YARD.pile.x - 2295) * u, arc(u, YARD.garage.roof, YARD.pile.top - 30, 610) + 10];
  });
  const pts = [...r, ...leap].map(([x, y]) => `${sx(x).toFixed(1)} ${sy(y).toFixed(1)}`).join(' L');
  const titleIn = interpolate(frame, [4, 22], [0, 1], ease.outCubic);
  const kicker = interpolate(frame, [18, 34], [0, 1], ease.outCubic);
  return (
    <g>
      <World cam={cam} width={width} height={height} frame={frame} kidState={k} live={false} />
      <path d={`M${pts}`} stroke={C.ink} strokeWidth={5} strokeDasharray="4 14" strokeLinecap="round" fill="none" strokeOpacity={0.7} />
      <g transform={`translate(${width / 2} ${250 - (1 - titleIn) * 40}) scale(${(0.85 + 0.15 * titleIn).toFixed(3)})`} fillOpacity={titleIn} strokeOpacity={titleIn}>
        <Title x={0} y={0} size={170} fill={C.gold}>
          LEAF LEAP
        </Title>
        <g transform="translate(-650 -70) rotate(-24) scale(2.4)">
          <LeafShape color={C.orange} />
        </g>
        <g transform="translate(650 -80) rotate(200) scale(2)">
          <LeafShape color={C.leafRed} />
        </g>
      </g>
      <g fillOpacity={kicker} strokeOpacity={kicker}>
        <rect x={width / 2 - 250} y={300} width={500} height={64} rx={32} fill={C.teal} stroke={C.ink} strokeWidth={5} />
        <text x={width / 2} y={344} fontFamily={FONT} fontWeight={FONT_WEIGHT} fontSize={32} letterSpacing={5} textAnchor="middle" fill={C.cream}>
          A ROOFTOP ROUTE
        </text>
      </g>
    </g>
  );
};

/** The end poster: the route map, the result, and the next neighbourhood lighting up. */
export const EndPoster: FC<{frame: number; width: number; height: number}> = ({frame, width, height}) => {
  const age = frame - T.endWipe;
  const draw = interpolate(age, [10, 45], [0, 1], ease.inOutCubic);
  const next = interpolate(frame, [T.nextLights, T.nextLights + 12], [0, 1], ease.outCubic);
  const glow = next * (0.75 + 0.25 * Math.sin(frame * 0.2));
  const nodes = [
    {x: 520, y: 640, name: 'COOP ROOF'},
    {x: 860, y: 520, name: 'GARAGE ROOF'},
    {x: 1220, y: 640, name: 'LEAF PILE'},
  ];
  const d = `M${nodes[0].x} ${nodes[0].y} Q 650 500 ${nodes[1].x} ${nodes[1].y} Q 1080 420 ${nodes[2].x} ${nodes[2].y}`;
  const nextNode = {x: 1600, y: 600};
  return (
    <g>
      <rect x={0} y={0} width={width} height={height} fill={C.tealDark} />
      {Array.from({length: 14}, (_, i) => (
        <path key={i} d={`M${i * 160 - 200} ${height} L${i * 160 + 200} 0`} stroke={C.teal} strokeWidth={50} strokeOpacity={0.35} />
      ))}
      <Title x={width / 2} y={200} size={96} fill={C.cream}>
        ROUTE COMPLETE
      </Title>
      <text x={width / 2} y={280} fontFamily={FONT} fontWeight={FONT_WEIGHT} fontSize={36} letterSpacing={4} textAnchor="middle" fill={C.gold}>
        {`SCORE ${score(Math.round(frame))}   ·   LEAVES ${LEAVES.length}/${LEAVES.length}`}
      </text>
      {/* The route. */}
      <path d={d} stroke={C.cream} strokeWidth={8} strokeDasharray="2 22" strokeLinecap="round" fill="none" pathLength={1} />
      <path d={d} stroke={C.gold} strokeWidth={10} strokeLinecap="round" fill="none" pathLength={1} strokeDasharray={`${draw.toFixed(3)} 2`} />
      {/* The ground route, crossed out. */}
      <path d={`M${nodes[0].x - 120} 820 L${nodes[2].x - 160} 820`} stroke={C.cream} strokeOpacity={0.4} strokeWidth={6} strokeDasharray="14 12" />
      <path d={`M${nodes[2].x - 150} 800 l40 40 M${nodes[2].x - 110} 800 l-40 40`} stroke={C.red} strokeWidth={10} strokeLinecap="round" />
      <text x={nodes[0].x - 120} y={870} fontFamily={FONT} fontWeight={FONT_WEIGHT} fontSize={24} letterSpacing={3} fill={C.cream} fillOpacity={0.6}>
        GROUND: FENCED OFF
      </text>
      {nodes.map((n, i) => {
        const lit = draw >= i / 2 - 0.01;
        return (
          <g key={n.name}>
            <circle cx={n.x} cy={n.y} r={26} fill={lit ? C.gold : C.tealDark} stroke={C.cream} strokeWidth={6} />
            <text x={n.x} y={n.y + 70} fontFamily={FONT} fontWeight={FONT_WEIGHT} fontSize={26} letterSpacing={3} textAnchor="middle" fill={C.cream}>
              {n.name}
            </text>
          </g>
        );
      })}
      {/* What's next. */}
      <path d={`M${nodes[2].x + 30} ${nodes[2].y - 10} Q 1400 700 ${nextNode.x - 34} ${nextNode.y}`} stroke={C.cream} strokeOpacity={0.3 + 0.6 * next} strokeWidth={6} strokeDasharray="12 12" fill="none" />
      <circle cx={nextNode.x} cy={nextNode.y} r={60} fill={C.gold} fillOpacity={0.25 * glow} />
      <circle cx={nextNode.x} cy={nextNode.y} r={30} fill={next > 0.5 ? C.gold : C.tealDark} stroke={C.cream} strokeWidth={6} />
      <rect x={nextNode.x - 240} y={nextNode.y - 146} width={480} height={66} rx={14} fill={next > 0.5 ? C.gold : C.tealDark} stroke={C.cream} strokeWidth={4} />
      <text x={nextNode.x} y={nextNode.y - 102} fontFamily={FONT} fontWeight={FONT_WEIGHT} fontSize={28} letterSpacing={3} textAnchor="middle" fill={next > 0.5 ? C.ink : C.cream} fillOpacity={0.5 + 0.5 * next}>
        NEXT: THE ALLOTMENTS
      </text>
    </g>
  );
};

/** Diagonal stripes sweeping across the frame, fully covering it at frame `at`. */
export const Wipe: FC<{frame: number; at: number; width: number; height: number}> = ({frame, at, width, height}) => {
  const span = 22;
  if (frame < at - span || frame > at + span) return null;
  const stripeW = 240;
  const n = 14;
  const band = stripeW * n;
  const slant = 500;
  const x = interpolate(frame, [at - span, at + span], [width + 20, -band - slant - 20], ease.inOutCubic);
  const colors = [C.teal, C.rust, C.amber, C.cream];
  return (
    <g>
      {Array.from({length: n}, (_, i) => {
        const x0 = x + i * stripeW;
        return <path key={i} d={`M${(x0 + slant).toFixed(1)} 0 L${(x0 + slant + stripeW + 2).toFixed(1)} 0 L${(x0 + stripeW + 2).toFixed(1)} ${height} L${x0.toFixed(1)} ${height} Z`} fill={colors[i % 4]} stroke={C.ink} strokeWidth={4} />;
      })}
    </g>
  );
};
