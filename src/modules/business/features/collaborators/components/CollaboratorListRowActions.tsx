import {
  KeyRound,
  type LucideIcon,
  Mail,
  Pencil,
  ShieldCheck,
  UserCheck,
  UserX,
} from "lucide-react";
import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import {
  Button,
  BUTTON_SIZE,
  BUTTON_VARIANT,
  type ButtonVariant,
  Tooltip,
} from "@/components/common";
import { I18N_NAMESPACE } from "@/constants";
import { COLLABORATOR_STATUS } from "@/domain";
import type { CollaboratorListItem } from "../models";

interface CollaboratorListRowActionsProps {
  readonly isResending: boolean;
  readonly item: CollaboratorListItem;
  readonly onDeactivate: (collaborator: CollaboratorListItem) => void;
  readonly onEdit: (collaboratorId: string) => void;
  readonly onPermissions: (collaboratorId: string) => void;
  readonly onReactivate: (collaborator: CollaboratorListItem) => void;
  readonly onResendEmail: (collaborator: CollaboratorListItem) => void;
}

interface RowActionButtonProps {
  readonly icon: LucideIcon;
  readonly isLoading?: boolean;
  readonly label: string;
  readonly onClick: () => void;
  readonly variant: ButtonVariant;
}

// An icon-only button: the label is its accessible name and its tooltip, so a
// screen reader and a mouse user get the same text (Randy's request).
const RowActionButton = ({
  icon: Icon,
  isLoading = false,
  label,
  onClick,
  variant,
}: RowActionButtonProps): ReactElement => (
  <Tooltip content={label}>
    <Button
      ariaLabel={label}
      isLoading={isLoading}
      onClick={onClick}
      size={BUTTON_SIZE.ICON}
      type="button"
      variant={variant}
    >
      {!isLoading && <Icon aria-hidden="true" className="size-4" />}
    </Button>
  </Tooltip>
);

export const CollaboratorListRowActions = ({
  isResending,
  item,
  onDeactivate,
  onEdit,
  onPermissions,
  onReactivate,
  onResendEmail,
}: CollaboratorListRowActionsProps): ReactElement => {
  const { t } = useTranslation([I18N_NAMESPACE.BUSINESS]);
  const isActive = item.status === COLLABORATOR_STATUS.ACTIVE;
  const isInactive = item.status === COLLABORATOR_STATUS.INACTIVE;
  const isInvited = item.status === COLLABORATOR_STATUS.INVITED;

  return (
    <div className="flex flex-wrap justify-end gap-1.5">
      <RowActionButton
        icon={Pencil}
        label={t("business:collaborators.profile.editAction")}
        onClick={(): void => {
          onEdit(item.id);
        }}
        variant={BUTTON_VARIANT.OUTLINE}
      />
      <RowActionButton
        icon={ShieldCheck}
        label={t("business:collaborators.permissions.action")}
        onClick={(): void => {
          onPermissions(item.id);
        }}
        variant={BUTTON_VARIANT.OUTLINE}
      />
      {(isInvited || isActive) && (
        <RowActionButton
          icon={isInvited ? Mail : KeyRound}
          isLoading={isResending}
          label={
            isInvited
              ? t("business:collaborators.resend.invitedAction")
              : t("business:collaborators.resend.activeAction")
          }
          onClick={(): void => {
            onResendEmail(item);
          }}
          variant={BUTTON_VARIANT.SECONDARY}
        />
      )}
      {isActive && (
        <RowActionButton
          icon={UserX}
          label={t("business:collaborators.deactivate.action")}
          onClick={(): void => {
            onDeactivate(item);
          }}
          variant={BUTTON_VARIANT.DESTRUCTIVE}
        />
      )}
      {isInactive && (
        <RowActionButton
          icon={UserCheck}
          label={t("business:collaborators.reactivate.action")}
          onClick={(): void => {
            onReactivate(item);
          }}
          variant={BUTTON_VARIANT.SECONDARY}
        />
      )}
    </div>
  );
};
