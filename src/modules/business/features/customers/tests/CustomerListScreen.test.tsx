import { screen as testingScreen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { FirebaseError } from "firebase/app";
import type { RouteObject } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  ERROR_MESSAGE_KEY,
  FIREBASE_ERROR_CODE,
  ROUTE_PATH,
} from "@/constants";
import {
  BUSINESS_STATUS,
  CUSTOMER_STATUS,
  type BusinessStatus,
} from "@/domain";
import { fetchBusinessGate } from "@/modules/business/layout/api/fetchBusinessGate";
import { renderRoutesWithProviders, SUBSCRIBER_SESSION } from "@/test-utils";
import type { PageCursor } from "@/types";
import { createCustomerListScreen } from "./CustomerListScreen.page";
import { fetchCustomerListPage } from "../api/fetchCustomerListPage";
import type { CustomerListItem } from "../models";
import { CustomerListPage } from "../pages/CustomerListPage";

vi.mock("../api/fetchCustomerListPage", () => ({
  fetchCustomerListPage: vi.fn(),
}));

vi.mock("@/modules/business/layout/api/fetchBusinessGate", () => ({
  fetchBusinessGate: vi.fn(),
}));

const CUSTOMERS_PATH = `${ROUTE_PATH.BUSINESS.ROOT}/${ROUTE_PATH.BUSINESS.CUSTOMERS}`;
const CUSTOMER_NEW_PATH = `${ROUTE_PATH.BUSINESS.ROOT}/${ROUTE_PATH.BUSINESS.CUSTOMER_NEW}`;
const CUSTOMER_FORM_MARKER = "customer-form-page";
const listRoutes: RouteObject[] = [
  { element: <CustomerListPage />, path: CUSTOMERS_PATH },
  {
    element: <p data-testid={CUSTOMER_FORM_MARKER} />,
    path: CUSTOMER_NEW_PATH,
  },
];

const ANA: CustomerListItem = {
  email: "ana@demo.test",
  fullName: "Ana Perez",
  id: "customer-ana",
  phone: "+506 8888 0000",
  status: CUSTOMER_STATUS.ACTIVE,
};

const LUIS: CustomerListItem = {
  email: null,
  fullName: "Luis Mora",
  id: "customer-luis",
  phone: null,
  status: CUSTOMER_STATUS.BLOCKED,
};

const NEXT_CURSOR = { id: "customer-luis" } as unknown as PageCursor;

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

const lastFetchArguments = (): Parameters<typeof fetchCustomerListPage>[0] => {
  const lastCall = vi.mocked(fetchCustomerListPage).mock.calls.at(-1);
  if (!lastCall) {
    throw new Error("fetchCustomerListPage was not called");
  }
  return lastCall[0];
};

const renderCustomerList = (): ReturnType<typeof createCustomerListScreen> => {
  renderRoutesWithProviders(listRoutes, {
    initialPath: CUSTOMERS_PATH,
    session: SUBSCRIBER_SESSION,
  });
  return createCustomerListScreen();
};

