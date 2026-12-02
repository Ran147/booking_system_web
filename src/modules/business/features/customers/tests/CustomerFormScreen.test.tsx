import { screen, waitFor } from "@testing-library/react";
import { FunctionsError } from "firebase/functions";
import type { ReactElement } from "react";
import { useLocation, type RouteObject } from "react-router";
import { beforeEach, describe, expect, it, vi, type Mock } from "vitest";
import { toast } from "@/components/common";
import { ROUTE_PATH, SEARCH_PARAM } from "@/constants";
import { BUSINESS_STATUS, type BusinessStatus } from "@/domain";
import { fetchBusinessGate } from "@/modules/business/layout/api/fetchBusinessGate";
import { renderRoutesWithProviders, SUBSCRIBER_SESSION } from "@/test-utils";
import { testI18n } from "@/test-utils/testI18n";
import { createCustomerFormScreen } from "./CustomerFormScreen.page";
import { createCustomer } from "../api/createCustomer";
import { CREATE_CUSTOMER_ERROR_REASON } from "../constants";
import { CustomerFormPage } from "../pages/CustomerFormPage";

vi.mock("../api/createCustomer", () => ({
  createCustomer: vi.fn(),
}));

vi.mock("@/modules/business/layout/api/fetchBusinessGate", () => ({
  fetchBusinessGate: vi.fn(),
}));

vi.mock("@/components/common", async (importOriginal) => {
  const original = await importOriginal<object>();
  return {
    ...original,
    toast: { error: vi.fn(), success: vi.fn() },
  };
});

const LIST_PATH = `${ROUTE_PATH.BUSINESS.ROOT}/${ROUTE_PATH.BUSINESS.CUSTOMERS}`;
const FORM_PATH = `${ROUTE_PATH.BUSINESS.ROOT}/${ROUTE_PATH.BUSINESS.CUSTOMER_NEW}`;
const LIST_MARKER = "customer-list-page";
const PROFILE_MARKER = "customer-profile-page";

const ProfileLocation = (): ReactElement => {
  const location = useLocation();
  return <p data-testid={PROFILE_MARKER}>{location.pathname}</p>;
};

const ListLocation = (): ReactElement => {
  const location = useLocation();
  return <p data-testid={LIST_MARKER}>{location.search}</p>;
};

