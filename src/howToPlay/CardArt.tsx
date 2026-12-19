import type { ReactNode } from "react";

type Mouth = "smile" | "open" | "flat";

const outline = { stroke: "var(--ink)", strokeWidth: 2.5, strokeLinecap: "round", strokeLinejoin: "round" } as const;
const mouths: Record<Mouth, string> = { smile: "M-7 7q7 6 14 0", open: "M-5 6q5 12 10 0z", flat: "M-6 9h12" };

function Scene({ children }: { children: ReactNode }) {
  return (
    <svg viewBox="0 0 240 130" width="100%" height="100%" overflow="visible" aria-hidden="true">
      {children}
    </svg>
  );
}

interface FaceProps {
  x: number;
  y: number;
  mouth?: Mouth;
  fill?: string;
  masked?: boolean;
  asleep?: boolean;
}

function Face({ x, y, mouth = "smile", fill = "var(--paper)", masked = false, asleep = false }: FaceProps) {
  return (
    <g transform={`translate(${String(x)} ${String(y)})`}>
      <circle r="22" fill={fill} {...outline} />
      {masked && <path d="M-20 -8q20 -8 40 0v8q-20 6 -40 0z" fill="var(--ink)" />}
      {asleep ? (
        <path d="M-11 -2q3 4 6 0M5 -2q3 4 6 0" fill="none" {...outline} />
      ) : (
        <g fill={masked ? "var(--paper)" : "var(--ink)"}>
          <circle cx="-8" cy="-3" r="2.8" />
          <circle cx="8" cy="-3" r="2.8" />
        </g>
      )}
      <path d={mouths[mouth]} fill={mouth === "open" ? "var(--ink)" : "none"} {...outline} />
    </g>
  );
}

function Bubble({ x, y, flip = false, children }: { x: number; y: number; flip?: boolean; children?: ReactNode }) {
  return (
    <g transform={`translate(${String(x)} ${String(y)})`}>
      <path
        d={flip ? "M-22 -14h44v26h-28l-12 10v-10h-4z" : "M-22 -14h44v26h-4v10l-12 -10h-28z"}
        fill="var(--white)"
        {...outline}
      />
      {children ?? <path d="M-12 -5h24M-12 3h15" fill="none" {...outline} />}
    </g>
  );
}

function Card({ x, y, tilt = 0, children }: { x: number; y: number; tilt?: number; children?: ReactNode }) {
  return (
    <g transform={`translate(${String(x)} ${String(y)}) rotate(${String(tilt)})`}>
      <rect x="-27" y="-17" width="60" height="40" rx="7" fill="var(--ink)" />
      <rect x="-30" y="-20" width="60" height="40" rx="7" fill="var(--white)" {...outline} />
      {children ?? <path d="M-16 -4h32M-10 6h20" fill="none" {...outline} />}
    </g>
  );
}

function Tick({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${String(x)} ${String(y)})`}>
      <circle r="13" fill="var(--yellow)" {...outline} />
      <path d="M-6 0l4 5 8 -9" fill="none" {...outline} strokeWidth="3" />
    </g>
  );
}

function Star({ x, y, size = 1 }: { x: number; y: number; size?: number }) {
  return (
    <path
      transform={`translate(${String(x)} ${String(y)}) scale(${String(size)})`}
      d="M0 -15l4.5 9.5 10.5 1.3 -7.7 7.2 2 10.3L0 8.3l-9.3 5 2 -10.3L-15 -4.2l10.5 -1.3z"
      fill="var(--yellow)"
      {...outline}
    />
  );
}

function Cup({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${String(x)} ${String(y)})`} {...outline}>
      <path d="M-18 -20h-13q0 20 16 20M18 -20h13q0 20 -16 20" fill="none" />
      <path d="M-20 -26h40v14q0 20 -20 20t-20 -20z" fill="var(--yellow)" />
      <path d="M0 8v12M-14 22h28" fill="none" strokeWidth="5" />
    </g>
  );
}

export const ForeheadGuessArt = () => (
  <Scene>
    <Face x={120} y={86} mouth="open" />
    <Card x={120} y={44} tilt={-3} />
    <Face x={34} y={92} mouth="open" fill="var(--teal)" />
    <Bubble x={48} y={38} flip />
    <Face x={206} y={92} mouth="open" fill="var(--pink)" />
    <Bubble x={192} y={38} />
  </Scene>
);

export const ForeheadTiltArt = () => (
  <Scene>
    <Card x={70} y={50} tilt={-8} />
    <path d="M70 84v26M58 100l12 12 12 -12" fill="none" {...outline} strokeWidth="4" />
    <Tick x={104} y={30} />
    <Card x={170} y={82} tilt={8} />
    <path d="M170 48v-26M158 32l12 -12 12 12" fill="none" {...outline} strokeWidth="4" />
  </Scene>
);

export const ForeheadScoreArt = () => (
  <Scene>
    <circle cx="74" cy="68" r="38" fill="var(--paper)" {...outline} />
    <path d="M66 18h16M74 18v12M74 68V44M74 68l16 8" fill="none" {...outline} strokeWidth="4" />
    <Tick x={156} y={34} />
    <Tick x={156} y={68} />
    <Tick x={156} y={102} />
    <path d="M178 34h30M178 68h22M178 102h34" fill="none" {...outline} strokeWidth="5" />
  </Scene>
);

