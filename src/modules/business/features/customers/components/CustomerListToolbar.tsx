import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import {
  SearchInput,
  SelectField,
  type SelectFieldOption,
} from "@/components/common";
import { I18N_NAMESPACE, STRING } from "@/constants";
import { CUSTOMER_STATUS, type CustomerStatus } from "@/domain";
import { CUSTOMER_ALL_STATUS_FILTER } from "../constants";
import type { CustomerListFilters } from "../models";

interface CustomerListToolbarProps {
  readonly filters: CustomerListFilters;
  readonly onSearchChange: (searchTerm: string) => void;
  readonly onStatusFilterChange: (status: CustomerStatus | "") => void;
}

export const CustomerListToolbar = ({
  filters,
  onSearchChange,
  onStatusFilterChange,
}: CustomerListToolbarProps): ReactElement => {
  const { t } = useTranslation([
    I18N_NAMESPACE.BUSINESS,
    I18N_NAMESPACE.COMMON,
  ]);

  const statusOptions: SelectFieldOption[] = [
    {
      label: t("business:customers.list.statusFilterAll"),
      value: CUSTOMER_ALL_STATUS_FILTER,
    },
    {
      label: t("common:customerStatus.active"),
      value: CUSTOMER_STATUS.ACTIVE,
    },
    {
      label: t("common:customerStatus.blocked"),
      value: CUSTOMER_STATUS.BLOCKED,
    },
  ];

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
      <div className="w-full sm:max-w-sm">
        <SearchInput
          label={t("business:customers.list.searchLabel")}
          onValueChange={onSearchChange}
          value={filters.searchTerm}
        />
      </div>
      <div className="w-full sm:w-56">
        <SelectField
          label={t("business:customers.list.statusFilterLabel")}
          onChange={(event): void => {
            onStatusFilterChange(event.target.value as CustomerStatus | "");
          }}
          options={statusOptions}
          placeholder={STRING.EMPTY}
          value={filters.status}
        />
      </div>
    </div>
  );
};
