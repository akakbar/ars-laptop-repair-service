import { useId } from 'react'

interface BrandLogoProps {
  size?: number
}

/** Modern geometric brand mark for ARS Computer Repair Service. */
export default function BrandLogo({ size = 44 }: BrandLogoProps) {
  const gradId = useId()

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      style={{
        borderRadius: Math.round(size * 0.27),
        boxShadow: '0 8px 20px -4px rgba(0, 237, 100, 0.35)',
        flexShrink: 0,
      }}
    >
      <defs>
        <linearGradient id={gradId} x1="4" y1="2" x2="44" y2="46" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#3DFF9E" />
          <stop offset="55%" stopColor="#00E06B" />
          <stop offset="100%" stopColor="#009E5C" />
        </linearGradient>
      </defs>

      <rect width="48" height="48" rx="13" fill={`url(#${gradId})`} />
      <rect
        x="0.75"
        y="0.75"
        width="46.5"
        height="46.5"
        rx="12.25"
        stroke="rgba(255,255,255,0.38)"
        strokeWidth="1.5"
      />

      {/* Display chassis */}
      <rect x="10.5" y="12" width="27" height="19" rx="4.5" fill="#001E2B" />

      {/* Diagnostic pulse */}
      <path
        d="M15.5 21.5H19L21.5 16.5L25 26.5L27.5 21.5H32.5"
        stroke="#00ED64"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Stand */}
      <path
        d="M24 31V35.5M18 35.5H30"
        stroke="#001E2B"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
    </svg>
  )
}
