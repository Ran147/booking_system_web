import {
  useMutation,
  useQueryClient,
  type UseMutationResult,
} from "@tanstack/react-query";
import { customerQueryKeys } from "./customerQueryKeys";
import { inviteCustomer } from "./inviteCustomer";
import { mapInviteCustomerError } from "./mapInviteCustomerError";
import type {
  InviteCustomerMutationError,
  InviteCustomerPayload,
  InviteCustomerResponse,
} from "../models";

/**
 * Invita a un cliente a crear su cuenta (KAN-97). Al terminar invalida su
 * perfil para mostrar la fecha de la ultima invitacion (AC-KAN-97-01).
 */
export const useInviteCustomerMutation = (): UseMutationResult<
  InviteCustomerResponse,
  InviteCustomerMutationError,
  InviteCustomerPayload
> => {
  const queryClient = useQueryClient();

  return useMutation<
    InviteCustomerResponse,
    InviteCustomerMutationError,
    InviteCustomerPayload
  >({
    mutationFn: async (payload) => {
      try {
        return await inviteCustomer(payload);
      } catch (error) {
        throw mapInviteCustomerError(error);
      }
    },
    onSettled: async (_response, _error, payload) => {
      await queryClient.invalidateQueries({
        queryKey: customerQueryKeys.detail(
          payload.businessId,
          payload.customerId,
        ),
      });
    },
  });
};
