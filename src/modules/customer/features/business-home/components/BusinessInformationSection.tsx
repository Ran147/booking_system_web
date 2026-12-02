import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { Card, CardContent, Image } from "@/components/common";
import { I18N_NAMESPACE } from "@/constants";
import { BusinessHoursSection } from "./BusinessHoursSection";
import { useBusinessHomeViewModel } from "../hooks/useBusinessHomeViewModel";

export const BusinessInformationSection = (): ReactElement => {
  const { t } = useTranslation(I18N_NAMESPACE.CUSTOMER);
  const {
    businessProfile,
    isUnavailable,
    openingHours,
    pageTitle,
    showBusinessLogo,
    timeZone,
  } = useBusinessHomeViewModel();
  return (
    <section className="grid items-start gap-6 md:grid-cols-[minmax(0,1fr)_20rem] xl:grid-cols-[minmax(0,1fr)_22rem]">
      <Card className="overflow-hidden border-t-2 border-t-primary/60 bg-card text-card-foreground transition-none">
        <CardContent className="flex flex-col gap-5 p-6 sm:p-8">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            {pageTitle}
          </h1>
          {showBusinessLogo && businessProfile.logoUrl ? (
            <Image
              alt={t("businessHome.business.logoAlt", {
                businessName: businessProfile.name,
              })}
              className="size-24 rounded-xl border border-border bg-background object-contain p-2"
              src={businessProfile.logoUrl}
            />
          ) : null}
          {businessProfile.description ? (
            <p className="max-w-prose break-words whitespace-pre-wrap text-base leading-relaxed text-foreground/80">
              {businessProfile.description}
            </p>
          ) : null}
          {isUnavailable ? (
            <p
              className="rounded-lg border border-border bg-muted p-4 text-foreground/80"
              role="status"
            >
              {t("businessHome.business.unavailable")}
            </p>
          ) : null}
        </CardContent>
      </Card>
      <BusinessHoursSection openingHours={openingHours} timeZone={timeZone} />
    </section>
  );
};
