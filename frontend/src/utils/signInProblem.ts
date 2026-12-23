import type { MessageKey } from "../i18n/messages";
import { authErrorCode } from "./authErrorCode";

const PROBLEMS: Record<string, MessageKey> = {
  "auth/user-not-found": "signin.invalidCredentials",
  "auth/wrong-password": "signin.invalidCredentials",
  "auth/invalid-credential": "signin.invalidCredentials",
  "auth/invalid-login-credentials": "signin.invalidCredentials",
  "auth/invalid-email": "signin.invalidEmail",
  "auth/email-already-in-use": "signin.emailInUse",
  "auth/weak-password": "signin.weakPassword",
  "auth/too-many-requests": "signin.tooManyTries",
  "auth/popup-blocked": "signin.popupBlocked",
  "auth/network-request-failed": "signin.offline",
  "auth/not-set-up": "signin.unavailable",
  "auth/operation-not-allowed": "signin.unavailable",
  "auth/unauthorized-domain": "signin.unavailable",
  "auth/configuration-not-found": "signin.unavailable",
};

/** What to tell a student when signing in fails. Firebase's own text is written for developers. */
export function signInProblem(error: unknown): MessageKey {
  const code = authErrorCode(error);
  if (code.startsWith("auth/api-key-not-valid")) return "signin.unavailable";
  return PROBLEMS[code] ?? "signin.failed";
}