export const MafiaRolesArt = () => (
  <Scene>
    <Face x={42} y={74} fill="var(--yellow)" />
    <Face x={94} y={74} fill="var(--teal)" />
    <g>
      <Face x={146} y={74} mouth="flat" masked />
      <path d="M116 54h60M128 54l5 -22h26l5 22" fill="var(--ink)" {...outline} strokeWidth="5" />
    </g>
    <Face x={198} y={74} fill="var(--pink)" />
  </Scene>
);

export const MafiaNightArt = () => (
  <Scene>
    <rect x="-120" y="-20" width="240" height="170" fill="var(--ink)" />
    <path d="M64 18a19 19 0 1 0 22 26a17 17 0 0 1 -22 -26z" fill="var(--yellow)" />
    <Face x={60} y={88} asleep mouth="flat" />
    <circle cx="180" cy="32" r="13" fill="var(--yellow)" {...outline} />
    <path d="M180 8v5M180 51v5M156 32h5M199 32h5M163 15l4 4M193 45l4 4M197 15l-4 4M167 45l-4 4" fill="none" {...outline} />
    <Face x={152} y={92} mouth="open" fill="var(--teal)" />
    <Face x={208} y={92} mouth="open" fill="var(--pink)" />
  </Scene>
);

export const MafiaWinArt = () => (
  <Scene>
    <Cup x={120} y={52} />
    <Face x={48} y={84} mouth="open" fill="var(--yellow)" />
    <Face x={192} y={84} mouth="open" fill="var(--teal)" />
    <Star x={48} y={34} size={0.8} />
    <Star x={192} y={34} size={0.8} />
  </Scene>
);

export const ImposterWordArt = () => (
  <Scene>
    <Card x={44} y={42} tilt={-4} />
    <Face x={44} y={96} fill="var(--yellow)" />
    <Card x={120} y={42} tilt={3}>
      <path d="M-6 -6a6 6 0 1 1 8 6q-2 1 -2 4M0 11v.1" fill="none" {...outline} strokeWidth="3.5" />
    </Card>
    <Face x={120} y={96} mouth="flat" masked />
    <Card x={196} y={42} tilt={-2} />
    <Face x={196} y={96} fill="var(--teal)" />
  </Scene>
);

export const ImposterVoteArt = () => (
  <Scene>
    <Face x={34} y={70} mouth="open" fill="var(--yellow)" />
    <Face x={206} y={70} mouth="open" fill="var(--teal)" />
    <Face x={120} y={88} mouth="flat" masked />
    <path d="M64 72l24 8M78 70l10 10 -13 5M176 72l-24 8M162 70l-10 10 13 5" fill="none" {...outline} strokeWidth="4" />
    <Bubble x={120} y={34}>
      <path d="M-8 -7l16 14M8 -7l-16 14" fill="none" {...outline} strokeWidth="3.5" />
    </Bubble>
  </Scene>
);

export const ImposterScoreArt = () => (
  <Scene>
    <Face x={62} y={86} mouth="smile" masked />
    <Star x={44} y={38} />
    <Star x={80} y={38} />
    <path d="M120 18v94" fill="none" {...outline} strokeDasharray="2 9" />
    <Face x={160} y={86} fill="var(--yellow)" />
    <Face x={206} y={86} fill="var(--teal)" />
    <Star x={160} y={38} />
    <Star x={206} y={38} />
  </Scene>
);

export const CharadesActArt = () => (
  <Scene>
    <path d="M62 62v34M62 72l-24 -14M62 72l24 -18M62 96l-14 24M62 96l16 24" fill="none" {...outline} strokeWidth="6" />
    <Face x={62} y={38} mouth="flat" />
    <Face x={156} y={92} mouth="open" fill="var(--yellow)" />
    <Face x={204} y={92} mouth="open" fill="var(--yellow)" />
    <Bubble x={178} y={40} />
  </Scene>
);

export const CharadesHoldArt = () => (
  <Scene>
    <Face x={64} y={70} mouth="flat" />
    <rect x="106" y="16" width="58" height="98" rx="10" fill="var(--ink)" />
    <rect x="113" y="25" width="44" height="80" rx="4" fill="var(--paper)" />
    <path d="M122 42h26M126 52h18" fill="none" {...outline} />
    <rect x="119" y="80" width="32" height="14" rx="7" fill="var(--red)" {...outline} />
    <g transform="translate(200 70)">
      <circle r="21" fill="var(--white)" {...outline} />
      <path d="M-9 -4v8h6l8 7v-22l-8 7z" fill="var(--ink)" />
      <path d="M-15 -15l30 30" fill="none" stroke="var(--red)" strokeWidth="5" strokeLinecap="round" />
    </g>
  </Scene>
);

export const CharadesWinArt = () => (
  <Scene>
    <Cup x={70} y={62} />
    <Face x={140} y={80} mouth="open" fill="var(--yellow)" />
    <Face x={192} y={80} mouth="open" fill="var(--yellow)" />
    <Star x={140} y={34} size={0.8} />
    <Star x={192} y={34} size={0.8} />
  </Scene>
);
