import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import {
  Alert,
  ALERT_VARIANT,
  Button,
  BUTTON_VARIANT,
} from "@/components/common";
import { I18N_NAMESPACE } from "@/constants";
import type { NullableRef } from "@/types";
import { CustomerInviteDialog } from "./CustomerInviteDialog";
import { useCustomerInviteViewModel } from "../hooks";
import type { CustomerDetail } from "../models";

interface CustomerInviteActionProps {
  readonly customer: CustomerDetail;
}

/**
 * "Invitar a crear cuenta" inside the profile details (KAN-97). Only for a
 * customer without an account who is not blocked (AC-KAN-97-04, 08); disabled
 * while the business is read-only or until 24 hours after the last
 * invitation (AC-KAN-97-05, 07).
 */
export const CustomerInviteAction = ({
  customer,
}: CustomerInviteActionProps): NullableRef<ReactElement> => {
  const { t } = useTranslation([I18N_NAMESPACE.BUSINESS]);
  const inviteViewModel = useCustomerInviteViewModel(customer);
  const {
    blockedUntilLabel,
    errorMessage,
    handleEditClick,
    handleOpen,
    isEmailMissing,
    isReadOnly,
    isVisible,
    lastInvitedLabel,
  } = inviteViewModel;

  if (!isVisible) return null;

  return (
    <section
      aria-label={t("business:customers.invite.sectionLabel")}
      className="flex flex-col gap-3 border-t border-border pt-4 sm:col-span-2"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          {lastInvitedLabel
            ? t("business:customers.invite.lastSent", {
                date: lastInvitedLabel,
              })
            : t("business:customers.invite.notInvited")}
        </p>
        <Button
          disabled={isReadOnly || blockedUntilLabel !== null}
          onClick={handleOpen}
          type="button"
          variant={BUTTON_VARIANT.OUTLINE}
        >
          {t("business:customers.invite.action")}
        </Button>
      </div>

      {isReadOnly && (
        <p className="text-sm text-muted-foreground">
          {t("business:errors.readOnly")}
        </p>
      )}

      {!isReadOnly && blockedUntilLabel && (
        <p className="text-sm text-muted-foreground">
          {t("business:customers.invite.tooSoonError", {
            date: blockedUntilLabel,
          })}
        </p>
      )}

      {errorMessage && (
        <Alert variant={ALERT_VARIANT.DESTRUCTIVE}>{errorMessage}</Alert>
      )}

      {isEmailMissing && !isReadOnly && (
        <div>
          <Button
            onClick={handleEditClick}
            type="button"
            variant={BUTTON_VARIANT.OUTLINE}
          >
            {t("business:customers.invite.editAction")}
          </Button>
        </div>
      )}

      <CustomerInviteDialog customer={customer} viewModel={inviteViewModel} />
    </section>
  );
};
