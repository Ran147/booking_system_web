import { z } from "zod";
import { BUSINESS_PROFILE } from "@/constants";
import { BUSINESS_STATUS } from "./BusinessStatus.constants";
import {
  PublicBusinessHoursDocumentSchema,
  PublicBusinessTimeZoneSchema,
} from "./PublicBusinessHoursDocument.schema";
import { SOCIAL_NETWORK } from "./SocialNetwork.constants";

const nullableStringSchema = z
  .string()
  .nullable()
  .optional()
  .transform((value) => value ?? null);

/** Validates one configured HTTPS social link. */
export const SocialLinkDocumentSchema = z.object({
  network: z.enum(SOCIAL_NETWORK),
  url: z.url().refine((url) => url.startsWith("https://")),
});

/** Validates the public fields stored in a Firestore business document. */
export const BusinessPublicProfileDocumentSchema = z.object({
  businessHours: PublicBusinessHoursDocumentSchema.nullish().catch(null),
  timeZone: PublicBusinessTimeZoneSchema.nullish().catch(null),
  contactEmail: nullableStringSchema,
  contactPhone: nullableStringSchema,
  currency: z.string().nullish().catch(null),
  description: nullableStringSchema,
  logoUrl: nullableStringSchema,
  name: z.string().min(1),
  slug: z.string().min(1),
  socialLinks: z
    .array(SocialLinkDocumentSchema)
    .max(BUSINESS_PROFILE.SOCIAL_LINK_MAX_COUNT)
    .nullish()
    .transform((links) => links ?? []),
  status: z.enum(BUSINESS_STATUS),
});
