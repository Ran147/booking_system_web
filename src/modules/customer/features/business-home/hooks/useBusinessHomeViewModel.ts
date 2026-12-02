import { useTranslation } from "react-i18next";
import { useOutletContext } from "react-router";
import { DEFAULT_LANGUAGE, I18N_NAMESPACE } from "@/constants";
import { BUSINESS_STATUS, BUSINESS_WEEKDAYS } from "@/domain";
import type { CustomerOutletContext } from "@/modules/customer/layout/models";
import type { BusinessHomeViewModel } from "../models";
import {
  formatPublicBusinessHour,
  formatPublicBusinessWeekday,
} from "../utils/formatPublicBusinessHours";

/** Builds the public identity view from data already loaded by CustomerLayout. */
export const useBusinessHomeViewModel = (): BusinessHomeViewModel => {
  const { i18n, t } = useTranslation(I18N_NAMESPACE.CUSTOMER);
  const language = i18n.resolvedLanguage ?? DEFAULT_LANGUAGE;
  const {
    businessProfile,
    hasBusinessIdentityInHeader = false,
    hasUnavailableNoticeInLayout = false,
  } = useOutletContext<CustomerOutletContext>();

  return {
    businessProfile,
    openingHours:
      businessProfile.businessHours && businessProfile.timeZone
        ? BUSINESS_WEEKDAYS.map((day, index) => ({
            day,
            label: formatPublicBusinessWeekday(index, language),
            ranges: (businessProfile.businessHours?.[day] ?? []).map((range) =>
              t("businessHome.hours.range", {
                closesAt: formatPublicBusinessHour(range.closesAt, language),
                opensAt: formatPublicBusinessHour(range.opensAt, language),
              }),
            ),
          }))
        : [],
    timeZone: businessProfile.timeZone ?? null,
    pageTitle: hasBusinessIdentityInHeader
      ? t("businessHome.business.informationTitle")
      : businessProfile.name,
    showBusinessLogo:
      !hasBusinessIdentityInHeader && Boolean(businessProfile.logoUrl),
    isUnavailable:
      !hasUnavailableNoticeInLayout &&
      (businessProfile.status === BUSINESS_STATUS.INACTIVE ||
        businessProfile.status === BUSINESS_STATUS.SUSPENDED),
  };
};
