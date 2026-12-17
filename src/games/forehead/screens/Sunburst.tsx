export function Sunburst({ className }: { className?: string | undefined }) {
  return (
    <svg className={className} viewBox="0 0 844 390" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <g fill="#ffb000">
        <path d="M422 195L0 0H120Z" />
        <path d="M422 195L260 0H380Z" />
        <path d="M422 195L520 0H640Z" />
        <path d="M422 195L780 0H844V40Z" />
        <path d="M422 195L844 230V350Z" />
        <path d="M422 195L700 390H580Z" />
        <path d="M422 195L440 390H320Z" />
        <path d="M422 195L180 390H60Z" />
        <path d="M422 195L0 300V180Z" />
      </g>
    </svg>
  );
}
