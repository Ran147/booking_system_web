import {
  useMutation,
  useQueryClient,
  type UseMutationResult,
} from "@tanstack/react-query";
import { createCustomer } from "./createCustomer";
import { customerQueryKeys } from "./customerQueryKeys";
import { mapCreateCustomerError } from "./mapCreateCustomerError";
import type {
  CreateCustomerMutationError,
  CreateCustomerPayload,
  CreateCustomerResponse,
} from "../models";

/**
 * Registra un cliente (KAN-88). Al terminar invalida el listado del negocio
 * para que el cliente nuevo aparezca (AC-KAN-88-01).
 */
export const useCreateCustomerMutation = (): UseMutationResult<
  CreateCustomerResponse,
  CreateCustomerMutationError,
  CreateCustomerPayload
> => {
  const queryClient = useQueryClient();

  return useMutation<
    CreateCustomerResponse,
    CreateCustomerMutationError,
    CreateCustomerPayload
  >({
    mutationFn: async (payload) => {
      try {
        return await createCustomer(payload);
      } catch (error) {
        throw mapCreateCustomerError(error);
      }
    },
    onSuccess: async (_response, payload) => {
      await queryClient.invalidateQueries({
        queryKey: customerQueryKeys.all(payload.businessId),
      });
    },
  });
};
