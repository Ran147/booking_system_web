import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { toast } from "@/components/common";
import { I18N_NAMESPACE } from "@/constants";
import { CUSTOMER_STATUS } from "@/domain";
import { useCurrentBusiness } from "@/modules/auth";
import type { Nullable } from "@/types";
import { useIsCustomerBusinessReadOnly } from "./useIsCustomerBusinessReadOnly";
import { useChangeCustomerStatusMutation } from "../api";
import {
  CHANGE_CUSTOMER_STATUS_ERROR_REASON,
  CUSTOMER_BLOCK_MESSAGE_KEY,
  DEFAULT_CUSTOMER_STATUS_NOTE_VALUES,
} from "../constants";
import {
  customerStatusNoteSchema,
  type ChangeCustomerStatusMutationError,
  type CustomerBlockViewModel,
  type CustomerDetail,
  type CustomerStatusNoteValues,
} from "../models";

const toServerErrorKey = (error: ChangeCustomerStatusMutationError): string => {
  if (error.reason === CHANGE_CUSTOMER_STATUS_ERROR_REASON.BUSINESS_READ_ONLY) {
    return CUSTOMER_BLOCK_MESSAGE_KEY.READ_ONLY;
  }
  if (error.reason === CHANGE_CUSTOMER_STATUS_ERROR_REASON.INVALID_TRANSITION) {
    return CUSTOMER_BLOCK_MESSAGE_KEY.ALREADY_BLOCKED;
  }
  return `${I18N_NAMESPACE.COMMON}:${error.messageKey}`;
};

/**
 * Bloquear a un cliente del negocio con un motivo interno (KAN-93). El negocio
 * sale siempre de la sesion; si falla, el dialogo sigue abierto con el motivo
 * escrito (AC-KAN-93-05).
 * @param {CustomerDetail} customer - Cliente del perfil.
 * @returns {CustomerBlockViewModel}
 */
export const useCustomerBlockViewModel = (
  customer: CustomerDetail,
): CustomerBlockViewModel => {
  const { businessId } = useCurrentBusiness();
  const { t } = useTranslation([I18N_NAMESPACE.BUSINESS]);
  const isReadOnly = useIsCustomerBusinessReadOnly(businessId);
  const changeStatusMutation = useChangeCustomerStatusMutation();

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

  const submitBlock = async (
    values: CustomerStatusNoteValues,
  ): Promise<void> => {
    setServerErrorKey(null);
    try {
      await changeStatusMutation.mutateAsync({
        businessId,
        customerId: customer.id,
        note: values.note,
        status: CUSTOMER_STATUS.BLOCKED,
      });
      toast.success(t("business:customers.block.success"));
      handleClose();
    } catch (error) {
      setServerErrorKey(
        toServerErrorKey(error as ChangeCustomerStatusMutationError),
      );
    }
  };

  return {
    canBlock: customer.status === CUSTOMER_STATUS.ACTIVE,
    form,
    handleClose,
    // A request that failed after the dialog was closed must not show its
    // error when it opens again.
    handleOpen: (): void => {
      setServerErrorKey(null);
      setIsOpen(true);
    },
    handleSubmit: form.handleSubmit(submitBlock),
    isOpen,
    isReadOnly,
    isSubmitting: changeStatusMutation.isPending,
    serverErrorKey,
  };
};
