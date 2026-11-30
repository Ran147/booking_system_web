import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { useNavigate, useParams } from "react-router";
import { toast } from "@/components/common";
import { I18N_NAMESPACE, ROUTE_PATH, STRING } from "@/constants";
import { useCurrentBusiness } from "@/modules/auth";
import { mapFirebaseError } from "@/services/firebase";
import type { Nullable } from "@/types";
import { useIsCustomerBusinessReadOnly } from "./useIsCustomerBusinessReadOnly";
import { useCustomerDetailQuery, useUpdateCustomerMutation } from "../api";
import {
  CUSTOMER_EDIT_MESSAGE_KEY,
  CUSTOMER_PROFILE_ROUTE_PARAM,
  UPDATE_CUSTOMER_ERROR_REASON,
} from "../constants";
import {
  customerFormSchema,
  type CustomerDetail,
  type CustomerEditViewModel,
  type CustomerFormValues,
  type UpdateCustomerMutationError,
} from "../models";

const CUSTOMER_LIST_PATH = `${ROUTE_PATH.BUSINESS.ROOT}/${ROUTE_PATH.BUSINESS.CUSTOMERS}`;

const toFormValues = (customer: CustomerDetail): CustomerFormValues => ({
  email: customer.email ?? STRING.EMPTY,
  fullName: customer.fullName ?? STRING.EMPTY,
  phone: customer.phone ?? STRING.EMPTY,
});

const toServerErrorKey = (error: UpdateCustomerMutationError): string => {
  if (error.reason === UPDATE_CUSTOMER_ERROR_REASON.BUSINESS_READ_ONLY) {
    return CUSTOMER_EDIT_MESSAGE_KEY.READ_ONLY;
  }
  if (error.reason === UPDATE_CUSTOMER_ERROR_REASON.CUSTOMER_ANONYMIZED) {
    return CUSTOMER_EDIT_MESSAGE_KEY.ANONYMIZED;
  }
  return `${I18N_NAMESPACE.COMMON}:${error.messageKey}`;
};

/**
 * ViewModel para editar el nombre, telefono y correo de un cliente (KAN-91).
 * Reutiliza el formulario de KAN-88. El cliente sale de la ruta y el negocio
 * siempre de la sesion; si guardar falla, el formulario conserva lo escrito
 * (AC-KAN-91-05).
 * @returns {CustomerEditViewModel}
 */
export const useCustomerEditViewModel = (): CustomerEditViewModel => {
  const navigate = useNavigate();
  const routeParameters = useParams();
  const customerId =
    routeParameters[CUSTOMER_PROFILE_ROUTE_PARAM.CUSTOMER_ID] ?? STRING.EMPTY;
  const { businessId } = useCurrentBusiness();
  const { t } = useTranslation([I18N_NAMESPACE.BUSINESS]);
  const isReadOnly = useIsCustomerBusinessReadOnly(businessId);
  const detailQuery = useCustomerDetailQuery(businessId, customerId);
  const updateMutation = useUpdateCustomerMutation();
  const customer = detailQuery.data ?? null;
  const profilePath = `${CUSTOMER_LIST_PATH}/${customerId}`;

  const [serverErrorKey, setServerErrorKey] = useState<Nullable<string>>(null);
  // The duplicate error is kept apart from the id: the error shows even if
  // the server does not send who has the phone (same as KAN-88).
  const [hasDuplicatePhone, setHasDuplicatePhone] = useState(false);
  const [duplicateCustomerId, setDuplicateCustomerId] =
    useState<Nullable<string>>(null);

  // The loaded customer fills the form; what was typed is kept if the
  // customer is fetched again.
  const form = useForm<CustomerFormValues>({
    mode: "onTouched",
    resetOptions: { keepDirtyValues: true },
    resolver: zodResolver(customerFormSchema),
    values: customer ? toFormValues(customer) : undefined,
  });

  const submitForm = async (values: CustomerFormValues): Promise<void> => {
    setServerErrorKey(null);
    setHasDuplicatePhone(false);
    setDuplicateCustomerId(null);
    try {
      await updateMutation.mutateAsync({
        businessId,
        customerId,
        email: values.email === STRING.EMPTY ? null : values.email,
        fullName: values.fullName,
        phone: values.phone,
      });
      toast.success(t("business:customers.edit.success"));
      void navigate(profilePath);
    } catch (error) {
      const mutationError = error as UpdateCustomerMutationError;
      if (
        mutationError.reason === UPDATE_CUSTOMER_ERROR_REASON.DUPLICATE_PHONE
      ) {
        setHasDuplicatePhone(true);
        setDuplicateCustomerId(mutationError.existingCustomerId ?? null);
        return;
      }
      setServerErrorKey(toServerErrorKey(mutationError));
    }
  };

  return {
    detailErrorMessageKey: mapFirebaseError(detailQuery.error).messageKey,
    form,
    handleCancel: (): void => {
      void navigate(profilePath);
    },
    handleOpenDuplicateCustomer: (): void => {
      void navigate(
        duplicateCustomerId
          ? `${CUSTOMER_LIST_PATH}/${duplicateCustomerId}`
          : CUSTOMER_LIST_PATH,
      );
    },
    handleRetryDetail: (): void => {
      void detailQuery.refetch();
    },
    handleSubmit: form.handleSubmit(submitForm),
    hasAccount: customer?.hasAccount ?? false,
    hasDuplicatePhone,
    isAnonymized: customer?.isAnonymized ?? false,
    isDetailError: detailQuery.isError,
    isDetailLoading: detailQuery.isPending,
    isEditing: true,
    isNotFound: detailQuery.isSuccess && customer === null,
    isReadOnly,
    isSubmitting: updateMutation.isPending,
    serverErrorKey,
  };
};
