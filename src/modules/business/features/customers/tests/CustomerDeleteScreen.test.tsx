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
import { createCustomerDeleteScreen } from "./CustomerDeleteScreen.page";
import { deleteCustomer } from "../api/deleteCustomer";
import { fetchCustomerBookingsPage } from "../api/fetchCustomerBookingsPage";
import { fetchCustomerDetail } from "../api/fetchCustomerDetail";
import { fetchCustomerMetrics } from "../api/fetchCustomerMetrics";
import { DELETE_CUSTOMER_ERROR_REASON } from "../constants";
import { CustomerProfilePage } from "../pages/CustomerProfilePage";

vi.mock("../api/deleteCustomer", () => ({ deleteCustomer: vi.fn() }));
vi.mock("../api/fetchCustomerDetail", () => ({ fetchCustomerDetail: vi.fn() }));
vi.mock("../api/fetchCustomerBookingsPage", () => ({
  fetchCustomerBookingsPage: vi.fn(),
}));
vi.mock("../api/fetchCustomerMetrics", () => ({
  fetchCustomerMetrics: vi.fn(),
}));
vi.mock("@/modules/business/layout/api/fetchBusinessGate", () => ({
  fetchBusinessGate: vi.fn(),
}));
vi.mock("@/components/common", async (importOriginal) => {
  const original = await importOriginal<object>();
  return { ...original, toast: { error: vi.fn(), success: vi.fn() } };
});

const PROFILE_PATH = `${ROUTE_PATH.BUSINESS.ROOT}/${ROUTE_PATH.BUSINESS.CUSTOMER_DETAIL}`;
const LIST_PATH = `${ROUTE_PATH.BUSINESS.ROOT}/${ROUTE_PATH.BUSINESS.CUSTOMERS}`;
const ANA_PATH = `${LIST_PATH}/customer-ana`;
const LIST_MARKER = "customer-list-page";
const deleteRoutes: RouteObject[] = [
  { element: <CustomerProfilePage />, path: PROFILE_PATH },
  { element: <p data-testid={LIST_MARKER} />, path: LIST_PATH },
];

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

const rejectDeleteWith = (
  code: ConstructorParameters<typeof FunctionsError>[0],
  reason?: string,
): void => {
  vi.mocked(deleteCustomer).mockRejectedValue(
    new FunctionsError(code, "rejected", reason ? { reason } : undefined),
  );
};

const renderProfile = (): ReturnType<typeof createCustomerDeleteScreen> => {
  renderRoutesWithProviders(deleteRoutes, {
    initialPath: ANA_PATH,
    session: SUBSCRIBER_SESSION,
  });
  return createCustomerDeleteScreen();
};

describe("CustomerProfilePage delete a customer (KAN-95)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockBusinessStatus(BUSINESS_STATUS.ACTIVE);
    vi.mocked(fetchCustomerDetail).mockResolvedValue({
      email: null,
      fullName: "Ana Perez",
      hasAccount: false,
      id: "customer-ana",
      phone: "+506 8888 0000",
      status: CUSTOMER_STATUS.ACTIVE,
    });
    vi.mocked(fetchCustomerBookingsPage).mockResolvedValue({
      items: [],
      nextCursor: null,
    });
    vi.mocked(fetchCustomerMetrics).mockResolvedValue({
      cancelledCount: 0,
      lastVisitAt: null,
      noShowCount: 0,
      totalCount: 0,
    });
    vi.mocked(deleteCustomer).mockResolvedValue({ customerId: "customer-ana" });
  });

  it("AC-KAN-95-01: confirming deletes the customer of the session's business and returns to the list", async () => {
    const profile = renderProfile();

    await profile.openDeleteDialog();
    await profile.confirmDelete();

    await waitFor(() => {
      expect(deleteCustomer).toHaveBeenCalledWith({
        businessId: SUBSCRIBER_SESSION.businessId,
        customerId: "customer-ana",
      });
    });
    expect(await profile.findTestId(LIST_MARKER)).toBeInTheDocument();
    expect(toast.success as Mock).toHaveBeenCalledWith(
      testI18n.t("business:customers.delete.success"),
    );
  });

  it("AC-KAN-95-02: a customer with bookings shows the error that leads to anonymize and stays", async () => {
    rejectDeleteWith(
      "failed-precondition",
      DELETE_CUSTOMER_ERROR_REASON.HAS_BOOKINGS,
    );
    const profile = renderProfile();

    await profile.openDeleteDialog();
    await profile.confirmDelete();

    expect(
      await profile.findDialogText(
        testI18n.t("business:customers.delete.hasBookingsError"),
      ),
    ).toBeInTheDocument();
    expect(toast.success as Mock).not.toHaveBeenCalled();
  });

  it("AC-KAN-95-03: a read-only business sees the action disabled", async () => {
    mockBusinessStatus(BUSINESS_STATUS.INACTIVE);
    const profile = renderProfile();

    await waitFor(async () => {
      expect(await profile.findDeleteAction()).toBeDisabled();
    });
  });

  it("AC-KAN-95-03: the server answering read-only shows business:errors.readOnly", async () => {
    rejectDeleteWith(
      "failed-precondition",
      DELETE_CUSTOMER_ERROR_REASON.BUSINESS_READ_ONLY,
    );
    const profile = renderProfile();

    await profile.openDeleteDialog();
    await profile.confirmDelete();

    expect(
      await profile.findDialogText(testI18n.t("business:errors.readOnly")),
    ).toBeInTheDocument();
  });

  it("AC-KAN-95-04: a network failure keeps the dialog open with common:errors.network", async () => {
    rejectDeleteWith("internal");
    const profile = renderProfile();

    await profile.openDeleteDialog();
    await profile.confirmDelete();

    expect(
      await profile.findDialogText(testI18n.t("common:errors.network")),
    ).toBeInTheDocument();
    expect(profile.queryDialog()).toBeInTheDocument();
  });

  it("a caller without permission sees common:errors.permissionDenied", async () => {
    rejectDeleteWith("permission-denied");
    const profile = renderProfile();

    await profile.openDeleteDialog();
    await profile.confirmDelete();

    expect(
      await profile.findDialogText(
        testI18n.t("common:errors.permissionDenied"),
      ),
    ).toBeInTheDocument();
  });

  it("a customer already deleted returns to the list with common:errors.notFound", async () => {
    rejectDeleteWith("not-found");
    const profile = renderProfile();

    await profile.openDeleteDialog();
    await profile.confirmDelete();

    expect(await profile.findTestId(LIST_MARKER)).toBeInTheDocument();
    expect(toast.error as Mock).toHaveBeenCalledWith(
      testI18n.t("common:errors.notFound"),
    );
  });

  it("AC-KAN-95-06: cancelling closes the dialog and deletes nothing", async () => {
    const profile = renderProfile();

    await profile.openDeleteDialog();
    await profile.cancelDelete();

    await waitFor(() => {
      expect(profile.queryDialog()).not.toBeInTheDocument();
    });
    expect(deleteCustomer).not.toHaveBeenCalled();
  });
});
