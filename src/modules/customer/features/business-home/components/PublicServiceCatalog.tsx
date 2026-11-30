import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { I18N_NAMESPACE } from "@/constants";
import { PublicServiceCard } from "./PublicServiceCard";
import type { PublicServiceCatalogProps } from "../models/PublicServiceCatalog.model";

export const PublicServiceCatalog = ({
  onServiceClick,
  currency,
  services,
}: PublicServiceCatalogProps): ReactElement => {
  const { t } = useTranslation(I18N_NAMESPACE.CUSTOMER);
  return (
    <ul
      aria-label={t("businessHome.catalog.label")}
      className="grid list-none gap-5 p-0 md:grid-cols-2 lg:grid-cols-3"
    >
      {services.map((service) => (
        <li className="min-w-0" key={service.id}>
          <PublicServiceCard
            currency={currency}
            onServiceClick={onServiceClick}
            service={service}
          />
        </li>
      ))}
    </ul>
  );
};
