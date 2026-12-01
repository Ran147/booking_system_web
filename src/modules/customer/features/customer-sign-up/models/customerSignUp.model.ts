import type { BaseSyntheticEvent } from "react";
import type { UseFormRegisterReturn } from "react-hook-form";
import type { Nullable, NullableUndefined } from "@/types";
import type { CustomerSignUpFormValues } from "./CustomerSignUpForm.schema";
import type { CustomerInvitationState } from "../constants/CustomerSignUp.constants";

/**
 * @file Contratos del registro del cliente (KAN-123).
 */

type CustomerSignUpField = keyof CustomerSignUpFormValues;

/**
 * La invitacion del enlace de registro (KAN-97).
 * @typedef {Object} CustomerSignUpInvitation
 * @property {string} businessName - Negocio que invita, para el aviso.
 * @property {Nullable<string>} email - Correo invitado, solo si la invitacion es valida.
 * @property {() => void} handleRejected - El servidor la rechazo al crear la cuenta: sigue sin token.
 * @property {() => void} handleRetry - Vuelve a validar tras un error de red.
 * @property {Nullable<string>} invitationToken - Token que se manda al crear la cuenta, solo si es valida.
 * @property {CustomerInvitationState} state - `none`, `loading`, `valid`, `invalid` o `networkError`.
 */
export interface CustomerSignUpInvitation {
  readonly businessName: string;
  readonly email: Nullable<string>;
  readonly handleRejected: () => void;
  readonly handleRetry: () => void;
  readonly invitationToken: Nullable<string>;
  readonly state: CustomerInvitationState;
}

/**
 * @typedef {Object} CustomerSignUpViewModel
 * @property {Record<CustomerSignUpField, NullableUndefined<string>>} fieldErrors - Error traducido de cada campo.
 * @property {Record<CustomerSignUpField, UseFormRegisterReturn>} fields - Registro de React Hook Form de cada campo.
 * @property {(recaptchaToken: Nullable<string>) => void} handleRecaptchaTokenChange - Guarda o borra el token del reCAPTCHA.
 * @property {() => void} handleRetryInvitation - Vuelve a validar la invitacion tras un error de red.
 * @property {(event?: BaseSyntheticEvent) => Promise<void>} handleSubmit - Valida y crea la cuenta.
 * @property {string} invitationBusinessName - Negocio que invita (KAN-97).
 * @property {CustomerInvitationState} invitationState - Estado de la invitacion del enlace (KAN-97).
 * @property {boolean} isEmailLocked - El correo viene de la invitacion y no se puede cambiar (D5).
 * @property {boolean} isRecaptchaMissing - true mientras no se resuelva el reCAPTCHA (botón desactivado).
 * @property {boolean} isSubmitting - Validando o creando la cuenta.
 * @property {string} language - Idioma del widget de reCAPTCHA.
 * @property {string} password - Contraseña escrita, para el medidor de fuerza (KAN-124).
 * @property {number} recaptchaResetSignal - Cambia para pedir un token nuevo tras un error.
 * @property {string} recaptchaSiteKey - Clave pública del reCAPTCHA.
 * @property {Nullable<string>} submitError - Mensaje traducido del servidor o de la red.
 */
export interface CustomerSignUpViewModel {
  readonly fieldErrors: Readonly<
    Record<CustomerSignUpField, NullableUndefined<string>>
  >;
  readonly fields: Readonly<Record<CustomerSignUpField, UseFormRegisterReturn>>;
  readonly handleRecaptchaTokenChange: (
    recaptchaToken: Nullable<string>,
  ) => void;
  readonly handleRetryInvitation: () => void;
  readonly handleSubmit: (event?: BaseSyntheticEvent) => Promise<void>;
  readonly invitationBusinessName: string;
  readonly invitationState: CustomerInvitationState;
  readonly isEmailLocked: boolean;
  readonly isRecaptchaMissing: boolean;
  readonly isSubmitting: boolean;
  readonly language: string;
  readonly password: string;
  readonly recaptchaResetSignal: number;
  readonly recaptchaSiteKey: string;
  readonly submitError: Nullable<string>;
}

/**
 * @typedef {Object} CustomerSignUpFormProps
 * @property {CustomerSignUpViewModel} customerSignUpViewModel - Estado y acciones del formulario.
 */
export interface CustomerSignUpFormProps {
  readonly customerSignUpViewModel: CustomerSignUpViewModel;
}
