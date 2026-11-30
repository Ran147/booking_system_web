import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { ALERT_VARIANT, Alert } from "@/components/common";
import { ARIA_ROLE, I18N_NAMESPACE } from "@/constants";
import type { Nullable } from "@/types";
import {
  SIGN_UP_NOTICE_MESSAGE_KEY,
  type SignUpNoticeMessageKey,
} from "../constants/SignUpNotice.constants";

interface SignUpNoticeAlertsProps {
  readonly successMessageKey: Nullable<SignUpNoticeMessageKey>;
  readonly verificationMessageKey: Nullable<SignUpNoticeMessageKey>;
}

// What sign-in shows once after a sign-up: the role's success and, for a
// customer, whether the verification email was sent (AC-KAN-127-01,
// AC-KAN-126-01) or not, as a warning (AC-KAN-126-04).
export const SignUpNoticeAlerts = ({
  successMessageKey,
  verificationMessageKey,
}: SignUpNoticeAlertsProps): Nullable<ReactElement> => {
  const { t } = useTranslation([
    I18N_NAMESPACE.COMMON,
    I18N_NAMESPACE.CUSTOMER,
    I18N_NAMESPACE.LANDING,
  ]);
  if (!successMessageKey) return null;

  const hasVerificationEmailFailed =
    verificationMessageKey ===
    SIGN_UP_NOTICE_MESSAGE_KEY.CUSTOMER_VERIFICATION_SEND_FAILED;

  return (
    <>
      <Alert role={ARIA_ROLE.STATUS} variant={ALERT_VARIANT.SUCCESS}>
        <p>{t(successMessageKey)}</p>
        {verificationMessageKey && !hasVerificationEmailFailed && (
          <p>{t(verificationMessageKey)}</p>
        )}
      </Alert>
      {verificationMessageKey && hasVerificationEmailFailed && (
        <Alert variant={ALERT_VARIANT.WARNING}>
          {t(verificationMessageKey)}
        </Alert>
      )}
    </>
  );
};
