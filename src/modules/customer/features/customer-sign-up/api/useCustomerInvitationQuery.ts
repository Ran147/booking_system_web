import { useQuery, type UseQueryResult } from "@tanstack/react-query";
import { STRING } from "@/constants";
import type { Nullable } from "@/types";
import { customerSignUpQueryKeys } from "./customerSignUpQueryKeys";
import { mapCustomerSignUpError } from "./mapCustomerSignUpError";
import { validateCustomerInvitation } from "./validateCustomerInvitation";
import type {
  CustomerSignUpMutationError,
  ValidateCustomerInvitationResponse,
} from "../models/CompleteCustomerSignUp.mutation";

// The invitation of the sign-up link (KAN-97, spec §3.5). Only with a token;
// a rejected link is final, so it is not retried on its own.
export const useCustomerInvitationQuery = (
  invitationToken: Nullable<string>,
): UseQueryResult<
  ValidateCustomerInvitationResponse,
  CustomerSignUpMutationError
> =>
  useQuery<ValidateCustomerInvitationResponse, CustomerSignUpMutationError>({
    enabled: Boolean(invitationToken?.trim()),
    queryFn: async () => {
      try {
        return await validateCustomerInvitation({
          invitationToken: invitationToken ?? STRING.EMPTY,
        });
      } catch (error) {
        throw mapCustomerSignUpError(error);
      }
    },
    queryKey: customerSignUpQueryKeys.invitation(invitationToken),
    retry: false,
  });
