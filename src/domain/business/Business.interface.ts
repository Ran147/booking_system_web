import type { Nullable } from "@/types";
import type { BusinessStatus } from "./BusinessStatus.constants";
import type { SocialNetwork } from "./SocialNetwork.constants";

/** Public link displayed for a business profile. */
export interface SocialLink {
  /** Supported social network represented by the link. */
  network: SocialNetwork;
  /** Public HTTPS address for the social profile. */
  url: string;
}

/**
 * Public-facing fields loaded from a business document.
 * @typedef {BusinessPublicProfile} BusinessPublicProfile
 * @property {Nullable<string>} [currency] Optional configured ISO currency.
 * @property {Nullable<string>} contactEmail Optional public contact email.
 * @property {Nullable<string>} contactPhone Optional public contact phone.
 * @property {Nullable<string>} description Optional public description.
 * @property {string} id Business Firestore identifier.
 * @property {Nullable<string>} logoUrl Optional public logo URL.
 * @property {string} name Public business name.
 * @property {string} slug Immutable public URL segment.
 * @property {SocialLink[]} socialLinks Configured public social links.
 * @property {BusinessStatus} status Business lifecycle status.
 */
export interface BusinessPublicProfile {
  /** Optional configured ISO currency; never inferred. */
  currency?: Nullable<string>;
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
