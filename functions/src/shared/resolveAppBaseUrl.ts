import { APP_BASE_URL } from "./constants/AppBaseUrl.constants.js";
import type {
  Nullable,
  NullableRef,
  NullableUndefined,
} from "./types/Nullable.js";

type Environment = Readonly<Record<string, NullableUndefined<string>>>;

const toOrigin = (value: Nullable<string>): NullableRef<string> => {
  const trimmedValue = value?.trim();
  if (!trimmedValue) return null;
  const withScheme = APP_BASE_URL.URL_SCHEME_PATTERN.test(trimmedValue)
    ? trimmedValue
    : `${APP_BASE_URL.HTTPS_PREFIX}${trimmedValue}`;
  return URL.canParse(withScheme) ? new URL(withScheme).origin : null;
};

const isLocalOrigin = (origin: string): boolean =>
  APP_BASE_URL.LOCAL_HOSTNAMES.some(
    (hostname) => new URL(origin).hostname === hostname,
  );

/**
 * The origin of the links an email carries (KAN-77 spec D-2). The browser's
 * Origin is used only when it is this app: the configured APP_BASE_URL, the
 * production domain or the current Vercel deployment, or localhost when not
 * running on Vercel. Anything else falls back to the configured or production
 * origin, so a request cannot put a link to another site in an email sent
 * from the project's account. Null when no origin is known.
 */
export const resolveAppBaseUrl = (
  requestOrigin: Nullable<string>,
  environment: Environment,
): NullableRef<string> => {
  const configuredOrigin = toOrigin(
    environment[APP_BASE_URL.ENV_VAR.APP_BASE_URL],
  );
  const productionOrigin = toOrigin(
    environment[APP_BASE_URL.ENV_VAR.VERCEL_PROJECT_PRODUCTION_URL],
  );
  const allowedOrigins = [
    configuredOrigin,
    productionOrigin,
    toOrigin(environment[APP_BASE_URL.ENV_VAR.VERCEL_BRANCH_URL]),
    toOrigin(environment[APP_BASE_URL.ENV_VAR.VERCEL_URL]),
  ].filter((origin): origin is string => origin !== null);

  const origin = toOrigin(requestOrigin);
  if (origin) {
    const isOnVercel = Boolean(environment[APP_BASE_URL.ENV_VAR.VERCEL]);
    if (
      allowedOrigins.includes(origin) ||
      (!isOnVercel && isLocalOrigin(origin))
    ) {
      return origin;
    }
  }
  return configuredOrigin ?? productionOrigin;
};
