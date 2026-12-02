import type { Nullable } from "@/types";
import type { BusinessStatus } from "./BusinessStatus.constants";
import type { PublicBusinessHours } from "./PublicBusinessHours.model";
import type { SocialNetwork } from "./SocialNetwork.constants";

/** Public link displayed for a business profile. */
export interface SocialLink {
  /** Supported social network represented by the link. */
  network: SocialNetwork;
  /** Public HTTPS address for the social profile. */
  url: string;
}

/**
 * Public business information contract.
 * @property {Nullable<string>} [currency] - Optional configured currency.
 * @typedef {Object} BusinessPublicProfile
 * @property {Nullable<PublicBusinessHours>} [businessHours] - Optional validated read-only schedule.
 * @property {Nullable<string>} [timeZone] - Optional explicitly configured IANA zone.
 * @property {Nullable<string>} contactEmail - Optional public email.
 * @property {Nullable<string>} contactPhone - Optional public phone.
 * @property {Nullable<string>} description - Optional public description.
 * @property {string} id - Business identifier.
 * @property {Nullable<string>} logoUrl - Optional public logo.
 * @property {string} name - Public name.
 * @property {string} slug - Immutable public URL segment.
 * @property {SocialLink[]} socialLinks - Public social links.
 * @property {BusinessStatus} status - Business lifecycle status.
 */
export interface BusinessPublicProfile {
  /** Configured currency is optional; never inferred. */
  currency?: Nullable<string>;
  /** Optional validated opening hours from the KAN-64 contract. */
  businessHours?: Nullable<PublicBusinessHours>;
  /** Explicit IANA timezone of the business. */
  timeZone?: Nullable<string>;
  /** Optional email displayed to customers. */
  contactEmail: Nullable<string>;
  /** Optional phone number displayed to customers. */
  contactPhone: Nullable<string>;
  /** Optional public description of the business. */
  description: Nullable<string>;
  /** Firestore identifier of the business. */
  id: string;
  /** Optional public URL of the business logo. */
  logoUrl: Nullable<string>;
  /** Public business name. */
  name: string;
  /** Immutable public URL segment. */
  slug: string;
  /** Configured public social links. */
  socialLinks: SocialLink[];
  /** Current lifecycle status of the business. */
  status: BusinessStatus;
}
