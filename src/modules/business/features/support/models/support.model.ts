import type { SupportTicket, SupportTicketStatus } from "@/domain";
import type { Nullable } from "@/types";

/**
 * Form values for creating a new support ticket.
 */
export interface CreateSupportTicketFormValues {
  readonly message: string;
  readonly subject: string;
}

/**
 * Props for the CreateSupportTicketModal component.
 */
export interface CreateSupportTicketModalProps {
  readonly isOpen: boolean;
  readonly isSubmitting: boolean;
  readonly onClose: () => void;
  readonly onSubmit: (values: CreateSupportTicketFormValues) => Promise<void>;
}

/**
 * Props for the SupportTicketDetailDrawer component.
 */
export interface SupportTicketDetailDrawerProps {
  readonly formatDateTime: (dateOrString: Date | string) => string;
  readonly isOpen: boolean;
  readonly onClose: () => void;
  readonly ticket: Nullable<SupportTicket>;
}

/**
 * Props for the SupportTicketList component.
 */
export interface SupportTicketListProps {
  readonly formatDateTime: (dateOrString: Date | string) => string;
  readonly isLoading: boolean;
  readonly onOpenCreateModal: () => void;
  readonly onSelectTicket: (ticket: SupportTicket) => void;
  readonly tickets: readonly SupportTicket[];
}

/**
 * Props for the SupportTicketStatusBadge component.
 */
export interface SupportTicketStatusBadgeProps {
  readonly className?: string;
  readonly status: SupportTicketStatus;
}

/**
 * Contract for the Business Support ViewModel.
 */
export interface SupportTicketsViewModel {
  readonly closeCreateModal: () => void;
  readonly closeDetailDrawer: () => void;
  readonly formatDateTime: (dateOrString: Date | string) => string;
  readonly handleCreateTicket: (
    formValues: CreateSupportTicketFormValues,
  ) => Promise<void>;
  readonly isCreateModalOpen: boolean;
  readonly isCreating: boolean;
  readonly isDetailDrawerOpen: boolean;
  readonly isEmpty: boolean;
  readonly isError: boolean;
  readonly isLoading: boolean;
  readonly openCreateModal: () => void;
  readonly openDetailDrawer: (ticket: SupportTicket) => void;
  readonly selectedTicket: Nullable<SupportTicket>;
  readonly tickets: readonly SupportTicket[];
  readonly totalCount: number;
}
