/**
 * One email of the app (Q11), with a plain-text and an HTML body.
 * @property html - HTML body; every value that came from a user is escaped.
 * @property subject - Subject line.
 * @property text - Plain-text body, for clients that do not show HTML.
 * @property to - Recipient address.
 */
export interface MailMessage {
  readonly html: string;
  readonly subject: string;
  readonly text: string;
  readonly to: string;
}

/** Sends one email; rejects when the provider does not accept it. */
export type SendMail = (message: MailMessage) => Promise<void>;

/**
 * The project's Gmail account (Q11).
 * @property appPassword - Gmail app password, without spaces.
 * @property user - Gmail address that sends the emails.
 */
export interface GmailCredentials {
  readonly appPassword: string;
  readonly user: string;
}
