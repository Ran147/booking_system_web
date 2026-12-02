/** Public catalog policy; never change the global pagination default. */
export const PUBLIC_SERVICE_CATALOG = Object.freeze({
  PAGE_SIZE: 9,
  REDUCED_MOTION_QUERY: "(prefers-reduced-motion: reduce)",
  SCROLL_BLOCK: "start",
  SCROLL_INSTANT: "instant",
  SCROLL_SMOOTH: "smooth",
} as const);
