import { LANGUAGE } from "../../shared/constants/Language.constants.js";

// The page that accepts an invitation. Mirror of ROUTE_PATH.AUTH.ACCEPT_INVITATION
// and SEARCH_PARAM.TOKEN in src/constants/routes — keep in sync.
export const COLLABORATOR_INVITATION_LINK = Object.freeze({
  PATH: "/accept-invitation",
  TOKEN_PARAM: "token",
} as const);

// Placeholders the templates below use; buildCollaboratorInvitationMessage
// replaces them (escaped in the HTML body).
export const INVITATION_EMAIL_PLACEHOLDER = Object.freeze({
  BUSINESS_NAME: "{businessName}",
  DAYS: "{days}",
  FULL_NAME: "{fullName}",
  LINK: "{link}",
} as const);

export interface CollaboratorInvitationEmailTemplate {
  readonly action: string;
  readonly expiry: string;
  readonly greeting: string;
  readonly ignore: string;
  readonly intro: string;
  readonly subject: string;
}

// The invitation email in the subscriber's language (KAN-79, KAN-97; Q11).
export const COLLABORATOR_INVITATION_EMAIL: Readonly<
  Record<string, CollaboratorInvitationEmailTemplate>
> = Object.freeze({
  [LANGUAGE.EN]: Object.freeze({
    action: "Activate my account",
    expiry: "The link expires in {days} days and works only once.",
    greeting: "Hello {fullName},",
    ignore:
      "If you were not expecting this invitation, you can ignore this email.",
    intro:
      "{businessName} invited you to join its team on Booking System. Open the link to create your password and activate your account:",
    subject: "{businessName} invited you to join its team",
  }),
  [LANGUAGE.ES]: Object.freeze({
    action: "Activar mi cuenta",
    expiry: "El enlace vence en {days} días y solo sirve una vez.",
    greeting: "Hola, {fullName}:",
    ignore: "Si no esperabas esta invitación, puedes ignorar este correo.",
    intro:
      "{businessName} te invitó a unirte a su equipo en Booking System. Abre el enlace para crear tu contraseña y activar tu cuenta:",
    subject: "{businessName} te invitó a unirte a su equipo",
  }),
});
