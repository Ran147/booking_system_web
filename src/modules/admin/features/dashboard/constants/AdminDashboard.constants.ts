export const CHART_METRIC = Object.freeze({
  BOOKINGS: "bookings",
  REVENUE: "revenue",
} as const);

export type ChartMetric = (typeof CHART_METRIC)[keyof typeof CHART_METRIC];

export const DASHBOARD_FILTER = Object.freeze({
  ALL_PLANS: "all",
  ALL_TIME: "all",
  LAST_30_DAYS: "30d",
  LAST_90_DAYS: "90d",
  LAST_180_DAYS: "180d",
} as const);

export type DashboardTimeframe =
  | typeof DASHBOARD_FILTER.ALL_TIME
  | typeof DASHBOARD_FILTER.LAST_30_DAYS
  | typeof DASHBOARD_FILTER.LAST_90_DAYS
  | typeof DASHBOARD_FILTER.LAST_180_DAYS;

export const DASHBOARD_LIMIT = Object.freeze({
  MONTHS_30D: 1,
  MONTHS_90D: 3,
  MONTHS_180D: 6,
  PERCENT_MULTIPLIER: 100,
  SKELETON_TILE_COUNT: 4,
} as const);

export const DASHBOARD_QUERY = Object.freeze({
  STALE_TIME_MS: 300_000,
} as const);

export const DASHBOARD_STORY_PULSE = Object.freeze({
  ATTENTION: "attention",
  CRITICAL: "critical",
  EMERGING: "emerging",
  HEALTHY: "healthy",
} as const);

export type DashboardStoryPulse =
  (typeof DASHBOARD_STORY_PULSE)[keyof typeof DASHBOARD_STORY_PULSE];

export const DASHBOARD_THRESHOLD = Object.freeze({
  HIGH_CANCELLATION_RATE_PERCENT: 25,
  STRONG_ACTIVE_RATE_PERCENT: 75,
  WARNING_ACTIVE_RATE_PERCENT: 50,
} as const);

export const DONUT_CHART = Object.freeze({
  CENTER: 64,
  CIRCUMFERENCE_MULTIPLIER: 2,
  LABEL_OFFSET_Y: 12,
  RADIUS: 46,
  STROKE_WIDTH: 14,
  VALUE_OFFSET_Y: 8,
  VIEW_BOX: "0 0 128 128",
} as const);

export const PROGRESS_BAR_SVG = Object.freeze({
  HEIGHT: 8,
  RADIUS: 4,
  VIEW_BOX: "0 0 100 8",
  WIDTH: 100,
} as const);

export const TREND_CHART = Object.freeze({
  BAR_RADIUS: 6,
  BAR_WIDTH: 34,
  HALF_DIVISOR: 2,
  HEIGHT: 220,
  IDLE_BAR_OPACITY: 0.45,
  LABEL_BOTTOM_OFFSET: 8,
  PADDING_BOTTOM: 34,
  PADDING_LEFT: 24,
  PADDING_RIGHT: 24,
  PADDING_TOP: 24,
  SELECTED_BAR_OPACITY: 0.95,
  WIDTH: 560,
} as const);
