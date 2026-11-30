import { waitFor } from "@testing-library/react";
import { FunctionsError } from "firebase/functions";
import type { RouteObject } from "react-router";
import { beforeEach, describe, expect, it, vi, type Mock } from "vitest";
import { toast } from "@/components/common";
import { ROUTE_PATH } from "@/constants";
import {
  BUSINESS_STATUS,
  CUSTOMER_STATUS,
  type BusinessStatus,
} from "@/domain";
import { fetchBusinessGate } from "@/modules/business/layout/api/fetchBusinessGate";
import { renderRoutesWithProviders, SUBSCRIBER_SESSION } from "@/test-utils";
import { testI18n } from "@/test-utils/testI18n";
import { createCustomerInviteScreen } from "./CustomerInviteScreen.page";
import { fetchCustomerBookingsPage } from "../api/fetchCustomerBookingsPage";
import { fetchCustomerDetail } from "../api/fetchCustomerDetail";
import { fetchCustomerMetrics } from "../api/fetchCustomerMetrics";
import { fetchCustomerNotesPage } from "../api/fetchCustomerNotesPage";
import { inviteCustomer } from "../api/inviteCustomer";
import { INVITE_CUSTOMER_ERROR_REASON } from "../constants";
import type { CustomerDetail } from "../models";
import { CustomerProfilePage } from "../pages/CustomerProfilePage";

vi.mock("../api/inviteCustomer", () => ({ inviteCustomer: vi.fn() }));
vi.mock("../api/fetchCustomerDetail", () => ({ fetchCustomerDetail: vi.fn() }));
vi.mock("../api/fetchCustomerBookingsPage", () => ({
  fetchCustomerBookingsPage: vi.fn(),
}));
vi.mock("../api/fetchCustomerMetrics", () => ({
  fetchCustomerMetrics: vi.fn(),
}));
vi.mock("../api/fetchCustomerNotesPage", () => ({
  fetchCustomerNotesPage: vi.fn(),
}));
vi.mock("@/modules/business/layout/api/fetchBusinessGate", () => ({
  fetchBusinessGate: vi.fn(),
}));
vi.mock("@/components/common", async (importOriginal) => {
  const original = await importOriginal<object>();
  return { ...original, toast: { error: vi.fn(), success: vi.fn() } };
});

const PROFILE_PATH = `${ROUTE_PATH.BUSINESS.ROOT}/${ROUTE_PATH.BUSINESS.CUSTOMER_DETAIL}`;
const ANA_PATH = `${ROUTE_PATH.BUSINESS.ROOT}/${ROUTE_PATH.BUSINESS.CUSTOMERS}/customer-ana`;
const EDIT_MARKER = "customer-edit-page";
const inviteRoutes: RouteObject[] = [
  { element: <CustomerProfilePage />, path: PROFILE_PATH },
  {
    element: <p data-testid={EDIT_MARKER} />,
    path: `${ROUTE_PATH.BUSINESS.ROOT}/${ROUTE_PATH.BUSINESS.CUSTOMER_EDIT}`,
  },
];
const ONE_HOUR_MS = 3_600_000;
const ANA_EMAIL = "ana@example.com";

const ANA: CustomerDetail = Object.freeze({
  email: ANA_EMAIL,
  fullName: "Ana Perez",
  hasAccount: false,
  id: "customer-ana",
  invitedAt: null,
  phone: "+506 8888 0000",
  status: CUSTOMER_STATUS.ACTIVE,
});

const mockBusinessStatus = (status: BusinessStatus): void => {
  vi.mocked(fetchBusinessGate).mockResolvedValue({
    currency: null,
    name: "Salon Central",
    rejectionReason: null,
    signedUpAt: null,
    status,
    timeZone: "America/Costa_Rica",
  });
};

const mockCustomer = (fields: Partial<CustomerDetail> = {}): void => {
  vi.mocked(fetchCustomerDetail).mockResolvedValue({ ...ANA, ...fields });
};

const rejectInviteWith = (
  code: ConstructorParameters<typeof FunctionsError>[0],
  details?: Readonly<Record<string, unknown>>,
): void => {
  vi.mocked(inviteCustomer).mockRejectedValue(
    new FunctionsError(code, "rejected", details),
  );
};

// The part of a dated message before its {{date}}: the date depends on the
// clock of the test run.
const DATE_PLACEHOLDER = "{{date}}";
const REGEX_SPECIAL_CHARACTERS = /[.*+?^${}()|[\]\\]/gu;
type DatedMessageKey =
  | "business:customers.invite.lastSent"
  | "business:customers.invite.tooSoonError";

