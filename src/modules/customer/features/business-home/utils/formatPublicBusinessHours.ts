import { PUBLIC_BUSINESS_SCHEDULE } from "@/constants";

/** Stored HH:mm already belongs to the business zone. UTC is only a locale-formatting anchor. */
export const formatPublicBusinessHour = (
  wallTime: string,
  language: string,
): string =>
  new Intl.DateTimeFormat(language, {
    hour: "numeric",
    minute: "2-digit",
    timeZone: PUBLIC_BUSINESS_SCHEDULE.UTC_TIME_ZONE,
  }).format(
    new Date(
      `${PUBLIC_BUSINESS_SCHEDULE.REFERENCE_MONDAY}T${wallTime}:00.000Z`,
    ),
  );

/** Render weekday names without consulting the device timezone. */
export const formatPublicBusinessWeekday = (
  dayIndex: number,
  language: string,
): string =>
  new Intl.DateTimeFormat(language, {
    timeZone: PUBLIC_BUSINESS_SCHEDULE.UTC_TIME_ZONE,
    weekday: "long",
  }).format(
    new Date(
      Date.parse(`${PUBLIC_BUSINESS_SCHEDULE.REFERENCE_MONDAY}T00:00:00.000Z`) +
        dayIndex * PUBLIC_BUSINESS_SCHEDULE.DAY_MILLISECONDS,
    ),
  );
