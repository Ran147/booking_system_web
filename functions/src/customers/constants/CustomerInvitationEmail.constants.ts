import { LANGUAGE } from "../../shared/constants/Language.constants.js";

// Placeholders the templates below use; buildCustomerInvitationMessage
// replaces them (escaped in the HTML body).
export const CUSTOMER_INVITATION_EMAIL_PLACEHOLDER = Object.freeze({
  BUSINESS_NAME: "{businessName}",
  DAYS: "{days}",
  FULL_NAME: "{fullName}",
} as const);

export interface CustomerInvitationEmailTemplate {
  readonly action: string;
  readonly expiry: string;
  readonly greeting: string;
  readonly ignore: string;
  readonly intro: string;
  readonly subject: string;
}

// The invitation email in the language of the business owner (KAN-97,
// AS-10; Q11).
export const CUSTOMER_INVITATION_EMAIL: Readonly<
  Record<string, CustomerInvitationEmailTemplate>
> = Object.freeze({
  [LANGUAGE.EN]: Object.freeze({
    action: "Create my account",
    expiry: "The link expires in {days} days and works only once.",
    greeting: "Hello {fullName},",
    ignore: "If you were not expecting this email, you can ignore it.",
    intro:
      "{businessName} invites you to create your account on Booking System to book and see your appointments. Open the link to sign up:",
    subject: "{businessName} invites you to create your account",
  }),
  [LANGUAGE.ES]: Object.freeze({
    action: "Crear mi cuenta",
    expiry: "El enlace vence en {days} días y solo sirve una vez.",
    greeting: "Hola, {fullName}:",
    ignore: "Si no esperabas este correo, puedes ignorarlo.",
    intro:
      "{businessName} te invita a crear tu cuenta en Booking System para reservar y ver tus citas. Abre el enlace para registrarte:",
    subject: "{businessName} te invita a crear tu cuenta",
  }),
});
