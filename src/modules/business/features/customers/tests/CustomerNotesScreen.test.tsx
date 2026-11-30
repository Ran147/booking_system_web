import { waitFor } from "@testing-library/react";
import { FirebaseError } from "firebase/app";
import type { RouteObject } from "react-router";
import { beforeEach, describe, expect, it, vi, type Mock } from "vitest";
import { toast } from "@/components/common";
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
import { testI18n } from "@/test-utils/testI18n";
import { formatDateTime } from "@/utils";
import { createCustomerNotesScreen } from "./CustomerNotesScreen.page";
import { addCustomerNote } from "../api/addCustomerNote";
import { fetchCustomerBookingsPage } from "../api/fetchCustomerBookingsPage";
import { fetchCustomerDetail } from "../api/fetchCustomerDetail";
import { fetchCustomerMetrics } from "../api/fetchCustomerMetrics";
import { fetchCustomerNotesPage } from "../api/fetchCustomerNotesPage";
import type { CustomerNoteItem } from "../models";
import { CustomerProfilePage } from "../pages/CustomerProfilePage";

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
vi.mock("../api/addCustomerNote", () => ({ addCustomerNote: vi.fn() }));
vi.mock("@/modules/business/layout/api/fetchBusinessGate", () => ({
  fetchBusinessGate: vi.fn(),
}));
vi.mock("@/components/common", async (importOriginal) => {
  const original = await importOriginal<object>();
  return { ...original, toast: { error: vi.fn(), success: vi.fn() } };
});

const BUSINESS_TIME_ZONE = "America/Mexico_City";
const PROFILE_PATH = `${ROUTE_PATH.BUSINESS.ROOT}/${ROUTE_PATH.BUSINESS.CUSTOMER_DETAIL}`;
const ANA_PATH = `${ROUTE_PATH.BUSINESS.ROOT}/${ROUTE_PATH.BUSINESS.CUSTOMERS}/customer-ana`;
const profileRoutes: RouteObject[] = [
  { element: <CustomerProfilePage />, path: PROFILE_PATH },
];

const OLD_NOTE: CustomerNoteItem = {
  createdAt: new Date("2026-11-20T15:00:00.000Z"),
  id: "note-old",
  text: "Prefiere tijera",
};

const NEW_NOTE: CustomerNoteItem = {
  createdAt: new Date("2026-11-28T18:30:00.000Z"),
  id: "note-new",
  text: "Llega tarde",
};

const mockBusinessStatus = (status: BusinessStatus): void => {
  vi.mocked(fetchBusinessGate).mockResolvedValue({
    currency: null,
    name: "Salon Central",
    rejectionReason: null,
    signedUpAt: null,
    status,
    timeZone: BUSINESS_TIME_ZONE,
  });
};

const mockNotes = (items: CustomerNoteItem[]): void => {
  vi.mocked(fetchCustomerNotesPage).mockResolvedValue({
    items,
    nextCursor: null,
    totalCount: items.length,
  });
};

const renderProfile = (): ReturnType<typeof createCustomerNotesScreen> => {
  renderRoutesWithProviders(profileRoutes, {
    initialPath: ANA_PATH,
    session: SUBSCRIBER_SESSION,
  });
  return createCustomerNotesScreen();
};

