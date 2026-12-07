/** Static riso drawing of the cassette, in the same inks as the 3D version. */
export default function HeroFallback() {
  const dots = (id: string, color: string, size: number, r: number) => (
    <pattern id={id} width={size} height={size} patternUnits="userSpaceOnUse">
      <circle cx={size / 2} cy={size / 2} r={r} fill={color} />
    </pattern>
  )
  return (
    <svg className="fallback" viewBox="0 0 560 380" role="presentation" focusable="false">
      <defs>
        {dots('hf-navy', 'rgba(29,35,64,0.55)', 5, 1.1)}
        {dots('hf-paper', 'rgba(241,242,238,0.7)', 7, 1.2)}
        {dots('hf-blue', 'rgba(29,35,64,0.35)', 5, 1)}
      </defs>
      <g transform="translate(20 25)">
        <rect x="3" y="3" width="520" height="330" rx="16" fill="#ff48b0" style={{ mixBlendMode: 'multiply' }} />
        <rect x="1" y="1" width="520" height="330" rx="16" fill="none" stroke="#1d2340" strokeWidth="3" />
        <rect x="0" y="150" width="110" height="150" fill="url(#hf-paper)" />
        <rect x="290" y="180" width="230" height="150" fill="url(#hf-navy)" />

        <rect x="24" y="22" width="464" height="122" fill="#f1f2ee" stroke="#1d2340" strokeWidth="2" />
        <text x="44" y="68" fontFamily="'Grenze Gotisch', serif" fontWeight="800" fontSize="46" fill="#ff48b0" transform="translate(4 3)">Ashutosh Pandey</text>
        <text x="44" y="68" fontFamily="'Grenze Gotisch', serif" fontWeight="800" fontSize="46" fill="#0078bf" style={{ mixBlendMode: 'multiply' }}>Ashutosh Pandey</text>
        <text x="44" y="104" fontFamily="'Bricolage Grotesque', sans-serif" fontWeight="700" fontSize="18" fill="#00558a">QA engineer, growing into DevOps.</text>
        <rect x="26" y="126" width="460" height="16" fill="#0078bf" />
        <rect x="26" y="126" width="460" height="16" fill="url(#hf-blue)" />

        <rect x="112" y="168" width="296" height="88" rx="44" fill="#f1f2ee" stroke="#1d2340" strokeWidth="3" />
        {[170, 344].map((cx, i) => (
          <g key={cx}>
            <circle cx={cx + 4} cy="214" r={i === 0 ? 40 : 31} fill="#ff48b0" style={{ mixBlendMode: 'multiply' }} />
            <circle cx={cx} cy="212" r={i === 0 ? 40 : 31} fill="#0078bf" style={{ mixBlendMode: 'multiply' }} />
            <g className="spin" style={{ transformOrigin: `${cx}px 212px` }}>
              <circle cx={cx} cy="212" r="26" fill="none" stroke="#1d2340" strokeWidth="5" />
              <path d={`M${cx - 26} 212h52M${cx - 13} 189.5l26 45M${cx + 13} 189.5l-26 45`} stroke="#1d2340" strokeWidth="5" />
              <circle cx={cx} cy="212" r="12" fill="#f1f2ee" stroke="#1d2340" strokeWidth="4" />
            </g>
          </g>
        ))}

        <path d="M70 331L93 269H427L450 331Z" fill="#0078bf" style={{ mixBlendMode: 'multiply' }} />
        <path d="M70 331L93 269H427L450 331Z" fill="url(#hf-blue)" />
        <circle cx="131" cy="299" r="9" fill="#f1f2ee" stroke="#1d2340" strokeWidth="2" />
        <circle cx="389" cy="299" r="9" fill="#f1f2ee" stroke="#1d2340" strokeWidth="2" />
        {[17, 505].flatMap((x) => [17, 315].map((y) => <circle key={`${x}${y}`} cx={x} cy={y} r="5" fill="#1d2340" />))}
      </g>
    </svg>
  )
}
