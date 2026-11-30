import {
  useMutation,
  useQueryClient,
  type UseMutationResult,
} from "@tanstack/react-query";
import { changeCustomerStatus } from "./changeCustomerStatus";
import { customerQueryKeys } from "./customerQueryKeys";
import { mapChangeCustomerStatusError } from "./mapChangeCustomerStatusError";
import { CHANGE_CUSTOMER_STATUS_ERROR_REASON } from "../constants";
import type {
  ChangeCustomerStatusMutationError,
  ChangeCustomerStatusPayload,
  ChangeCustomerStatusResponse,
} from "../models";

/**
 * Bloquea a un cliente (KAN-93). Al terminar invalida los clientes del
 * negocio, asi el perfil y el listado muestran el estado nuevo
 * (AC-KAN-93-01). Si otro ya lo habia bloqueado, tambien se refresca.
 */
export const useChangeCustomerStatusMutation = (): UseMutationResult<
  ChangeCustomerStatusResponse,
  ChangeCustomerStatusMutationError,
  ChangeCustomerStatusPayload
> => {
  const queryClient = useQueryClient();
  const invalidateCustomers = async (businessId: string): Promise<void> => {
    await queryClient.invalidateQueries({
      queryKey: customerQueryKeys.all(businessId),
    });
  };

  return useMutation<
    ChangeCustomerStatusResponse,
    ChangeCustomerStatusMutationError,
    ChangeCustomerStatusPayload
  >({
    mutationFn: async (payload) => {
      try {
        return await changeCustomerStatus(payload);
      } catch (error) {
        throw mapChangeCustomerStatusError(error);
      }
    },
    onError: async (error, payload) => {
      if (
        error.reason === CHANGE_CUSTOMER_STATUS_ERROR_REASON.INVALID_TRANSITION
      ) {
        await invalidateCustomers(payload.businessId);
      }
    },
    onSuccess: async (_response, payload) => {
      await invalidateCustomers(payload.businessId);
    },
  });
};
