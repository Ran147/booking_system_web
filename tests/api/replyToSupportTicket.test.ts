// @vitest-environment node
import type { Firestore } from "firebase-admin/firestore";
import type { Mock } from "vitest";
import { handleReplyToSupportTicket } from "../../functions/src/supportTickets/handlers/handleReplyToSupportTicket";
import type { NullableUndefined } from "../../src/types/Nullable";

vi.mock("firebase-admin/firestore", () => ({
  FieldValue: {
    arrayUnion: (
      ...items: unknown[]
    ): { readonly __arrayUnion: unknown[] } => ({
      __arrayUnion: items,
    }),
    serverTimestamp: (): { readonly __serverTimestamp: true } => ({
      __serverTimestamp: true,
    }),
  },
  Timestamp: {
    fromDate: (date: Date): { readonly toDate: () => Date } => ({
      toDate: (): Date => date,
    }),
  },
}));

const SNAPSHOT_READER = "data";

const createMockFirestore = (
  ticketRecord?: Record<string, unknown>,
): {
  readonly firestore: Firestore;
  readonly updateMock: Mock;
} => {
  const updateMock = vi.fn().mockResolvedValue(undefined);
  const firestore = {
    collection: (): {
      doc: () => {
        get: () => Promise<{
          [SNAPSHOT_READER]: () => NullableUndefined<Record<string, unknown>>;
          exists: boolean;
        }>;
        update: Mock;
      };
    } => ({
      doc: () => ({
        get: async () => ({
          [SNAPSHOT_READER]: (): NullableUndefined<Record<string, unknown>> =>
            ticketRecord,
          exists: ticketRecord !== undefined,
        }),
        update: updateMock,
      }),
    }),
  } as unknown as Firestore;

  return { firestore, updateMock };
};

describe("handleReplyToSupportTicket (KAN-191, Q8 & Q11)", () => {
  const now = new Date("2026-12-02T12:00:00.000Z");

  it("sends real email via Q11 adapter and marks emailFailed false when delivery succeeds", async () => {
    const sendMail = vi.fn().mockResolvedValue(undefined);
    const { firestore, updateMock } = createMockFirestore({
      ownerEmail: "owner@business.test",
      status: "open",
      subject: "Problema con reservas",
    });

    const result = await handleReplyToSupportTicket({
      caller: {
        email: "admin@platform.test",
        role: "super_admin",
        uid: "admin-uid-1",
      },
      firestore,
      now,
      payload: {
        body: "Ya revisamos tu caso.",
        ticketId: "ticket-1",
      },
      sendMail,
    });

    expect(sendMail).toHaveBeenCalledTimes(1);
    expect(sendMail).toHaveBeenCalledWith(
      expect.objectContaining({
        to: "owner@business.test",
      }),
    );
    expect(result.reply.emailFailed).toBe(false);
    expect(result.reply.sentByEmail).toBe("admin@platform.test");
    expect(result.reply.sentByUserId).toBe("admin-uid-1");
    expect(result.status).toBe("in_progress");
    expect(updateMock).toHaveBeenCalledTimes(1);
  });

  it("marks emailFailed true when mail adapter is not configured (never claims email was sent)", async () => {
    const { firestore } = createMockFirestore({
      ownerEmail: "owner@business.test",
      status: "open",
      subject: "Consulta",
    });

    const result = await handleReplyToSupportTicket({
      caller: {
        email: "admin@platform.test",
        role: "super_admin",
        uid: "admin-uid-1",
      },
      firestore,
      now,
      payload: {
        body: "Respuesta guardada.",
        ticketId: "ticket-1",
      },
      sendMail: null,
    });

    expect(result.reply.emailFailed).toBe(true);
  });

  it("rejects caller without real email instead of inventing a fallback address", async () => {
    const { firestore } = createMockFirestore({
      ownerEmail: "owner@business.test",
      status: "open",
      subject: "Consulta",
    });

    await expect(
      handleReplyToSupportTicket({
        caller: {
          email: null,
          role: "super_admin",
          uid: "admin-uid-1",
        },
        firestore,
        now,
        payload: {
          body: "Respuesta.",
          ticketId: "ticket-1",
        },
        sendMail: null,
      }),
    ).rejects.toMatchObject({ code: "failed-precondition" });
  });

  it("rejects non-super-admin callers with permission-denied", async () => {
    const { firestore } = createMockFirestore({
      ownerEmail: "owner@business.test",
      status: "open",
    });

    await expect(
      handleReplyToSupportTicket({
        caller: {
          email: "owner@business.test",
          role: "subscriber",
          uid: "sub-1",
        },
        firestore,
        now,
        payload: {
          body: "Hola",
          ticketId: "ticket-1",
        },
        sendMail: null,
      }),
    ).rejects.toMatchObject({ code: "permission-denied" });
  });
});
