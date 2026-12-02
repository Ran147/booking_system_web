import type { QueryDocumentSnapshot } from "firebase/firestore";
import { z } from "zod";
import { BOOKING_STATUS } from "@/domain";
import type { CustomerBookingItem } from "../models";

const timestampSchema = z.custom<{ toDate: () => Date }>(
  (value) =>
    typeof value === "object" &&
    value !== null &&
    typeof Reflect.get(value, "toDate") === "function",
);

// Only the booking fields the profile shows (spec KAN-90 D3).
const customerBookingDocumentSchema = z.object({
  serviceSnapshot: z.object({
    name: z.string(),
    priceInCents: z.number().int().nonnegative(),
  }),
  startsAt: timestampSchema,
  status: z.enum([
    BOOKING_STATUS.CANCELLED,
    BOOKING_STATUS.COMPLETED,
    BOOKING_STATUS.CONFIRMED,
    BOOKING_STATUS.NO_SHOW,
    BOOKING_STATUS.PENDING,
  ]),
});

export const mapCustomerBookingItem = (
  bookingDocument: QueryDocumentSnapshot,
): CustomerBookingItem => {
  const bookingData = customerBookingDocumentSchema.parse(
    bookingDocument.data(),
  );

  return {
    id: bookingDocument.id,
    priceInCents: bookingData.serviceSnapshot.priceInCents,
    serviceName: bookingData.serviceSnapshot.name,
    startsAt: bookingData.startsAt.toDate(),
    status: bookingData.status,
  };
};
