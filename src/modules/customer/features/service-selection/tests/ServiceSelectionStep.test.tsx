import { screen, waitFor } from "@testing-library/react";
import { FirebaseError } from "firebase/app";
import { BUSINESS_STATUS } from "@/domain";
import { renderWithProviders, CUSTOMER_SESSION, testI18n } from "@/test-utils";
import type { PageCursor } from "@/types";
import { fetchBookableService, fetchBookableCatalog } from "../api";
import { createServiceSelectionStepPage } from "./ServiceSelectionStep.page";
import { fetchIsBusinessBookable } from "../api/fetchIsBusinessBookable";
import { ServiceSelectionStep } from "../components/ServiceSelectionStep";
import type {
  ServiceSelectionDraft,
  ServiceSelectionStepProps,
} from "../models";

vi.mock("../api/fetchBookableService");
vi.mock("../api/fetchBookableCatalog");

vi.mock("../api/fetchIsBusinessBookable");

const BUSINESS_ID = "business-one";
const SERVICE = {
  durationMinutes: 45,
  id: "service-one",
  name: "Corte clÃ¡sico",
  priceInCents: 120000,
};

const renderServiceSelection = ({
  businessStatus = BUSINESS_STATUS.ACTIVE,
  initialServiceId,
  initialSelection,
  onSelectionChange,
  onSelectionValidated = vi.fn(),
}: {
  readonly businessStatus?: (typeof BUSINESS_STATUS)[keyof typeof BUSINESS_STATUS];
  readonly initialServiceId?: string;
  readonly initialSelection?: ServiceSelectionDraft;
  readonly onSelectionChange?: ServiceSelectionStepProps["onSelectionChange"];
  readonly onSelectionValidated?: (serviceId: string) => void;
} = {}): void => {
  renderWithProviders(
    <ServiceSelectionStep
      businessId={BUSINESS_ID}
      businessStatus={businessStatus}
      currency="USD"
      initialServiceId={initialServiceId}
      initialSelection={initialSelection}
      onSelectionChange={onSelectionChange}
      onSelectionValidated={onSelectionValidated}
    />,
    {
      initialPath: "/negocio/seleccion",
      session: CUSTOMER_SESSION,
    },
  );
};

