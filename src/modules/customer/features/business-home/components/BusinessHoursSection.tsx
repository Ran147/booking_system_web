import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { Card, CardContent, CardHeader } from "@/components/common";
import { I18N_NAMESPACE } from "@/constants";
import type { BusinessHoursSectionProps } from "../models";

export const BusinessHoursSection = ({
  openingHours,
  timeZone,
}: BusinessHoursSectionProps): ReactElement => {
  const { t } = useTranslation(I18N_NAMESPACE.CUSTOMER);
  return (
    <section aria-label={t("businessHome.hours.title")} className="min-w-0">
      <Card className="bg-card text-card-foreground transition-none">
        <CardHeader className="pb-3">
          <h2 className="text-lg font-semibold">
            {t("businessHome.hours.title")}
          </h2>
        </CardHeader>
        <CardContent className="space-y-3">
          {openingHours.length ? (
            <dl className="divide-y divide-border">
              {openingHours.map((day) => (
                <div
                  className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 py-1.5 text-sm"
                  key={day.day}
                >
                  <dt className="font-medium text-foreground">{day.label}</dt>
                  <dd className="text-right text-foreground/80">
                    {day.ranges.length ? (
                      <ul className="space-y-1">
                        {day.ranges.map((range) => (
                          <li key={range}>{range}</li>
                        ))}
                      </ul>
                    ) : (
                      t("businessHome.hours.closed")
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          ) : (
            <p className="text-right text-foreground/80">
              {t("businessHome.hours.unavailable")}
            </p>
          )}
          {timeZone ? (
            <p className="break-words border-t border-border pt-3 text-xs leading-relaxed text-foreground/80">
              {t("businessHome.hours.timeZone", {
                interpolation: { escapeValue: false },
                timeZone,
              })}
            </p>
          ) : null}
        </CardContent>
      </Card>
    </section>
  );
};
