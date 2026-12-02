import {
  doc,
  getDocFromServer,
  type DocumentSnapshot,
} from "firebase/firestore";
import { describe, expect, it, vi } from "vitest";
import { FIREBASE_ERROR_CODE } from "@/constants";
import { SERVICE_STATUS } from "@/domain";
import { fetchBookableService } from "../api/fetchBookableService";
vi.mock("firebase/firestore", () => ({
  doc: vi.fn(),
  getDocFromServer: vi.fn(),
}));
vi.mock("@/services", () => ({ firestore: {} }));
const ACTIVE = {
  durationMinutes: 30,
  name: "Service",
  priceInCents: 1000,
  status: SERVICE_STATUS.ACTIVE,
};
const document = (value: unknown, exists = true): DocumentSnapshot =>
  ({
    id: "selected",
    exists: () => exists,
    ["data"]: () => value,
  }) as unknown as DocumentSnapshot;
describe("KAN-135: server revalidation", () => {
  it("reads only the requested business and service from the server", async () => {
    vi.mocked(getDocFromServer).mockResolvedValue(document(ACTIVE));
    expect(await fetchBookableService("business-a", "selected")).toEqual({
      id: "selected",
      ...ACTIVE,
    });
    expect(doc).toHaveBeenCalledWith(
      expect.anything(),
      "businesses",
      "business-a",
      "services",
      "selected",
    );
  });
  it.each([
    document(ACTIVE, false),
    document({ ...ACTIVE, status: SERVICE_STATUS.INACTIVE }),
    document({ ...ACTIVE, durationMinutes: 0 }),
  ])("rejects deleted, deactivated or invalid services", async (snapshot) => {
    vi.mocked(getDocFromServer).mockResolvedValue(snapshot);
    expect(await fetchBookableService("business-a", "selected")).toBeNull();
  });
  it.each([
    FIREBASE_ERROR_CODE.PERMISSION_DENIED,
    FIREBASE_ERROR_CODE.FIRESTORE_NOT_FOUND,
  ])(
    "maps unavailable access %s to null without falling back to cache",
    async (code) => {
      vi.mocked(getDocFromServer).mockRejectedValue({ code });
      expect(await fetchBookableService("business-a", "selected")).toBeNull();
    },
  );
  it("preserves a network error for visible retry instead of accepting cached data", async () => {
    vi.mocked(getDocFromServer).mockRejectedValue(new Error("offline"));
    await expect(
      fetchBookableService("business-a", "selected"),
    ).rejects.toThrow("offline");
  });
});
