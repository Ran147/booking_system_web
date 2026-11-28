import {
  getCountFromServer,
  getDocs,
  limit,
  orderBy,
  query,
  startAfter,
  where,
} from "firebase/firestore";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { FIRESTORE_QUERY } from "@/constants";
import { CUSTOMER_STATUS } from "@/domain";
import type { Nullable, PageCursor } from "@/types";
import { fetchCustomerListPage } from "../api/fetchCustomerListPage";

const BUSINESS_ID = "business-a";
const PAGE_SIZE = 2;

const buildCustomerDocument = (
  id: string,
): { ["data"]: () => Record<string, unknown>; id: string } => ({
  ["data"]: () => ({
    email: `${id}@demo.test`,
    fullName: `Cliente ${id}`,
    phone: null,
    status: CUSTOMER_STATUS.ACTIVE,
  }),
  id,
});

vi.mock("firebase/firestore", () => ({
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
  startAfter: vi.fn((cursor: unknown) => ({ startAfter: cursor })),
  where: vi.fn((field: string, operator: string, value: unknown) => ({
    field,
    operator,
    value,
  })),
}));

vi.mock("@/services/firebase", () => ({
  firestore: {},
}));

const fetchWith = (
  searchTerm: string,
  status: "" | "active" | "blocked" = "",
  pageCursor: Nullable<PageCursor> = null,
): ReturnType<typeof fetchCustomerListPage> =>
  fetchCustomerListPage({
    businessId: BUSINESS_ID,
    filters: { searchTerm, status },
    pageCursor,
    pageSize: PAGE_SIZE,
  });

describe("fetchCustomerListPage (KAN-89)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getDocs).mockResolvedValue({
      docs: [buildCustomerDocument("c1"), buildCustomerDocument("c2")],
    } as never);
    vi.mocked(getCountFromServer).mockResolvedValue({
      ["data"]: () => ({ count: 5 }),
    } as never);
  });

  it("AC-KAN-89-01: reads one page of the business's customers, newest first, with the total", async () => {
    const page = await fetchWith("");

    expect(orderBy).toHaveBeenCalledWith("createdAt", "desc");
    expect(where).not.toHaveBeenCalled();
    expect(limit).toHaveBeenCalledWith(PAGE_SIZE);
    expect(page.items.map((item) => item.id)).toEqual(["c1", "c2"]);
    expect(page.totalCount).toBe(5);
    expect(page.nextCursor).not.toBeNull();
  });

  it("AC-KAN-89-02: a name searches the searchName prefix in alphabetical order", async () => {
    await fetchWith("Jo");

    expect(where).toHaveBeenCalledWith("searchName", ">=", "jo");
    expect(where).toHaveBeenCalledWith(
      "searchName",
      "<=",
      `jo${FIRESTORE_QUERY.PREFIX_UPPER_BOUND}`,
    );
    expect(orderBy).toHaveBeenCalledWith("searchName");
  });

  it("AC-KAN-89-02: an email is an exact match with no ordering", async () => {
    await fetchWith("Ana@Demo.test");

    expect(where).toHaveBeenCalledWith("email", "==", "ana@demo.test");
    expect(orderBy).not.toHaveBeenCalled();
  });

  it("AC-KAN-89-02: a phone matches one of the stored phone endings", async () => {
    await fetchWith("8888-0000");

    expect(where).toHaveBeenCalledWith(
      "searchPhones",
      "array-contains",
      "88880000",
    );
  });

  it("AC-KAN-89-03: the status filter applies to the page and to the total", async () => {
    await fetchWith("", CUSTOMER_STATUS.BLOCKED);

    expect(where).toHaveBeenCalledWith("status", "==", "blocked");
    const countedQuery = vi.mocked(getCountFromServer).mock.calls[0]?.[0];
    expect(JSON.stringify(countedQuery)).toContain("blocked");
    expect(JSON.stringify(countedQuery)).not.toContain('"limit"');
  });

  it("continues after the cursor of the previous page", async () => {
    const cursor = { id: "c2" } as unknown as PageCursor;

    await fetchWith("", "", cursor);

    expect(startAfter).toHaveBeenCalledWith(cursor);
  });

  it("has no next page when the page is not full", async () => {
    vi.mocked(getDocs).mockResolvedValue({
      docs: [buildCustomerDocument("c1")],
    } as never);

    const page = await fetchWith("");

    expect(page.nextCursor).toBeNull();
  });

  it("AC-KAN-89-04: lets a failed read reach the caller instead of reading the whole collection", async () => {
    vi.mocked(getDocs).mockRejectedValue(new Error("unavailable"));

    await expect(fetchWith("")).rejects.toThrow("unavailable");
    expect(getDocs).toHaveBeenCalledTimes(1);
    expect(query).toHaveBeenCalled();
  });
});
