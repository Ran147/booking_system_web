import {
  collection,
  getCountFromServer,
  getDocs,
  limit,
  orderBy,
  query,
  startAfter,
  where,
  type QueryDocumentSnapshot,
} from "firebase/firestore";
import { describe, expect, it, vi } from "vitest";
import { SERVICE_STATUS } from "@/domain";
import { firestore } from "@/services";
import { fetchPublicServicePage } from "../api/fetchPublicServicePage";

vi.mock("@/services", () => ({ firestore: {} }));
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

const serviceDocument = (id: string): QueryDocumentSnapshot =>
  ({
    ["data"]: () => ({
      description: "Public description",
      durationMinutes: 30,
      name: id,
      priceInCents: 2500,
      privateNote: "hidden",
      status: SERVICE_STATUS.ACTIVE,
    }),
    id,
  }) as unknown as QueryDocumentSnapshot;

const fetchPage = async (
  documents: QueryDocumentSnapshot[],
): ReturnType<typeof fetchPublicServicePage> => {
  vi.mocked(getDocs).mockResolvedValue({
    docs: documents,
  } as unknown as Awaited<ReturnType<typeof getDocs>>);
  vi.mocked(getCountFromServer).mockResolvedValue({
    ["data"]: () => ({ count: 3 }),
  } as Awaited<ReturnType<typeof getCountFromServer>>);
  return fetchPublicServicePage({
    businessId: "business-a",
    pageCursor: null,
    pageSize: 2,
  });
};

describe("KAN-113: public service page", () => {
  it("queries only active services of the requested tenant, ordered by name", async () => {
    await fetchPage([]);
    expect(collection).toHaveBeenCalledWith(
      firestore,
      "businesses",
      "business-a",
      "services",
    );
    expect(where).toHaveBeenCalledWith("status", "==", SERVICE_STATUS.ACTIVE);
    expect(orderBy).toHaveBeenCalledWith("name");
    expect(limit).toHaveBeenCalledWith(3);
    expect(query).toHaveBeenCalled();
  });
  it("returns no next cursor for a full final page", async () => {
    const page = await fetchPage([serviceDocument("A"), serviceDocument("B")]);
    expect(page.items).toHaveLength(2);
    expect(page.nextCursor).toBeNull();
  });
  it("uses the last visible item as cursor without skipping the look-ahead item", async () => {
    const documents = [
      serviceDocument("A"),
      serviceDocument("B"),
      serviceDocument("C"),
    ];
    const page = await fetchPage(documents);
    expect(page.items.map((service) => service.id)).toEqual(["A", "B"]);
    expect(page.nextCursor).toBe(documents[1]);
    await fetchPublicServicePage({
      businessId: "business-a",
      pageCursor: page.nextCursor,
      pageSize: 2,
    });
    expect(startAfter).toHaveBeenCalledWith(documents[1]);
  });
  it("returns a short page without a next cursor", async () => {
    const page = await fetchPage([serviceDocument("A")]);
    expect(page.items).toHaveLength(1);
    expect(page.nextCursor).toBeNull();
  });
  it("exposes only validated public fields including the description", async () => {
    const page = await fetchPage([serviceDocument("A")]);
    expect(page.items[0]).toEqual({
      description: "Public description",
      durationMinutes: 30,
      id: "A",
      name: "A",
      priceInCents: 2500,
    });
  });
  it("discards invalid or inactive service data without rejecting the page", async () => {
    const invalid = {
      id: "inactive",
      ["data"]: () => ({
        durationMinutes: 30,
        name: "Hidden",
        priceInCents: 100,
        status: SERVICE_STATUS.INACTIVE,
      }),
    } as unknown as QueryDocumentSnapshot;
    expect((await fetchPage([invalid])).items).toEqual([]);
  });
  it("propagates a query failure so the view can offer retry", async () => {
    vi.mocked(getDocs).mockRejectedValueOnce(new Error("offline"));
    await expect(
      fetchPublicServicePage({
        businessId: "business-a",
        pageCursor: null,
        pageSize: 2,
      }),
    ).rejects.toThrow("offline");
  });
});

