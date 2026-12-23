import { useState } from "react";
import { useAuth } from "./context/AuthContext";
import type { AuthMethod } from "./context/AuthContext";
import { useLocale } from "./i18n/LocaleContext";
import { useModalDialog } from "./hooks/useModalDialog";
import { signInProblem } from "./utils/signInProblem";
import "./SignInModal.css";

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden>
      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4"/>
      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
    </svg>
  );
}

function EmailIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <rect x="2" y="4" width="20" height="16" rx="2"/>
      <path d="M22 4l-10 8L2 4"/>
    </svg>
  );
}

function AnonymousIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/>
      <circle cx="12" cy="7" r="4"/>
    </svg>
  );
}

type View = "main" | "email";

export default function SignInModal() {
  const { showSignIn } = useAuth();
  // Mounted only while open, so every visit starts from an empty form.
  return showSignIn ? <SignInDialog /> : null;
}

function SignInDialog() {
  const { t } = useLocale();
  const { setShowSignIn, loginWithProvider, loginWithEmail } = useAuth();
  const dialog = useModalDialog();
  const [view, setView] = useState<View>("main");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSignUp, setIsSignUp] = useState(false);

  const close = () => setShowSignIn(false);

  const attempt = async (signIn: () => Promise<void>) => {
    setError(null);
    setBusy(true);
    try {
      await signIn();
    } catch (e) {
      setError(t(signInProblem(e)));
    } finally {
      setBusy(false);
    }
  };
  const handleProvider = (method: AuthMethod) => attempt(() => loginWithProvider(method));
  const handleEmailSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void attempt(() => loginWithEmail(email, password, isSignUp));
  };
  const goBack = () => {
    setView("main");
    setError(null);
    setPassword("");
    setIsSignUp(false);
  };

  return (
    <dialog ref={dialog} className="signin-modal" aria-labelledby="signin-title" onCancel={close}
      onClick={(e) => { if (e.target === e.currentTarget) close(); }}>
      <div className="signin-panels">
        <div className="signin-brand">
          <span className="signin-brand-mark" aria-hidden="true" />
          <p className="signin-brand-title">AI Tutor</p>
          <p className="signin-brand-tagline">{t("signin.tagline")}</p>
        </div>

        <div className="signin-form-panel">
          <div className="signin-header">
            <h2 className="signin-title" id="signin-title">
              {view === "main" ? t("signin.welcome") : isSignUp ? t("signin.createAccount") : t("signin.emailSignIn")}
            </h2>
            <p className="signin-subtitle">
              {view === "main" ? t("signin.subtitleMain") : t("signin.subtitleEmail")}
            </p>
          </div>

          {error && <p className="signin-error" role="alert">{error}</p>}

          {view === "main" && (
            <div className="signin-providers">
              <button type="button" className="signin-provider-btn" onClick={() => void handleProvider("google")} disabled={busy} autoFocus>
                <GoogleIcon />
                {t("signin.google")}
              </button>
              <button type="button" className="signin-provider-btn" onClick={() => { setError(null); setView("email"); }} disabled={busy}>
                <EmailIcon />
                {t("signin.email")}
              </button>
              <div className="signin-divider"><span>{t("signin.or")}</span></div>
              <button type="button" className="signin-provider-btn" onClick={() => void handleProvider("anonymous")} disabled={busy}>
                <AnonymousIcon />
                {t("signin.guest")}
              </button>
            </div>
          )}

          {view === "email" && (
            <form className="signin-form" onSubmit={handleEmailSubmit}>
              <label htmlFor="signin-email">{t("signin.emailPlaceholder")}</label>
              <input id="signin-email" className="signin-input" type="email" autoComplete="email" value={email}
                onChange={(e) => setEmail(e.target.value)} required autoFocus />
              <label htmlFor="signin-password">{t("signin.passwordPlaceholder")}</label>
              <input id="signin-password" className="signin-input" type="password"
                autoComplete={isSignUp ? "new-password" : "current-password"} value={password}
                onChange={(e) => setPassword(e.target.value)} required minLength={6} />
              <button className="signin-submit-btn" type="submit" disabled={busy}>
                {busy ? t("signin.busy") : isSignUp ? t("signin.createAccount") : t("signin.signIn")}
              </button>
              <button type="button" className="signin-text-btn" onClick={() => { setIsSignUp(!isSignUp); setError(null); }}>
                {isSignUp ? t("signin.toggleToSignIn") : t("signin.toggleToSignUp")}
              </button>
              <button type="button" className="signin-text-btn" onClick={goBack}>{t("signin.back")}</button>
            </form>
          )}

          <button type="button" className="signin-close" onClick={close} aria-label={t("signin.close")}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
              <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>
      </div>
    </dialog>
  );
}
