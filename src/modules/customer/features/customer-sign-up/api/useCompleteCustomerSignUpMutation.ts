import { useMutation, type UseMutationResult } from "@tanstack/react-query";
import { FUNCTION_NAME } from "@/constants";
import { callFunction } from "@/services/firebase";
import { mapCustomerSignUpError } from "./mapCustomerSignUpError";
import type {
  CompleteCustomerSignUpPayload,
  CompleteCustomerSignUpResponse,
  CustomerSignUpMutationError,
} from "../models/CompleteCustomerSignUp.mutation";

// Creates the customer account on the server (KAN-123). Nothing is cached for
// a visitor, so nothing is invalidated.
export const useCompleteCustomerSignUpMutation = (): UseMutationResult<
  CompleteCustomerSignUpResponse,
  CustomerSignUpMutationError,
  CompleteCustomerSignUpPayload
> =>
  useMutation<
    CompleteCustomerSignUpResponse,
    CustomerSignUpMutationError,
    CompleteCustomerSignUpPayload
  >({
    mutationFn: async (completeCustomerSignUpPayload) => {
      try {
        return await callFunction<
          CompleteCustomerSignUpPayload,
          CompleteCustomerSignUpResponse
        >(
          FUNCTION_NAME.COMPLETE_CUSTOMER_SIGN_UP,
          completeCustomerSignUpPayload,
        );
      } catch (error) {
        throw mapCustomerSignUpError(error);
      }
    },
  });
