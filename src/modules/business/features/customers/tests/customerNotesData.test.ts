import {
  addDoc,
  getCountFromServer,
  getDocs,
  orderBy,
  serverTimestamp,
  startAfter,
} from "firebase/firestore";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { VALIDATION_MESSAGE_KEY } from "@/constants";
import type { PageCursor } from "@/types";
import { addCustomerNote } from "../api/addCustomerNote";
import { fetchCustomerNotesPage } from "../api/fetchCustomerNotesPage";
import { CUSTOMER_NOTE_RULE } from "../constants";
import { customerNoteSchema } from "../models";

const BUSINESS_ID = "business-a";
const CUSTOMER_ID = "customer-ana";
const PAGE_SIZE = 2;
const CREATED_AT = new Date("2026-11-20T15:00:00.000Z");
const SERVER_TIMESTAMP = { serverTimestamp: true };

const buildNoteDocument = (
  id: string,
): { ["data"]: () => Record<string, unknown>; id: string } => ({
  ["data"]: () => ({
    createdAt: { toDate: () => CREATED_AT },
    createdBy: "owner-a",
    text: `Nota ${id}`,
  }),
  id,
});

vi.mock("firebase/firestore", () => ({
  addDoc: vi.fn(),
  collection: vi.fn((...segments: unknown[]) => ({ segments })),
  getCountFromServer: vi.fn(),
  getDocs: vi.fn(),
  limit: vi.fn((count: number) => ({ limit: count })),
  orderBy: vi.fn((field: string, direction?: string) => ({
    direction,
    orderBy: field,
  })),
  query: vi.fn((base: unknown, ...constraints: unknown[]) => ({
    base,
    constraints,
  })),
  serverTimestamp: vi.fn(() => SERVER_TIMESTAMP),
  startAfter: vi.fn((cursor: unknown) => ({ startAfter: cursor })),
}));

vi.mock("@/services/firebase", () => ({
  firestore: {},
}));

describe("customer notes data (KAN-92)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getDocs).mockResolvedValue({
      docs: [buildNoteDocument("n1"), buildNoteDocument("n2")],
    } as never);
    vi.mocked(getCountFromServer).mockResolvedValue({
      ["data"]: () => ({ count: 5 }),
    } as never);
  });

  it("AC-KAN-92-01: reads one page of the customer's notes, newest first, from the cursor, with the total", async () => {
    const cursor = { id: "n0" } as unknown as PageCursor;

    const page = await fetchCustomerNotesPage({
      businessId: BUSINESS_ID,
      customerId: CUSTOMER_ID,
      pageCursor: cursor,
      pageSize: PAGE_SIZE,
    });

    expect(orderBy).toHaveBeenCalledWith("createdAt", "desc");
    expect(startAfter).toHaveBeenCalledWith(cursor);
    expect(page.items).toEqual([
      { createdAt: CREATED_AT, id: "n1", text: "Nota n1" },
      { createdAt: CREATED_AT, id: "n2", text: "Nota n2" },
    ]);
    expect(page.nextCursor).toEqual(expect.objectContaining({ id: "n2" }));
    expect(page.totalCount).toBe(5);
  });

  it("the last page has no next cursor", async () => {
    vi.mocked(getDocs).mockResolvedValue({
      docs: [buildNoteDocument("n1")],
    } as never);

    const page = await fetchCustomerNotesPage({
      businessId: BUSINESS_ID,
      customerId: CUSTOMER_ID,
      pageCursor: null,
      pageSize: PAGE_SIZE,
    });

    expect(startAfter).not.toHaveBeenCalled();
    expect(page.nextCursor).toBeNull();
  });

  it("AC-KAN-92-01: writes only the text, the author and the server time under the customer", async () => {
    await addCustomerNote({
      businessId: BUSINESS_ID,
      createdBy: "owner-a",
      customerId: CUSTOMER_ID,
      text: "Prefiere tijera",
    });

    expect(serverTimestamp).toHaveBeenCalled();
    expect(addDoc).toHaveBeenCalledWith(
      {
        segments: [
          {},
          "businesses",
          BUSINESS_ID,
          "customers",
          CUSTOMER_ID,
          "notes",
        ],
      },
      {
        createdAt: SERVER_TIMESTAMP,
        createdBy: "owner-a",
        text: "Prefiere tijera",
      },
    );
  });

  it("AC-KAN-92-03: the schema trims the note and rejects empty or too long text", () => {
    expect(customerNoteSchema.parse({ text: "  Hola  " })).toEqual({
      text: "Hola",
    });
    expect(
      customerNoteSchema.safeParse({ text: "   " }).error?.issues[0]?.message,
    ).toBe(VALIDATION_MESSAGE_KEY.REQUIRED);
    expect(
      customerNoteSchema.safeParse({
        text: "a".repeat(CUSTOMER_NOTE_RULE.MAX_LENGTH + 1),
      }).error?.issues[0]?.message,
    ).toBe(VALIDATION_MESSAGE_KEY.TOO_LONG);
  });
});
