import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  createGmailSendMail,
  readGmailCredentials,
} from "../mail/gmailSendMail.js";

const nodemailerFake = vi.hoisted(() => ({
  createTransport: vi.fn(),
  sendMail: vi.fn(),
}));

vi.mock("nodemailer", () => ({
  createTransport: nodemailerFake.createTransport,
}));

const GMAIL_USER = "reservas@example.com";

describe("readGmailCredentials (Q11)", () => {
  it("reads the account and drops the spaces Google shows in the app password", () => {
    expect(
      readGmailCredentials({
        GMAIL_APP_PASSWORD: "abcd efgh ijkl mnop",
        GMAIL_USER: ` ${GMAIL_USER} `,
      }),
    ).toEqual({ appPassword: "abcdefghijklmnop", user: GMAIL_USER });
  });

  it.each([
    { GMAIL_USER },
    { GMAIL_APP_PASSWORD: "abcdefghijklmnop" },
    { GMAIL_APP_PASSWORD: "   ", GMAIL_USER },
  ])("answers null when a variable is missing: %o", (environment) => {
    expect(readGmailCredentials(environment)).toBeNull();
  });
});

describe("createGmailSendMail (Q11)", () => {
  beforeEach(() => {
    nodemailerFake.sendMail.mockReset().mockResolvedValue({});
    nodemailerFake.createTransport.mockReset().mockReturnValue({
      sendMail: nodemailerFake.sendMail,
    });
  });

  it("sends through Gmail SMTP from the project's account", async () => {
    const sendMail = createGmailSendMail({
      appPassword: "abcdefghijklmnop",
      user: GMAIL_USER,
    });

    await sendMail({
      html: "<p>Hola</p>",
      subject: "Asunto",
      text: "Hola",
      to: "ana@example.com",
    });

    expect(nodemailerFake.createTransport).toHaveBeenCalledWith({
      auth: { pass: "abcdefghijklmnop", user: GMAIL_USER },
      service: "gmail",
    });
    expect(nodemailerFake.sendMail).toHaveBeenCalledWith({
      from: { address: GMAIL_USER, name: "Booking System" },
      html: "<p>Hola</p>",
      subject: "Asunto",
      text: "Hola",
      to: "ana@example.com",
    });
  });

  it("rejects when Gmail does not accept the email", async () => {
    nodemailerFake.sendMail.mockRejectedValue(new Error("535 bad credentials"));
    const sendMail = createGmailSendMail({
      appPassword: "wrong",
      user: GMAIL_USER,
    });

    await expect(
      sendMail({ html: "", subject: "", text: "", to: "ana@example.com" }),
    ).rejects.toThrow("535");
  });
});
