import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { useForm, useWatch, type FieldError } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { useNavigate, useParams, useSearchParams } from "react-router";
import {
  DEFAULT_LANGUAGE,
  FIREBASE_ERROR_CODE,
  I18N_NAMESPACE,
  LANGUAGE,
  SEARCH_PARAM,
  STRING,
  type Language,
} from "@/constants";
import { USER_ROLE } from "@/domain";
import {
  buildSignInPath,
  resolveSafeRedirectPath,
  type SignInLocationState,
} from "@/modules/auth";
import { recaptchaSiteKey } from "@/services/firebase";
import type { Nullable, NullableUndefined } from "@/types";
import { isValidationMessageKey } from "@/utils";
import { useCustomerSignUpInvitation } from "./useCustomerSignUpInvitation";
import { useCompleteCustomerSignUpMutation } from "../api/useCompleteCustomerSignUpMutation";
import {
  CUSTOMER_INVITATION_ERROR_REASON,
  DEFAULT_CUSTOMER_SIGN_UP_FORM_VALUES,
  VERIFICATION_EMAIL_STATUS,
} from "../constants/CustomerSignUp.constants";
import type { CustomerSignUpMutationError } from "../models/CompleteCustomerSignUp.mutation";
import {
  customerSignUpFormSchema,
  type CustomerSignUpFormValues,
} from "../models/CustomerSignUpForm.schema";
import type { CustomerSignUpViewModel } from "../models/customerSignUp.model";

const toSupportedLanguage = (
  activeLanguage: NullableUndefined<string>,
): Language =>
  Object.values(LANGUAGE).find((language) => language === activeLanguage) ??
  DEFAULT_LANGUAGE;

// Where to go after signing in: the redirectTo that brought the visitor here
// if it is a page of this same business (a book action keeps its service,
// AC-KAN-127-05), otherwise the business home (AC-KAN-127-03).
const resolveReturnPath = (
  businessHomePath: string,
  rawRedirectPath: Nullable<string>,
): string => {
  const safeRedirectPath = resolveSafeRedirectPath(rawRedirectPath);
  const isSameBusiness =
    safeRedirectPath === businessHomePath ||
    safeRedirectPath?.startsWith(`${businessHomePath}${STRING.SLASH}`);
  return isSameBusiness && safeRedirectPath
    ? safeRedirectPath
    : businessHomePath;
};

/**
 * Formulario de registro del cliente (KAN-123): valida, verifica el
 * reCAPTCHA y crea la cuenta en el servidor.
 * @returns {CustomerSignUpViewModel}
 */
