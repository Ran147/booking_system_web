import type { QueryDocumentSnapshot } from "firebase/firestore";
import { z } from "zod";
import { SERVICE_STATUS } from "@/domain";
import type { Nullable } from "@/types";
import type { PublicService } from "../models";

const PublicServiceDocumentSchema = z.object({
  description: z.string().nullish(),
  durationMinutes: z.number().int().positive(),
  name: z.string().min(1),
  priceInCents: z.number().int().nonnegative(),
  status: z.literal(SERVICE_STATUS.ACTIVE),
});

export const mapPublicService = (
  serviceDocument: QueryDocumentSnapshot,
): Nullable<PublicService> => {
  const result = PublicServiceDocumentSchema.safeParse(serviceDocument.data());
  if (!result.success) return null;
  const service = result.data;

  return {
    description: service.description?.trim() || null,
    durationMinutes: service.durationMinutes,
    id: serviceDocument.id,
    name: service.name,
    priceInCents: service.priceInCents,
  };
};
