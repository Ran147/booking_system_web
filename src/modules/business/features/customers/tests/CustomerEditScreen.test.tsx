import { waitFor } from "@testing-library/react";
import type { DocumentSnapshot } from "firebase/firestore";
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
import { createCustomerEditScreen } from "./CustomerEditScreen.page";
import { mapCustomerDetail } from "../api/CustomerDocument.schema";
import { fetchCustomerBookingsPage } from "../api/fetchCustomerBookingsPage";
import { fetchCustomerDetail } from "../api/fetchCustomerDetail";
import { fetchCustomerMetrics } from "../api/fetchCustomerMetrics";
import { updateCustomer } from "../api/updateCustomer";
import { UPDATE_CUSTOMER_ERROR_REASON } from "../constants";
import type { CustomerDetail } from "../models";
import { CustomerEditPage } from "../pages/CustomerEditPage";
import { CustomerProfilePage } from "../pages/CustomerProfilePage";

vi.mock("../api/updateCustomer", () => ({ updateCustomer: vi.fn() }));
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

const CUSTOMERS_PATH = `${ROUTE_PATH.BUSINESS.ROOT}/${ROUTE_PATH.BUSINESS.CUSTOMERS}`;
const ANA_PROFILE_PATH = `${CUSTOMERS_PATH}/customer-ana`;
const ANA_EDIT_PATH = `${ANA_PROFILE_PATH}/edit`;
const LIST_MARKER = "customer-list-page";
const PROFILE_MARKER = "customer-profile-page";
const editRoutes: RouteObject[] = [
  {
    element: <CustomerEditPage />,
    path: `${ROUTE_PATH.BUSINESS.ROOT}/${ROUTE_PATH.BUSINESS.CUSTOMER_EDIT}`,
  },
  {
    element: <p data-testid={PROFILE_MARKER} />,
    path: `${ROUTE_PATH.BUSINESS.ROOT}/${ROUTE_PATH.BUSINESS.CUSTOMER_DETAIL}`,
  },
  {
    element: <p data-testid={LIST_MARKER} />,
    path: CUSTOMERS_PATH,
  },
];
const profileRoutes: RouteObject[] = [
  {
    element: <CustomerProfilePage />,
    path: `${ROUTE_PATH.BUSINESS.ROOT}/${ROUTE_PATH.BUSINESS.CUSTOMER_DETAIL}`,
  },
  {
    element: <CustomerEditPage />,
    path: `${ROUTE_PATH.BUSINESS.ROOT}/${ROUTE_PATH.BUSINESS.CUSTOMER_EDIT}`,
  },
];

const ANA: CustomerDetail = {
  email: null,
  fullName: "Ana Perez",
  hasAccount: false,
  id: "customer-ana",
  isAnonymized: false,
  phone: "+506 8888 0000",
  status: CUSTOMER_STATUS.ACTIVE,
};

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

const rejectUpdateWith = (
  code: ConstructorParameters<typeof FunctionsError>[0],
  details?: Record<string, string>,
): void => {
  vi.mocked(updateCustomer).mockRejectedValue(
    new FunctionsError(code, "rejected", details),
  );
};

const renderAt = (
  routes: RouteObject[],
  initialPath: string,
): ReturnType<typeof createCustomerEditScreen> => {
  renderRoutesWithProviders(routes, {
    initialPath,
    session: SUBSCRIBER_SESSION,
  });
  return createCustomerEditScreen();
};

const renderEdit = (): ReturnType<typeof createCustomerEditScreen> =>
  renderAt(editRoutes, ANA_EDIT_PATH);

