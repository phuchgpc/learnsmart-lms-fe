/**
 * Brand assets (served from /public). Swap files there; dimensions keep the layout stable.
 */
export const brand = {
  /** Full logo (mark + wordmark) for light surfaces. */
  logo: {src: '/learnsmart-logo.svg', width: 244, height: 74},
  /** Full logo for dark surfaces (black / image overlays). */
  logoOnDark: {src: '/learnsmart-logo-white.svg', width: 355, height: 107},
  /** Square mark (also the favicon). */
  mark: {src: '/favicon.svg', width: 100, height: 100},
} as const;