export const useCustomerSignUpViewModel = (): CustomerSignUpViewModel => {
  const { i18n, t } = useTranslation([
    I18N_NAMESPACE.CUSTOMER,
    I18N_NAMESPACE.VALIDATION,
    I18N_NAMESPACE.COMMON,
  ]);
  const navigate = useNavigate();
  const { businessSlug } = useParams();
  const [searchParams] = useSearchParams();
  const businessHomePath = `${STRING.SLASH}${businessSlug ?? STRING.EMPTY}`;
  const invitation = useCustomerSignUpInvitation(businessSlug ?? STRING.EMPTY);
  const form = useForm<CustomerSignUpFormValues>({
    defaultValues: DEFAULT_CUSTOMER_SIGN_UP_FORM_VALUES,
    // First check on blur, then on every change (AC-KAN-123-03).
    mode: "onTouched",
    resolver: zodResolver(customerSignUpFormSchema),
  });
  const { errors } = form.formState;
  // The meter reads the same rules as the schema (AC-KAN-124-03).
  const password = useWatch({ control: form.control, name: "password" });
  const completeSignUpMutation = useCompleteCustomerSignUpMutation();
  const [recaptchaToken, setRecaptchaToken] = useState<Nullable<string>>(null);
  const [recaptchaResetSignal, setRecaptchaResetSignal] = useState(0);
  const [submitError, setSubmitError] = useState<Nullable<string>>(null);
  const language = toSupportedLanguage(i18n.resolvedLanguage);
  const invitedEmail = invitation.email;

  // KAN-97 D5: a valid invitation fills the email, which cannot change.
  useEffect(() => {
    if (invitedEmail) {
      form.setValue("email", invitedEmail, { shouldValidate: true });
    }
  }, [form, invitedEmail]);

  const translateFieldError = (
    fieldError: NullableUndefined<FieldError>,
  ): NullableUndefined<string> => {
    const messageKey = fieldError?.message;
    return messageKey && isValidationMessageKey(messageKey)
      ? t(`validation:${messageKey}`)
      : undefined;
  };

  // The entered data is kept (AC-KAN-123-07); the reCAPTCHA token was used by
  // the server, so every retry needs a new one.
  const handleSignUpError = (
    mutationError: CustomerSignUpMutationError,
  ): void => {
    setRecaptchaToken(null);
    setRecaptchaResetSignal((previousSignal) => previousSignal + 1);
    // KAN-97 §3.5: the invitation stopped working; nothing was created and
    // the visitor can sign up without it.
    if (
      mutationError.reason ===
      CUSTOMER_INVITATION_ERROR_REASON.INVITATION_INVALID
    ) {
      invitation.handleRejected();
      setSubmitError(null);
      return;
    }
    setSubmitError(
      mutationError.code === FIREBASE_ERROR_CODE.FUNCTIONS_PERMISSION_DENIED
        ? t("validation:recaptchaRequired")
        : t(`common:${mutationError.messageKey}`),
    );
  };

  const submitSignUp = (formValues: CustomerSignUpFormValues): void => {
    if (!recaptchaToken) return;

    setSubmitError(null);
    completeSignUpMutation.mutate(
      {
        // The business page to return to after signing in (AC-KAN-127-03).
        continueUrl: `${window.location.origin}${businessHomePath}`,
        email: formValues.email,
        fullName: formValues.fullName,
        ...(invitation.invitationToken
          ? { invitationToken: invitation.invitationToken }
          : {}),
        language,
        password: formValues.password,
        phone: formValues.phone,
        recaptchaToken,
      },
      {
        onError: handleSignUpError,
        // AC-KAN-127-01: the account exists but nobody is signed in (AS-8,
        // the server created it); sign-in gets the email, never the password
        // (AS-9), and the result of the verification email (KAN-126).
        onSuccess: (signUpResponse) => {
          const signUpCompletedState: SignInLocationState = {
            signUpEmail: formValues.email,
            signUpRole: USER_ROLE.CUSTOMER,
            verificationEmailSent:
              signUpResponse.verificationEmail ===
              VERIFICATION_EMAIL_STATUS.SENT,
          };
          void navigate(
            buildSignInPath(
              resolveReturnPath(
                businessHomePath,
                searchParams.get(SEARCH_PARAM.REDIRECT_TO),
              ),
            ),
            { replace: true, state: signUpCompletedState },
          );
        },
      },
    );
  };

  return {
    fieldErrors: {
      email: translateFieldError(errors.email),
      fullName: translateFieldError(errors.fullName),
      password: translateFieldError(errors.password),
      phone: translateFieldError(errors.phone),
    },
    fields: {
      email: form.register("email"),
      fullName: form.register("fullName"),
      password: form.register("password"),
      phone: form.register("phone"),
    },
    handleRecaptchaTokenChange: setRecaptchaToken,
    handleRetryInvitation: invitation.handleRetry,
    handleSubmit: form.handleSubmit(submitSignUp),
    invitationBusinessName: invitation.businessName,
    invitationState: invitation.state,
    isEmailLocked: invitedEmail !== null,
    isRecaptchaMissing: !recaptchaToken,
    // AC-KAN-123-10: disabled from the first click until the server answers.
    isSubmitting:
      form.formState.isSubmitting || completeSignUpMutation.isPending,
    language,
    password,
    recaptchaResetSignal,
    recaptchaSiteKey,
    submitError,
  };
};
