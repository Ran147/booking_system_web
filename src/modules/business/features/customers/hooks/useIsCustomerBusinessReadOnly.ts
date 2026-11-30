import { useBusinessGateQuery } from "@/modules/business/layout/api";
import { CUSTOMER_READ_ONLY_BUSINESS_STATUSES } from "../constants";

/**
 * El negocio esta `inactive` o `suspended`: se leen los clientes pero no se
 * cambian (KAN-49). El estado ya esta en cache por la puerta de estado del
 * layout (spec KAN-89, D6).
 * @param {string} businessId - Negocio de la sesion.
 * @returns {boolean}
 */
export const useIsCustomerBusinessReadOnly = (businessId: string): boolean => {
  const businessStatus = useBusinessGateQuery(businessId).data?.status;
  return CUSTOMER_READ_ONLY_BUSINESS_STATUSES.some(
    (readOnlyStatus) => readOnlyStatus === businessStatus,
  );
};
