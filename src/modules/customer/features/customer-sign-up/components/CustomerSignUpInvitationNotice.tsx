import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { Alert, ALERT_VARIANT, ErrorState, Spinner } from "@/components/common";
import { ERROR_MESSAGE_KEY, I18N_NAMESPACE } from "@/constants";
import type { NullableRef } from "@/types";
import { CUSTOMER_INVITATION_STATE } from "../constants/CustomerSignUp.constants";
import type { CustomerSignUpFormProps } from "../models/customerSignUp.model";

/**
 * What the sign-up page says about the invitation of its link (KAN-97, spec
 * §3.5). Without a link it shows nothing; in every case the form stays.
 */
export const CustomerSignUpInvitationNotice = ({
  customerSignUpViewModel,
}: CustomerSignUpFormProps): NullableRef<ReactElement> => {
  const { t } = useTranslation([I18N_NAMESPACE.CUSTOMER]);
  const { handleRetryInvitation, invitationBusinessName, invitationState } =
    customerSignUpViewModel;

  switch (invitationState) {
    case CUSTOMER_INVITATION_STATE.LOADING:
      return <Spinner />;
    case CUSTOMER_INVITATION_STATE.VALID:
      return (
        <Alert variant={ALERT_VARIANT.SUCCESS}>
          {t("signUp.invitation.notice", {
            businessName: invitationBusinessName,
          })}
        </Alert>
      );
    case CUSTOMER_INVITATION_STATE.INVALID:
      return (
        <Alert variant={ALERT_VARIANT.WARNING}>
          {t("signUp.invitation.invalid")}
        </Alert>
      );
    case CUSTOMER_INVITATION_STATE.NETWORK_ERROR:
      return (
        <ErrorState
          messageKey={ERROR_MESSAGE_KEY.NETWORK}
          onRetry={handleRetryInvitation}
          retryLabel={t("signUp.invitation.retryAction")}
        />
      );
    default:
      return null;
  }
};
