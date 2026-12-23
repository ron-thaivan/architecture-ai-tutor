// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import App from "./App";
import { LocaleProvider } from "./i18n/LocaleContext";
import { SessionBridgeProvider } from "./context/SessionBridge";

const auth = vi.hoisted(() => ({ user: null, token: null, loading: false, showSignIn: false, setShowSignIn: () => {}, logout: () => {} }));
const page = vi.hoisted(() => ({ broken: false }));
vi.mock("./context/AuthContext", () => ({ useAuth: () => auth }));
vi.mock("./components/WorkspaceAtmosphere", () => ({ default: () => null }));
vi.mock("./StudioBrainstorm", () => ({ default: () => { if (page.broken) throw new Error("broken page"); return <h1>Your project board</h1>; } }));
vi.mock("./LearningMode", () => ({ default: () => <h1>Chat page</h1> }));
vi.mock("./MyLearningBar", () => ({ default: () => <h1>Topics page</h1> }));
vi.mock("./UserProfile", () => ({ default: () => <h1>Profile page</h1> }));

beforeEach(() => { page.broken = false; });
afterEach(() => { cleanup(); localStorage.clear(); vi.restoreAllMocks(); });

function open(address: string) {
  window.history.pushState({}, "", address);
  render(<LocaleProvider><SessionBridgeProvider><App /></SessionBridgeProvider></LocaleProvider>);
}

it.each([
  ["/", "AI Tutor · Architecture studio companion"],
  ["/studio", "Studio Brainstorm · AI Tutor"],
  ["/learning", "Chat with a Tutor · AI Tutor"],
  ["/learning?course=architecture", "Architecture exercises · AI Tutor"],
  ["/learning-bar", "Learning Progress · AI Tutor"],
  ["/profile", "My profile · AI Tutor"],
  ["/no-such-page", "Page not found · AI Tutor"],
])("names %s in the browser tab", async (address, title) => {
  open(address);
  await waitFor(() => expect(document.title).toBe(title));
});

it("explains an unknown address and offers a way back", async () => {
  open("/no-such-page");
  expect(await screen.findByRole("heading", { level: 1, name: "This page does not exist" })).toBeInTheDocument();
  fireEvent.click(screen.getByRole("link", { name: "Open Studio Brainstorm" }));
  expect(await screen.findByRole("heading", { name: "Your project board" })).toBeInTheDocument();
});

it("shows a way to recover when a page fails, and keeps the sidebar working", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  page.broken = true;
  open("/studio");
  expect(await screen.findByRole("alert")).toHaveTextContent("This page could not be shown");
  expect(screen.getByRole("button", { name: "Reload the page" })).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Chat with a Tutor" }));
  expect(await screen.findByRole("heading", { name: "Chat page" })).toBeInTheDocument();
});

it("puts every page inside one main landmark", async () => {
  for (const address of ["/", "/studio", "/learning", "/profile", "/no-such-page"]) {
    open(address);
    await screen.findByRole("heading", { level: 1 });
    expect(screen.getAllByRole("main")).toHaveLength(1);
    cleanup();
  }
});
