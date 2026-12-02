/** Dedicated emulator configuration; never used by the production build. */
export const PRESENTATION = Object.freeze({
  AUTH_PORT: 59763,
  ENABLED: "true",
  FIRESTORE_PORT: 58763,
  FUNCTIONS_PORT: 55363,
  HOST: "127.0.0.1",
  PROJECT_ID: "demo-booking-system",
  SERVICE_COUNT: 23,
  SERVICE_PREFIX: "presentation-service-",
  STORAGE_PORT: 59863,
  VITE_PORT: 5263,
} as const);
