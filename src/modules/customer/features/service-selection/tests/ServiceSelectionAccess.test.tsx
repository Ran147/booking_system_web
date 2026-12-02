import { act, screen, waitFor } from "@testing-library/react";
import { useState, type ReactElement } from "react";
import { Route, Routes } from "react-router";
import { BUSINESS_STATUS, USER_ROLE } from "@/domain";
import { SESSION_STATUS, type Session } from "@/modules/auth";
import { AuthContext } from "@/modules/auth/context/AuthContext";
import {
  CUSTOMER_SESSION,
  SIGNED_OUT_SESSION,
  renderRoutesWithProviders,
  renderWithProviders,
  testI18n,
} from "@/test-utils";
import { fetchBookableService, fetchBookableCatalog } from "../api";
import { createServiceSelectionStepPage } from "./ServiceSelectionStep.page";
import { fetchIsBusinessBookable } from "../api/fetchIsBusinessBookable";
import { ServiceSelectionStep } from "../components/ServiceSelectionStep";

vi.mock("../api/fetchBookableService");
vi.mock("../api/fetchBookableCatalog");
vi.mock("../api/fetchIsBusinessBookable");

const SERVICE = {
  durationMinutes: 45,
  id: "service-one",
  name: "First service",
  priceInCents: 2500,
};
const PROPERTIES = {
  businessId: "business-one",
  businessStatus: BUSINESS_STATUS.ACTIVE,
  currency: "USD",
  onSelectionValidated: vi.fn(),
};

interface SelectionScope {
  readonly businessId: string;
  readonly session: Session;
}

const renderMutableSelection = (
  onSelectionValidated: (serviceId: string) => void,
): { readonly changeScope: (scope: SelectionScope) => void } => {
  let updateScope: (scope: SelectionScope) => void = (): void => undefined;
  const SelectionHarness = (): ReactElement => {
    const [scope, setScope] = useState<SelectionScope>({
      businessId: PROPERTIES.businessId,
      session: CUSTOMER_SESSION,
    });
    updateScope = setScope;
    return (
      <AuthContext.Provider value={{ session: scope.session }}>
        <Routes>
          <Route
            path="/test-selection"
            element={
              <ServiceSelectionStep
                {...PROPERTIES}
                businessId={scope.businessId}
                onSelectionValidated={onSelectionValidated}
              />
            }
          />
          <Route path="*" element={null} />
        </Routes>
      </AuthContext.Provider>
    );
  };
  renderWithProviders(<SelectionHarness />, {
    session: CUSTOMER_SESSION,
    initialPath: "/test-selection",
  });
  return {
    changeScope: (scope): void => {
      act(() => updateScope(scope));
    },
  };
};

describe("ServiceSelectionStep access and scope", () => {
  beforeEach(() => {
    vi.mocked(fetchBookableCatalog).mockResolvedValue({
      items: [SERVICE],
      nextCursor: null,
      totalCount: 1,
    });
    vi.mocked(fetchBookableService).mockResolvedValue({
      ...SERVICE,
    });
    vi.mocked(fetchIsBusinessBookable).mockResolvedValue(true);
  });

  it("KAN-135: redirects a visitor without loading services and retains the return path", async () => {
    const { router } = renderRoutesWithProviders(
      [
        {
          element: <ServiceSelectionStep {...PROPERTIES} />,
          path: "/test-selection",
        },
        { element: null, path: "*" },
      ],
      {
        session: SIGNED_OUT_SESSION,
        initialPath: "/test-selection?service=service-one",
      },
    );
    await waitFor(() =>
      expect(router.state.location.pathname).toBe("/sign-in"),
    );
    expect(
      new URLSearchParams(router.state.location.search).get("redirectTo"),
    ).toBe("/test-selection?service=service-one");
    expect(fetchBookableCatalog).not.toHaveBeenCalled();
  });

  it.each([
    USER_ROLE.SUBSCRIBER,
    USER_ROLE.BUSINESS_OWNER,
    USER_ROLE.COLLABORATOR,
    USER_ROLE.SUPER_ADMIN,
  ])(
    "KAN-135: denies non-customer role %s before querying services",
    async (role) => {
      const { router } = renderRoutesWithProviders(
        [
          {
            element: <ServiceSelectionStep {...PROPERTIES} />,
            path: "/test-selection",
          },
          { element: null, path: "*" },
        ],
        {
          session: { ...CUSTOMER_SESSION, role },
          initialPath: "/test-selection",
        },
      );
      await waitFor(() =>
        expect(router.state.location.pathname).not.toBe("/test-selection"),
      );
      expect(fetchBookableCatalog).not.toHaveBeenCalled();
      expect(screen.queryByRole("radio")).not.toBeInTheDocument();
    },
  );

  it("KAN-135: waits for session resolution without loading the selector", () => {
    renderWithProviders(<ServiceSelectionStep {...PROPERTIES} />, {
      session: { status: SESSION_STATUS.LOADING },
    });
    expect(screen.getByRole("status")).toHaveAccessibleName(
      testI18n.t("status.loading"),
    );
    expect(fetchBookableCatalog).not.toHaveBeenCalled();
  });

  it("KAN-135: preserves legacy client access used by the customer portal", async () => {
    renderWithProviders(<ServiceSelectionStep {...PROPERTIES} />, {
      session: { ...CUSTOMER_SESSION, role: USER_ROLE.CLIENT },
    });
    expect(
      await createServiceSelectionStepPage().findServiceOption(SERVICE.name),
    ).toBeInTheDocument();
  });

  it.each([
    { businessId: PROPERTIES.businessId, session: SIGNED_OUT_SESSION },
    { businessId: "business-two", session: CUSTOMER_SESSION },
    {
      businessId: PROPERTIES.businessId,
      session: { ...CUSTOMER_SESSION, userId: "another-customer" },
    },
  ])(
    "KAN-135: discards late validation after scope change %j",
    async (nextScope) => {
      let completeValidation: (
        service: Awaited<ReturnType<typeof fetchBookableService>>,
      ) => void = (): void => undefined;
      vi.mocked(fetchBookableService).mockReturnValue(
        new Promise((resolve) => {
          completeValidation = resolve;
        }),
      );
      const onSelectionValidated = vi.fn();
      const harness = renderMutableSelection(onSelectionValidated);
      const page = createServiceSelectionStepPage();
      await page.selectService(SERVICE.name);
      await page.clickContinue();
      await waitFor(() =>
        expect(fetchBookableService).toHaveBeenCalledTimes(1),
      );
      expect(page.getContinueButton()).toBeDisabled();
      harness.changeScope(nextScope);
      await act(async () => {
        completeValidation({
          ...SERVICE,
        });
      });
      expect(onSelectionValidated).not.toHaveBeenCalled();
      if (nextScope.session.status === SESSION_STATUS.SIGNED_IN) {
        expect(await page.findServiceOption(SERVICE.name)).not.toBeChecked();
      } else {
        expect(screen.queryByRole("radio")).not.toBeInTheDocument();
      }
    },
  );

  it("KAN-135: prevents double validation while a check is pending", async () => {
    vi.mocked(fetchIsBusinessBookable).mockReturnValue(
      new Promise(() => undefined),
    );
    renderMutableSelection(vi.fn());
    const page = createServiceSelectionStepPage();
    await page.selectService(SERVICE.name);
    await page.clickContinue();
    await page.clickContinue();
    expect(fetchIsBusinessBookable).toHaveBeenCalledTimes(1);
    expect(fetchBookableService).not.toHaveBeenCalled();
  });
});
