import type { Nullable } from "@/types";

/** Accessible queries exposed by the KAN-112 public business page. */
export interface BusinessHomePageObject {
  readonly clickRetry: () => Promise<void>;
  readonly getHoursSection: () => HTMLElement;
  readonly getDayHours: (dayName: string) => HTMLElement;
  readonly getInformationHeading: () => HTMLElement;
  readonly getBusinessLogo: (accessibleName: string) => HTMLElement;
  readonly getUnavailableStatus: () => HTMLElement;
  readonly queryBusinessLogo: () => Nullable<HTMLElement>;
}
