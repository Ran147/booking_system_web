import type { TFunction } from "i18next";
import type { I18N_NAMESPACE } from "@/constants";
import type { Nullable } from "@/types";
import { formatPrice } from "@/utils/format";
import { PUBLIC_SERVICE_DETAIL } from "../constants";

export const formatDetailPrice = (
  priceInCents: number,
  currency: Nullable<string>,
  language: string,
  unavailableLabel: string,
): string => {
  const normalizedCurrency = currency?.trim();
  if (!normalizedCurrency) return unavailableLabel;

  try {
    return formatPrice(priceInCents, normalizedCurrency, language);
  } catch {
    return unavailableLabel;
  }
};

export const formatDetailDuration = (
  durationMinutes: number,
  t: TFunction<typeof I18N_NAMESPACE.CUSTOMER>,
): string => {
  if (durationMinutes < PUBLIC_SERVICE_DETAIL.MINUTES_PER_HOUR) {
    return t("businessHome.catalog.duration", { count: durationMinutes });
  }

  const hoursCount = Math.floor(
    durationMinutes / PUBLIC_SERVICE_DETAIL.MINUTES_PER_HOUR,
  );
  const remainingMinutes =
    durationMinutes % PUBLIC_SERVICE_DETAIL.MINUTES_PER_HOUR;
  const formattedHours = t("businessHome.details.durationHours", {
    count: hoursCount,
  });

  if (remainingMinutes === 0) return formattedHours;

  const formattedMinutes = t("businessHome.catalog.duration", {
    count: remainingMinutes,
  });

  return t("businessHome.details.durationHoursAndMinutes", {
    hours: formattedHours,
    minutes: formattedMinutes,
  });
};