it("KAN-113: 26 active services use cursor pages 9, 9 and 8 with limit 10", async () => {
  const documents = Array.from({ length: 26 }, (_, index) =>
    serviceDocument(`Service ${String(index).padStart(2, "0")}`),
  );
  vi.mocked(getDocs)
    .mockResolvedValueOnce({
      docs: documents.slice(0, 10),
    } as unknown as Awaited<ReturnType<typeof getDocs>>)
    .mockResolvedValueOnce({
      docs: documents.slice(9, 19),
    } as unknown as Awaited<ReturnType<typeof getDocs>>)
    .mockResolvedValueOnce({ docs: documents.slice(18) } as unknown as Awaited<
      ReturnType<typeof getDocs>
    >);
  vi.mocked(getCountFromServer).mockResolvedValue({
    ["data"]: () => ({ count: 26 }),
  } as Awaited<ReturnType<typeof getCountFromServer>>);
  const first = await fetchPublicServicePage({
    businessId: "business-a",
    pageCursor: null,
    pageSize: 9,
  });
  const second = await fetchPublicServicePage({
    businessId: "business-a",
    pageCursor: first.nextCursor,
    pageSize: 9,
  });
  const third = await fetchPublicServicePage({
    businessId: "business-a",
    pageCursor: second.nextCursor,
    pageSize: 9,
  });
  expect([first.items.length, second.items.length, third.items.length]).toEqual(
    [9, 9, 8],
  );
  expect(first.nextCursor).toBe(documents[8]);
  expect(second.nextCursor).toBe(documents[17]);
  expect(third.nextCursor).toBeNull();
  expect(third.totalCount).toBe(26);
  expect(
    new Set(
      [...first.items, ...second.items, ...third.items].map(
        (service) => service.id,
      ),
    ).size,
  ).toBe(26);
  expect(limit).toHaveBeenLastCalledWith(10);
  expect(startAfter).toHaveBeenCalledWith(documents[8]);
  expect(startAfter).toHaveBeenCalledWith(documents[17]);
});

it("KAN-113: a discarded last document remains the cursor, without skipping the next valid document", async () => {
  const invalid = {
    id: "invalid",
    ["data"]: () => ({ name: "Invalid", status: SERVICE_STATUS.ACTIVE }),
  } as unknown as QueryDocumentSnapshot;
  const first = serviceDocument("First");
  const next = serviceDocument("Next");
  const page = await fetchPage([first, invalid, next]);
  expect(page.items.map((service) => service.id)).toEqual([first.id]);
  expect(page.nextCursor).toBe(invalid);
  vi.mocked(getDocs).mockResolvedValueOnce({
    docs: [next],
  } as unknown as Awaited<ReturnType<typeof getDocs>>);
  const following = await fetchPublicServicePage({
    businessId: "business-a",
    pageCursor: page.nextCursor,
    pageSize: 2,
  });
  expect(startAfter).toHaveBeenLastCalledWith(invalid);
  expect(following.items.map((service) => service.id)).toEqual([next.id]);
  expect(following.nextCursor).toBeNull();
});

it("KAN-113: a fully discarded page retains its raw cursor and bounded query", async () => {
  const invalid = (id: string): QueryDocumentSnapshot =>
    ({
      id,
      ["data"]: () => ({
        name: id,
        status: SERVICE_STATUS.ACTIVE,
        priceInCents: -1,
      }),
    }) as unknown as QueryDocumentSnapshot;
  const documents = [
    invalid("First"),
    invalid("Second"),
    serviceDocument("Next"),
  ];
  const page = await fetchPage(documents);
  expect(page.items).toEqual([]);
  expect(page.nextCursor).toBe(documents[1]);
  expect(page.totalCount).toBe(3);
  expect(limit).toHaveBeenLastCalledWith(3);
});
