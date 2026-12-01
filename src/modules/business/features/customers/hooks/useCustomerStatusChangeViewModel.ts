import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { toast } from "@/components/common";
import { I18N_NAMESPACE } from "@/constants";
import { useCurrentBusiness } from "@/modules/auth";
import type { Nullable } from "@/types";
import { useIsCustomerBusinessReadOnly } from "./useIsCustomerBusinessReadOnly";
import { useChangeCustomerStatusMutation } from "../api";
import {
  CHANGE_CUSTOMER_STATUS_ERROR_REASON,
  CUSTOMER_STATUS_CHANGE_MESSAGE_KEY,
  CUSTOMER_STATUS_CHANGE_TEXT,
  CUSTOMER_STATUS_TARGET,
  DEFAULT_CUSTOMER_STATUS_NOTE_VALUES,
  type CustomerStatusChangeText,
} from "../constants";
import {
  customerStatusNoteSchema,
  type ChangeCustomerStatusMutationError,
  type CustomerDetail,
  type CustomerStatusChangeViewModel,
  type CustomerStatusNoteValues,
} from "../models";

const toServerErrorKey = (
  error: ChangeCustomerStatusMutationError,
  text: CustomerStatusChangeText,
): string => {
  if (error.reason === CHANGE_CUSTOMER_STATUS_ERROR_REASON.BUSINESS_READ_ONLY) {
    return CUSTOMER_STATUS_CHANGE_MESSAGE_KEY.READ_ONLY;
  }
  if (error.reason === CHANGE_CUSTOMER_STATUS_ERROR_REASON.INVALID_TRANSITION) {
    return text.ALREADY_DONE_ERROR;
  }
  return `${I18N_NAMESPACE.COMMON}:${error.messageKey}`;
};

/**
 * Bloquear (KAN-93) o desbloquear (KAN-94) a un cliente del negocio con una
 * nota interna. El destino sale del estado actual (glosario §4.5) y el negocio
 * siempre de la sesion; si falla, el dialogo sigue abierto con la nota escrita
 * (AC-KAN-93-05, AC-KAN-94-04).
 * @param {CustomerDetail} customer - Cliente del perfil.
 * @returns {CustomerStatusChangeViewModel}
 */
export const useCustomerStatusChangeViewModel = (
  customer: CustomerDetail,
): CustomerStatusChangeViewModel => {
  const { businessId } = useCurrentBusiness();
  const { t } = useTranslation([I18N_NAMESPACE.BUSINESS]);
  const isReadOnly = useIsCustomerBusinessReadOnly(businessId);
  const changeStatusMutation = useChangeCustomerStatusMutation();
  const targetStatus = CUSTOMER_STATUS_TARGET[customer.status];
  const text = CUSTOMER_STATUS_CHANGE_TEXT[targetStatus];

  const [isOpen, setIsOpen] = useState(false);
  const [serverErrorKey, setServerErrorKey] = useState<Nullable<string>>(null);

  const form = useForm<CustomerStatusNoteValues>({
    defaultValues: { ...DEFAULT_CUSTOMER_STATUS_NOTE_VALUES },
    mode: "onTouched",
    resolver: zodResolver(customerStatusNoteSchema),
  });

  const handleClose = (): void => {
    setIsOpen(false);
    setServerErrorKey(null);
    form.reset({ ...DEFAULT_CUSTOMER_STATUS_NOTE_VALUES });
  };

  const submitStatusChange = async (
    values: CustomerStatusNoteValues,
  ): Promise<void> => {
    setServerErrorKey(null);
    try {
      await changeStatusMutation.mutateAsync({
        businessId,
        customerId: customer.id,
        note: values.note,
        status: targetStatus,
      });
      toast.success(t(text.SUCCESS));
      handleClose();
    } catch (error) {
      setServerErrorKey(
        toServerErrorKey(error as ChangeCustomerStatusMutationError, text),
      );
    }
  };

  return {
    form,
    handleClose,
    // A request that failed after the dialog was closed must not show its
    // error when it opens again.
    handleOpen: (): void => {
      setServerErrorKey(null);
      setIsOpen(true);
    },
    handleSubmit: form.handleSubmit(submitStatusChange),
    isOpen,
    isReadOnly,
    isSubmitting: changeStatusMutation.isPending,
    serverErrorKey,
    targetStatus,
    text,
  };
};
