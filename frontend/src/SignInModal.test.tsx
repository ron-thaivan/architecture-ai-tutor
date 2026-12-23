// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { LocaleProvider } from "./i18n/LocaleContext";
import SignInModal from "./SignInModal";

const auth = vi.hoisted(() => ({
  showSignIn: true, setShowSignIn: vi.fn(),
  loginWithProvider: vi.fn(async () => {}), loginWithEmail: vi.fn(async () => {}),
}));
vi.mock("./context/AuthContext", () => ({ useAuth: () => auth }));

const failure = (code: string) => Object.assign(new Error(`Firebase: Error (${code}).`), { code });

beforeEach(() => {
  vi.clearAllMocks();
  render(<LocaleProvider><SignInModal /></LocaleProvider>);
});
afterEach(cleanup);

it("describes this product, not a maths course", () => {
  expect(screen.getByRole("dialog", { name: "Welcome" })).toBeInTheDocument();
  expect(screen.getByText("Your architecture studio companion")).toBeInTheDocument();
  expect(screen.queryByText(/math/i)).not.toBeInTheDocument();
});

it("labels the email form and helps password managers fill it", () => {
  fireEvent.click(screen.getByRole("button", { name: "Continue with email" }));
  expect(screen.getByLabelText("Email address")).toHaveAttribute("autocomplete", "email");
  expect(screen.getByLabelText("Password")).toHaveAttribute("autocomplete", "current-password");
  fireEvent.click(screen.getByRole("button", { name: "Don't have an account? Create one" }));
  expect(screen.getByLabelText("Password")).toHaveAttribute("autocomplete", "new-password");
});

it.each([
  ["auth/wrong-password", "Invalid email or password"],
  ["auth/invalid-credential", "Invalid email or password"],
  ["auth/too-many-requests", "Too many tries. Wait a few minutes, then try again."],
  ["auth/network-request-failed", "No connection. Check your internet, then try again."],
  ["auth/api-key-not-valid.-please-pass-a-valid-api-key.", "Sign-in is not available on this site right now. You can keep working without an account."],
  ["auth/internal-error", "Sign-in did not work. Please try again."],
])("explains %s without technical wording", async (code, message) => {
  auth.loginWithEmail.mockRejectedValueOnce(failure(code));
  fireEvent.click(screen.getByRole("button", { name: "Continue with email" }));
  fireEvent.change(screen.getByLabelText("Email address"), { target: { value: "ana@example.edu" } });
  fireEvent.change(screen.getByLabelText("Password"), { target: { value: "long enough" } });
  fireEvent.click(screen.getByRole("button", { name: "Sign in" }));
  expect(await screen.findByRole("alert")).toHaveTextContent(message);
  expect(screen.getByRole("alert")).not.toHaveTextContent(/firebase|auth\//i);
});

it("explains a blocked Google window", async () => {
  auth.loginWithProvider.mockRejectedValueOnce(failure("auth/popup-blocked"));
  fireEvent.click(screen.getByRole("button", { name: "Continue with Google" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("Your browser blocked the sign-in window.");
});

it("closes from the button and from the keyboard", async () => {
  fireEvent.click(screen.getByRole("button", { name: "Close" }));
  fireEvent(screen.getByRole("dialog"), new Event("cancel"));
  await waitFor(() => expect(auth.setShowSignIn).toHaveBeenCalledTimes(2));
  expect(auth.setShowSignIn).toHaveBeenLastCalledWith(false);
});
