import {
  useMutation,
  useQueryClient,
  type UseMutationResult,
} from "@tanstack/react-query";
import { ERROR_MESSAGE_KEY } from "@/constants";
import { customerQueryKeys } from "./customerQueryKeys";
import { deleteCustomer } from "./deleteCustomer";
import { mapDeleteCustomerError } from "./mapDeleteCustomerError";
import type {
  DeleteCustomerMutationError,
  DeleteCustomerPayload,
  DeleteCustomerResponse,
} from "../models";

/**
 * Borra un cliente sin reservas (KAN-95). Al terminar quita su perfil del
 * cache e invalida el listado, donde ya no aparece (AC-KAN-95-01). Si ya no
 * existia, se hace lo mismo.
 */
export const useDeleteCustomerMutation = (): UseMutationResult<
  DeleteCustomerResponse,
  DeleteCustomerMutationError,
  DeleteCustomerPayload
> => {
  const queryClient = useQueryClient();
  const forgetCustomer = async ({
    businessId,
    customerId,
  }: DeleteCustomerPayload): Promise<void> => {
    queryClient.removeQueries({
      queryKey: customerQueryKeys.detail(businessId, customerId),
    });
    await queryClient.invalidateQueries({
      queryKey: customerQueryKeys.all(businessId),
    });
  };

  return useMutation<
    DeleteCustomerResponse,
    DeleteCustomerMutationError,
    DeleteCustomerPayload
  >({
    mutationFn: async (payload) => {
      try {
        return await deleteCustomer(payload);
      } catch (error) {
        throw mapDeleteCustomerError(error);
      }
    },
    onError: async (error, payload) => {
      if (error.messageKey === ERROR_MESSAGE_KEY.NOT_FOUND) {
        await forgetCustomer(payload);
      }
    },
    onSuccess: async (_response, payload) => {
      await forgetCustomer(payload);
    },
  });
};
