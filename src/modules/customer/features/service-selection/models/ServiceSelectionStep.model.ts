import type { ViewState } from "@/constants";
import type { BusinessStatus } from "@/domain";
import type { Nullable, PageCursor } from "@/types";
import type { ServiceSelectionError } from "../constants";

/** Temporary selection owned by the containing flow, scoped to one customer and tenant. */
export interface ServiceSelectionDraft {
  readonly businessId: string;
  readonly serviceId: string;
  readonly userId: string;
}

/** Input contract for the reusable KAN-135 service-selection step. */
export interface ServiceSelectionStepProps {
  readonly initialCursors?: readonly PageCursor[];
  readonly onCursorStackChange?: (cursors: readonly PageCursor[]) => void;
  /** Business whose active services may be selected. */
  readonly businessId: string;
  /** Current business lifecycle status. */
  readonly businessStatus: BusinessStatus;
  /** ISO currency code when the business has configured one. */
  readonly currency: Nullable<string>;
  /** Restores progress after returning from another step; ignored outside its scope. */
  readonly initialSelection?: Nullable<ServiceSelectionDraft>;
  /** Notifies the containing flow to retain selection and invalidate downstream progress. */
  readonly onSelectionChange?: (
    selection: Nullable<ServiceSelectionDraft>,
  ) => void;
  /** Optional service preselected by the future KAN-116 entry point. */
  readonly initialServiceId?: string;
  /** Receives a service after it is revalidated against this business. */
  readonly onSelectionValidated: (serviceId: string) => void;
}

/** Accessible option rendered by the service single-select group. */
export interface ServiceSelectionOption {
  readonly description: string;
  readonly label: string;
  readonly value: string;
}

/** State and actions exposed by the KAN-135 ViewModel. */
export interface ServiceSelectionViewModel {
  readonly selectedServiceMessage: Nullable<string>;
  readonly canShowContinueAction: boolean;
  readonly handleContinue: () => Promise<void>;
  readonly handleNextPage: () => void;
  readonly handlePreviousPage: () => void;
  readonly handleRetry: () => void;
  readonly handleSelectService: (serviceId: string) => void;
  readonly hasNextPage: boolean;
  readonly hasPreviousPage: boolean;
  readonly isBusinessUnavailable: boolean;
  readonly isSelectionDisabled: boolean;
  readonly isValidatingSelection: boolean;
  readonly pageNumber: number;
  readonly selectedServiceId: string;
  readonly selectionError: Nullable<ServiceSelectionError>;
  readonly serviceOptions: readonly ServiceSelectionOption[];
  readonly totalCount: number;
  readonly viewState: ViewState;
}
