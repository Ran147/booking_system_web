import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { useForm, useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { useLocation, useNavigate, useSearchParams } from "react-router";
import { DEFAULT_LANGUAGE, SEARCH_PARAM } from "@/constants";
import { recaptchaSiteKey } from "@/services/firebase";
import type { Nullable, NullableRef } from "@/types";
import { useRedirectAfterSignIn } from "./useRedirectAfterSignIn";
import { mapSignInError } from "../api/mapSignInError";
import { signInWithGoogle } from "../api/signInWithGoogle";
import { useSignInMutation } from "../api/useSignInMutation";
import {
  SIGN_IN_ERROR_KEY,
  type SignInErrorKey,
} from "../constants/SignInErrorKey.constants";
import { DEFAULT_SIGN_IN_FORM_VALUES } from "../constants/SignInFormDefaults.constants";
import type { SignInError } from "../models/SignIn.mutation";
import {
  signInFormSchema,
  type SignInFormValues,
} from "../models/SignInForm.schema";
import type { SignInViewModel } from "../models/signIn.model";
import { buildCustomerSignUpPath } from "../utils/buildCustomerSignUpPath";
import { readSignUpNotice } from "../utils/readSignUpNotice";
import { resolveSafeRedirectPath } from "../utils/resolveSafeRedirectPath";
import { toLocationWithoutState } from "../utils/toLocationWithoutState";

/**
 * Estado, envío, errores y navegación del inicio de sesión (US-33).
 * @returns {SignInViewModel}
 */
export const useSignInViewModel = (): SignInViewModel => {
  const { i18n } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const resolveSignInDestination = useRedirectAfterSignIn();
  const signInMutation = useSignInMutation();
  const serverErrorAlertReference = useRef<NullableRef<HTMLDivElement>>(null);
  const [isGoogleSubmitting, setIsGoogleSubmitting] = useState(false);
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [recaptchaToken, setRecaptchaToken] = useState<Nullable<string>>(null);
  const [recaptchaResetSignal, setRecaptchaResetSignal] = useState(0);
  const [serverErrorKey, setServerErrorKey] =
    useState<Nullable<SignInErrorKey>>(null);
  // Read once: the sign-up that just finished (AC-KAN-27-01, AC-KAN-127-01).
  const [signUpNotice] = useState(() => readSignUpNotice(location.state));
  // A collaborator who just accepted the invitation also arrives with its
  // email (KAN-79): sign-in shows the invitation message, not a sign-up one.
  const [isInvitationAccepted] = useState(
    () =>
      typeof location.state === "object" &&
      location.state !== null &&
      Reflect.get(location.state, "invitationAccepted") === true,
  );
  const form = useForm<SignInFormValues>({
    defaultValues: {
      ...DEFAULT_SIGN_IN_FORM_VALUES,
      email: signUpNotice?.email ?? DEFAULT_SIGN_IN_FORM_VALUES.email,
    },
    // First check on blur, then on every change (AC-KAN-34-01).
    mode: "onTouched",
    resolver: zodResolver(signInFormSchema),
  });

  // The sign-up state is dropped from history, so a reload or a later visit
  // does not show the success message again (AC-KAN-27-01, "once").
  const hasSignUpState = readSignUpNotice(location.state) !== null;
  useEffect(() => {
    if (!hasSignUpState) return;
    void navigate(toLocationWithoutState(location), {
      replace: true,
      state: null,
    });
  }, [hasSignUpState, location, navigate]);

  // AC-KAN-34-07: the message is announced (role="alert") and gets focus.
  useEffect(() => {
    if (serverErrorKey) serverErrorAlertReference.current?.focus();
  }, [serverErrorKey]);

  // A reCAPTCHA token is single-use: every failed attempt needs a new one.
  const handleSignInError = (signInError: SignInError): void => {
    setServerErrorKey(signInError.messageKey);
    form.resetField("password");
    setRecaptchaToken(null);
    setRecaptchaResetSignal((previousSignal) => previousSignal + 1);
  };

  const handleGoogleSignIn = async (): Promise<void> => {
    setIsGoogleSubmitting(true);
    setServerErrorKey(null);

    try {
      const { language, session } = await signInWithGoogle();
      if (language) await i18n.changeLanguage(language);
      void navigate(resolveSignInDestination(session.role), {
        replace: true,
      });
    } catch (error) {
      const mappedError = mapSignInError(error);
      if (mappedError.messageKey) {
        setServerErrorKey(mappedError.messageKey);
      }
    } finally {
      setIsGoogleSubmitting(false);
    }
  };

  const submitSignInForm = (signInFormValues: SignInFormValues): void => {
    if (Boolean(recaptchaSiteKey) && !recaptchaToken) return;

    // AS-1: mask the password in the DOM before the request leaves the page.
    flushSync(() => setIsPasswordVisible(false));
    setServerErrorKey(null);
    signInMutation.mutate(
      { ...signInFormValues, recaptchaToken: recaptchaToken ?? "" },
      {
        onError: handleSignInError,
        onSuccess: ({ session }) => {
          void navigate(resolveSignInDestination(session.role), {
            replace: true,
          });
        },
      },
    );
  };

  const emailValue = useWatch({ control: form.control, name: "email" });
  const isSubmitting =
    form.formState.isSubmitting ||
    signInMutation.isPending ||
    isGoogleSubmitting;
  const isSubmitDisabled = !recaptchaToken || isSubmitting;

  // A sign-up message gives way to a sign-in error (AC-KAN-27-01).
  const visibleSignUpNotice =
    serverErrorKey === null && !isInvitationAccepted ? signUpNotice : null;

  return {
    // Only a business page has a customer sign-up (KAN-127).
    customerSignUpPath: buildCustomerSignUpPath(
      resolveSafeRedirectPath(searchParams.get(SEARCH_PARAM.REDIRECT_TO)),
    ),
    form,
    handleGoogleSignIn,
    handleRecaptchaTokenChange: setRecaptchaToken,
    handleSubmit: form.handleSubmit(submitSignInForm),
    handleTogglePasswordVisibility: () =>
      setIsPasswordVisible((wasVisible) => !wasVisible),
    isGoogleSubmitting,
    isPasswordVisible,
    isSubmitDisabled,
    isSubmitting,
    language: i18n.resolvedLanguage ?? DEFAULT_LANGUAGE,
    // AC-KAN-36-01: the recovery page starts with the email typed here.
    passwordRecoveryLocationState: { email: emailValue },
    recaptchaResetSignal,
    recaptchaSiteKey,
    serverErrorAlertReference,
    serverErrorKey,
    shouldShowInvitationSuccess:
      isInvitationAccepted && serverErrorKey === null,
    shouldShowPasswordRecoveryLink:
      serverErrorKey === SIGN_IN_ERROR_KEY.TOO_MANY_ATTEMPTS,
    signUpSuccessMessageKey: visibleSignUpNotice?.successMessageKey ?? null,
    signUpVerificationMessageKey:
      visibleSignUpNotice?.verificationMessageKey ?? null,
  };
};
