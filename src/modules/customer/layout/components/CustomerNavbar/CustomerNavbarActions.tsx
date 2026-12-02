import { LogIn, LogOut } from "lucide-react";
import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import {
  APP_LINK_VARIANT,
  AppLink,
  Button,
  BUTTON_VARIANT,
} from "@/components";
import { I18N_NAMESPACE } from "@/constants";
import type { CustomerNavbarActionsProps } from "@/modules/customer/layout/models";
import type { Nullable } from "@/types";
import { CustomerNavbarSections } from "./CustomerNavbarSections";

export const CustomerNavbarActions = ({
  businessHomePath,
  isBusinessHome = false,
  bookPath,
  isBookingCurrent = false,
  isSessionLoading,
  isSignedIn,
  isSigningOut,
  myBookingsPath,
  isMyBookingsCurrent = false,
  onNavigate,
  onSignOut,
  signInPath,
}: CustomerNavbarActionsProps): Nullable<ReactElement> => {
  const { t } = useTranslation(I18N_NAMESPACE.CUSTOMER);

  if (isSessionLoading) return null;

  return (
    <div className="flex w-full flex-col gap-2 md:w-auto md:flex-row md:items-center">
      <CustomerNavbarSections
        businessHomePath={businessHomePath}
        isBusinessHome={isBusinessHome}
        bookPath={bookPath}
        isBookingCurrent={isBookingCurrent}
        myBookingsPath={myBookingsPath}
        isMyBookingsCurrent={isMyBookingsCurrent}
        onNavigate={onNavigate}
      />

      {isSignedIn ? (
        <Button
          className="md:w-auto"
          fullWidth
          isLoading={isSigningOut}
          leftIcon={LogOut}
          onClick={() => void onSignOut()}
          variant={BUTTON_VARIANT.OUTLINE}
        >
          {t("layout.navbar.signOutAction")}
        </Button>
      ) : (
        <AppLink
          className="w-full justify-center whitespace-nowrap no-underline hover:no-underline md:w-auto"
          onClick={onNavigate}
          to={signInPath}
          variant={APP_LINK_VARIANT.BUTTON}
        >
          <LogIn aria-hidden="true" className="size-4" />
          {t("layout.navbar.signInAction")}
        </AppLink>
      )}
    </div>
  );
};
