import { createTransport } from "nodemailer";
import { MAIL_CONFIG } from "../constants/Mail.constants.js";
import { STRING } from "../constants/String.constants.js";
import type { GmailCredentials, SendMail } from "../models/Mail.model.js";
import type { NullableRef, NullableUndefined } from "../types/Nullable.js";

/**
 * Reads the Gmail account of the project from the environment (Q11). Returns
 * null when either variable is missing, so the caller can skip the email
 * instead of failing the action.
 */
export const readGmailCredentials = (
  environment: Readonly<Record<string, NullableUndefined<string>>>,
): NullableRef<GmailCredentials> => {
  const user = environment[MAIL_CONFIG.ENV_VAR.USER]?.trim();
  const appPassword = environment[MAIL_CONFIG.ENV_VAR.APP_PASSWORD]?.replace(
    MAIL_CONFIG.WHITESPACE_PATTERN,
    STRING.EMPTY,
  );
  return user && appPassword ? { appPassword, user } : null;
};

/**
 * The mail adapter of Q11: sends through Gmail SMTP with an app password.
 * Handlers never import it; they receive a sender built on top of it, so the
 * tests replace it.
 */
export const createGmailSendMail = ({
  appPassword,
  user,
}: GmailCredentials): SendMail => {
  const transport = createTransport({
    auth: { pass: appPassword, user },
    service: MAIL_CONFIG.SERVICE,
  });

  return async ({ html, subject, text, to }) => {
    await transport.sendMail({
      from: { address: user, name: MAIL_CONFIG.SENDER_NAME },
      html,
      subject,
      text,
      to,
    });
  };
};
