import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { toast } from "@/components/common";
import {
  APP_TIME_ZONE,
  ERROR_MESSAGE_KEY,
  I18N_NAMESPACE,
  PAGINATION,
  STRING,
} from "@/constants";
import { useCursorPagination } from "@/hooks";
import { SESSION_STATUS, useCurrentBusiness, useSession } from "@/modules/auth";
import { useBusinessGateQuery } from "@/modules/business/layout/api";
import { mapFirebaseError } from "@/services/firebase";
import type { MutationError, Nullable } from "@/types";
import { formatDateTime, resolveViewState } from "@/utils";
import { useIsCustomerBusinessReadOnly } from "./useIsCustomerBusinessReadOnly";
import { useAddCustomerNoteMutation, useCustomerNotesQuery } from "../api";
import {
  CUSTOMER_NOTE_MESSAGE_KEY,
  DEFAULT_CUSTOMER_NOTE_VALUES,
} from "../constants";
import {
  customerNoteSchema,
  type CustomerNotesViewModel,
  type CustomerNoteValues,
} from "../models";

const toServerErrorKey = (error: MutationError): string =>
  error.messageKey === ERROR_MESSAGE_KEY.PERMISSION_DENIED
    ? CUSTOMER_NOTE_MESSAGE_KEY.READ_ONLY
    : `${I18N_NAMESPACE.COMMON}:${error.messageKey}`;

/**
 * Notas internas del cliente (KAN-92). El negocio sale siempre de la sesion;
 * si guardar falla, el texto se queda en el campo (AC-KAN-92-05).
 * @param {string} customerId - Cliente del perfil.
 * @returns {CustomerNotesViewModel}
 */
export const useCustomerNotesViewModel = (
  customerId: string,
): CustomerNotesViewModel => {
  const { businessId } = useCurrentBusiness();
  const session = useSession();
  const userId =
    session.status === SESSION_STATUS.SIGNED_IN ? session.userId : STRING.EMPTY;
  const { i18n, t } = useTranslation([I18N_NAMESPACE.BUSINESS]);
  const isReadOnly = useIsCustomerBusinessReadOnly(businessId);
  const timeZone =
    useBusinessGateQuery(businessId).data?.timeZone ?? APP_TIME_ZONE.COSTA_RICA;

  // Each saved note goes back to the first page, where it shows first.
  const [savedNotesCount, setSavedNotesCount] = useState(0);
  const pagination = useCursorPagination([
    businessId,
    customerId,
    savedNotesCount,
  ]);
  const notesQuery = useCustomerNotesQuery({
    businessId,
    customerId,
    pageCursor: pagination.currentCursor,
    pageSize: PAGINATION.DEFAULT_PAGE_SIZE,
  });
  const addNoteMutation = useAddCustomerNoteMutation();
  const [serverErrorKey, setServerErrorKey] = useState<Nullable<string>>(null);

  const form = useForm<CustomerNoteValues>({
    defaultValues: { ...DEFAULT_CUSTOMER_NOTE_VALUES },
    mode: "onSubmit",
    resolver: zodResolver(customerNoteSchema),
  });

  const submitNote = async (values: CustomerNoteValues): Promise<void> => {
    setServerErrorKey(null);
    try {
      await addNoteMutation.mutateAsync({
        businessId,
        createdBy: userId,
        customerId,
        text: values.text,
      });
      form.reset({ ...DEFAULT_CUSTOMER_NOTE_VALUES });
      setSavedNotesCount((count) => count + 1);
      toast.success(t("business:customers.notes.saved"));
    } catch (error) {
      setServerErrorKey(toServerErrorKey(error as MutationError));
    }
  };

  const noteItems = notesQuery.data?.items ?? [];

  return {
    form,
    handleNextPage: (): void => {
      if (notesQuery.data?.nextCursor) {
        pagination.goToNextPage(notesQuery.data.nextCursor);
      }
    },
    handlePreviousPage: pagination.goToPreviousPage,
    handleRetry: (): void => {
      void notesQuery.refetch();
    },
    handleSubmit: form.handleSubmit(submitNote),
    hasNextPage: Boolean(notesQuery.data?.nextCursor),
    hasPreviousPage: pagination.hasPreviousPage,
    isReadOnly,
    isSubmitting: addNoteMutation.isPending,
    noteRows: noteItems.map((note) => ({
      formattedDate: formatDateTime(note.createdAt, timeZone, i18n.language),
      id: note.id,
      text: note.text,
    })),
    notesErrorMessageKey: mapFirebaseError(notesQuery.error).messageKey,
    notesViewState: resolveViewState(
      { isError: notesQuery.isError, isPending: notesQuery.isPending },
      noteItems.length,
    ),
    pageNumber: pagination.pageNumber,
    serverErrorKey,
    totalCount: notesQuery.data?.totalCount ?? 0,
  };
};
