import { LANGUAGE } from "../../shared/constants/Language.constants.js";
import { escapeHtml } from "../../shared/escapeHtml.js";
import { fillTemplate } from "../../shared/mail/fillTemplate.js";
import type { MailMessage, SendMail } from "../../shared/models/Mail.model.js";
import { CUSTOMER_INVITATION } from "../constants/CustomerInvitation.constants.js";
import {
  CUSTOMER_INVITATION_EMAIL,
  CUSTOMER_INVITATION_EMAIL_PLACEHOLDER,
  type CustomerInvitationEmailTemplate,
} from "../constants/CustomerInvitationEmail.constants.js";
import type {
  CustomerInvitationEmail,
  SendCustomerInvitationEmail,
} from "../models/InviteCustomer.mutation.js";

const MILLISECONDS_PER_DAY = 86_400_000;
const INVITATION_EXPIRY_DAYS = Math.round(
  CUSTOMER_INVITATION.EXPIRY_MS / MILLISECONDS_PER_DAY,
);

const readTemplate = (language: string): CustomerInvitationEmailTemplate =>
  CUSTOMER_INVITATION_EMAIL[language] ??
  CUSTOMER_INVITATION_EMAIL[LANGUAGE.ES]!;

/**
 * The one-time link of the invitation: the customer sign-up under the
 * business slug, on the given app origin (AC-KAN-97-09, Q4).
 */
export const buildCustomerInvitationLink = (
  baseUrl: string,
  businessSlug: string,
  invitationToken: string,
): string => {
  const link = new URL(
    `/${encodeURIComponent(businessSlug)}/${CUSTOMER_INVITATION.LINK.PATH_SEGMENT}`,
    baseUrl,
  );
  link.searchParams.set(CUSTOMER_INVITATION.LINK.TOKEN_PARAM, invitationToken);
  return link.toString();
};

/**
 * The invitation email (KAN-97): subject, plain text and HTML in the language
 * of the business owner (AS-10). The business and customer names are escaped
 * in the HTML body.
 */
export const buildCustomerInvitationMessage = (
  invitation: CustomerInvitationEmail,
  baseUrl: string,
): MailMessage => {
  const template = readTemplate(invitation.language);
  const link = buildCustomerInvitationLink(
    baseUrl,
    invitation.businessSlug,
    invitation.invitationToken,
  );
  const plainValues = {
    [CUSTOMER_INVITATION_EMAIL_PLACEHOLDER.BUSINESS_NAME]:
      invitation.businessName,
    [CUSTOMER_INVITATION_EMAIL_PLACEHOLDER.DAYS]: String(
      INVITATION_EXPIRY_DAYS,
    ),
    [CUSTOMER_INVITATION_EMAIL_PLACEHOLDER.FULL_NAME]: invitation.fullName,
  };
  const htmlValues = Object.fromEntries(
    Object.entries(plainValues).map(([placeholder, value]) => [
      placeholder,
      escapeHtml(value),
    ]),
  );

  const text = [
    fillTemplate(template.greeting, plainValues),
    fillTemplate(template.intro, plainValues),
    link,
    fillTemplate(template.expiry, plainValues),
    template.ignore,
  ].join("\n\n");

  const html = [
    `<p>${fillTemplate(template.greeting, htmlValues)}</p>`,
    `<p>${fillTemplate(template.intro, htmlValues)}</p>`,
    `<p><a href="${escapeHtml(link)}">${escapeHtml(template.action)}</a></p>`,
    `<p>${fillTemplate(template.expiry, htmlValues)}</p>`,
    `<p>${escapeHtml(template.ignore)}</p>`,
  ].join("\n");

  return {
    html,
    subject: fillTemplate(template.subject, plainValues),
    text,
    to: invitation.email,
  };
};

/**
 * Builds the sender inviteCustomer receives (spec KAN-97 §3.3). It never
 * throws: the handler undoes `invitedAt` when it resolves false (§3.4).
 */
export const createCustomerInvitationSender =
  ({
    baseUrl,
    sendMail,
  }: {
    readonly baseUrl: string;
    readonly sendMail: SendMail;
  }): SendCustomerInvitationEmail =>
  async (invitation) => {
    try {
      await sendMail(buildCustomerInvitationMessage(invitation, baseUrl));
      return true;
    } catch {
      return false;
    }
  };
