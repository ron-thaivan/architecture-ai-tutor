// @vitest-environment jsdom
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { AuthProvider, useAuth } from "./AuthContext";

const HOUR = 60 * 60 * 1000;

// A stand-in for Firebase: tokens last an hour, and listeners hear about each new token.
const fake = vi.hoisted(() => ({
  issued: 0,
  expires: 0,
  offline: false,
  listeners: [] as ((user: unknown) => void)[],
  auth: { currentUser: null as unknown },
}));

vi.mock("../firebase", () => ({ auth: fake.auth, googleProvider: {} }));
vi.mock("firebase/auth", () => {
  return {
    // Fires for sign-in and sign-out only.
    onAuthStateChanged: (_auth: unknown, next: (user: unknown) => void) => {
      queueMicrotask(() => next(fake.auth.currentUser));
      return () => {};
    },
    // Also fires whenever a new token is issued.
    onIdTokenChanged: (_auth: unknown, next: (user: unknown) => void) => {
      fake.listeners.push(next);
      queueMicrotask(() => next(fake.auth.currentUser));
      return () => { fake.listeners = fake.listeners.filter(item => item !== next); };
    },
    signInWithPopup: vi.fn(), signInAnonymously: vi.fn(), signInWithEmailAndPassword: vi.fn(),
    createUserWithEmailAndPassword: vi.fn(), signOut: vi.fn(),
  };
});

const student = {
  uid: "student-1", email: "student@example.edu", displayName: "Student", photoURL: null, isAnonymous: false,
  async getIdToken(force = false) {
    if (fake.offline) throw new Error("auth/network-request-failed");
    if (force || !fake.issued || Date.now() >= fake.expires) {
      fake.issued += 1;
      fake.expires = Date.now() + HOUR;
      queueMicrotask(() => fake.listeners.forEach(next => next(student)));
    }
    return `token-${fake.issued}`;
  },
  async getIdTokenResult() {
    return { token: await student.getIdToken(), expirationTime: new Date(fake.expires).toUTCString() };
  },
};

function Probe() {
  const { user, token, loading } = useAuth();
  return <p>{loading ? "loading" : `${user?.uid ?? "guest"} ${token ?? "no-token"}`}</p>;
}

beforeEach(() => {
  vi.useFakeTimers();
  Object.assign(fake, { issued: 0, expires: 0, offline: false, listeners: [] });
  fake.auth.currentUser = student;
});
afterEach(() => { cleanup(); vi.useRealTimers(); });

async function open() {
  render(<AuthProvider><Probe /></AuthProvider>);
  await act(async () => { await vi.advanceTimersByTimeAsync(0); });
}

it("replaces the sign-in token before it expires during a long session", async () => {
  await open();
  expect(screen.getByText(/^student-1 token-\d+$/)).toBeInTheDocument();
  const first = screen.getByText(/^student-1/).textContent;
  await act(async () => { await vi.advanceTimersByTimeAsync(HOUR - 60_000); });
  expect(screen.getByText(/^student-1/).textContent).not.toBe(first);
});

it("still opens the student's own workspace when the token cannot be fetched", async () => {
  fake.offline = true;
  await open();
  expect(screen.getByText("student-1 no-token")).toBeInTheDocument();
});

it("opens as a guest when nobody is signed in", async () => {
  fake.auth.currentUser = null;
  await open();
  expect(screen.getByText("guest no-token")).toBeInTheDocument();
});