const textBeforeDate = (key: DatedMessageKey): RegExp =>
  new RegExp(
    (
      testI18n.t(key, { date: DATE_PLACEHOLDER }).split(DATE_PLACEHOLDER)[0] ??
      ""
    ).replace(REGEX_SPECIAL_CHARACTERS, "\\$&"),
    "u",
  );

const renderProfile = (): ReturnType<typeof createCustomerInviteScreen> => {
  renderRoutesWithProviders(inviteRoutes, {
    initialPath: ANA_PATH,
    session: SUBSCRIBER_SESSION,
  });
  return createCustomerInviteScreen();
};

describe("CustomerProfilePage invite a customer to create an account (KAN-97)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockBusinessStatus(BUSINESS_STATUS.ACTIVE);
    mockCustomer();
    vi.mocked(fetchCustomerBookingsPage).mockResolvedValue({
      items: [],
      nextCursor: null,
    });
    vi.mocked(fetchCustomerNotesPage).mockResolvedValue({
      items: [],
      nextCursor: null,
      totalCount: 0,
    });
    vi.mocked(fetchCustomerMetrics).mockResolvedValue({
      cancelledCount: 0,
      lastVisitAt: null,
      noShowCount: 0,
      totalCount: 0,
    });
    vi.mocked(inviteCustomer).mockResolvedValue({
      customerId: "customer-ana",
      invitedAt: new Date().toISOString(),
    });
  });

  it("AC-KAN-97-01: confirming invites the customer of the session's business and shows the sent message", async () => {
    const profile = renderProfile();

    expect(
      await profile.findText(
        testI18n.t("business:customers.invite.notInvited"),
      ),
    ).toBeInTheDocument();
    await profile.openInvite();
    expect(
      await profile.findText(
        testI18n.t("business:customers.invite.description", {
          email: ANA_EMAIL,
        }),
      ),
    ).toBeInTheDocument();
    await profile.confirmInvite();

    await waitFor(() => {
      expect(inviteCustomer).toHaveBeenCalledWith({
        businessId: SUBSCRIBER_SESSION.businessId,
        customerId: "customer-ana",
      });
    });
    expect(toast.success as Mock).toHaveBeenCalledWith(
      testI18n.t("business:customers.invite.sent", { email: ANA_EMAIL }),
    );
    await waitFor(() => {
      expect(profile.queryDialog()).not.toBeInTheDocument();
    });
  });

  it("AC-KAN-97-01: cancelling the dialog sends nothing", async () => {
    const profile = renderProfile();

    await profile.openInvite();
    await profile.cancelInvite();

    await waitFor(() => {
      expect(profile.queryDialog()).not.toBeInTheDocument();
    });
    expect(inviteCustomer).not.toHaveBeenCalled();
  });

  it("AC-KAN-97-03: a customer without an email shows the error and sends nothing", async () => {
    mockCustomer({ email: null });
    const profile = renderProfile();

    await profile.openInvite();

    expect(await profile.findAlert()).toHaveTextContent(
      testI18n.t("business:customers.invite.emailRequiredError"),
    );
    expect(profile.queryDialog()).not.toBeInTheDocument();
    expect(inviteCustomer).not.toHaveBeenCalled();
  });

  it("AC-KAN-97-03: without an email, the error offers to edit the customer", async () => {
    mockCustomer({ email: null });
    const profile = renderProfile();

    await profile.openInvite();
    await profile.clickEditCustomer();

    expect(await profile.findTestId(EDIT_MARKER)).toBeInTheDocument();
  });

  it("AC-KAN-97-03: if the server says the email is missing, the edit link is offered too", async () => {
    rejectInviteWith("failed-precondition", {
      reason: INVITE_CUSTOMER_ERROR_REASON.EMAIL_REQUIRED,
    });
    const profile = renderProfile();

    await profile.openInvite();
    await profile.confirmInvite();

    expect(await profile.findAlert()).toHaveTextContent(
      testI18n.t("business:customers.invite.emailRequiredError"),
    );
    expect(await profile.findEditCustomerAction()).toBeInTheDocument();
  });

  it("AC-KAN-97-04: a customer with an account has no invite action", async () => {
    mockCustomer({ hasAccount: true });
    const profile = renderProfile();

    expect(
      await profile.findText(
        testI18n.t("business:customers.profile.hasAccount"),
      ),
    ).toBeInTheDocument();
    expect(profile.queryInviteAction()).not.toBeInTheDocument();
  });

  it("AC-KAN-97-04: if the server says the customer already has an account, that is shown", async () => {
    rejectInviteWith("failed-precondition", {
      reason: INVITE_CUSTOMER_ERROR_REASON.ALREADY_REGISTERED,
    });
    const profile = renderProfile();

    await profile.openInvite();
    await profile.confirmInvite();

    expect(await profile.findAlert()).toHaveTextContent(
      testI18n.t("business:customers.invite.alreadyRegisteredError"),
    );
  });

  it("AC-KAN-97-05: a read-only business sees the action disabled and the notice", async () => {
    mockBusinessStatus(BUSINESS_STATUS.SUSPENDED);
    const profile = renderProfile();

    expect(
      await profile.findTextInInvite(testI18n.t("business:errors.readOnly")),
    ).toBeInTheDocument();
    expect(await profile.findInviteAction()).toBeDisabled();
  });

  it("AC-KAN-97-05: if the business turned read-only meanwhile, the server answer is shown", async () => {
    rejectInviteWith("failed-precondition", {
      reason: INVITE_CUSTOMER_ERROR_REASON.BUSINESS_READ_ONLY,
    });
    const profile = renderProfile();

    await profile.openInvite();
    await profile.confirmInvite();

    expect(await profile.findAlert()).toHaveTextContent(
      testI18n.t("business:errors.readOnly"),
    );
  });

  it("AC-KAN-97-06: an email that could not be sent shows the unknown error", async () => {
    rejectInviteWith("unavailable", {
      reason: INVITE_CUSTOMER_ERROR_REASON.EMAIL_NOT_SENT,
    });
    const profile = renderProfile();

    await profile.openInvite();
    await profile.confirmInvite();

    expect(await profile.findAlert()).toHaveTextContent(
      testI18n.t("common:errors.unknown"),
    );
    expect(toast.success as Mock).not.toHaveBeenCalled();
  });

  it("AC-KAN-97-06: a request that never reached the server shows the network error", async () => {
    rejectInviteWith("unavailable");
    const profile = renderProfile();

    await profile.openInvite();
    await profile.confirmInvite();

    expect(await profile.findAlert()).toHaveTextContent(
      testI18n.t("common:errors.network"),
    );
  });

  it("AC-KAN-97-07: within 24 hours of the last invitation the action is disabled with the date it opens again", async () => {
    mockCustomer({ invitedAt: new Date(Date.now() - ONE_HOUR_MS) });
    const profile = renderProfile();

    expect(await profile.findInviteAction()).toBeDisabled();
    expect(
      await profile.findText(
        textBeforeDate("business:customers.invite.lastSent"),
      ),
    ).toBeInTheDocument();
    expect(
      await profile.findText(
        textBeforeDate("business:customers.invite.tooSoonError"),
      ),
    ).toBeInTheDocument();
  });

  it("AC-KAN-97-07: if the server says it is too soon, the waiting message is shown", async () => {
    rejectInviteWith("resource-exhausted", {
      reason: INVITE_CUSTOMER_ERROR_REASON.TOO_SOON,
      retryAfterSeconds: 3600,
    });
    const profile = renderProfile();

    await profile.openInvite();
    await profile.confirmInvite();

    expect(await profile.findAlert()).toHaveTextContent(
      textBeforeDate("business:customers.invite.tooSoonError"),
    );
  });

  it("AS-12: after 24 hours the customer can be invited again", async () => {
    mockCustomer({ invitedAt: new Date(Date.now() - 25 * ONE_HOUR_MS) });
    const profile = renderProfile();

    expect(await profile.findInviteAction()).toBeEnabled();
  });

  it("an anonymized customer has no invite action (KAN-98)", async () => {
    mockCustomer({ isAnonymized: true });
    const profile = renderProfile();

    expect(await profile.findText("Ana Perez")).toBeInTheDocument();
    expect(profile.queryInviteAction()).not.toBeInTheDocument();
  });

  it("AC-KAN-97-08: a blocked customer has no invite action", async () => {
    mockCustomer({ status: CUSTOMER_STATUS.BLOCKED });
    const profile = renderProfile();

    expect(await profile.findText("Ana Perez")).toBeInTheDocument();
    expect(profile.queryInviteAction()).not.toBeInTheDocument();
  });
});
