import { z } from "zod";
import { SERVICE_STATUS } from "@/domain";
/** Single schema shared by catalog reads and server revalidation. */
export const bookableServiceDocumentSchema = z.object({
  durationMinutes: z.number().int().positive(),
  name: z.string().min(1),
  priceInCents: z.number().int().nonnegative(),
  status: z.literal(SERVICE_STATUS.ACTIVE),
});
