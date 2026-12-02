import {
  collection,
  getCountFromServer,
  getDocs,
  limit,
  orderBy,
  startAfter,
  type QueryDocumentSnapshot,
  type QuerySnapshot,
} from "firebase/firestore";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SERVICE_STATUS } from "@/domain";
import { fetchBookableCatalog } from "../api/fetchBookableCatalog";
vi.mock("firebase/firestore", () => ({
  collection: vi.fn(),
  getCountFromServer: vi.fn(),
  getDocs: vi.fn(),
  limit: vi.fn(),
  orderBy: vi.fn(),
  query: vi.fn(),
  startAfter: vi.fn(),
  where: vi.fn(),
}));
vi.mock("@/services", () => ({ firestore: {} }));
const DOCUMENT = {
  durationMinutes: 30,
  name: "A",
  priceInCents: 1000,
  status: SERVICE_STATUS.ACTIVE,
};
const document = (
  id: string,
  value: unknown = DOCUMENT,
): QueryDocumentSnapshot =>
  ({ id, ["data"]: () => value }) as unknown as QueryDocumentSnapshot;
describe("KAN-135: canonical paginated selection query", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getCountFromServer).mockResolvedValue({
      ["data"]: () => ({ count: 3 }),
    } as Awaited<ReturnType<typeof getCountFromServer>>);
  });
  it("scopes the current business, orders by name and looks ahead without duplicating the last page", async () => {
    const first = document("first"),
      second = document("second"),
      third = document("third");
    vi.mocked(getDocs).mockResolvedValue({
      docs: [first, second, third],
    } as unknown as QuerySnapshot);
    const page = await fetchBookableCatalog({
      businessId: "business-a",
      pageCursor: null,
      pageSize: 2,
    });
    expect(collection).toHaveBeenCalledWith(
      expect.anything(),
      "businesses",
      "business-a",
      "services",
    );
    expect(orderBy).toHaveBeenCalledWith("name");
    expect(limit).toHaveBeenCalledWith(3);
    expect(page.items.map((service) => service.id)).toEqual([
      "first",
      "second",
    ]);
    expect(page.nextCursor).toBe(second);
    expect(page.totalCount).toBe(3);
    expect(getDocs).toHaveBeenCalledTimes(1);
    expect(getCountFromServer).toHaveBeenCalledTimes(1);
  });
  it("uses the supplied Firestore cursor and ends pagination when no lookahead remains", async () => {
    const cursor = document("cursor");
    vi.mocked(getDocs).mockResolvedValue({
      docs: [document("last")],
    } as unknown as QuerySnapshot);
    const page = await fetchBookableCatalog({
      businessId: "business-b",
      pageCursor: cursor,
      pageSize: 2,
    });
    expect(startAfter).toHaveBeenCalledWith(cursor);
    expect(collection).toHaveBeenCalledWith(
      expect.anything(),
      "businesses",
      "business-b",
      "services",
    );
    expect(page.nextCursor).toBeNull();
  });
  it("never emits malformed or inactive records as selectable public services", async () => {
    vi.mocked(getDocs).mockResolvedValue({
      docs: [
        document("invalid", { ...DOCUMENT, priceInCents: -1 }),
        document("inactive", { ...DOCUMENT, status: SERVICE_STATUS.INACTIVE }),
        document("valid"),
      ],
    } as unknown as QuerySnapshot);
    const page = await fetchBookableCatalog({
      businessId: "business-a",
      pageCursor: null,
      pageSize: 3,
    });
    expect(page.items.map((service) => service.id)).toEqual(["valid"]);
  });
});
