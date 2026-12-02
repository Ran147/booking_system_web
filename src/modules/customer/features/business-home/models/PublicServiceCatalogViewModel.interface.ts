import type { RefObject } from "react";
import type { ViewState } from "@/constants";
import type { Nullable, NullableRef } from "@/types";
import type { PublicService } from "./PublicService.interface";

/**
 * Public catalog contract; behavior is unchanged.
 * @typedef {PublicServiceCatalogViewModel} PublicServiceCatalogViewModel
 * @property {RefObject<NullableRef<HTMLHeadingElement>>} catalogHeadingReference Accessible heading focus target.
 * @property {RefObject<NullableRef<HTMLDivElement>>} catalogResultsReference Accessible results focus target.
 * @property {Nullable<string>} currency Configured business currency, without a fallback.
 * @property {Function} handleNextPage Advance using the next Firestore cursor.
 * @property {Function} handlePreviousPage Return to the previous cursor page.
 * @property {Function} handleRetry Retry the current catalog query.
 * @property {boolean} hasNextPage Whether another cursor page exists.
 * @property {boolean} hasPreviousPage Whether a previous page exists.
 * @property {number} pageNumber Current one-based page number.
 * @property {ReadonlyArray<PublicService>} services Valid public services on this page.
 * @property {number} totalCount Count of active source documents, including invalid DTOs.
 * @property {ViewState} viewState Catalog loading, error, empty or success state.
 */
export interface PublicServiceCatalogViewModel {
  readonly catalogHeadingReference: RefObject<NullableRef<HTMLHeadingElement>>;
  readonly catalogResultsReference: RefObject<NullableRef<HTMLDivElement>>;
  readonly currency: Nullable<string>;
  readonly handleNextPage: () => void;
  readonly handlePreviousPage: () => void;
  readonly handleRetry: () => void;
  readonly hasNextPage: boolean;
  readonly hasPreviousPage: boolean;
  readonly pageNumber: number;
  readonly services: readonly PublicService[];
  readonly totalCount: number;
  readonly viewState: ViewState;
}
