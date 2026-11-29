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
import { CUSTOMER_STATUS_TONE } from "@/domain";
import type { CustomerListItem } from "../models";

interface CustomerListTableProps {
  readonly items: readonly CustomerListItem[];
}

export const CustomerListTable = ({
  items,
}: CustomerListTableProps): ReactElement => {
  const { t } = useTranslation([
    I18N_NAMESPACE.BUSINESS,
    I18N_NAMESPACE.COMMON,
  ]);
  const missingValue = t("business:customers.list.missingValue");

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>
            {t("business:customers.list.tableColumns.name")}
          </TableHead>
          <TableHead>
            {t("business:customers.list.tableColumns.phone")}
          </TableHead>
          <TableHead>
            {t("business:customers.list.tableColumns.email")}
          </TableHead>
          <TableHead>
            {t("business:customers.list.tableColumns.status")}
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {items.map((item) => (
          <TableRow key={item.id}>
            <TableCell className="font-medium">
              {item.fullName ?? missingValue}
            </TableCell>
            <TableCell>{item.phone ?? missingValue}</TableCell>
            <TableCell>{item.email ?? missingValue}</TableCell>
            <TableCell>
              <StatusBadge tone={CUSTOMER_STATUS_TONE[item.status]}>
                {t(`common:customerStatus.${item.status}`)}
              </StatusBadge>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
};