describe("CustomerProfilePage internal notes (KAN-92)", () => {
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
    mockNotes([OLD_NOTE]);
    vi.mocked(addCustomerNote).mockResolvedValue();
  });

  it("AC-KAN-92-01: shows the notes with their date in the business time zone", async () => {
    const notes = renderProfile();

    expect(await notes.findText(OLD_NOTE.text)).toBeInTheDocument();
    expect(
      await notes.findText(
        formatDateTime(
          OLD_NOTE.createdAt,
          BUSINESS_TIME_ZONE,
          testI18n.language,
        ),
      ),
    ).toBeInTheDocument();
    expect(fetchCustomerNotesPage).toHaveBeenCalledWith(
      expect.objectContaining({
        businessId: SUBSCRIBER_SESSION.businessId,
        customerId: "customer-ana",
        pageCursor: null,
      }),
    );
  });

  it("AC-KAN-92-01: saving a note sends it for the session's business, empties the field and shows it first", async () => {
    const notes = renderProfile();
    await notes.findText(OLD_NOTE.text);
    mockNotes([NEW_NOTE, OLD_NOTE]);

    await notes.typeNote(`  ${NEW_NOTE.text} `);
    await notes.clickSaveNote();

    await waitFor(() => {
      expect(addCustomerNote).toHaveBeenCalledWith({
        businessId: SUBSCRIBER_SESSION.businessId,
        createdBy: SUBSCRIBER_SESSION.userId,
        customerId: "customer-ana",
        text: NEW_NOTE.text,
      });
    });
    await waitFor(async () => {
      const items = await notes.findNoteItems();
      expect(items[0]).toHaveTextContent(NEW_NOTE.text);
    });
    expect(notes.getNoteField()).toHaveValue("");
    expect(toast.success as Mock).toHaveBeenCalledWith(
      testI18n.t("business:customers.notes.saved"),
    );
  });

  it("AC-KAN-92-03: an empty note or only spaces shows validation:required and saves nothing", async () => {
    const notes = renderProfile();
    await notes.findText(OLD_NOTE.text);

    await notes.typeNote("   ");
    await notes.clickSaveNote();

    expect(
      await notes.findText(testI18n.t("validation:required")),
    ).toBeInTheDocument();
    expect(addCustomerNote).not.toHaveBeenCalled();
  });

  it("AC-KAN-92-04: a read-only business sees the notice and cannot save", async () => {
    mockBusinessStatus(BUSINESS_STATUS.SUSPENDED);
    const notes = renderProfile();

    expect(
      await notes.findTextInNotes(testI18n.t("business:errors.readOnly")),
    ).toBeInTheDocument();
    expect(notes.getSaveButton()).toBeDisabled();
    expect(notes.getNoteField()).toBeDisabled();
    // The notes are still read (KAN-49).
    expect(await notes.findText(OLD_NOTE.text)).toBeInTheDocument();
  });

  it("AC-KAN-92-04: the rules rejecting the note show business:errors.readOnly", async () => {
    vi.mocked(addCustomerNote).mockRejectedValue(
      new FirebaseError(FIREBASE_ERROR_CODE.PERMISSION_DENIED, "denied"),
    );
    const notes = renderProfile();
    await notes.findText(OLD_NOTE.text);

    await notes.typeNote(NEW_NOTE.text);
    await notes.clickSaveNote();

    expect(
      await notes.findText(testI18n.t("business:errors.readOnly")),
    ).toBeInTheDocument();
  });

  it("AC-KAN-92-05: a network failure shows common:errors.network and keeps the text", async () => {
    vi.mocked(addCustomerNote).mockRejectedValue(
      new FirebaseError(FIREBASE_ERROR_CODE.UNAVAILABLE, "offline"),
    );
    const notes = renderProfile();
    await notes.findText(OLD_NOTE.text);

    await notes.typeNote(NEW_NOTE.text);
    await notes.clickSaveNote();

    expect(
      await notes.findErrorMessage(ERROR_MESSAGE_KEY.NETWORK),
    ).toBeInTheDocument();
    expect(notes.getNoteField()).toHaveValue(NEW_NOTE.text);
    expect(await notes.findNoteItems()).toHaveLength(1);
  });

  it("a customer without notes shows the empty state", async () => {
    mockNotes([]);
    const notes = renderProfile();

    expect(await notes.findNotesEmpty()).toBeInTheDocument();
  });

  it("a failure loading the notes shows retry without hiding the profile", async () => {
    vi.mocked(fetchCustomerNotesPage).mockRejectedValueOnce(
      new FirebaseError(FIREBASE_ERROR_CODE.UNAVAILABLE, "offline"),
    );
    const notes = renderProfile();

    expect(
      await notes.findErrorMessage(ERROR_MESSAGE_KEY.NETWORK),
    ).toBeInTheDocument();
    expect(await notes.findText("Ana Perez")).toBeInTheDocument();

    await notes.clickRetryNotes();

    expect(await notes.findText(OLD_NOTE.text)).toBeInTheDocument();
  });
});