describe("CustomerEditPage (KAN-91)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockBusinessStatus(BUSINESS_STATUS.ACTIVE);
    vi.mocked(fetchCustomerDetail).mockResolvedValue(ANA);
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
    vi.mocked(updateCustomer).mockResolvedValue({ customerId: "customer-ana" });
  });

  it("AC-KAN-91-01: the form starts with the customer's data, saves the whole record and returns to the profile", async () => {
    const edit = renderEdit();
    const nameInput = await edit.findFullNameInput();
    await waitFor(() => {
      expect(nameInput).toHaveValue("Ana Perez");
    });

    await edit.replaceValue(nameInput, "Ana Pérez Mora");
    await edit.replaceValue(await edit.findEmailInput(), " ana@demo.test ");
    await edit.clickSave();

    await waitFor(() => {
      expect(updateCustomer).toHaveBeenCalledWith({
        businessId: SUBSCRIBER_SESSION.businessId,
        customerId: "customer-ana",
        email: "ana@demo.test",
        fullName: "Ana Pérez Mora",
        phone: "+506 8888 0000",
      });
    });
    expect(await edit.findTestId(PROFILE_MARKER)).toBeInTheDocument();
    expect(toast.success as Mock).toHaveBeenCalledWith(
      testI18n.t("business:customers.edit.success"),
    );
  });

  it("AC-KAN-91-01: an empty email is sent as null", async () => {
    vi.mocked(fetchCustomerDetail).mockResolvedValue({
      ...ANA,
      email: "ana@demo.test",
    });
    const edit = renderEdit();
    const emailInput = await edit.findEmailInput();
    await waitFor(() => {
      expect(emailInput).toHaveValue("ana@demo.test");
    });

    await edit.replaceValue(emailInput, "");
    await edit.clickSave();

    await waitFor(() => {
      expect(updateCustomer).toHaveBeenCalledWith(
        expect.objectContaining({ email: null }),
      );
    });
  });

  it("AC-KAN-91-02: a customer with an account says only this business's data changes", async () => {
    vi.mocked(fetchCustomerDetail).mockResolvedValue({
      ...ANA,
      hasAccount: true,
    });
    const edit = renderEdit();

    expect(
      await edit.findText(testI18n.t("business:customers.edit.accountNotice")),
    ).toBeInTheDocument();
  });

  it("AC-KAN-91-03: an empty name or a bad email shows the error and saves nothing", async () => {
    const edit = renderEdit();
    const nameInput = await edit.findFullNameInput();
    await waitFor(() => {
      expect(nameInput).toHaveValue("Ana Perez");
    });

    await edit.replaceValue(nameInput, "");
    await edit.replaceValue(await edit.findEmailInput(), "ana@");
    await edit.clickSave();

    expect(
      await edit.findText(testI18n.t("validation:required")),
    ).toBeInTheDocument();
    expect(
      await edit.findText(testI18n.t("validation:emailInvalid")),
    ).toBeInTheDocument();
    expect(updateCustomer).not.toHaveBeenCalled();
  });

  it("AC-KAN-91-04: a read-only business sees the notice and cannot save", async () => {
    mockBusinessStatus(BUSINESS_STATUS.SUSPENDED);
    const edit = renderEdit();

    expect(
      await edit.findText(testI18n.t("business:errors.readOnly")),
    ).toBeInTheDocument();
    expect(edit.getSaveButton()).toBeDisabled();
  });

  it("AC-KAN-91-04: the server answering read-only shows business:errors.readOnly", async () => {
    rejectUpdateWith("failed-precondition", {
      reason: UPDATE_CUSTOMER_ERROR_REASON.BUSINESS_READ_ONLY,
    });
    const edit = renderEdit();
    await waitFor(async () => {
      expect(await edit.findFullNameInput()).toHaveValue("Ana Perez");
    });

    await edit.clickSave();

    expect(
      await edit.findText(testI18n.t("business:errors.readOnly")),
    ).toBeInTheDocument();
  });

  it("AC-KAN-91-05: a network failure keeps what was typed and shows common:errors.network", async () => {
    rejectUpdateWith("internal");
    const edit = renderEdit();
    const nameInput = await edit.findFullNameInput();
    await waitFor(() => {
      expect(nameInput).toHaveValue("Ana Perez");
    });

    await edit.replaceValue(nameInput, "Ana María");
    await edit.clickSave();

    expect(
      await edit.findText(testI18n.t("common:errors.network")),
    ).toBeInTheDocument();
    expect(nameInput).toHaveValue("Ana María");
  });

  it("a phone of another customer shows the duplicate error and opens that customer", async () => {
    rejectUpdateWith("already-exists", {
      existingCustomerId: "customer-luis",
      reason: UPDATE_CUSTOMER_ERROR_REASON.DUPLICATE_PHONE,
    });
    const edit = renderEdit();
    await waitFor(async () => {
      expect(await edit.findFullNameInput()).toHaveValue("Ana Perez");
    });

    await edit.clickSave();
    expect(
      await edit.findText(
        testI18n.t("business:customers.create.duplicatePhoneError"),
      ),
    ).toBeInTheDocument();
    await edit.clickOpenExistingCustomer();

    expect(await edit.findTestId(PROFILE_MARKER)).toBeInTheDocument();
  });

  it("a duplicate phone without the other customer's id still shows the error and opens the list", async () => {
    rejectUpdateWith("already-exists", {
      reason: UPDATE_CUSTOMER_ERROR_REASON.DUPLICATE_PHONE,
    });
    const edit = renderEdit();
    await waitFor(async () => {
      expect(await edit.findFullNameInput()).toHaveValue("Ana Perez");
    });

    await edit.clickSave();
    expect(
      await edit.findText(
        testI18n.t("business:customers.create.duplicatePhoneError"),
      ),
    ).toBeInTheDocument();
    await edit.clickOpenExistingCustomer();

    expect(await edit.findTestId(LIST_MARKER)).toBeInTheDocument();
  });

  it("AC-KAN-91-06: an anonymized customer shows the notice without the form", async () => {
    vi.mocked(fetchCustomerDetail).mockResolvedValue({
      ...ANA,
      isAnonymized: true,
    });
    const edit = renderEdit();

    expect(
      await edit.findText(
        testI18n.t("business:customers.edit.anonymizedError"),
      ),
    ).toBeInTheDocument();
    expect(edit.queryFullNameInput()).not.toBeInTheDocument();
  });

  it("AC-KAN-91-01: the profile's Edit action opens the form", async () => {
    const edit = renderAt(profileRoutes, ANA_PROFILE_PATH);

    await edit.clickEditAction();

    expect(await edit.findEmailInput()).toBeInTheDocument();
  });

  it("AC-KAN-91-04: the profile's Edit action is disabled in a read-only business", async () => {
    mockBusinessStatus(BUSINESS_STATUS.INACTIVE);
    const edit = renderAt(profileRoutes, ANA_PROFILE_PATH);

    await waitFor(async () => {
      expect(await edit.findEditAction()).toBeDisabled();
    });
  });

  it("AC-KAN-91-06: an anonymized customer's profile has no Edit action", async () => {
    vi.mocked(fetchCustomerDetail).mockResolvedValue({
      ...ANA,
      isAnonymized: true,
    });
    const edit = renderAt(profileRoutes, ANA_PROFILE_PATH);
    await edit.findText("Ana Perez");

    expect(edit.queryEditAction()).not.toBeInTheDocument();
  });

  it("AC-KAN-91-06: a record with anonymizedAt reads as anonymized", () => {
    const snapshot = {
      ["data"]: () => ({ anonymizedAt: new Date(), status: "active" }),
      id: "customer-x",
    } as unknown as DocumentSnapshot;

    expect(mapCustomerDetail(snapshot).isAnonymized).toBe(true);
  });
});
