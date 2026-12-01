import { describe, expect, it, vi } from "vitest";
import type { CollaboratorInvitationEmail } from "../models/CollaboratorHandlers.model.js";
import {
  buildCollaboratorInvitationLink,
  buildCollaboratorInvitationMessage,
  createCollaboratorInvitationSender,
} from "../utils/collaboratorInvitationEmail.js";

const BASE_URL = "https://booking-system-web-omega.vercel.app";

const INVITATION: CollaboratorInvitationEmail = Object.freeze({
  businessName: "Barbería Central",
  email: "luis@example.com",
  fullName: "Luis Mora",
  invitationToken: "token+con/caracteres",
  language: "es",
});

describe("collaborator invitation email (KAN-79, KAN-97; Q11)", () => {
  it("links to /accept-invitation on the app origin with the token encoded", () => {
    expect(
      buildCollaboratorInvitationLink(BASE_URL, INVITATION.invitationToken),
    ).toBe(`${BASE_URL}/accept-invitation?token=token%2Bcon%2Fcaracteres`);
  });

  it("writes the email in the subscriber's language, to the invited address", () => {
    const message = buildCollaboratorInvitationMessage(INVITATION, BASE_URL);

    expect(message.to).toBe("luis@example.com");
    expect(message.subject).toBe(
      "Barbería Central te invitó a unirte a su equipo",
    );
    expect(message.text).toContain("Hola, Luis Mora:");
    expect(message.text).toContain("vence en 7 días");
    expect(message.text).toContain(
      `${BASE_URL}/accept-invitation?token=token%2Bcon%2Fcaracteres`,
    );
  });

  it("writes it in English when the subscriber uses English", () => {
    const message = buildCollaboratorInvitationMessage(
      { ...INVITATION, language: "en" },
      BASE_URL,
    );

    expect(message.subject).toBe(
      "Barbería Central invited you to join its team",
    );
    expect(message.text).toContain("expires in 7 days");
  });

  it("escapes names in the HTML body so they never become markup", () => {
    const message = buildCollaboratorInvitationMessage(
      {
        ...INVITATION,
        businessName: '<a href="https://evil.example">Gana</a>',
      },
      BASE_URL,
    );

    expect(message.html).not.toContain('<a href="https://evil.example">');
    expect(message.html).toContain("&lt;a href=&quot;https://evil.example");
    expect(message.html).toContain(
      `<a href="${BASE_URL}/accept-invitation?token=token%2Bcon%2Fcaracteres">`,
    );
  });

  it("answers true when the email is sent", async () => {
    const sendMail = vi.fn().mockResolvedValue(undefined);
    const sendInvitation = createCollaboratorInvitationSender({
      baseUrl: BASE_URL,
      sendMail,
    });

    await expect(sendInvitation(INVITATION)).resolves.toBe(true);
    expect(sendMail).toHaveBeenCalledWith(
      expect.objectContaining({ to: "luis@example.com" }),
    );
  });

  it("answers false instead of throwing when Gmail fails", async () => {
    const sendInvitation = createCollaboratorInvitationSender({
      baseUrl: BASE_URL,
      sendMail: vi.fn().mockRejectedValue(new Error("SMTP down")),
    });

    await expect(sendInvitation(INVITATION)).resolves.toBe(false);
  });
});
