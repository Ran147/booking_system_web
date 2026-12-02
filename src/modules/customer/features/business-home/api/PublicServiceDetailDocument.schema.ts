import type { DocumentSnapshot } from "firebase/firestore";
import { z } from "zod";
import { SERVICE_STATUS } from "@/domain";
import type { Nullable } from "@/types";
import type { PublicServiceDetail } from "../models";

const publicServiceDetailDocumentSchema = z.object({
  description: z
    .string()
    .nullish()
    .transform((value) => value?.trim() ?? ""),
  durationMinutes: z.number().int().positive(),
  imageUrl: z
    .string()
    .nullish()
    .transform((value) => value?.trim() || null),
  name: z.string().min(1),
  priceInCents: z.number().int().nonnegative(),
  status: z.literal(SERVICE_STATUS.ACTIVE),
});

/** Project only public fields; inactive, invalid or missing documents are unavailable. */
export const mapPublicServiceDetail = (
  document: DocumentSnapshot,
): Nullable<PublicServiceDetail> => {
  if (!document.exists()) return null;
  const result = publicServiceDetailDocumentSchema.safeParse(document.data());
  if (!result.success) return null;
  return {
    description: result.data.description,
    durationMinutes: result.data.durationMinutes,
    id: document.id,
    imageUrl: result.data.imageUrl,
    name: result.data.name,
    priceInCents: result.data.priceInCents,
  };
};
