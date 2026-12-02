import {
  doc,
  getDocFromServer,
  type DocumentSnapshot,
} from "firebase/firestore";
import { describe, expect, it, vi } from "vitest";
import { FIREBASE_ERROR_CODE, FIRESTORE_COLLECTION } from "@/constants";
import { SERVICE_STATUS } from "@/domain";
import { firestore } from "@/services";
import { fetchPublicServiceDetail } from "../api/fetchPublicServiceDetail";

vi.mock("@/services", () => ({ firestore: {} }));
vi.mock("firebase/firestore", () => ({
  doc: vi.fn(),
  getDocFromServer: vi.fn(),
}));

const createDocumentSnapshot = (
  id: string,
  documentData: Record<string, unknown>,
  exists = true,
): DocumentSnapshot =>
  ({
    ["data"]: () => documentData,
    exists: () => exists,
    id,
  }) as unknown as DocumentSnapshot;

describe("KAN-114: fetchPublicServiceDetail", () => {
  it("reads the requested service under businesses/{businessId}/services/{serviceId} and maps only public fields", async () => {
    vi.mocked(getDocFromServer).mockResolvedValueOnce(
      createDocumentSnapshot("service-1", {
        description: "  Corte con lavado  ",
        durationMinutes: 45,
        imageUrl: " https://example.com/haircut.jpg ",
        name: "Corte clásico",
        priceInCents: 15000,
        privateNote: "internal-only",
        status: SERVICE_STATUS.ACTIVE,
      }),
    );

    const detail = await fetchPublicServiceDetail("business-a", "service-1");

    expect(doc).toHaveBeenCalledWith(
      firestore,
      FIRESTORE_COLLECTION.BUSINESSES,
      "business-a",
      FIRESTORE_COLLECTION.SERVICES,
      "service-1",
    );
    expect(detail).toEqual({
      description: "Corte con lavado",
      durationMinutes: 45,
      id: "service-1",
      imageUrl: "https://example.com/haircut.jpg",
      name: "Corte clásico",
      priceInCents: 15000,
    });
  });

  it("normalizes missing or blank optional fields without failing", async () => {
    vi.mocked(getDocFromServer).mockResolvedValueOnce(
      createDocumentSnapshot("service-2", {
        description: null,
        durationMinutes: 60,
        imageUrl: "   ",
        name: "Barba",
        priceInCents: 10000,
        status: SERVICE_STATUS.ACTIVE,
      }),
    );

    await expect(
      fetchPublicServiceDetail("business-a", "service-2"),
    ).resolves.toEqual({
      description: "",
      durationMinutes: 60,
      id: "service-2",
      imageUrl: null,
      name: "Barba",
      priceInCents: 10000,
    });
  });

  it("returns null when the service document does not exist or is inactive", async () => {
    vi.mocked(getDocFromServer).mockResolvedValueOnce(
      createDocumentSnapshot("missing", {}, false),
    );
    await expect(
      fetchPublicServiceDetail("business-a", "missing"),
    ).resolves.toBeNull();

    vi.mocked(getDocFromServer).mockResolvedValueOnce(
      createDocumentSnapshot("inactive", {
        durationMinutes: 30,
        name: "Inactivo",
        priceInCents: 5000,
        status: SERVICE_STATUS.INACTIVE,
      }),
    );
    await expect(
      fetchPublicServiceDetail("business-a", "inactive"),
    ).resolves.toBeNull();
  });

  it.each([
    FIREBASE_ERROR_CODE.PERMISSION_DENIED,
    FIREBASE_ERROR_CODE.FIRESTORE_NOT_FOUND,
  ])(
    "returns null when Firestore rejects a deactivated or missing service with %s",
    async (errorCode) => {
      vi.mocked(getDocFromServer).mockRejectedValueOnce({ code: errorCode });

      await expect(
        fetchPublicServiceDetail("business-a", "service-deactivated"),
      ).resolves.toBeNull();
    },
  );

  it("propagates network failures so the detail modal can offer retry", async () => {
    vi.mocked(getDocFromServer).mockRejectedValueOnce(new Error("offline"));

    await expect(
      fetchPublicServiceDetail("business-a", "service-1"),
    ).rejects.toThrow("offline");
  });
});
