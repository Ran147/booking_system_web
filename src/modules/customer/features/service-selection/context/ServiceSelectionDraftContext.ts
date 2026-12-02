import { createContext } from "react";
import type { Nullable, PageCursor } from "@/types";
import type { ServiceSelectionDraft } from "../models";
/** Flow-local progress; never persisted or shared across users/tenants. */
export interface ServiceSelectionDraftContextValue {
  readonly cursors: readonly PageCursor[];
  readonly setCursors: (cursors: readonly PageCursor[]) => void;
  readonly draft: Nullable<ServiceSelectionDraft>;
  readonly setDraft: (draft: Nullable<ServiceSelectionDraft>) => void;
}
export const ServiceSelectionDraftContext =
  createContext<Nullable<ServiceSelectionDraftContextValue>>(null);
