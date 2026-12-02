import { useState } from "react";
import { generatePath, matchPath, useLocation } from "react-router";
import { ROUTE_PATH } from "@/constants";
import type { BusinessPublicProfile } from "@/domain";
import {
  buildSignInPath,
  SESSION_STATUS,
  useSession,
  useSignOut,
} from "@/modules/auth";
import type { Nullable } from "@/types";
import type { CustomerNavbarViewModel } from "../models";

const readTrimmedValue = (value?: Nullable<string>): Nullable<string> => {
  const trimmedValue = value?.trim();
  return trimmedValue ? trimmedValue : null;
};

/** Builds the business identity shown in the customer navbar. */
export const useCustomerNavbarViewModel = (
  business?: Nullable<BusinessPublicProfile>,
): CustomerNavbarViewModel => {
  const location = useLocation();
  const session = useSession();
  const signOut = useSignOut();
  const businessName = readTrimmedValue(business?.name);
  const sourceLogoUrl = readTrimmedValue(business?.logoUrl);
  const [failedLogoUrl, setFailedLogoUrl] = useState<Nullable<string>>(null);
  const [isSigningOut, setIsSigningOut] = useState(false);

  const handleSignOut = async (): Promise<void> => {
    setIsSigningOut(true);
    await signOut();
  };

  const homePath = business
    ? generatePath(ROUTE_PATH.CUSTOMER.ROOT, { businessSlug: business.slug })
    : null;
  const matches = (route: string, end = true): boolean =>
    Boolean(
      homePath &&
      matchPath({ path: `${homePath}/${route}`, end }, location.pathname),
    );
  return {
    isBusinessHome: Boolean(
      homePath && matchPath({ path: homePath, end: true }, location.pathname),
    ),
    isBookingCurrent: [
      ROUTE_PATH.CUSTOMER.BOOK,
      ROUTE_PATH.CUSTOMER.BOOK_SERVICE,
      ROUTE_PATH.CUSTOMER.BOOK_CONFIRM,
      ROUTE_PATH.CUSTOMER.BOOK_DONE,
    ].some((route) => matches(route)),
    bookPath: homePath ? `${homePath}/${ROUTE_PATH.CUSTOMER.BOOK}` : null,
    isMyBookingsCurrent: [
      ROUTE_PATH.CUSTOMER.MY_BOOKINGS,
      ROUTE_PATH.CUSTOMER.BOOKING_DETAIL,
    ].some((route) => matches(route)),
    myBookingsPath: homePath
      ? `${homePath}/${ROUTE_PATH.CUSTOMER.MY_BOOKINGS}`
      : null,
    businessHomePath:
      businessName && business
        ? generatePath(ROUTE_PATH.CUSTOMER.ROOT, {
            businessSlug: business.slug,
          })
        : null,
    businessName,
    handleLogoError: (): void => {
      setFailedLogoUrl(sourceLogoUrl);
    },
    handleSignOut,
    isSessionLoading: session.status === SESSION_STATUS.LOADING,
    isSignedIn: session.status === SESSION_STATUS.SIGNED_IN,
    isSigningOut,
    logoUrl: failedLogoUrl === sourceLogoUrl ? null : sourceLogoUrl,
    signInPath: buildSignInPath(`${location.pathname}${location.search}`),
  };
};
