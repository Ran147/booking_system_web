import type { ViewState } from "@/constants";
import type { BusinessPublicProfile } from "@/domain";
import type { Nullable } from "@/types";

/**
 * Public business information contract.
 * @typedef {Object} CustomerLayoutViewModel
 * @property {Nullable<BusinessPublicProfile>} businessProfile - Profile for the current slug, without private fields.
 * @property {boolean} isBusinessUnavailable - Inactive or suspended business status.
 * @property {Function} retry - Retry the public-profile query.
 * @property {ViewState} viewState - Loading, error, empty or ready profile state.
 */
export interface CustomerLayoutViewModel {
  /** Business profile resolved from the slug in the current URL. */
  readonly businessProfile: Nullable<BusinessPublicProfile>;
  /** Whether the resolved business cannot currently accept bookings. */
  readonly isBusinessUnavailable: boolean;
  /** Retries the public profile request after a recoverable failure. */
  readonly retry: () => void;
  /** Current loading, error, empty or ready state of the public profile. */
  readonly viewState: ViewState;
}

/** Properties accepted by the customer portal navbar. */
export interface CustomerNavbarProps {
  readonly business?: Nullable<BusinessPublicProfile>;
}

/** Presentation state exposed by the customer navbar. */
export interface CustomerNavbarViewModel {
  readonly isBusinessHome: boolean;
  readonly isBookingCurrent: boolean;
  readonly isMyBookingsCurrent: boolean;
  readonly bookPath: Nullable<string>;
  readonly myBookingsPath: Nullable<string>;
  readonly businessHomePath: Nullable<string>;
  readonly businessName: Nullable<string>;
  readonly handleLogoError: () => void;
  readonly handleSignOut: () => Promise<void>;
  readonly isSessionLoading: boolean;
  readonly isSignedIn: boolean;
  readonly isSigningOut: boolean;
  readonly logoUrl: Nullable<string>;
  readonly signInPath: string;
}

/**
 * Public business information contract.
 * @typedef {Object} CustomerOutletContext
 * @property {boolean} [hasBusinessIdentityInHeader] - Layout owns business name and logo when true.
 * @property {boolean} [hasUnavailableNoticeInLayout] - Layout owns the unavailable notice when true.
 * @property {BusinessPublicProfile} businessProfile - Validated public profile reused by nested pages.
 */
export interface CustomerOutletContext {
  /** Lets an integrated Navbar own public identity without repeating the home logo/name. */
  readonly hasBusinessIdentityInHeader?: boolean;
  /** Lets the layout own the unavailable notice without duplicating it on the home page. */
  readonly hasUnavailableNoticeInLayout?: boolean;
  /** Business profile already resolved by the customer layout. */
  readonly businessProfile: BusinessPublicProfile;
}

export interface CustomerNavbarActionsProps {
  readonly businessHomePath?: Nullable<string>;
  readonly isBusinessHome?: boolean;
  readonly bookPath?: Nullable<string>;
  readonly isBookingCurrent?: boolean;
  readonly myBookingsPath?: Nullable<string>;
  readonly isMyBookingsCurrent?: boolean;
  readonly isSessionLoading: boolean;
  readonly isSignedIn: boolean;
  readonly isSigningOut: boolean;
  readonly onNavigate?: () => void;
  readonly onSignOut: () => Promise<void>;
  readonly signInPath: string;
}
