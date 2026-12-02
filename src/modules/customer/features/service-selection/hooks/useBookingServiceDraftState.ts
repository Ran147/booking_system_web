import { useMemo, useState } from "react";
import type { Nullable, PageCursor } from "@/types";
import type { ServiceSelectionDraftContextValue } from "../context/ServiceSelectionDraftContext";
import type { ServiceSelectionDraft } from "../models";
export const useBookingServiceDraftState =
  (): ServiceSelectionDraftContextValue => {
    const [draft, setDraft] = useState<Nullable<ServiceSelectionDraft>>(null);
    const [cursors, setCursors] = useState<readonly PageCursor[]>([]);
    return useMemo(
      () => ({ draft, setDraft, cursors, setCursors }),
      [draft, cursors],
    );
  };
