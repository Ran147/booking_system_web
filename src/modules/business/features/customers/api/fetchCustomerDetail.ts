import { doc, getDoc } from "firebase/firestore";
import { FIRESTORE_COLLECTION } from "@/constants";
import { firestore } from "@/services/firebase";
import type { Nullable } from "@/types";
import { mapCustomerDetail } from "./CustomerDocument.schema";
import type { CustomerDetail } from "../models";

/**
 * One customer of the session's business, or `null` when the record does not
 * exist there, including an id of another business (AC-KAN-90-03).
 */
export const fetchCustomerDetail = async (
  businessId: string,
  customerId: string,
): Promise<Nullable<CustomerDetail>> => {
  const customerSnapshot = await getDoc(
    doc(
      firestore,
      FIRESTORE_COLLECTION.BUSINESSES,
      businessId,
      FIRESTORE_COLLECTION.CUSTOMERS,
      customerId,
    ),
  );

  return customerSnapshot.exists() ? mapCustomerDetail(customerSnapshot) : null;
};
