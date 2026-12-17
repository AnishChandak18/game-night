export function MafiaArt({ className }: { className?: string | undefined }) {
  return (
    <svg className={className} width="170" height="170" viewBox="0 0 170 170" aria-hidden="true">
      <circle cx="85" cy="85" r="80" fill="var(--red)" />
      <path d="M30 78h110" stroke="var(--ink)" strokeWidth="7" strokeLinecap="round" />
      <path d="M45 78l10-34h60l10 34" fill="var(--ink)" />
      <rect x="45" y="94" width="32" height="18" rx="9" fill="var(--ink)" />
      <rect x="93" y="94" width="32" height="18" rx="9" fill="var(--ink)" />
      <path d="M77 103h16" stroke="var(--ink)" strokeWidth="5" />
    </svg>
  );
}

export function ForeheadArt({ className }: { className?: string | undefined }) {
  return (
    <svg className={className} width="74" height="74" viewBox="0 0 74 74" aria-hidden="true">
      <circle cx="37" cy="44" r="24" fill="var(--paper)" stroke="var(--ink)" strokeWidth="2.5" />
      <rect x="22" y="8" width="30" height="20" rx="4" fill="var(--red)" stroke="var(--ink)" strokeWidth="2.5" />
      <circle cx="30" cy="46" r="2.5" fill="var(--ink)" />
      <circle cx="44" cy="46" r="2.5" fill="var(--ink)" />
      <path d="M31 55q6 5 12 0" stroke="var(--ink)" strokeWidth="2.5" fill="none" strokeLinecap="round" />
    </svg>
  );
}

export function ImposterArt({ className }: { className?: string | undefined }) {
  return (
    <svg className={className} width="74" height="74" viewBox="0 0 74 74" aria-hidden="true">
      <circle cx="37" cy="37" r="26" fill="var(--paper)" stroke="var(--ink)" strokeWidth="2.5" />
      <path d="M14 34q23-18 46 0" fill="var(--ink)" />
      <circle cx="29" cy="42" r="3" fill="var(--ink)" />
      <circle cx="45" cy="42" r="3" fill="var(--ink)" />
      <path d="M30 52h14" stroke="var(--ink)" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

export function CharadesArt({ className }: { className?: string | undefined }) {
  return (
    <svg className={className} width="74" height="74" viewBox="0 0 74 74" aria-hidden="true">
      <rect x="10" y="24" width="54" height="38" rx="6" fill="var(--paper)" stroke="var(--ink)" strokeWidth="2.5" />
      <path d="M10 24l12-14h12L22 24M34 24l12-14h12L46 24" fill="var(--ink)" />
    </svg>
  );
}

export function Awning() {
  const scallops = "Q15 58 30 40T70 40T110 40T150 40T190 40T230 40T270 40T310 40T350 40T390 40";
  return (
    <svg
      width="100%"
      height="140"
      viewBox="0 0 390 140"
      preserveAspectRatio="xMidYMin slice"
      aria-hidden="true"
      style={{ position: "absolute", top: 0, left: 0 }}
    >
      <path d="M0 0H390V40Q370 64 350 40T310 40T270 40T230 40T190 40T150 40T110 40T70 40T30 40T0 40Z" fill="var(--red)" />
      <path d={`M0 40${scallops}`} fill="none" stroke="var(--ink)" strokeWidth="2.5" />
      {[30, 110, 190, 270, 350].map((x, index) => (
        <circle
          key={x}
          cx={x}
          cy="54"
          r="4"
          fill={index % 2 === 0 ? "var(--yellow)" : "var(--teal)"}
          stroke="var(--ink)"
          strokeWidth="2"
        />
      ))}
    </svg>
  );
}
