import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { Image } from "@/components/common";
import { DEFAULT_LANGUAGE, I18N_NAMESPACE } from "@/constants";
import type { Nullable } from "@/types";
import type { PublicServiceDetail } from "../models";
import {
  formatDetailDuration,
  formatDetailPrice,
} from "../utils/formatPublicServiceDetail";

interface PublicServiceDetailContentProps {
  readonly currency: Nullable<string>;
  readonly service: PublicServiceDetail;
}

/** Existing KAN-114 presentation, composed inside the shared modal. */
export const PublicServiceDetailContent = ({
  currency,
  service,
}: PublicServiceDetailContentProps): ReactElement => {
  const { i18n, t } = useTranslation(I18N_NAMESPACE.CUSTOMER);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      {service.imageUrl ? (
        <Image
          alt={t("businessHome.details.imageAlt", {
            serviceName: service.name,
          })}
          className="max-h-64 w-full rounded-lg object-cover"
          src={service.imageUrl}
        />
      ) : null}
      {service.description ? (
        <p className="break-words whitespace-pre-wrap">{service.description}</p>
      ) : null}
      <dl className="grid grid-cols-2 gap-2">
        <dt>{t("businessHome.details.price")}</dt>
        <dd className="break-words">
          {formatDetailPrice(
            service.priceInCents,
            currency,
            i18n.resolvedLanguage ?? DEFAULT_LANGUAGE,
            t("businessHome.catalog.currencyUnavailable"),
          )}
        </dd>
        <dt>{t("businessHome.details.durationLabel")}</dt>
        <dd>{formatDetailDuration(service.durationMinutes, t)}</dd>
      </dl>
    </div>
  );
};
