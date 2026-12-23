import { createContext, useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";
import {
  onIdTokenChanged,
  signInWithPopup,
  signInAnonymously,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
} from "firebase/auth";
import type { User } from "firebase/auth";
import { auth, googleProvider } from "../firebase";
import { resetServerTextbookSessionForLogout } from "../learningTextbooks";
import { authErrorCode } from "../utils/authErrorCode";

interface AuthUser {
  email: string;
  displayName: string | null;
  photoURL: string | null;
  uid: string;
  isAnonymous: boolean;
}

export type AuthMethod = "google" | "email" | "anonymous";

interface AuthContextType {
  user: AuthUser | null;
  token: string | null;
  loading: boolean;
  loginWithProvider: (method: AuthMethod) => Promise<void>;
  loginWithEmail: (email: string, password: string, isSignUp: boolean) => Promise<void>;
  logout: () => Promise<void>;
  showSignIn: boolean;
  setShowSignIn: (v: boolean) => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

// Firebase sign-in tokens last one hour and are not renewed on their own. Without a new one the
// backend treats a signed-in student as a guest and stops saving their chats.
const TOKEN_CHECK_MS = 60_000;
const TOKEN_RENEW_BEFORE_MS = 5 * 60_000;

async function renewTokenIfExpiring(user: User): Promise<void> {
  const { expirationTime } = await user.getIdTokenResult();
  if (Date.parse(expirationTime) - Date.now() < TOKEN_RENEW_BEFORE_MS) {
    await user.getIdToken(true); // onIdTokenChanged picks up the new token
  }
}

function toAuthUser(user: User): AuthUser {
  return {
    email: user.email || "",
    displayName: user.displayName,
    photoURL: user.photoURL,
    uid: user.uid,
    isAnonymous: user.isAnonymous,
  };
}

const signInNotSetUp = () => Object.assign(new Error("Sign-in is not set up on this site."), { code: "auth/not-set-up" });

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [showSignIn, setShowSignIn] = useState(false);

  useEffect(() => {
    const firebaseAuth = auth;
    if (!firebaseAuth) {
      setUser(null);
      setToken(null);
      setLoading(false);
      return;
    }

    let unsub: (() => void) | undefined;
    let settled = false;
    let latest = 0;

    const timeout = setTimeout(() => {
      if (!settled) {
        console.warn("[Auth] onIdTokenChanged did not fire within 3 s — forcing loading=false");
        settled = true;
        setLoading(false);
      }
    }, 3000);

    try {
      unsub = onIdTokenChanged(firebaseAuth, async (firebaseUser: User | null) => {
        const change = ++latest;
        settled = true;
        clearTimeout(timeout);
        if (firebaseUser) {
          let idToken: string | null = null;
          try {
            idToken = await firebaseUser.getIdToken();
          } catch (e) {
            // Offline: open the student's own saved work now; the next check fetches a token.
            console.warn("[Auth] Could not fetch a sign-in token:", authErrorCode(e) || e);
          }
          if (change !== latest) return;
          setUser(toAuthUser(firebaseUser));
          setToken(idToken);
        } else {
          resetServerTextbookSessionForLogout();
          setUser(null);
          setToken(null);
        }
        setLoading(false);
      });
    } catch (e) {
      console.error("[Auth] Firebase auth init failed:", e);
      clearTimeout(timeout);
      setLoading(false);
    }

    const checkToken = () => {
      const current = firebaseAuth.currentUser;
      if (current) renewTokenIfExpiring(current).catch(() => { /* offline: retried on the next check */ });
    };
    const checkWhenVisible = () => { if (document.visibilityState === "visible") checkToken(); };
    const timer = setInterval(checkToken, TOKEN_CHECK_MS);
    document.addEventListener("visibilitychange", checkWhenVisible);
    window.addEventListener("online", checkToken);

    return () => {
      clearTimeout(timeout);
      clearInterval(timer);
      document.removeEventListener("visibilitychange", checkWhenVisible);
      window.removeEventListener("online", checkToken);
      unsub?.();
    };
  }, []);

  const loginWithProvider = async (method: AuthMethod) => {
    if (!auth) throw signInNotSetUp();
    try {
      if (method === "anonymous") {
        await signInAnonymously(auth);
      } else {
        const provider = method === "google" ? googleProvider : null;
        if (!provider) return;
        await signInWithPopup(auth, provider);
      }
      setShowSignIn(false);
    } catch (e) {
      // Closing the Google window, or opening a second one, is a change of mind and not a failure.
      if (!["auth/popup-closed-by-user", "auth/cancelled-popup-request"].includes(authErrorCode(e))) {
        console.error("[Auth] Sign-in failed:", e);
        throw e;
      }
    }
  };

  const loginWithEmail = async (email: string, password: string, isSignUp: boolean) => {
    if (!auth) throw signInNotSetUp();
    try {
      if (isSignUp) {
        await createUserWithEmailAndPassword(auth, email, password);
      } else {
        await signInWithEmailAndPassword(auth, email, password);
      }
      setShowSignIn(false);
    } catch (e) {
      console.error("[Auth] Email sign-in failed:", e);
      throw e;
    }
  };

  const logout = async () => {
    if (!auth) return;
    await signOut(auth);
    resetServerTextbookSessionForLogout();
  };

  return (
    <AuthContext.Provider value={{
      user, token, loading,
      loginWithProvider, loginWithEmail,
      logout, showSignIn, setShowSignIn,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
