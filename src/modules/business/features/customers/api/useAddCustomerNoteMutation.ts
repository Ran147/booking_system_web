import {
  useMutation,
  useQueryClient,
  type UseMutationResult,
} from "@tanstack/react-query";
import { mapFirebaseError } from "@/services/firebase";
import type { MutationError } from "@/types";
import { addCustomerNote } from "./addCustomerNote";
import { customerQueryKeys } from "./customerQueryKeys";
import type { AddCustomerNotePayload } from "../models";

/**
 * Guarda una nota interna (KAN-92). Al terminar invalida todas las paginas de
 * notas del cliente para que la nueva aparezca primera (AC-KAN-92-01).
 */
export const useAddCustomerNoteMutation = (): UseMutationResult<
  void,
  MutationError,
  AddCustomerNotePayload
> => {
  const queryClient = useQueryClient();

  return useMutation<void, MutationError, AddCustomerNotePayload>({
    mutationFn: async (payload) => {
      try {
        await addCustomerNote(payload);
      } catch (error) {
        throw mapFirebaseError(error);
      }
    },
    onSuccess: async (_response, payload) => {
      await queryClient.invalidateQueries({
        queryKey: customerQueryKeys.notes(
          payload.businessId,
          payload.customerId,
        ),
      });
    },
  });
};
