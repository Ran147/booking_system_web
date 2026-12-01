export const TOOLTIP_SIDE = Object.freeze({
  BOTTOM: "bottom",
  LEFT: "left",
  RIGHT: "right",
  TOP: "top",
} as const);

export const TOOLTIP_TIMING = Object.freeze({
  // Long enough not to flash while the pointer crosses a row of icons.
  OPEN_DELAY_MS: 300,
  SIDE_OFFSET_PX: 4,
} as const);
