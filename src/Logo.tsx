export const Logo = ({ size = 40, light = false }: { size?: number; light?: boolean }) => (
  <svg width={size} height={size} viewBox="0 0 48 48" aria-label="Logo Gestion de Boutique">
    <path d="M9 5h30l6 14H3z" fill="#2563EB" />
    <path d="M15 5h4l-1 14h-5zM25 5h4l1 14h-5zM35 5h3l4 14h-5z" fill="#fff" />
    <path d="M7 23v19h34V23" fill="none" stroke={light ? '#fff' : '#1E3A8A'} strokeWidth="3" />
    <rect x="12" y="28" width="10" height="14" fill="#2563EB" /><rect x="27" y="28" width="9" height="8" fill="#DBEAFE" />
  </svg>)
