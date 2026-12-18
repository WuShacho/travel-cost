/**
 * Animated travel-themed background for Clean Ledger light theme.
 * Flowing route lines + floating particles + gradient waves.
 */
export function AnimatedBackground() {
  return (
    <div className="animated-bg" aria-hidden="true">
      <svg
        className="animated-bg__svg"
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          {/* Route gradients */}
          <linearGradient id="route-grad-1" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#10B981" stopOpacity="0" />
            <stop offset="30%" stopColor="#10B981" stopOpacity="0.3" />
            <stop offset="70%" stopColor="#34D399" stopOpacity="0.3" />
            <stop offset="100%" stopColor="#34D399" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="route-grad-2" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#059669" stopOpacity="0" />
            <stop offset="40%" stopColor="#059669" stopOpacity="0.25" />
            <stop offset="60%" stopColor="#10B981" stopOpacity="0.25" />
            <stop offset="100%" stopColor="#10B981" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="route-grad-3" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#34D399" stopOpacity="0" />
            <stop offset="50%" stopColor="#34D399" stopOpacity="0.2" />
            <stop offset="100%" stopColor="#059669" stopOpacity="0" />
          </linearGradient>

          {/* Glow filter */}
          <filter id="route-glow">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Flowing route 1 — top arc */}
        <path
          d="M -100 200 Q 300 80, 600 180 T 1200 150 T 1600 120"
          fill="none"
          stroke="url(#route-grad-1)"
          strokeWidth="2"
          strokeDasharray="8 12"
          filter="url(#route-glow)"
        >
          <animate
            attributeName="stroke-dashoffset"
            from="0"
            to="-200"
            dur="6s"
            repeatCount="indefinite"
          />
        </path>

        {/* Flowing route 2 — middle wave */}
        <path
          d="M -100 450 Q 250 350, 550 420 T 900 380 T 1300 440 T 1600 400"
          fill="none"
          stroke="url(#route-grad-2)"
          strokeWidth="2.5"
          strokeDasharray="6 10"
          filter="url(#route-glow)"
        >
          <animate
            attributeName="stroke-dashoffset"
            from="0"
            to="-160"
            dur="8s"
            repeatCount="indefinite"
          />
        </path>

        {/* Flowing route 3 — bottom curve */}
        <path
          d="M -100 700 Q 400 580, 700 650 T 1100 620 T 1600 680"
          fill="none"
          stroke="url(#route-grad-3)"
          strokeWidth="1.5"
          strokeDasharray="4 8"
          filter="url(#route-glow)"
        >
          <animate
            attributeName="stroke-dashoffset"
            from="0"
            to="-120"
            dur="10s"
            repeatCount="indefinite"
          />
        </path>

        {/* Dotted route — dashed airplane path */}
        <path
          d="M 100 300 Q 400 200, 700 280 T 1300 250"
          fill="none"
          stroke="#10B981"
          strokeWidth="1"
          strokeDasharray="2 6"
          opacity="0.15"
        >
          <animate
            attributeName="stroke-dashoffset"
            from="0"
            to="-80"
            dur="5s"
            repeatCount="indefinite"
          />
        </path>

        {/* Floating particles — small dots drifting */}
        <circle cx="200" cy="150" r="3" fill="#10B981" opacity="0.2">
          <animate attributeName="cy" values="150;130;150" dur="4s" repeatCount="indefinite" />
          <animate attributeName="opacity" values="0.2;0.4;0.2" dur="4s" repeatCount="indefinite" />
        </circle>
        <circle cx="500" cy="250" r="2" fill="#34D399" opacity="0.15">
          <animate attributeName="cy" values="250;220;250" dur="5s" repeatCount="indefinite" />
          <animate attributeName="opacity" values="0.15;0.3;0.15" dur="5s" repeatCount="indefinite" />
        </circle>
        <circle cx="800" cy="180" r="2.5" fill="#059669" opacity="0.2">
          <animate attributeName="cy" values="180;160;180" dur="6s" repeatCount="indefinite" />
          <animate attributeName="opacity" values="0.2;0.35;0.2" dur="6s" repeatCount="indefinite" />
        </circle>
        <circle cx="1100" cy="300" r="2" fill="#10B981" opacity="0.15">
          <animate attributeName="cy" values="300;280;300" dur="4.5s" repeatCount="indefinite" />
          <animate attributeName="opacity" values="0.15;0.3;0.15" dur="4.5s" repeatCount="indefinite" />
        </circle>
        <circle cx="350" cy="500" r="2.5" fill="#34D399" opacity="0.2">
          <animate attributeName="cy" values="500;480;500" dur="5.5s" repeatCount="indefinite" />
          <animate attributeName="opacity" values="0.2;0.35;0.2" dur="5.5s" repeatCount="indefinite" />
        </circle>
        <circle cx="650" cy="600" r="3" fill="#10B981" opacity="0.15">
          <animate attributeName="cy" values="600;570;600" dur="7s" repeatCount="indefinite" />
          <animate attributeName="opacity" values="0.15;0.3;0.15" dur="7s" repeatCount="indefinite" />
        </circle>
        <circle cx="950" cy="550" r="2" fill="#059669" opacity="0.2">
          <animate attributeName="cy" values="550;530;550" dur="4s" repeatCount="indefinite" />
          <animate attributeName="opacity" values="0.2;0.35;0.2" dur="4s" repeatCount="indefinite" />
        </circle>
        <circle cx="1250" cy="650" r="2.5" fill="#34D399" opacity="0.15">
          <animate attributeName="cy" values="650;620;650" dur="6s" repeatCount="indefinite" />
          <animate attributeName="opacity" values="0.15;0.3;0.15" dur="6s" repeatCount="indefinite" />
        </circle>

        {/* Airplane traveling along route 1 */}
        <g>
          <g transform="translate(0, 0)">
            <path
              d="M 0 0 L 8 -3 L 6 -1 L 12 -1 L 14 -3 L 16 -3 L 14 0 L 16 3 L 14 3 L 12 1 L 6 1 L 8 3 Z"
              fill="#10B981"
              opacity="0.3"
              transform="scale(0.6)"
            />
            <animateMotion
              dur="12s"
              repeatCount="indefinite"
              path="M -100 200 Q 300 80, 600 180 T 1200 150 T 1600 120"
            />
          </g>
        </g>

        {/* Airplane traveling along route 2 */}
        <g>
          <g>
            <path
              d="M 0 0 L 8 -3 L 6 -1 L 12 -1 L 14 -3 L 16 -3 L 14 0 L 16 3 L 14 3 L 12 1 L 6 1 L 8 3 Z"
              fill="#059669"
              opacity="0.25"
              transform="scale(0.5)"
            />
            <animateMotion
              dur="15s"
              repeatCount="indefinite"
              path="M -100 450 Q 250 350, 550 420 T 900 380 T 1300 440 T 1600 400"
            />
          </g>
        </g>
      </svg>

      {/* Soft gradient blobs for depth */}
      <div className="animated-bg__blob animated-bg__blob--1" />
      <div className="animated-bg__blob animated-bg__blob--2" />
    </div>
  );
}
