import type { RefObject } from "react";
import type { ViewState } from "@/constants";
import type { Nullable, NullableRef } from "@/types";
import type { PublicService } from "./PublicService.interface";

/** Catalog state; detail selection remains owned by KAN-114. */
export interface BusinessHomeViewModel {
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
