import { LANGUAGE } from "../../shared/constants/Language.constants.js";
import { escapeHtml } from "../../shared/escapeHtml.js";
import type { MailMessage, SendMail } from "../../shared/models/Mail.model.js";
import { COLLABORATOR_RULE_LIMIT } from "../constants/CollaboratorHandler.constants.js";
import {
  COLLABORATOR_INVITATION_EMAIL,
  COLLABORATOR_INVITATION_LINK,
  type CollaboratorInvitationEmailTemplate,
  INVITATION_EMAIL_PLACEHOLDER,
} from "../constants/CollaboratorInvitationEmail.constants.js";
import type {
  CollaboratorInvitationEmail,
  SendCollaboratorInvitationEmail,
} from "../models/CollaboratorHandlers.model.js";

const MILLISECONDS_PER_DAY = 86_400_000;
const INVITATION_EXPIRY_DAYS = Math.round(
  COLLABORATOR_RULE_LIMIT.INVITATION_EXPIRY_MS / MILLISECONDS_PER_DAY,
);

const fillTemplate = (
  template: string,
  values: Readonly<Record<string, string>>,
): string =>
  Object.entries(values).reduce(
    (filledText, [placeholder, value]) =>
      filledText.replaceAll(placeholder, value),
    template,
  );

const readTemplate = (language: string): CollaboratorInvitationEmailTemplate =>
  COLLABORATOR_INVITATION_EMAIL[language] ??
  COLLABORATOR_INVITATION_EMAIL[LANGUAGE.ES]!;

/** The one-time link of the invitation, on the given app origin. */
export const buildCollaboratorInvitationLink = (
  baseUrl: string,
  invitationToken: string,
): string => {
  const link = new URL(COLLABORATOR_INVITATION_LINK.PATH, baseUrl);
  link.searchParams.set(
    COLLABORATOR_INVITATION_LINK.TOKEN_PARAM,
    invitationToken,
  );
  return link.toString();
};

/**
 * The invitation email (KAN-79, KAN-97): subject, plain text and HTML in the
 * subscriber's language. The business and the person's names are escaped in
 * the HTML body.
 */
export const buildCollaboratorInvitationMessage = (
  invitation: CollaboratorInvitationEmail,
  baseUrl: string,
): MailMessage => {
  const template = readTemplate(invitation.language);
  const link = buildCollaboratorInvitationLink(
    baseUrl,
    invitation.invitationToken,
  );
  const plainValues = {
    [INVITATION_EMAIL_PLACEHOLDER.BUSINESS_NAME]: invitation.businessName,
    [INVITATION_EMAIL_PLACEHOLDER.DAYS]: String(INVITATION_EXPIRY_DAYS),
    [INVITATION_EMAIL_PLACEHOLDER.FULL_NAME]: invitation.fullName,
    [INVITATION_EMAIL_PLACEHOLDER.LINK]: link,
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
    fillTemplate(template.ignore, plainValues),
  ].join("\n\n");

  const html = [
    `<p>${fillTemplate(template.greeting, htmlValues)}</p>`,
    `<p>${fillTemplate(template.intro, htmlValues)}</p>`,
    `<p><a href="${escapeHtml(link)}">${escapeHtml(template.action)}</a></p>`,
    `<p>${fillTemplate(template.expiry, htmlValues)}</p>`,
    `<p>${fillTemplate(template.ignore, htmlValues)}</p>`,
  ].join("\n");

  return {
    html,
    subject: fillTemplate(template.subject, plainValues),
    text,
    to: invitation.email,
  };
};

/**
 * Builds the sender the collaborator handlers receive (KAN-77 spec D-2). It
 * never throws: the collaborator and the invitation are already saved, so a
 * failed send only answers emailSent: false and the portal shows the link.
 */
export const createCollaboratorInvitationSender =
  ({
    baseUrl,
    sendMail,
  }: {
    readonly baseUrl: string;
    readonly sendMail: SendMail;
  }): SendCollaboratorInvitationEmail =>
  async (invitation) => {
    try {
      await sendMail(buildCollaboratorInvitationMessage(invitation, baseUrl));
      return true;
    } catch {
      return false;
    }
  };
