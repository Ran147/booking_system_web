import type { Language } from "@/constants";
import type { MutationError, Nullable } from "@/types";
import type {
  CustomerInvitationErrorReason,
  VerificationEmailStatus,
} from "../constants/CustomerSignUp.constants";

/**
 * Contrato del callable completeCustomerSignUp (functions/src/auth, KAN-123).
 * @property {string} continueUrl - Página del negocio a la que se vuelve después de iniciar sesión.
 * @property {string} [invitationToken] - Token de la invitación del negocio (KAN-97); la cuenta se liga a su cliente.
 */
export interface CompleteCustomerSignUpPayload {
  readonly continueUrl: string;
  readonly email: string;
  readonly fullName: string;
  readonly invitationToken?: string;
  readonly language: Language;
  readonly password: string;
  readonly phone: string;
  readonly recaptchaToken: string;
}

/**
 * @property {VerificationEmailStatus} verificationEmail - "sent" también para un correo que ya tenía cuenta (AS-4).
 */
export interface CompleteCustomerSignUpResponse {
  readonly verificationEmail: VerificationEmailStatus;
}

/**
 * Error del registro con el motivo de la invitación, si lo hay (KAN-97).
 * @property {Nullable<CustomerInvitationErrorReason>} reason - `invitationInvalid` o `invitationEmailMismatch`.
 */
export interface CustomerSignUpMutationError extends MutationError {
  readonly reason: Nullable<CustomerInvitationErrorReason>;
}

/** Contrato del callable validateCustomerInvitation (KAN-97). */
export interface ValidateCustomerInvitationPayload {
  readonly invitationToken: string;
}

/**
 * @property {string} businessName - Negocio que invita.
 * @property {string} businessSlug - El enlace vale solo bajo este slug.
 * @property {string} email - Correo invitado; la cuenta usa este (D5).
 */
export interface ValidateCustomerInvitationResponse {
  readonly businessName: string;
  readonly businessSlug: string;
  readonly email: string;
}
