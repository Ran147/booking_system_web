import { Sparkles } from "lucide-react";
import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  StatusBadge,
} from "@/components/common";
import { I18N_NAMESPACE } from "@/constants";
import type { DashboardStorytellingView } from "../models";

/**
 * Propiedades del banner narrativo de Data Storytelling del SaaS.
 */
export interface PlatformStorytellingBannerProps {
  readonly storytelling: DashboardStorytellingView;
}

export const PlatformStorytellingBanner = ({
  storytelling,
}: PlatformStorytellingBannerProps): ReactElement => {
  const { t } = useTranslation(I18N_NAMESPACE.ADMIN);

  return (
    <section
      aria-labelledby="dashboard-storytelling-heading"
      className="admin-dashboard-section"
    >
      <Card className="border-primary/30 bg-card">
        <CardHeader className="gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-xs font-semibold tracking-wider text-primary uppercase">
              <Sparkles aria-hidden="true" className="h-4 w-4" />
              {t("dashboard.storytelling.eyebrow")}
            </span>
            <StatusBadge tone={storytelling.pulseTone}>
              {storytelling.pulseLabel}
            </StatusBadge>
          </div>
          <CardTitle
            className="text-xl text-foreground"
            id="dashboard-storytelling-heading"
          >
            {storytelling.headline}
          </CardTitle>
          <p className="text-sm leading-relaxed text-muted-foreground">
            {storytelling.narrative}
          </p>
        </CardHeader>

        <CardContent>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {storytelling.highlights.map((highlight) => (
              <article
                className="flex flex-col justify-between gap-2 rounded-lg border border-border bg-background/60 p-4"
                key={highlight.id}
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-foreground">
                    {highlight.title}
                  </h3>
                  <StatusBadge tone={highlight.tone}>
                    {highlight.metricLabel}
                  </StatusBadge>
                </div>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {highlight.description}
                </p>
              </article>
            ))}
          </div>
        </CardContent>
      </Card>
    </section>
  );
};
