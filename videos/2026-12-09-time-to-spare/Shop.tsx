// The service park between stages: the next stage's surface on the left, with
// how much grip the fitted tyres have on it; a rack of four tyres on the
// right, each with its price in banked seconds and its grip on every surface;
// and the time bank. A cursor moves along the rack, the player buys, and the
// new tyres go on. On the second visit a close-up shows the studs going in.
// Laid out for 1920 x 1080.

import type {FC, ReactElement} from 'react';
import {interpolate} from '../../lib/anim';
import {TyreArt} from './art/Tyre';
import {BankPanel} from './Hud';
import {C, SURFACE_COLOR} from './palette';
import type {Surface} from './stages';
import {TYRES, type ShopVisit, type Tyre} from './timeline';
import {GripMeter, Shout, SurfaceIcon, SURFACE_NAME, Text, bankText} from './ui';

const SURFACES: Surface[] = ['tarmac', 'gravel', 'mud', 'ice'];

const CARD = {x0: 744, y: 196, w: 258, h: 704, gap: 26};
const cardX = (i: number) => CARD.x0 + i * (CARD.w + CARD.gap);

/** Which tyre the cursor is on at a frame. */
const cursorAt = (s: ShopVisit, f: number) => {
  let t = s.cursor[0];
  for (const c of s.cursor) if (f >= c.f) t = c;
  return t;
};

/** The surface preview on the next-stage card: a patch of the road the stage is run on. */
const Swatch: FC<{surface: Surface; w: number; h: number}> = ({surface, w, h}) => {
  const out: ReactElement[] = [];
  const base = surface === 'ice' ? C.packed : surface === 'gravel' ? C.gravel : surface === 'mud' ? C.mud : C.asphalt;
  out.push(<rect key="b" width={w} height={h} fill={base} />);
  if (surface === 'ice') {
    for (let k = 0; k < 5; k++) out.push(<rect key={k} x={-20 + k * 115} y={20 + (k % 3) * 70} width={140} height={18} rx={9} fill={C.glaze} transform={`rotate(-14 ${k * 110} ${(k % 3) * 70})`} />);
    for (let k = 0; k < 4; k++) out.push(<ellipse key={`p${k}`} cx={70 + k * 140} cy={60 + (k % 2) * 110} rx={60} ry={18} fill={C.clearIce} fillOpacity={0.8} />);
    out.push(<rect key="bank1" y={-14} width={w} height={34} fill="#f7fafc" />, <rect key="bank2" y={h - 20} width={w} height={34} fill="#f7fafc" />);
  } else if (surface === 'gravel') {
    for (let k = 0; k < 90; k++) {
      const x = (k * 97) % w;
      const y = (k * 53) % h;
      out.push(<circle key={k} cx={x} cy={y} r={2 + (k % 4)} fill={k % 2 ? C.stone : C.gravelDark} />);
    }
    out.push(<rect key="r1" y={h * 0.32} width={w} height={12} fill={C.rut} />, <rect key="r2" y={h * 0.62} width={w} height={12} fill={C.rut} />);
  } else {
    for (let x = 0; x < w; x += 50) out.push(<rect key={`c${x}`} x={x} y={h / 2 - 3} width={30} height={6} fill={C.centerLine} />);
  }
  return <g>{out}</g>;
};

