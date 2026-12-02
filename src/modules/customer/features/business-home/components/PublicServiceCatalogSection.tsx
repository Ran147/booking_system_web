import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import {
  Button,
  CursorPagination,
  ErrorState,
  ViewStateSwitch,
} from "@/components/common";
import { ERROR_MESSAGE_KEY, I18N_NAMESPACE, VIEW_STATE } from "@/constants";
import { PublicServiceCatalog } from "./PublicServiceCatalog";
import { usePublicServiceCatalogViewModel } from "../hooks/usePublicServiceCatalogViewModel";

import type { PublicServiceCatalogSectionProps } from "../models/PublicServiceCatalogSection.model";

export const PublicServiceCatalogSection = ({
  headingLevel: Heading = "h1",
  onServiceClick,
}: PublicServiceCatalogSectionProps): ReactElement => {
  const { t } = useTranslation(I18N_NAMESPACE.CUSTOMER);
  const { catalogHeadingReference, catalogResultsReference, ...viewModel } =
    usePublicServiceCatalogViewModel();
  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-10">
      <section className="flex min-w-0 flex-col gap-6">
        <header className="space-y-2">
          <Heading
            className="scroll-mt-6 text-2xl font-semibold tracking-tight outline-none focus-visible:ring-2 focus-visible:ring-primary"
            ref={catalogHeadingReference}
            tabIndex={-1}
          >
            {t("businessHome.catalog.title")}
          </Heading>
          <p className="text-foreground/80">
            {t("businessHome.catalog.description")}
          </p>
        </header>
        <div
          aria-busy={viewModel.viewState === VIEW_STATE.LOADING}
          ref={catalogResultsReference}
        >
          {viewModel.viewState === VIEW_STATE.ERROR ? (
            <div className="flex flex-col items-center gap-4">
              <ErrorState messageKey={ERROR_MESSAGE_KEY.NETWORK} />
              <Button onClick={viewModel.handleRetry} variant="outline">
                {t("businessHome.catalog.retryAction")}
              </Button>
            </div>
          ) : (
            <ViewStateSwitch
              emptyMessage={t(
                viewModel.totalCount > 0
                  ? "businessHome.catalog.pageEmpty"
                  : "businessHome.catalog.empty",
              )}
              viewState={viewModel.viewState}
            >
              <PublicServiceCatalog
                onServiceClick={onServiceClick}
                currency={viewModel.currency}
                services={viewModel.services}
              />
            </ViewStateSwitch>
          )}
        </div>
        <div className="min-h-11">
          {viewModel.totalCount > 0 ? (
            <CursorPagination
              hasNextPage={viewModel.hasNextPage}
              hasPreviousPage={viewModel.hasPreviousPage}
              onNextPageClick={viewModel.handleNextPage}
              onPreviousPageClick={viewModel.handlePreviousPage}
              pageNumber={viewModel.pageNumber}
              totalCount={viewModel.totalCount}
            />
          ) : null}
        </div>
      </section>
    </div>
  );
};
