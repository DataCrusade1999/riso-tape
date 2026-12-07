/** Static two-reel drawing for the DNS panel. */
export default function ReelsFallback() {
  return (
    <svg className="fallback" viewBox="0 0 360 200" role="presentation" focusable="false">
      <rect x="9" y="29" width="340" height="160" rx="28" fill="#ff48b0" style={{ mixBlendMode: 'multiply' }} />
      <rect x="4" y="24" width="340" height="160" rx="28" fill="#f1f2ee" stroke="#1d2340" strokeWidth="4" />
      {[100, 244].map((cx, i) => (
        <g key={cx}>
          <circle cx={cx + 5} cy="107" r={i === 0 ? 62 : 44} fill="#ff48b0" style={{ mixBlendMode: 'multiply' }} />
          <circle cx={cx} cy="104" r={i === 0 ? 62 : 44} fill="#0078bf" style={{ mixBlendMode: 'multiply' }} />
          <g className="spin" style={{ transformOrigin: `${cx}px 104px` }}>
            <circle cx={cx} cy="104" r="32" fill="none" stroke="#1d2340" strokeWidth="7" />
            <path d={`M${cx - 32} 104h64M${cx - 16} 76l32 56M${cx + 16} 76l-32 56`} stroke="#1d2340" strokeWidth="7" />
            <circle cx={cx} cy="104" r="14" fill="#f1f2ee" stroke="#1d2340" strokeWidth="5" />
          </g>
        </g>
      ))}
      <path d="M100 166L244 148" stroke="#1d2340" strokeWidth="3" />
    </svg>
  )
}