describe("ServiceSelectionStep", () => {
  beforeEach(() => {
    vi.mocked(fetchIsBusinessBookable).mockResolvedValue(true);
    vi.mocked(fetchBookableCatalog).mockResolvedValue({
      items: [SERVICE],
      nextCursor: null,
      totalCount: 1,
    });
    vi.mocked(fetchBookableService).mockResolvedValue({
      ...SERVICE,
    });
  });

  it("KAN-135: selects one active service and revalidates it in the same business", async () => {
    const onSelectionValidated = vi.fn();
    renderServiceSelection({ onSelectionValidated });
    const page = createServiceSelectionStepPage();

    await page.selectService(SERVICE.name);
    expect(page.getServiceOption(SERVICE.name)).toBeChecked();
    await page.clickContinue();

    expect(fetchBookableService).toHaveBeenCalledWith(BUSINESS_ID, SERVICE.id);
    expect(onSelectionValidated).toHaveBeenCalledWith(SERVICE.id);
  });

  it("KAN-135: preserves a preselected service while the step remains mounted", async () => {
    renderServiceSelection({ initialServiceId: SERVICE.id });
    const page = createServiceSelectionStepPage();

    expect(await page.findServiceOption(SERVICE.name)).toBeChecked();
  });

  it("KAN-135: requires one service before validating the selection", async () => {
    renderServiceSelection();
    const page = createServiceSelectionStepPage();

    await page.findServiceOption(SERVICE.name);
    await page.clickContinue();

    expect(screen.getByRole("alert")).toHaveTextContent(
      testI18n.t("customer:serviceSelection.errors.required"),
    );
    expect(fetchBookableService).not.toHaveBeenCalled();
  });

  it.each([
    "an inactive service",
    "a service from another business",
    "a missing service",
  ])("KAN-135: rejects %s using the tenant-scoped active lookup", async () => {
    vi.mocked(fetchBookableService).mockResolvedValue(null);
    renderServiceSelection({ initialServiceId: SERVICE.id });
    const page = createServiceSelectionStepPage();

    await page.findServiceOption(SERVICE.name);
    await page.clickContinue();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      testI18n.t("customer:serviceSelection.errors.unavailable"),
    );
    expect(page.getServiceOption(SERVICE.name)).not.toBeChecked();
    expect(fetchBookableCatalog).toHaveBeenCalledTimes(2);
  });

  it.each([
    BUSINESS_STATUS.INACTIVE,
    BUSINESS_STATUS.SUSPENDED,
    BUSINESS_STATUS.PENDING,
    BUSINESS_STATUS.REJECTED,
  ])("KAN-135: blocks selection for a %s business", async (businessStatus) => {
    renderServiceSelection({ businessStatus });

    expect(
      screen.getByText(
        testI18n.t("customer:serviceSelection.errors.businessUnavailable"),
      ),
    ).toBeInTheDocument();
    expect(fetchBookableCatalog).not.toHaveBeenCalled();
    expect(
      screen.queryByRole("button", {
        name: testI18n.t("customer:serviceSelection.continueAction"),
      }),
    ).not.toBeInTheDocument();
  });

  it("KAN-135: exposes loading while active services are pending", () => {
    vi.mocked(fetchBookableCatalog).mockReturnValue(
      new Promise(() => undefined),
    );

    renderServiceSelection();

    expect(screen.getByRole("status")).toHaveAccessibleName(
      testI18n.t("status.loading"),
    );
  });

  it("KAN-135: reports a service-list network failure without a continue action", async () => {
    vi.mocked(fetchBookableCatalog).mockRejectedValue(new Error("offline"));

    renderServiceSelection();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      testI18n.t("errors.network"),
    );
    expect(
      screen.queryByRole("button", {
        name: testI18n.t("customer:serviceSelection.continueAction"),
      }),
    ).not.toBeInTheDocument();
  });

  it("KAN-135: shows an empty state without active services", async () => {
    vi.mocked(fetchBookableCatalog).mockResolvedValue({
      items: [],
      nextCursor: null,
      totalCount: 0,
    });

    renderServiceSelection();

    expect(
      await screen.findByText(
        testI18n.t("customer:serviceSelection.list.empty"),
      ),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", {
        name: testI18n.t("customer:serviceSelection.continueAction"),
      }),
    ).not.toBeInTheDocument();
  });

  it("KAN-135: reports a network failure while revalidating a service", async () => {
    vi.mocked(fetchBookableService).mockRejectedValue(new Error("offline"));
    renderServiceSelection({ initialServiceId: SERVICE.id });
    const page = createServiceSelectionStepPage();

    await page.findServiceOption(SERVICE.name);
    await page.clickContinue();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      testI18n.t("customer:serviceSelection.errors.network"),
    );
  });

  it("KAN-135: stops before service validation if the business became unavailable", async () => {
    vi.mocked(fetchIsBusinessBookable).mockResolvedValue(false);
    const onSelectionValidated = vi.fn();
    renderServiceSelection({
      initialServiceId: SERVICE.id,
      onSelectionValidated,
    });
    const page = createServiceSelectionStepPage();
    await page.findServiceOption(SERVICE.name);
    await page.clickContinue();
    expect(
      await screen.findByText(
        testI18n.t("customer:serviceSelection.errors.businessUnavailable"),
      ),
    ).toBeInTheDocument();
    expect(fetchBookableService).not.toHaveBeenCalled();
    expect(onSelectionValidated).not.toHaveBeenCalled();
  });

  it("KAN-135: reports a business-read failure without advancing", async () => {
    vi.mocked(fetchIsBusinessBookable).mockRejectedValue(new Error("offline"));
    const onSelectionValidated = vi.fn();
    renderServiceSelection({
      initialServiceId: SERVICE.id,
      onSelectionValidated,
    });
    const page = createServiceSelectionStepPage();
    await page.findServiceOption(SERVICE.name);
    await page.clickContinue();
    expect(await screen.findByRole("alert")).toHaveTextContent(
      testI18n.t("customer:serviceSelection.errors.network"),
    );
    expect(onSelectionValidated).not.toHaveBeenCalled();
  });

  it("KAN-135: treats denied public reads of a deactivated service as unavailable", async () => {
    vi.mocked(fetchBookableService).mockRejectedValue(
      new FirebaseError("permission-denied", "Denied"),
    );
    renderServiceSelection({ initialServiceId: SERVICE.id });
    const page = createServiceSelectionStepPage();
    await page.findServiceOption(SERVICE.name);
    await page.clickContinue();
    expect(await screen.findByRole("alert")).toHaveTextContent(
      testI18n.t("customer:serviceSelection.errors.unavailable"),
    );
  });

  it("KAN-135: retries a failed list query", async () => {
    vi.mocked(fetchBookableCatalog).mockRejectedValueOnce(new Error("offline"));
    renderServiceSelection();
    const page = createServiceSelectionStepPage();
    await screen.findByRole("alert");
    await page.clickRetry();
    expect(await page.findServiceOption(SERVICE.name)).toBeInTheDocument();
  });

  it("KAN-135: replaces a selection and notifies the flow to invalidate downstream progress", async () => {
    const secondService = {
      ...SERVICE,
      id: "service-two",
      name: "Second service",
    };
    vi.mocked(fetchBookableCatalog).mockResolvedValue({
      items: [SERVICE, secondService],
      nextCursor: null,
      totalCount: 2,
    });
    const onSelectionChange = vi.fn();
    renderServiceSelection({ initialServiceId: SERVICE.id, onSelectionChange });
    const page = createServiceSelectionStepPage();
    await page.selectService(secondService.name);
    expect(page.getServiceOption(SERVICE.name)).not.toBeChecked();
    expect(page.getServiceOption(secondService.name)).toBeChecked();
    expect(onSelectionChange).toHaveBeenCalledWith({
      businessId: BUSINESS_ID,
      serviceId: secondService.id,
      userId: CUSTOMER_SESSION.userId,
    });
  });

  it("KAN-135: restores a draft supplied after returning from another step", async () => {
    renderServiceSelection({
      initialSelection: {
        businessId: BUSINESS_ID,
        serviceId: SERVICE.id,
        userId: CUSTOMER_SESSION.userId,
      },
    });
    expect(
      await createServiceSelectionStepPage().findServiceOption(SERVICE.name),
    ).toBeChecked();
  });

  it.each([
    { businessId: "other-business", userId: CUSTOMER_SESSION.userId },
    { businessId: BUSINESS_ID, userId: "other-customer" },
  ])(
    "KAN-135: ignores a draft belonging to another scope %j",
    async (scope) => {
      renderServiceSelection({
        initialSelection: { ...scope, serviceId: SERVICE.id },
      });
      expect(
        await createServiceSelectionStepPage().findServiceOption(SERVICE.name),
      ).not.toBeChecked();
    },
  );

  it("KAN-135: clears the retained draft when the chosen service is no longer available", async () => {
    vi.mocked(fetchBookableService).mockResolvedValue(null);
    const onSelectionChange = vi.fn();
    renderServiceSelection({ initialServiceId: SERVICE.id, onSelectionChange });
    const page = createServiceSelectionStepPage();
    await page.findServiceOption(SERVICE.name);
    await page.clickContinue();
    await waitFor(() => expect(onSelectionChange).toHaveBeenCalledWith(null));
  });

  it("KAN-135: keeps the chosen service when paging forward and backward", async () => {
    const cursor = { id: SERVICE.id } as PageCursor;
    vi.mocked(fetchBookableCatalog).mockImplementation(
      async ({ pageCursor }) => ({
        items: pageCursor
          ? [{ ...SERVICE, id: "service-two", name: "Second service" }]
          : [SERVICE],
        nextCursor: pageCursor ? null : cursor,
        totalCount: 2,
      }),
    );
    renderServiceSelection();
    const page = createServiceSelectionStepPage();
    await page.selectService(SERVICE.name);
    await page.clickNextPage();
    await page.findServiceOption("Second service");
    await page.clickPreviousPage();
    expect(await page.findServiceOption(SERVICE.name)).toBeChecked();
  });

  it("KAN-135: allows keyboard selection with exactly one checked option", async () => {
    vi.mocked(fetchBookableCatalog).mockResolvedValue({
      items: [
        SERVICE,
        { ...SERVICE, id: "service-two", name: "Second service" },
      ],
      nextCursor: null,
      totalCount: 2,
    });
    renderServiceSelection({ initialServiceId: SERVICE.id });
    const page = createServiceSelectionStepPage();
    await page.selectNextWithKeyboard(SERVICE.name);
    await waitFor(() =>
      expect(page.getServiceOption("Second service")).toBeChecked(),
    );
    expect(page.getServiceOption(SERVICE.name)).not.toBeChecked();
  });
});
