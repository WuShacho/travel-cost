interface BrandLogoProps {
  className?: string;
  size?: number;
}

/**
 * Animated brand logo — modern compass with rotating ring & pulsing center.
 * Uses native SVG SMIL animations for reliable transform-origin support.
 * Black + emerald green palette for Clean Ledger light theme.
 */
export function BrandLogo({ className = '', size = 40 }: BrandLogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      className={`logo-glow ${className}`}
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id="emerald-grad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#10B981" />
          <stop offset="100%" stopColor="#059669" />
        </linearGradient>
        <linearGradient id="needle-grad" x1="50%" y1="0%" x2="50%" y2="100%">
          <stop offset="0%" stopColor="#10B981" />
          <stop offset="100%" stopColor="#059669" />
        </linearGradient>
      </defs>

      {/* Rotating outer dashed ring — SMIL animation with explicit center */}
      <circle
        cx="24"
        cy="24"
        r="22"
        stroke="#1F2937"
        strokeWidth="1"
        fill="none"
        opacity="0.15"
        strokeDasharray="2 4"
      >
        <animateTransform
          attributeName="transform"
          type="rotate"
          from="0 24 24"
          to="360 24 24"
          dur="8s"
          repeatCount="indefinite"
        />
      </circle>

      {/* Static inner ring */}
      <circle cx="24" cy="24" r="18" stroke="#E5E7EB" strokeWidth="1.5" fill="none" />

      {/* Compass markings (N, E, S, W ticks) */}
      <line x1="24" y1="4" x2="24" y2="7" stroke="#10B981" strokeWidth="1.5" strokeLinecap="round" />
      <line x1="44" y1="24" x2="41" y2="24" stroke="#9CA3AF" strokeWidth="1" strokeLinecap="round" />
      <line x1="24" y1="44" x2="24" y2="41" stroke="#9CA3AF" strokeWidth="1" strokeLinecap="round" />
      <line x1="4" y1="24" x2="7" y2="24" stroke="#9CA3AF" strokeWidth="1" strokeLinecap="round" />

      {/* North needle (emerald, prominent) */}
      <path
        d="M24 8 L26.5 22 L24 20.5 L21.5 22 Z"
        fill="url(#needle-grad)"
      />

      {/* South needle (dark, subtle) */}
      <path
        d="M24 40 L21.5 26 L24 27.5 L26.5 26 Z"
        fill="#1F2937"
        opacity="0.4"
      />

      {/* Pulsing center jewel — animate radius for scale effect */}
      <circle cx="24" cy="24" r="4" fill="url(#emerald-grad)">
        <animate attributeName="r" values="4;5.5;4" dur="2s" repeatCount="indefinite" />
        <animate attributeName="opacity" values="1;0.7;1" dur="2s" repeatCount="indefinite" />
      </circle>
      <circle cx="24" cy="24" r="2" fill="#34D399">
        <animate attributeName="r" values="2;2.8;2" dur="2s" repeatCount="indefinite" />
      </circle>

      {/* Cardinal N marker */}
      <circle cx="24" cy="4" r="1.5" fill="#10B981" />
    </svg>
  );
}