const NextStage: FC<{s: ShopVisit; frame: number; fitted: Tyre}> = ({s, frame, fitted}) => {
  const surface = s.stage.surface;
  const grip = TYRES.find((t) => t.kind === fitted)!.grip[surface];
  const changed = frame >= s.fit && frame < s.fit + 14;
  return (
    <g transform="translate(72 196)">
      <rect width={620} height={704} rx={20} fill="#222a36" stroke="#323c4c" strokeWidth={4} />
      {/* The swatch, its spill hidden under a cover in the card's colour (no clip
          path: resvg 2.6 panics on one inside the wipe's clip path). */}
      <g transform="translate(34 140)">
        <Swatch surface={surface} w={552} h={250} />
      </g>
      <path
        d="M4 116 H616 V414 H4 Z M48 140 H572 A14 14 0 0 1 586 154 V376 A14 14 0 0 1 572 390 H48 A14 14 0 0 1 34 376 V154 A14 14 0 0 1 48 140 Z"
        fill="#222a36"
        fillRule="evenodd"
      />
      <Text x={34} y={46} size={22} fill={C.amber} spacing={0.3}>
        {s.retry ? 'NEXT · TRY AGAIN' : 'NEXT STAGE'}
      </Text>
      <Text x={34} y={96} size={44}>
        {`STAGE ${s.stage.n}`}
      </Text>
      <g transform="translate(110 265)">
        <SurfaceIcon surface={surface} r={60} />
      </g>
      <Shout x={196} y={268} size={92} skew={-8}>
        {SURFACE_NAME[surface]}
      </Shout>
      {/* Your tyres on it. */}
      <Text x={34} y={444} size={22} fill={C.amber} spacing={0.3}>
        YOUR TIRES
      </Text>
      <g transform="translate(110 560)">
        <TyreArt kind={fitted} r={78} />
      </g>
      <Text x={214} y={510} size={44}>
        {TYRES.find((t) => t.kind === fitted)!.name}
      </Text>
      <Text x={216} y={566} size={20} spacing={0.14} opacity={0.75}>
        {`GRIP ON ${SURFACE_NAME[surface]}`}
      </Text>
      <GripMeter grip={grip} x={216} y={588} w={340} h={36} flash={changed && Math.floor(frame / 3) % 2 === 0} />
      <Text x={216} y={664} size={24} spacing={0.14} fill={grip <= 1 ? C.red : grip >= 4 ? C.green : C.amber}>
        {grip <= 1 ? 'WRONG TIRES FOR THIS' : grip >= 4 ? 'READY' : 'IT WILL DO'}
      </Text>
    </g>
  );
};

const Rack: FC<{s: ShopVisit; frame: number; fitted: Tyre}> = ({s, frame, fitted}) => {
  const cur = cursorAt(s, frame);
  const bought = s.cursor[s.cursor.length - 1].tyre;
  const buyAge = frame - s.buy;
  return (
    <g>
      {TYRES.map((t, i) => {
        const x = cardX(i);
        const on = cur.tyre === t.kind;
        const isBought = t.kind === bought && buyAge >= 0;
        const flash = isBought && buyAge < 10 ? 1 - buyAge / 10 : 0;
        const hop = on ? -10 * Math.max(0, 1 - (frame - cur.f) / 6) : 0;
        return (
          <g key={t.kind} transform={`translate(${x} ${CARD.y + hop})`}>
            <rect width={CARD.w} height={CARD.h} rx={18} fill={on ? '#2c3646' : '#222a36'} stroke={on ? C.amber : '#323c4c'} strokeWidth={on ? 7 : 4} />
            {flash > 0 && <rect width={CARD.w} height={CARD.h} rx={18} fill={C.amber} fillOpacity={flash * 0.6} />}
            <g transform={`translate(${CARD.w / 2} 142)`}>
              <TyreArt kind={t.kind} r={92} spin={on ? (frame - cur.f) * 3 : 0} />
            </g>
            <Text x={CARD.w / 2} y={278} size={36} anchor="middle">
              {t.name}
            </Text>
            <Text x={CARD.w / 2} y={334} size={50} anchor="middle" fill={C.amber}>
              {bankText(t.price)}
            </Text>
            {/* Grip on each surface; the next stage's row stands out. */}
            {SURFACES.map((sf, j) => {
              const y = 400 + j * 66;
              const next = sf === s.stage.surface;
              return (
                <g key={sf} opacity={next ? 1 : 0.55}>
                  {next && <rect x={10} y={y - 30} width={CARD.w - 20} height={60} rx={10} fill="#ffffff" fillOpacity={0.08} />}
                  <g transform={`translate(42 ${y})`}>
                    <SurfaceIcon surface={sf} r={20} />
                  </g>
                  <GripMeter grip={t.grip[sf]} x={76} y={y - 11} w={156} h={22} />
                </g>
              );
            })}
            {t.kind === fitted && (
              <g transform={`translate(${CARD.w / 2} ${CARD.h - 30})`}>
                <rect x={-80} y={-20} width={160} height={40} rx={8} fill={C.green} />
                <Text x={0} y={1} size={22} anchor="middle" fill={C.ink} spacing={0.2}>
                  FITTED
                </Text>
              </g>
            )}
            {isBought && t.kind !== fitted && (
              <g transform={`translate(${CARD.w / 2} ${CARD.h - 30}) rotate(-6) scale(${1 + 0.4 * Math.max(0, 1 - buyAge / 6)})`}>
                <rect x={-86} y={-22} width={172} height={44} rx={8} fill="none" stroke={C.amber} strokeWidth={5} />
                <Text x={0} y={1} size={24} anchor="middle" fill={C.amber} spacing={0.2}>
                  BOUGHT
                </Text>
              </g>
            )}
          </g>
        );
      })}
      {/* The cursor's arrow over the card it is on. */}
      <g transform={`translate(${cardX(TYRES.findIndex((t) => t.kind === cur.tyre)) + CARD.w / 2} ${CARD.y - 26 + Math.sin(frame * 0.4) * 5})`}>
        <path d="M-20 -16 H20 L0 10 Z" fill={C.amber} />
      </g>
    </g>
  );
};