const formRoutes: RouteObject[] = [
  { element: <CustomerFormPage />, path: FORM_PATH },
  { element: <ListLocation />, path: LIST_PATH },
  {
    element: <ProfileLocation />,
    path: `${ROUTE_PATH.BUSINESS.ROOT}/${ROUTE_PATH.BUSINESS.CUSTOMER_DETAIL}`,
  },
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

const renderCustomerForm = (): ReturnType<typeof createCustomerFormScreen> => {
  renderRoutesWithProviders(formRoutes, {
    initialPath: FORM_PATH,
    session: SUBSCRIBER_SESSION,
  });
  return createCustomerFormScreen();
};

describe("CustomerFormPage (KAN-88)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockBusinessStatus(BUSINESS_STATUS.ACTIVE);
    vi.mocked(createCustomer).mockResolvedValue({ customerId: "customer-new" });
  });

  it("AC-KAN-88-01: saves the name and phone for the session's business and returns to the list", async () => {
    const formScreen = renderCustomerForm();

    await formScreen.fillForm("  Ana Pérez ", "+506 8888-2222");
    await formScreen.clickSubmit();

    await waitFor(() => {
      expect(createCustomer).toHaveBeenCalledWith({
        businessId: SUBSCRIBER_SESSION.businessId,
        fullName: "Ana Pérez",
        phone: "+506 8888-2222",
      });
    });
    expect(await screen.findByTestId(LIST_MARKER)).toBeInTheDocument();
    expect(toast.success as Mock).toHaveBeenCalledWith(
      testI18n.t("business:customers.create.success"),
    );
  });

  it("AC-KAN-88-02: empty name and phone show validation:required and nothing is sent", async () => {
    const formScreen = renderCustomerForm();

    await formScreen.clickSubmit();

    expect(
      await screen.findAllByText(testI18n.t("validation:required")),
    ).toHaveLength(2);
    expect(createCustomer).not.toHaveBeenCalled();
  });

  it("AC-KAN-88-03: a name longer than the limit shows validation:tooLong", async () => {
    const formScreen = renderCustomerForm();

    await formScreen.fillForm("a".repeat(81), "+506 8888-2222");
    await formScreen.clickSubmit();

    expect(
      await formScreen.findText(testI18n.t("validation:tooLong")),
    ).toBeInTheDocument();
    expect(createCustomer).not.toHaveBeenCalled();
  });

  it("AC-KAN-88-03: a phone with the wrong format shows the phone error", async () => {
    const formScreen = renderCustomerForm();

    await formScreen.fillForm("Ana Pérez", "12-ab");
    await formScreen.clickSubmit();

    expect(
      await formScreen.findText(testI18n.t("validation:phoneInvalid")),
    ).toBeInTheDocument();
    expect(createCustomer).not.toHaveBeenCalled();
  });

  it("AC-KAN-88-04: an inactive business sees the read-only notice and cannot save", async () => {
    mockBusinessStatus(BUSINESS_STATUS.INACTIVE);
    const formScreen = renderCustomerForm();

    expect(
      await formScreen.findText(testI18n.t("business:errors.readOnly")),
    ).toBeInTheDocument();
    expect(formScreen.getSubmitButton()).toBeDisabled();
    expect(formScreen.getFullNameInput()).toBeDisabled();
  });

  it("AC-KAN-88-04: the server answering read-only shows business:errors.readOnly", async () => {
    vi.mocked(createCustomer).mockRejectedValue(
      new FunctionsError("failed-precondition", "read only", {
        reason: CREATE_CUSTOMER_ERROR_REASON.BUSINESS_READ_ONLY,
      }),
    );
    const formScreen = renderCustomerForm();

    await formScreen.fillForm("Ana Pérez", "+506 8888-2222");
    await formScreen.clickSubmit();

    expect(
      await formScreen.findText(testI18n.t("business:errors.readOnly")),
    ).toBeInTheDocument();
  });

  it("AC-KAN-88-05: a network failure shows common:errors.network and keeps what was typed", async () => {
    vi.mocked(createCustomer).mockRejectedValue(
      new FunctionsError("internal", "network"),
    );
    const formScreen = renderCustomerForm();

    await formScreen.fillForm("Ana Pérez", "+506 8888-2222");
    await formScreen.clickSubmit();

    expect(
      await formScreen.findText(testI18n.t("common:errors.network")),
    ).toBeInTheDocument();
    expect(formScreen.getFullNameInput()).toHaveValue("Ana Pérez");
    expect(formScreen.getPhoneInput()).toHaveValue("+506 8888-2222");
    expect(screen.queryByTestId(LIST_MARKER)).not.toBeInTheDocument();
  });

  it("AC-KAN-88-06: a phone already used shows the duplicate error and opens that customer's profile", async () => {
    vi.mocked(createCustomer).mockRejectedValue(
      new FunctionsError("already-exists", "duplicate", {
        existingCustomerId: "customer-ana",
        existingPhone: "8888-2222",
        reason: CREATE_CUSTOMER_ERROR_REASON.DUPLICATE_PHONE,
      }),
    );
    const formScreen = renderCustomerForm();

    await formScreen.fillForm("Ana Pérez", "+506 8888 2222");
    await formScreen.clickSubmit();

    expect(
      await formScreen.findText(
        testI18n.t("business:customers.create.duplicatePhoneError"),
      ),
    ).toBeInTheDocument();

    await formScreen.clickOpenExistingCustomer();

    expect(await screen.findByTestId(PROFILE_MARKER)).toHaveTextContent(
      `${LIST_PATH}/customer-ana`,
    );
  });

  it("AC-KAN-88-06: without the existing customer's id, the list opens searching their phone", async () => {
    vi.mocked(createCustomer).mockRejectedValue(
      new FunctionsError("already-exists", "duplicate", {
        existingPhone: "8888-2222",
        reason: CREATE_CUSTOMER_ERROR_REASON.DUPLICATE_PHONE,
      }),
    );
    const formScreen = renderCustomerForm();

    await formScreen.fillForm("Ana Pérez", "+506 8888 2222");
    await formScreen.clickSubmit();
    await formScreen.findText(
      testI18n.t("business:customers.create.duplicatePhoneError"),
    );

    await formScreen.clickOpenExistingCustomer();

    const searchParameters = new URLSearchParams(
      (await screen.findByTestId(LIST_MARKER)).textContent ?? "",
    );
    // The phone as the existing customer has it, so the list finds them.
    expect(searchParameters.get(SEARCH_PARAM.SEARCH)).toBe("8888-2222");
  });
});
