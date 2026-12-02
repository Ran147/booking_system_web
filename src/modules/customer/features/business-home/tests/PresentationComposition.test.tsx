import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useLocation, type RouteObject } from "react-router";
import { BUSINESS_STATUS } from "@/domain";
import { CustomerLayout } from "@/modules/customer/layout/CustomerLayout";
import { fetchBusinessPublicProfileBySlug } from "@/modules/customer/layout/api/fetchBusinessPublicProfileBySlug";
import {
  CUSTOMER_SESSION,
  renderRoutesWithProviders,
  testI18n,
} from "@/test-utils";
import { BusinessHomePage } from "../BusinessHomePage";
import { fetchPublicServiceDetail } from "../api/fetchPublicServiceDetail";
import { fetchPublicServicePage } from "../api/fetchPublicServicePage";

vi.mock("@/modules/customer/layout/api/fetchBusinessPublicProfileBySlug");
vi.mock("../api/fetchPublicServiceDetail");
vi.mock("../api/fetchPublicServicePage");
const PROFILE = {
  businessHours: {
    monday: [
      { opensAt: "09:00", closesAt: "12:00" },
      { opensAt: "14:00", closesAt: "18:00" },
    ],
    sunday: [],
  },
  contactEmail: null,
  contactPhone: null,
  currency: "USD",
  description: "Integrated public information",
  id: "business-integrated",
  logoUrl: null,
  name: "Integrated business",
  slug: "integrated-business",
  socialLinks: [],
  status: BUSINESS_STATUS.ACTIVE,
  timeZone: "America/Costa_Rica",
};
const SERVICE = {
  description: "Full description",
  durationMinutes: 90,
  id: "service-integrated",
  name: "Integrated service",
  priceInCents: 2500,
};
const BookingDestination = (): React.ReactElement => {
  const location = useLocation();
  return <p>{location.pathname + location.search}</p>;
};
const ROUTES: RouteObject[] = [
  {
    element: <CustomerLayout />,
    path: "/:businessSlug",
    children: [
      { index: true, element: <BusinessHomePage /> },
      { path: "book", element: <BookingDestination /> },
    ],
  },
];
const renderComposition = (): void => {
  renderRoutesWithProviders(ROUTES, {
    initialPath: "/integrated-business",
    session: CUSTOMER_SESSION,
  });
};
beforeEach(() => {
  vi.mocked(fetchBusinessPublicProfileBySlug).mockResolvedValue(PROFILE);
  vi.mocked(fetchPublicServicePage).mockResolvedValue({
    items: [SERVICE],
    nextCursor: null,
    totalCount: 1,
  });
  vi.mocked(fetchPublicServiceDetail).mockResolvedValue({
    ...SERVICE,
    imageUrl: null,
  });
});
it("KAN-112/KAN-113: composes information and catalog with one public profile query", async () => {
  renderComposition();
  expect(await screen.findByText(PROFILE.description)).toBeInTheDocument();
  expect(
    await screen.findByRole("list", {
      name: testI18n.t("customer:businessHome.catalog.label"),
    }),
  ).toBeInTheDocument();
  expect(
    screen.getByRole("heading", {
      level: 1,
      name: testI18n.t("customer:businessHome.business.informationTitle"),
    }),
  ).toBeInTheDocument();
  expect(
    screen.getByRole("heading", {
      level: 2,
      name: testI18n.t("customer:businessHome.catalog.title"),
    }),
  ).toBeInTheDocument();
  expect(
    screen.getByRole("region", {
      name: testI18n.t("customer:businessHome.hours.title"),
    }),
  ).toHaveTextContent(PROFILE.timeZone);
  expect(fetchBusinessPublicProfileBySlug).toHaveBeenCalledTimes(1);
});
it("KAN-114/KAN-135: opens real detail then hands serviceId to the existing selection route", async () => {
  renderComposition();
  const user = userEvent.setup();
  await user.click(await screen.findByRole("button", { name: SERVICE.name }));
  const dialog = await screen.findByRole("dialog");
  await user.click(
    await within(dialog).findByRole("button", {
      name: testI18n.t("customer:businessHome.details.selectAction"),
    }),
  );
  expect(
    await screen.findByText(
      "/integrated-business/book?serviceId=service-integrated",
    ),
  ).toBeInTheDocument();
  expect(fetchBusinessPublicProfileBySlug).toHaveBeenCalledTimes(1);
});
it("KAN-112/KAN-114: read-only business detail offers no booking handoff", async () => {
  vi.mocked(fetchBusinessPublicProfileBySlug).mockResolvedValue({
    ...PROFILE,
    status: BUSINESS_STATUS.INACTIVE,
  });
  renderComposition();
  const user = userEvent.setup();
  await user.click(await screen.findByRole("button", { name: SERVICE.name }));
  const dialog = await screen.findByRole("dialog");
  expect(
    await within(dialog).findByText(SERVICE.description),
  ).toBeInTheDocument();
  expect(
    within(dialog).queryByRole("button", {
      name: testI18n.t("customer:businessHome.details.selectAction"),
    }),
  ).not.toBeInTheDocument();
});
