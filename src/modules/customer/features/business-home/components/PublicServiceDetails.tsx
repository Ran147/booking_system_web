import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import {
  Button,
  ErrorState,
  Modal,
  ViewStateSwitch,
} from "@/components/common";
import { ERROR_MESSAGE_KEY, I18N_NAMESPACE, VIEW_STATE } from "@/constants";
import { usePublicServiceDialogFocus } from "../hooks/usePublicServiceDialogFocus";
import type { PublicServiceDetailsProps } from "../models";
import { PublicServiceDetailContent } from "./PublicServiceDetailContent";

export const PublicServiceDetails = ({
  currency,
  onClose,
  onRetry,
  onSelectForBooking,
  service,
  viewState,
}: PublicServiceDetailsProps): ReactElement => {
  const { t } = useTranslation(I18N_NAMESPACE.CUSTOMER);
  const isOpen = viewState !== VIEW_STATE.READY || Boolean(service);
  const contentReference = usePublicServiceDialogFocus(isOpen);
  return (
    <Modal
      className="max-h-[calc(100dvh-2rem)] overflow-y-auto [&_h2]:min-w-0 [&_h2]:wrap-anywhere"
      closeAriaLabel={t("businessHome.details.closeAction")}
      isOpen={isOpen}
      onClose={onClose}
      title={service?.name ?? t("businessHome.details.title")}
    >
      <div ref={contentReference}>
        {viewState === VIEW_STATE.ERROR ? (
          <div className="flex flex-col items-center gap-4">
            <ErrorState messageKey={ERROR_MESSAGE_KEY.NETWORK} />
            <Button onClick={onRetry} variant="outline">
              {t("businessHome.details.retryAction")}
            </Button>
          </div>
        ) : (
          <ViewStateSwitch
            emptyMessage={t("businessHome.details.notFound")}
            viewState={viewState}
          >
            {service ? (
              <PublicServiceDetailContent
                currency={currency}
                service={service}
              />
            ) : null}
          </ViewStateSwitch>
        )}
        {service && viewState === VIEW_STATE.READY && onSelectForBooking ? (
          <Button
            className="mt-6 w-full"
            onClick={() => onSelectForBooking(service.id)}
          >
            {t("businessHome.details.selectAction")}
          </Button>
        ) : null}
      </div>
    </Modal>
  );
};