/** The spiked tyre filling the screen while its studs go in, then FITTED. */
const CloseUp: FC<{s: ShopVisit; frame: number}> = ({s, frame}) => {
  if (s.closeUp === undefined || frame < s.closeUp) return null;
  const age = frame - s.closeUp;
  const grow = 1 - (1 - Math.min(1, age / 12)) ** 3;
  const studs = interpolate(frame, [s.closeUp + 12, s.fit - 6], [0, 1]);
  const i = TYRES.findIndex((t) => t.kind === 'spiked');
  const from = {x: cardX(i) + CARD.w / 2, y: CARD.y + 142, r: 92};
  const to = {x: 800, y: 560, r: 300};
  const x = from.x + (to.x - from.x) * grow;
  const y = from.y + (to.y - from.y) * grow;
  const r = from.r + (to.r - from.r) * grow;
  const count = Math.round(studs * 20);
  const fitted = frame >= s.fit;
  const stamp = fitted ? 1 + 0.5 * Math.max(0, 1 - (frame - s.fit) / 6) : 0;
  return (
    <g>
      <rect width={1920} height={1080} fill="#0a0d12" fillOpacity={0.9 * grow} />
      <g transform={`translate(${x} ${y})`}>
        <TyreArt kind="spiked" r={r} studs={studs} spin={age * 1.2} />
      </g>
      <g opacity={grow}>
        <Shout x={800} y={150} size={84} anchor="middle" skew={-8}>
          SPIKED TIRES
        </Shout>
        <Text x={1240} y={430} size={26} fill={C.amber} spacing={0.3}>
          STUDS
        </Text>
        <Text x={1240} y={490} size={64}>
          {`${count}/20`}
        </Text>
        <Text x={1240} y={570} size={26} fill={C.amber} spacing={0.3}>
          GRIP ON ICE
        </Text>
        <GripMeter grip={Math.min(5, 1 + Math.floor(studs * 4.999))} x={1240} y={600} w={320} h={40} />
      </g>
      {fitted && (
        <g transform={`translate(800 950) rotate(-4) scale(${stamp})`}>
          <rect x={-190} y={-52} width={380} height={104} rx={14} fill={C.green} />
          <Text x={0} y={2} size={64} anchor="middle" fill={C.ink} spacing={0.12}>
            FITTED
          </Text>
        </g>
      )}
    </g>
  );
};

export const Shop: FC<{s: ShopVisit; frame: number; width: number; height: number}> = ({s, frame, width, height}) => {
  const sc = height / 1080;
  const fitted = frame >= s.fit ? s.cursor[s.cursor.length - 1].tyre : s.fitted;
  return (
    <g>
      <rect width={width} height={height} fill="#161c25" />
      <g transform={`translate(${(width - 1920 * sc) / 2} 0) scale(${sc})`}>
        {/* Faint tyre tracks across the floor of the service park. */}
        {[0, 1, 2].map((k) => (
          <path key={k} d={`M-100 ${300 + k * 320} C 500 ${100 + k * 300}, 1300 ${700 + k * 120}, 2100 ${380 + k * 260}`} fill="none" stroke="#ffffff" strokeOpacity={0.03} strokeWidth={70} strokeDasharray="18 14" />
        ))}
        <Text x={74} y={66} size={22} fill={C.amber} spacing={0.3}>
          BETWEEN STAGES
        </Text>
        <Text x={72} y={122} size={64} skew={-8}>
          SERVICE PARK
        </Text>
        <BankPanel frame={frame} x={1872} y={40} />
        <NextStage s={s} frame={frame} fitted={fitted} />
        <Rack s={s} frame={frame} fitted={fitted} />
        <Text x={960} y={1004} size={22} anchor="middle" spacing={0.2} opacity={0.6}>
          {'LEFT / RIGHT  CHOOSE          A  BUY WITH BANKED TIME          START  RACE'}
        </Text>
        <CloseUp s={s} frame={frame} />
      </g>
    </g>
  );
};
