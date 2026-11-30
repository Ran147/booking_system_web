import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import { toast } from "@/components/common";
import { ERROR_MESSAGE_KEY, I18N_NAMESPACE, ROUTE_PATH } from "@/constants";
import { useCurrentBusiness } from "@/modules/auth";
import type { Nullable } from "@/types";
import { useIsCustomerBusinessReadOnly } from "./useIsCustomerBusinessReadOnly";
import { useDeleteCustomerMutation } from "../api";
import {
  CUSTOMER_DELETE_MESSAGE_KEY,
  DELETE_CUSTOMER_ERROR_REASON,
} from "../constants";
import type {
  CustomerDeleteViewModel,
  CustomerDetail,
  DeleteCustomerMutationError,
} from "../models";

const CUSTOMER_LIST_PATH = `${ROUTE_PATH.BUSINESS.ROOT}/${ROUTE_PATH.BUSINESS.CUSTOMERS}`;

const toServerErrorKey = (error: DeleteCustomerMutationError): string => {
  if (error.reason === DELETE_CUSTOMER_ERROR_REASON.HAS_BOOKINGS) {
    return CUSTOMER_DELETE_MESSAGE_KEY.HAS_BOOKINGS;
  }
  if (error.reason === DELETE_CUSTOMER_ERROR_REASON.BUSINESS_READ_ONLY) {
    return CUSTOMER_DELETE_MESSAGE_KEY.READ_ONLY;
  }
  return `${I18N_NAMESPACE.COMMON}:${error.messageKey}`;
};

/**
 * Borrar un cliente sin reservas desde su perfil (KAN-95). El negocio sale
 * siempre de la sesion; si falla, el dialogo sigue abierto con el error
 * (AC-KAN-95-02, 03, 04). Si ya estaba borrado, vuelve al listado.
 * @param {CustomerDetail} customer - Cliente del perfil.
 * @returns {CustomerDeleteViewModel}
 */
export const useCustomerDeleteViewModel = (
  customer: CustomerDetail,
): CustomerDeleteViewModel => {
  const navigate = useNavigate();
  const { businessId } = useCurrentBusiness();
  const { t } = useTranslation([
    I18N_NAMESPACE.BUSINESS,
    I18N_NAMESPACE.COMMON,
  ]);
  const isReadOnly = useIsCustomerBusinessReadOnly(businessId);
  const deleteMutation = useDeleteCustomerMutation();

  const [isOpen, setIsOpen] = useState(false);
  const [serverErrorKey, setServerErrorKey] = useState<Nullable<string>>(null);

  const leaveToList = (message: string, isError: boolean): void => {
    setIsOpen(false);
    if (isError) {
      toast.error(message);
    } else {
      toast.success(message);
    }
    void navigate(CUSTOMER_LIST_PATH);
  };

  const confirmDelete = async (): Promise<void> => {
    setServerErrorKey(null);
    try {
      await deleteMutation.mutateAsync({ businessId, customerId: customer.id });
      leaveToList(t("business:customers.delete.success"), false);
    } catch (error) {
      const mutationError = error as DeleteCustomerMutationError;
      if (mutationError.messageKey === ERROR_MESSAGE_KEY.NOT_FOUND) {
        leaveToList(t(`common:${ERROR_MESSAGE_KEY.NOT_FOUND}`), true);
        return;
      }
      setServerErrorKey(toServerErrorKey(mutationError));
    }
  };

  return {
    handleClose: (): void => {
      setIsOpen(false);
      setServerErrorKey(null);
    },
    handleConfirm: (): void => {
      void confirmDelete();
    },
    handleOpen: (): void => {
      setServerErrorKey(null);
      setIsOpen(true);
    },
    isDeleting: deleteMutation.isPending,
    isOpen,
    isReadOnly,
    serverErrorKey,
  };
};
