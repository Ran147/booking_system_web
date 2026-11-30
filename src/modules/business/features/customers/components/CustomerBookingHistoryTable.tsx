import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import {
  StatusBadge,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/common";
import { I18N_NAMESPACE } from "@/constants";
import { BOOKING_STATUS_TONE } from "@/domain";
import type { CustomerBookingRow } from "../models";

interface CustomerBookingHistoryTableProps {
  readonly rows: readonly CustomerBookingRow[];
}

export const CustomerBookingHistoryTable = ({
  rows,
}: CustomerBookingHistoryTableProps): ReactElement => {
  const { t } = useTranslation([
    I18N_NAMESPACE.BUSINESS,
    I18N_NAMESPACE.COMMON,
  ]);

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>
            {t("business:customers.profile.historyColumns.date")}
          </TableHead>
          <TableHead>
            {t("business:customers.profile.historyColumns.service")}
          </TableHead>
          <TableHead>
            {t("business:customers.profile.historyColumns.price")}
          </TableHead>
          <TableHead>
            {t("business:customers.profile.historyColumns.status")}
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) => (
          <TableRow key={row.id}>
            <TableCell>{row.formattedDate}</TableCell>
            <TableCell>{row.serviceName}</TableCell>
            <TableCell>{row.formattedPrice}</TableCell>
            <TableCell>
              <StatusBadge tone={BOOKING_STATUS_TONE[row.status]}>
                {t(`common:bookingStatus.${row.status}`)}
              </StatusBadge>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
};
