import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CursorPagination,
  EmptyState,
  ErrorState,
  Spinner,
} from "@/components/common";
import { I18N_NAMESPACE, VIEW_STATE } from "@/constants";
import { CustomerNoteForm } from "./CustomerNoteForm";
import { CustomerNoteList } from "./CustomerNoteList";
import { useCustomerNotesViewModel } from "../hooks";

interface CustomerNotesProps {
  readonly customerId: string;
}

/**
 * "Notas internas" of the profile (KAN-92). Only the business's team reads
 * them; a failure here does not hide the rest of the profile.
 */
export const CustomerNotes = ({
  customerId,
}: CustomerNotesProps): ReactElement => {
  const { t } = useTranslation([I18N_NAMESPACE.BUSINESS]);
  const viewModel = useCustomerNotesViewModel(customerId);
  const { notesViewState } = viewModel;
  const title = t("business:customers.notes.title");

  return (
    <section aria-label={title}>
      <Card>
        <CardHeader>
          <CardTitle>{title}</CardTitle>
          <CardDescription>
            {t("business:customers.notes.description")}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <CustomerNoteForm viewModel={viewModel} />

          {notesViewState === VIEW_STATE.LOADING && <Spinner />}

          {notesViewState === VIEW_STATE.ERROR && (
            <ErrorState
              messageKey={viewModel.notesErrorMessageKey}
              onRetry={viewModel.handleRetry}
              retryLabel={t("business:customers.list.retryAction")}
            />
          )}

          {notesViewState === VIEW_STATE.EMPTY && (
            <EmptyState message={t("business:customers.notes.empty")} />
          )}

          {notesViewState === VIEW_STATE.READY && (
            <>
              <CustomerNoteList rows={viewModel.noteRows} />
              <CursorPagination
                hasNextPage={viewModel.hasNextPage}
                hasPreviousPage={viewModel.hasPreviousPage}
                onNextPageClick={viewModel.handleNextPage}
                onPreviousPageClick={viewModel.handlePreviousPage}
                pageNumber={viewModel.pageNumber}
                totalCount={viewModel.totalCount}
              />
            </>
          )}
        </CardContent>
      </Card>
    </section>
  );
};
