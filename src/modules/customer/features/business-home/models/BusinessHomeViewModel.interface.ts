import type { BusinessPublicProfile } from "@/domain";
import type { BusinessHoursSectionProps } from "./BusinessHoursSection.model";

/**
 * Public business information contract.
 * @typedef {Object} BusinessHomeViewModel
 * @property {BusinessPublicProfile} businessProfile - Public profile already loaded by CustomerLayout.
 * @property {string} pageTitle - Heading respecting identity ownership in the Navbar.
 * @property {boolean} showBusinessLogo - Whether the information section owns the logo.
 * @property {boolean} isUnavailable - Whether the page owns the unavailable notice.
 * @property {ReadonlyArray<PublicOpeningHoursDay>} openingHours - Localized business schedule rows.
 * @property {Nullable<string>} timeZone - Configured business IANA time zone.
 */
export interface BusinessHomeViewModel extends BusinessHoursSectionProps {
  /** Public profile resolved once by the customer layout. */
  readonly businessProfile: BusinessPublicProfile;
  /** Main heading, preserving a single business identity when a Navbar owns it. */
  readonly pageTitle: string;
  /** Whether this page owns the public logo presentation. */
  readonly showBusinessLogo: boolean;
  /** Whether the business is visible but cannot accept new bookings. */
  readonly isUnavailable: boolean;
}
