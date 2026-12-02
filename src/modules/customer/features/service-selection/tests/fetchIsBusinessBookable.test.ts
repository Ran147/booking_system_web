import {
  doc,
  getDocFromServer,
  type DocumentSnapshot,
} from "firebase/firestore";
import { BUSINESS_STATUS } from "@/domain";
import { fetchIsBusinessBookable } from "../api/fetchIsBusinessBookable";

vi.mock("firebase/firestore", () => ({
  doc: vi.fn(),
  getDocFromServer: vi.fn(),
}));
vi.mock("@/services", () => ({ firestore: {} }));

const buildBusinessDocument = (
  status: unknown,
  hasDocument = true,
): DocumentSnapshot =>
  ({
    exists: () => hasDocument,
    ["data"]: () => ({ status }),
  }) as unknown as DocumentSnapshot;

describe("fetchIsBusinessBookable", () => {
  it("KAN-135: reads the requested business and accepts only active status", async () => {
    vi.mocked(getDocFromServer).mockResolvedValue(
      buildBusinessDocument(BUSINESS_STATUS.ACTIVE),
    );
    await expect(fetchIsBusinessBookable("business-one")).resolves.toBe(true);
    expect(doc).toHaveBeenCalledWith(
      expect.anything(),
      "businesses",
      "business-one",
    );
  });
  it.each([
    BUSINESS_STATUS.INACTIVE,
    BUSINESS_STATUS.SUSPENDED,
    BUSINESS_STATUS.PENDING,
    BUSINESS_STATUS.REJECTED,
    "unknown",
    null,
  ])(
    "KAN-135: rejects unavailable or invalid business status %s",
    async (status) => {
      vi.mocked(getDocFromServer).mockResolvedValue(
        buildBusinessDocument(status),
      );
      await expect(fetchIsBusinessBookable("business-one")).resolves.toBe(
        false,
      );
    },
  );
  it("KAN-135: rejects a deleted business", async () => {
    vi.mocked(getDocFromServer).mockResolvedValue(
      buildBusinessDocument(BUSINESS_STATUS.ACTIVE, false),
    );
    await expect(fetchIsBusinessBookable("business-one")).resolves.toBe(false);
  });
  it("KAN-135: propagates read errors so a failed validation cannot advance", async () => {
    vi.mocked(getDocFromServer).mockRejectedValue(new Error("offline"));
    await expect(fetchIsBusinessBookable("business-one")).rejects.toThrow(
      "offline",
    );
  });
});
