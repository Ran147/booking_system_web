import { doc, getDocFromServer } from "firebase/firestore";
import { FIRESTORE_COLLECTION } from "@/constants";
import { firestore } from "@/services";
import { bookableBusinessDocumentSchema } from "./BookableBusinessDocument.schema";

/** Re-read the public business record; never rely only on previously rendered status. */
export const fetchIsBusinessBookable = async (
  businessId: string,
): Promise<boolean> => {
  const businessDocument = await getDocFromServer(
    doc(firestore, FIRESTORE_COLLECTION.BUSINESSES, businessId),
  );
  return (
    businessDocument.exists() &&
    bookableBusinessDocumentSchema.safeParse(businessDocument.data()).success
  );
};
