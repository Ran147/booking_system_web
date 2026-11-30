import { useState } from "react";
import { useTranslation } from "react-i18next";
import { generatePath, useNavigate } from "react-router";
import { toast } from "@/components/common";
import { APP_TIME_ZONE, I18N_NAMESPACE, ROUTE_PATH } from "@/constants";
import { CUSTOMER_STATUS } from "@/domain";
import { useCurrentBusiness } from "@/modules/auth";
import { useBusinessGateQuery } from "@/modules/business/layout/api";
import type { Nullable } from "@/types";
import { formatDateTime } from "@/utils";
import { useIsCustomerBusinessReadOnly } from "./useIsCustomerBusinessReadOnly";
import { useInviteCustomerMutation } from "../api";
import {
  CUSTOMER_INVITE_MESSAGE_KEY,
  CUSTOMER_INVITE_MILLISECONDS_PER_SECOND,
  CUSTOMER_INVITE_RESEND_COOLDOWN_MS,
  CUSTOMER_PROFILE_ROUTE_PARAM,
  INVITE_CUSTOMER_ERROR_REASON,
} from "../constants";
import type {
  CustomerDetail,
  CustomerInviteViewModel,
  InviteCustomerMutationError,
} from "../models";

/**
 * Invitar a un cliente sin cuenta a crear la suya, desde su perfil (KAN-97).
 * El negocio sale siempre de la sesion. Los errores se muestran junto a la
 * accion, ya traducidos (AC-KAN-97-03 … 07).
 * @param {CustomerDetail} customer - Cliente del perfil.
 * @returns {CustomerInviteViewModel}
 */
export const useCustomerInviteViewModel = (
  customer: CustomerDetail,
): CustomerInviteViewModel => {
  const { t, i18n } = useTranslation([
    I18N_NAMESPACE.BUSINESS,
    I18N_NAMESPACE.COMMON,
  ]);
  const { businessId } = useCurrentBusiness();
  const isReadOnly = useIsCustomerBusinessReadOnly(businessId);
  const timeZone =
    useBusinessGateQuery(businessId).data?.timeZone ?? APP_TIME_ZONE.COSTA_RICA;
  const inviteMutation = useInviteCustomerMutation();
  const navigate = useNavigate();

  const [isOpen, setIsOpen] = useState(false);
  const [errorMessage, setErrorMessage] = useState<Nullable<string>>(null);
  // AC-KAN-97-03: without an email the error offers to edit the customer.
  const [isEmailMissing, setIsEmailMissing] = useState(false);
  // Read once per mount: the profile reloads after each invitation.
  const [openedAtMs] = useState(() => Date.now());

  const formatDate = (date: Date): string =>
    formatDateTime(date, timeZone, i18n.language);

  const lastInvitedAt = customer.invitedAt ?? null;
  const resendAvailableAt = lastInvitedAt
    ? new Date(lastInvitedAt.getTime() + CUSTOMER_INVITE_RESEND_COOLDOWN_MS)
    : null;
  const isWaiting =
    resendAvailableAt !== null && resendAvailableAt.getTime() > openedAtMs;

  const toErrorMessage = (error: InviteCustomerMutationError): string => {
    switch (error.reason) {
      case INVITE_CUSTOMER_ERROR_REASON.ALREADY_REGISTERED:
        return t(CUSTOMER_INVITE_MESSAGE_KEY.ALREADY_REGISTERED);
      case INVITE_CUSTOMER_ERROR_REASON.BUSINESS_READ_ONLY:
        return t(CUSTOMER_INVITE_MESSAGE_KEY.READ_ONLY);
      case INVITE_CUSTOMER_ERROR_REASON.CUSTOMER_BLOCKED:
        return t(CUSTOMER_INVITE_MESSAGE_KEY.BLOCKED);
      case INVITE_CUSTOMER_ERROR_REASON.EMAIL_NOT_SENT:
        return t(CUSTOMER_INVITE_MESSAGE_KEY.EMAIL_NOT_SENT);
      case INVITE_CUSTOMER_ERROR_REASON.EMAIL_REQUIRED:
        return t(CUSTOMER_INVITE_MESSAGE_KEY.EMAIL_REQUIRED);
      case INVITE_CUSTOMER_ERROR_REASON.TOO_SOON:
        return t(CUSTOMER_INVITE_MESSAGE_KEY.TOO_SOON, {
          date: formatDate(
            new Date(
              Date.now() +
                (error.retryAfterSeconds ?? 0) *
                  CUSTOMER_INVITE_MILLISECONDS_PER_SECOND,
            ),
          ),
        });
      default:
        return t(`${I18N_NAMESPACE.COMMON}:${error.messageKey}`);
    }
  };

  const confirmInvite = async (): Promise<void> => {
    setErrorMessage(null);
    setIsEmailMissing(false);
    try {
      await inviteMutation.mutateAsync({
        businessId,
        customerId: customer.id,
      });
      toast.success(
        t("business:customers.invite.sent", { email: customer.email }),
      );
    } catch (error) {
      const mutationError = error as InviteCustomerMutationError;
      setIsEmailMissing(
        mutationError.reason === INVITE_CUSTOMER_ERROR_REASON.EMAIL_REQUIRED,
      );
      setErrorMessage(toErrorMessage(mutationError));
    } finally {
      setIsOpen(false);
    }
  };

  return {
    blockedUntilLabel:
      isWaiting && resendAvailableAt ? formatDate(resendAvailableAt) : null,
    errorMessage,
    handleClose: (): void => {
      setIsOpen(false);
    },
    handleConfirm: (): void => {
      void confirmInvite();
    },
    handleEditClick: (): void => {
      void navigate(
        generatePath(
          `${ROUTE_PATH.BUSINESS.ROOT}/${ROUTE_PATH.BUSINESS.CUSTOMER_EDIT}`,
          { [CUSTOMER_PROFILE_ROUTE_PARAM.CUSTOMER_ID]: customer.id },
        ),
      );
    },
    handleOpen: (): void => {
      // AC-KAN-97-03: without an email nothing is sent.
      if (!customer.email) {
        setIsEmailMissing(true);
        setErrorMessage(t(CUSTOMER_INVITE_MESSAGE_KEY.EMAIL_REQUIRED));
        return;
      }
      setIsEmailMissing(false);
      setErrorMessage(null);
      setIsOpen(true);
    },
    isEmailMissing,
    isInviting: inviteMutation.isPending,
    isOpen,
    isReadOnly,
    // AC-KAN-97-04, AC-KAN-97-08: only a customer without an account who is
    // not blocked can be invited; an anonymized record has no one to invite
    // (KAN-98).
    isVisible:
      !customer.hasAccount &&
      !customer.isAnonymized &&
      customer.status === CUSTOMER_STATUS.ACTIVE,
    lastInvitedLabel: lastInvitedAt ? formatDate(lastInvitedAt) : null,
  };
};
