import { useState } from "react";
import { useSearchParams } from "react-router";
import { STRING } from "@/constants";
import { useCustomerInvitationQuery } from "../api/useCustomerInvitationQuery";
import {
  CUSTOMER_INVITATION_ERROR_REASON,
  CUSTOMER_INVITATION_STATE,
  CUSTOMER_SIGN_UP_SEARCH_PARAM,
  type CustomerInvitationState,
} from "../constants/CustomerSignUp.constants";
import type { CustomerSignUpInvitation } from "../models/customerSignUp.model";

/**
 * La invitacion del enlace de registro (KAN-97, spec §3.5). Valida el token
 * con el servidor; el enlace vale solo bajo el slug de su negocio, que sale
 * de la invitacion y nunca de la URL. Si el servidor la rechaza al crear la
 * cuenta, la pagina sigue sin token.
 * @param {string} businessSlug - Slug de la pagina de registro.
 * @returns {CustomerSignUpInvitation}
 */
export const useCustomerSignUpInvitation = (
  businessSlug: string,
): CustomerSignUpInvitation => {
  const [searchParams] = useSearchParams();
  const linkToken = searchParams.get(CUSTOMER_SIGN_UP_SEARCH_PARAM.INVITATION);
  const [isRejected, setIsRejected] = useState(false);
  const invitationQuery = useCustomerInvitationQuery(
    isRejected ? null : linkToken,
  );

  const resolveState = (): CustomerInvitationState => {
    if (!linkToken?.trim()) return CUSTOMER_INVITATION_STATE.NONE;
    if (isRejected) return CUSTOMER_INVITATION_STATE.INVALID;
    if (invitationQuery.isFetching) return CUSTOMER_INVITATION_STATE.LOADING;
    if (invitationQuery.isError) {
      return invitationQuery.error.reason ===
        CUSTOMER_INVITATION_ERROR_REASON.INVITATION_INVALID
        ? CUSTOMER_INVITATION_STATE.INVALID
        : CUSTOMER_INVITATION_STATE.NETWORK_ERROR;
    }
    // A link of another business is treated as invalid.
    return invitationQuery.data?.businessSlug === businessSlug
      ? CUSTOMER_INVITATION_STATE.VALID
      : CUSTOMER_INVITATION_STATE.INVALID;
  };

  const state = resolveState();
  const isValid = state === CUSTOMER_INVITATION_STATE.VALID;

  return {
    businessName: invitationQuery.data?.businessName ?? STRING.EMPTY,
    email: isValid ? (invitationQuery.data?.email ?? null) : null,
    handleRejected: (): void => {
      setIsRejected(true);
    },
    handleRetry: (): void => {
      void invitationQuery.refetch();
    },
    invitationToken: isValid ? linkToken : null,
    state,
  };
};
