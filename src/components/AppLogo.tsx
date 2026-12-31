import './AppLogo.css'

type AppLogoProps = {
  size?: number
  className?: string
}

// Decorative only: geometry and hex fills mirror public/favicon.svg exactly.
// Never contributes to heading accessible names.
export default function AppLogo({ size = 44, className }: AppLogoProps) {
  return (
    <svg
      viewBox="0 0 64 64"
      width={size}
      height={size}
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <rect x="2" y="2" width="60" height="60" rx="16" fill="#d02010" />
      <rect x="16" y="16" width="14" height="14" rx="4" fill="#3fb1ea" />
      <rect x="34" y="16" width="14" height="14" rx="4" fill="#e5a323" />
      <rect x="16" y="34" width="14" height="14" rx="4" fill="#47be8b" />
      <rect x="34" y="34" width="14" height="14" rx="4" fill="#ffffff" />
    </svg>
  )
}
