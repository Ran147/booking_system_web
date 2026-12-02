import { z } from "zod";
import type { PlatformMetrics } from "../models";

const nonNegativeIntSchema = z.number().int().nonnegative();

const businessStatusBreakdownSchema = z.object({
  active: nonNegativeIntSchema,
  inactive: nonNegativeIntSchema,
  pending: nonNegativeIntSchema,
  rejected: nonNegativeIntSchema,
  suspended: nonNegativeIntSchema,
  total: nonNegativeIntSchema,
});

const bookingStatusBreakdownSchema = z.object({
  cancelled: nonNegativeIntSchema,
  completed: nonNegativeIntSchema,
  confirmed: nonNegativeIntSchema,
  noShow: nonNegativeIntSchema,
  pending: nonNegativeIntSchema,
});

const monthlyTrendPointSchema = z.object({
  bookingsCount: nonNegativeIntSchema,
  monthKey: z.string().min(1),
  newBusinessesCount: nonNegativeIntSchema,
  revenueInCents: nonNegativeIntSchema,
});

const planPerformanceMetricSchema = z.object({
  activeBusinessesCount: nonNegativeIntSchema,
  bookingsCount: nonNegativeIntSchema,
  planId: z.string().min(1),
  planName: z.string(),
  revenueInCents: nonNegativeIntSchema,
  totalBusinessesCount: nonNegativeIntSchema,
});

const topBusinessMetricSchema = z.object({
  bookingsCount: nonNegativeIntSchema,
  businessId: z.string().min(1),
  businessName: z.string(),
  planId: z.string().nullable(),
  planName: z.string(),
  revenueInCents: nonNegativeIntSchema,
  status: z.string(),
});

export const platformMetricsResponseSchema = z.object({
  activeBusinessesCount: nonNegativeIntSchema,
  bookingStatusBreakdown: bookingStatusBreakdownSchema,
  businessStatusBreakdown: businessStatusBreakdownSchema,
  computedAt: z.string().min(1),
  currency: z.string().min(1),
  monthlySeries: z.array(monthlyTrendPointSchema),
  planPerformance: z.array(planPerformanceMetricSchema),
  topBusinesses: z.array(topBusinessMetricSchema),
  totalBookingsCount: nonNegativeIntSchema,
  totalRevenueInCents: nonNegativeIntSchema,
});

export const parsePlatformMetricsResponse = (
  rawResponse: unknown,
): PlatformMetrics => platformMetricsResponseSchema.parse(rawResponse);
