import { describe, expect, it } from "vitest";
import { LANGUAGE } from "../../shared/constants/Language.constants.js";
import type { MailMessage } from "../../shared/models/Mail.model.js";
import type { CustomerInvitationEmail } from "../models/InviteCustomer.mutation.js";
import {
  buildCustomerInvitationLink,
  buildCustomerInvitationMessage,
  createCustomerInvitationSender,
} from "../utils/customerInvitationEmail.js";

const BASE_URL = "https://booking.example.com";

const INVITATION: CustomerInvitationEmail = Object.freeze({
  businessName: "Barbería <Sol>",
  businessSlug: "barberia-sol",
  email: "ana@example.com",
  fullName: "Ana & Co",
  invitationToken: "token-abc",
  language: LANGUAGE.ES,
});

describe("customer invitation email (KAN-97)", () => {
  it("AC-KAN-97-09: links to the customer sign-up under the business slug with the token", () => {
    expect(
      buildCustomerInvitationLink(BASE_URL, "barberia-sol", "token-abc"),
    ).toBe(
      "https://booking.example.com/barberia-sol/sign-up?invitation=token-abc",
    );
  });

  it("AC-KAN-97-01: writes the Spanish email with the link and the 7 days", () => {
    const message = buildCustomerInvitationMessage(INVITATION, BASE_URL);

    expect(message.to).toBe("ana@example.com");
    expect(message.subject).toBe("Barbería <Sol> te invita a crear tu cuenta");
    expect(message.text).toContain("Hola, Ana & Co:");
    expect(message.text).toContain(
      "https://booking.example.com/barberia-sol/sign-up?invitation=token-abc",
    );
    expect(message.text).toContain("vence en 7 días");
  });

  it("AS-10: writes the English email when the owner's language is English", () => {
    const message = buildCustomerInvitationMessage(
      { ...INVITATION, language: LANGUAGE.EN },
      BASE_URL,
    );

    expect(message.subject).toBe(
      "Barbería <Sol> invites you to create your account",
    );
    expect(message.text).toContain("expires in 7 days");
  });

  it("falls back to Spanish for an unknown language", () => {
    const message = buildCustomerInvitationMessage(
      { ...INVITATION, language: "fr" },
      BASE_URL,
    );

    expect(message.subject).toContain("te invita");
  });

  it("escapes the business and customer names in the HTML body", () => {
    const message = buildCustomerInvitationMessage(INVITATION, BASE_URL);

    expect(message.html).toContain("Barbería &lt;Sol&gt;");
    expect(message.html).toContain("Ana &amp; Co");
    expect(message.html).not.toContain("<Sol>");
  });

  it("the sender resolves true when the email goes out and false when it fails", async () => {
    const sentMessages: MailMessage[] = [];
    const workingSender = createCustomerInvitationSender({
      baseUrl: BASE_URL,
      sendMail: async (message) => {
        sentMessages.push(message);
      },
    });
    const failingSender = createCustomerInvitationSender({
      baseUrl: BASE_URL,
      sendMail: async () => {
        throw new Error("SMTP down");
      },
    });

    await expect(workingSender(INVITATION)).resolves.toBe(true);
    await expect(failingSender(INVITATION)).resolves.toBe(false);
    expect(sentMessages).toHaveLength(1);
  });
});
