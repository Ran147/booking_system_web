import { z } from "zod";
import { PUBLIC_BUSINESS_SCHEDULE } from "@/constants";

const publicTimeRangeSchema = z
  .object({
    closesAt: z.string().regex(PUBLIC_BUSINESS_SCHEDULE.TIME_PATTERN),
    opensAt: z.string().regex(PUBLIC_BUSINESS_SCHEDULE.TIME_PATTERN),
  })
  .refine((range) => range.opensAt < range.closesAt);

const publicDayHoursSchema = z
  .array(publicTimeRangeSchema)
  .max(PUBLIC_BUSINESS_SCHEDULE.MAX_RANGES_PER_DAY)
  .refine((ranges) =>
    ranges.every((range, index) => {
      const previousRange = ranges[index - 1];
      return !previousRange || previousRange.closesAt <= range.opensAt;
    }),
  );

/** Optional schedule validation must not hide a valid business identity. */
export const PublicBusinessHoursDocumentSchema = z
  .object({
    friday: publicDayHoursSchema.optional(),
    monday: publicDayHoursSchema.optional(),
    saturday: publicDayHoursSchema.optional(),
    sunday: publicDayHoursSchema.optional(),
    thursday: publicDayHoursSchema.optional(),
    tuesday: publicDayHoursSchema.optional(),
    wednesday: publicDayHoursSchema.optional(),
  })
  .refine((hours) => Object.keys(hours).length > 0);

const isBusinessTimeZone = (timeZone: string): boolean => {
  if (timeZone.startsWith("+") || timeZone.startsWith("-")) return false;
  try {
    new Intl.DateTimeFormat(undefined, { timeZone });
    return true;
  } catch {
    return false;
  }
};

/** Use only an explicitly configured, supported IANA timezone. */
export const PublicBusinessTimeZoneSchema = z
  .string()
  .trim()
  .min(1)
  .refine(isBusinessTimeZone);