describe("CustomerListPage (KAN-89, KAN-88)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockBusinessStatus(BUSINESS_STATUS.ACTIVE);
    vi.mocked(fetchCustomerListPage).mockResolvedValue({
      items: [ANA, LUIS],
      nextCursor: NEXT_CURSOR,
      totalCount: 3,
    });
  });

  it("AC-KAN-89-01: shows the first page of the business's customers with name, phone, email, status and the total", async () => {
    const screen = renderCustomerList();

    expect(await screen.findText("Ana Perez")).toBeInTheDocument();
    expect(await screen.findText("+506 8888 0000")).toBeInTheDocument();
    expect(await screen.findText("ana@demo.test")).toBeInTheDocument();
    expect(
      await screen.findStatusBadge(CUSTOMER_STATUS.BLOCKED),
    ).toBeInTheDocument();
    expect(await screen.findPaginationSummary(3, 1)).toBeInTheDocument();
    expect(lastFetchArguments().businessId).toBe(SUBSCRIBER_SESSION.businessId);
  });

  it("AC-KAN-89-01: moves to the next page and back with the cursor", async () => {
    const screen = renderCustomerList();
    await screen.findText("Ana Perez");

    await screen.clickNextPage();
    await waitFor(() => {
      expect(lastFetchArguments().pageCursor).toBe(NEXT_CURSOR);
    });
    expect(await screen.findPaginationSummary(3, 2)).toBeInTheDocument();

    await screen.clickPreviousPage();
    await waitFor(() => {
      expect(lastFetchArguments().pageCursor).toBeNull();
    });
  });

  it("AC-KAN-89-02: searching sends the term and restarts at page 1", async () => {
    const screen = renderCustomerList();
    await screen.findText("Ana Perez");
    await screen.clickNextPage();
    await screen.findPaginationSummary(3, 2);

    await screen.typeSearch("Ana");

    await waitFor(() => {
      expect(lastFetchArguments().filters.searchTerm).toBe("Ana");
    });
    expect(lastFetchArguments().pageCursor).toBeNull();
  });

  it("AC-KAN-89-03: filtering by status sends the status", async () => {
    const screen = renderCustomerList();
    await screen.findText("Ana Perez");

    await screen.selectStatusFilter(CUSTOMER_STATUS.BLOCKED);

    await waitFor(() => {
      expect(lastFetchArguments().filters.status).toBe(CUSTOMER_STATUS.BLOCKED);
    });
  });

  it("AC-KAN-89-04: a network failure shows common:errors.network and retry loads the list", async () => {
    vi.mocked(fetchCustomerListPage).mockRejectedValueOnce(
      new FirebaseError(FIREBASE_ERROR_CODE.UNAVAILABLE, "offline"),
    );
    const screen = renderCustomerList();

    expect(
      await screen.findErrorMessage(ERROR_MESSAGE_KEY.NETWORK),
    ).toBeInTheDocument();
    expect(screen.queryTable()).not.toBeInTheDocument();

    await screen.clickRetry();

    expect(await screen.findText("Ana Perez")).toBeInTheDocument();
  });

  it("AC-KAN-89-04: another failure shows common:errors.unknown instead of the previous page", async () => {
    const screen = renderCustomerList();
    await screen.findText("Ana Perez");
    vi.mocked(fetchCustomerListPage).mockRejectedValueOnce(new Error("boom"));

    await screen.clickNextPage();

    expect(
      await screen.findErrorMessage(ERROR_MESSAGE_KEY.UNKNOWN),
    ).toBeInTheDocument();
    expect(screen.queryText("Ana Perez")).not.toBeInTheDocument();
  });

  it("AC-KAN-89-05: a business without customers shows the empty state", async () => {
    vi.mocked(fetchCustomerListPage).mockResolvedValue({
      items: [],
      nextCursor: null,
      totalCount: 0,
    });
    const screen = renderCustomerList();

    expect(await screen.findEmptyState()).toBeInTheDocument();
    expect(screen.queryTable()).not.toBeInTheDocument();
  });

  it("AC-KAN-89-05: a search with no match shows no results and clears the filters", async () => {
    const screen = renderCustomerList();
    await screen.findText("Ana Perez");
    vi.mocked(fetchCustomerListPage).mockResolvedValue({
      items: [],
      nextCursor: null,
      totalCount: 0,
    });

    await screen.typeSearch("Zoe");

    expect(await screen.findNoResultsState()).toBeInTheDocument();
    await screen.clickClearFilters();
    await waitFor(() => {
      expect(lastFetchArguments().filters.searchTerm).toBe("");
    });
  });

  it("AC-KAN-89-06: an inactive business still reads its customers and sees the read-only notice", async () => {
    mockBusinessStatus(BUSINESS_STATUS.INACTIVE);
    const screen = renderCustomerList();

    expect(await screen.findText("Ana Perez")).toBeInTheDocument();
    expect(await screen.findReadOnlyNotice()).toBeInTheDocument();
  });

  it("AC-KAN-89-06: an inactive business sees the create action disabled", async () => {
    mockBusinessStatus(BUSINESS_STATUS.INACTIVE);
    const screen = renderCustomerList();
    await screen.findReadOnlyNotice();

    expect(await screen.findCreateButton()).toBeDisabled();
  });

  it("AC-KAN-88-01: the create action opens the form to register a customer", async () => {
    const screen = renderCustomerList();
    await screen.findText("Ana Perez");

    await userEvent.click(await screen.findCreateButton());

    expect(
      await testingScreen.findByTestId(CUSTOMER_FORM_MARKER),
    ).toBeInTheDocument();
  });

  it("AC-KAN-90-01: the customer's name opens their profile", async () => {
    const screen = renderCustomerList();

    expect(await screen.findProfileLink("Ana Perez")).toHaveAttribute(
      "href",
      `${CUSTOMERS_PATH}/customer-ana`,
    );
  });

  it("AC-KAN-89-06: an active business sees no read-only notice", async () => {
    const screen = renderCustomerList();
    await screen.findText("Ana Perez");

    expect(screen.queryReadOnlyNotice()).not.toBeInTheDocument();
  });
});
