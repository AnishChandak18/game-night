interface CrownProps {
  size?: number;
  className?: string | undefined;
}

export function Crown({ size = 26, className }: CrownProps) {
  return (
    <svg
      className={className}
      width={size}
      height={(size * 20) / 26}
      viewBox="0 0 26 20"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M2 18L4 4l6 7 3-9 3 9 6-7 2 14z"
        fill="var(--red)"
        stroke="var(--ink)"
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </svg>
  );
}
