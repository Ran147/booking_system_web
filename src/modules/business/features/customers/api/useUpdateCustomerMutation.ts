import {
  useMutation,
  useQueryClient,
  type UseMutationResult,
} from "@tanstack/react-query";
import { customerQueryKeys } from "./customerQueryKeys";
import { mapUpdateCustomerError } from "./mapUpdateCustomerError";
import { updateCustomer } from "./updateCustomer";
import type {
  UpdateCustomerMutationError,
  UpdateCustomerPayload,
  UpdateCustomerResponse,
} from "../models";

/**
 * Edita un cliente (KAN-91). Al terminar invalida los clientes del negocio:
 * el perfil y el listado muestran los datos nuevos (AC-KAN-91-01).
 */
export const useUpdateCustomerMutation = (): UseMutationResult<
  UpdateCustomerResponse,
  UpdateCustomerMutationError,
  UpdateCustomerPayload
> => {
  const queryClient = useQueryClient();

  return useMutation<
    UpdateCustomerResponse,
    UpdateCustomerMutationError,
    UpdateCustomerPayload
  >({
    mutationFn: async (payload) => {
      try {
        return await updateCustomer(payload);
      } catch (error) {
        throw mapUpdateCustomerError(error);
      }
    },
    onSuccess: async (_response, payload) => {
      await queryClient.invalidateQueries({
        queryKey: customerQueryKeys.all(payload.businessId),
      });
    },
  });
};
