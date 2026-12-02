import { ArrowUpRight, Clock } from "lucide-react";
import { useId, type ReactElement } from "react";
import { useTranslation } from "react-i18next";
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/common";
import { DEFAULT_LANGUAGE, I18N_NAMESPACE } from "@/constants";
import { formatPrice } from "@/utils/format";
import type { PublicServiceCardProps } from "../models/PublicServiceCard.model";

/** A stretched native button makes the entire card one accessible modal action. */
export const PublicServiceCard = ({
  currency,
  onServiceClick,
  service,
}: PublicServiceCardProps): ReactElement => {
  const { i18n, t } = useTranslation(I18N_NAMESPACE.CUSTOMER);
  const descriptionId = useId();
  return (
    <Card
      className={
        onServiceClick
          ? "group relative flex h-full flex-col bg-card text-card-foreground transition-[background-color,border-color,box-shadow] duration-200 hover:border-primary/60 hover:bg-muted/40 hover:shadow-md focus-within:border-primary motion-reduce:transition-none"
          : "relative flex h-full flex-col bg-card text-card-foreground transition-none"
      }
    >
      <CardHeader className="flex-row items-start justify-between gap-4 pb-4">
        <CardTitle className="break-words text-lg leading-snug">
          {service.name}
        </CardTitle>
        {onServiceClick ? (
          <ArrowUpRight
            aria-hidden="true"
            className="mt-0.5 size-5 shrink-0 text-foreground/80 group-hover:text-primary group-focus-within:text-primary"
          />
        ) : null}
      </CardHeader>
      <CardContent className="flex flex-1 flex-col gap-5">
        {service.description ? (
          <p className="break-words whitespace-pre-wrap text-sm leading-relaxed text-foreground/80">
            {service.description}
          </p>
        ) : null}
        <div
          className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4 text-sm"
          id={descriptionId}
        >
          <span className="font-semibold text-foreground">
            {currency
              ? formatPrice(
                  service.priceInCents,
                  currency,
                  i18n.resolvedLanguage ?? DEFAULT_LANGUAGE,
                )
              : t("businessHome.catalog.currencyUnavailable")}
          </span>
          <span className="inline-flex items-center gap-1.5 text-foreground/80">
            <Clock aria-hidden="true" className="size-4" />
            {t("businessHome.catalog.duration", {
              count: service.durationMinutes,
            })}
          </span>
        </div>
      </CardContent>
      {onServiceClick ? (
        <Button
          ariaLabel={service.name}
          aria-describedby={descriptionId}
          aria-haspopup="dialog"
          className="absolute inset-0 z-10 h-full w-full rounded-xl bg-transparent p-0 hover:bg-transparent focus-visible:ring-foreground focus-visible:ring-offset-background motion-reduce:transition-none"
          onClick={() => onServiceClick(service.id)}
          variant="ghost"
        />
      ) : null}
    </Card>
  );
};
