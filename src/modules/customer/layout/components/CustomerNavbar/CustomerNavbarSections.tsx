import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { AppLink } from "@/components/common";
import { I18N_NAMESPACE } from "@/constants";
import type { CustomerNavbarActionsProps } from "@/modules/customer/layout/models";

type CustomerNavbarSectionsProps = Pick<
  CustomerNavbarActionsProps,
  | "businessHomePath"
  | "isBusinessHome"
  | "bookPath"
  | "isBookingCurrent"
  | "myBookingsPath"
  | "isMyBookingsCurrent"
  | "onNavigate"
>;

/** Renders only navigation sections; authentication stays in the session actions. */
export const CustomerNavbarSections = ({
  businessHomePath,
  isBusinessHome,
  bookPath,
  isBookingCurrent,
  myBookingsPath,
  isMyBookingsCurrent,
  onNavigate,
}: CustomerNavbarSectionsProps): ReactElement => {
  const { t } = useTranslation(I18N_NAMESPACE.CUSTOMER);
  return (
    <>
      {[
        {
          href: businessHomePath,
          current: isBusinessHome,
          label: t("layout.navbar.businessAction"),
        },
        {
          href: bookPath,
          current: isBookingCurrent,
          label: t("layout.navbar.bookAction"),
        },
        {
          href: myBookingsPath,
          current: isMyBookingsCurrent,
          label: t("layout.navbar.myBookingsAction"),
        },
      ].map((item) =>
        item.href ? (
          item.current ? (
            <span
              aria-current="page"
              className="inline-flex min-h-11 items-center whitespace-nowrap border-b-2 border-primary px-3 py-2 text-sm font-semibold text-foreground"
              key={item.href}
            >
              {item.label}
            </span>
          ) : (
            <AppLink
              className="inline-flex min-h-11 items-center whitespace-nowrap px-3 py-2 text-sm text-foreground/80 no-underline hover:text-foreground hover:no-underline focus-visible:no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground focus-visible:ring-offset-2 focus-visible:ring-offset-background motion-reduce:transition-none transition-colors"
              key={item.href}
              onClick={onNavigate}
              to={item.href}
            >
              {item.label}
            </AppLink>
          )
        ) : null,
      )}
    </>
  );
};
