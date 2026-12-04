import { useTranslation } from "react-i18next";
import { APP_TIME_ZONE } from "@/constants";
import { useCurrentBusiness } from "@/modules/auth";
import { useBusinessGateQuery } from "@/modules/business/layout/api";
import { formatDateTime } from "@/utils";
import type { CustomerDetail, CustomerStatusHistoryRow } from "../models";

/**
 * El historial de estados del perfil (AC-KAN-94-05): cada bloqueo y
 * desbloqueo con su nota, del mas nuevo al mas viejo, con la fecha en la zona
 * del negocio. Viene en el documento del cliente; no se pagina (KAN-93 D6).
 * @param {CustomerDetail} customer - Cliente del perfil.
 * @returns {readonly CustomerStatusHistoryRow[]}
 */
export const useCustomerStatusHistoryViewModel = (
  customer: CustomerDetail,
): readonly CustomerStatusHistoryRow[] => {
  const { businessId } = useCurrentBusiness();
  const { i18n } = useTranslation();
  const timeZone =
    useBusinessGateQuery(businessId).data?.timeZone ?? APP_TIME_ZONE.COSTA_RICA;

  return [...(customer.statusHistory ?? [])]
    .map((change, index) => ({ change, index }))
    .sort(
      (first, second) =>
        second.change.changedAt.getTime() - first.change.changedAt.getTime(),
    )
    .map(({ change, index }) => ({
      formattedDate: formatDateTime(change.changedAt, timeZone, i18n.language),
      // The array only grows at the end, so its position is a stable key.
      key: String(index),
      note: change.note,
      status: change.status,
    }));
};
