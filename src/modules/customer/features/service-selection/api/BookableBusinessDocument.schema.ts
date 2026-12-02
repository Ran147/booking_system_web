import { z } from "zod";
import { BUSINESS_STATUS } from "@/domain";

/** Only the business lifecycle status is needed before handing off selection. */
export const bookableBusinessDocumentSchema = z.object({
  status: z.literal(BUSINESS_STATUS.ACTIVE),
});
