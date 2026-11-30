import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import { toast } from "@/components/common";
import { I18N_NAMESPACE, ROUTE_PATH, SEARCH_PARAM, STRING } from "@/constants";
import { useCurrentBusiness } from "@/modules/auth";
import type { Nullable } from "@/types";
import { useIsCustomerBusinessReadOnly } from "./useIsCustomerBusinessReadOnly";
import { useCreateCustomerMutation } from "../api";
import {
  CREATE_CUSTOMER_ERROR_REASON,
  CUSTOMER_FORM_MESSAGE_KEY,
  DEFAULT_CUSTOMER_FORM_VALUES,
} from "../constants";
import {
  customerFormSchema,
  type CreateCustomerMutationError,
  type CustomerFormValues,
  type CustomerFormViewModel,
} from "../models";

const CUSTOMER_LIST_PATH = `${ROUTE_PATH.BUSINESS.ROOT}/${ROUTE_PATH.BUSINESS.CUSTOMERS}`;

/**
 * ViewModel para registrar un cliente con nombre y telefono (KAN-88). El
 * negocio sale siempre de la sesion; si el envio falla, el formulario
 * conserva lo escrito (AC-KAN-88-05).
 * @returns {CustomerFormViewModel}
 */
export const useCustomerFormViewModel = (): CustomerFormViewModel => {
  const navigate = useNavigate();
  const { businessId } = useCurrentBusiness();
  const { t } = useTranslation([I18N_NAMESPACE.BUSINESS]);
  const isReadOnly = useIsCustomerBusinessReadOnly(businessId);
  const createMutation = useCreateCustomerMutation();

  const [serverErrorKey, setServerErrorKey] = useState<Nullable<string>>(null);
  const [duplicatePhone, setDuplicatePhone] = useState<Nullable<string>>(null);
  const [duplicateCustomerId, setDuplicateCustomerId] =
    useState<Nullable<string>>(null);

  const form = useForm<CustomerFormValues>({
    defaultValues: { ...DEFAULT_CUSTOMER_FORM_VALUES },
    mode: "onTouched",
    resolver: zodResolver(customerFormSchema),
  });

  const submitForm = async (values: CustomerFormValues): Promise<void> => {
    setServerErrorKey(null);
    setDuplicatePhone(null);
    setDuplicateCustomerId(null);
    try {
      await createMutation.mutateAsync({
        businessId,
        fullName: values.fullName,
        phone: values.phone,
      });
      toast.success(t("business:customers.create.success"));
      void navigate(CUSTOMER_LIST_PATH);
    } catch (error) {
      const mutationError = error as CreateCustomerMutationError;
      if (
        mutationError.reason === CREATE_CUSTOMER_ERROR_REASON.DUPLICATE_PHONE
      ) {
        setDuplicatePhone(mutationError.existingPhone ?? values.phone);
        setDuplicateCustomerId(mutationError.existingCustomerId);
        return;
      }
      setServerErrorKey(
        mutationError.reason === CREATE_CUSTOMER_ERROR_REASON.BUSINESS_READ_ONLY
          ? CUSTOMER_FORM_MESSAGE_KEY.READ_ONLY
          : `${I18N_NAMESPACE.COMMON}:${mutationError.messageKey}`,
      );
    }
  };

  return {
    form,
    handleCancel: (): void => {
      void navigate(CUSTOMER_LIST_PATH);
    },
    // Opens the profile of the customer who has that phone (spec KAN-88, D4,
    // now that KAN-90 exists). Without its id, the list searches the phone.
    handleOpenDuplicateCustomer: (): void => {
      if (duplicateCustomerId) {
        void navigate(`${CUSTOMER_LIST_PATH}/${duplicateCustomerId}`);
        return;
      }
      const searchParameters = new URLSearchParams({
        [SEARCH_PARAM.SEARCH]: duplicatePhone ?? STRING.EMPTY,
      });
      void navigate(`${CUSTOMER_LIST_PATH}?${searchParameters.toString()}`);
    },
    handleSubmit: form.handleSubmit(submitForm),
    hasDuplicatePhone: duplicatePhone !== null,
    isEditing: false,
    isReadOnly,
    isSubmitting: createMutation.isPending,
    serverErrorKey,
  };
};
