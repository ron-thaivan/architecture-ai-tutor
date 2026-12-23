// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { SessionBridgeProvider, useSessionBridge } from "../context/SessionBridge";
import { LocaleProvider } from "../i18n/LocaleContext";
import SidebarHistory from "./SidebarHistory";

vi.mock("../context/AuthContext", () => ({ useAuth: () => ({ token: "ana-token" }) }));

const now = new Date().toISOString();
const chats = [{ id: "1", title: "Circulation", created_at: now, updated_at: now }, { id: "2", title: "Daylight", created_at: now, updated_at: now }];
let deleteStatus: number;
const opened = vi.fn();

function ChatPageStandIn() {
  const bridge = useSessionBridge();
  bridge.attach({ select: opened, newChat: () => {}, previewSection: () => {} });
  return null;
}
beforeEach(() => {
  vi.spyOn(window, "confirm").mockReturnValue(true);
  deleteStatus = 200; opened.mockClear();
  vi.stubGlobal("fetch", vi.fn(async (_url: string, init?: RequestInit) => init?.method === "DELETE"
    ? new Response("{}", { status: deleteStatus })
    : new Response(JSON.stringify(chats), { status: 200 })));
  render(<MemoryRouter initialEntries={["/learning"]}><LocaleProvider><SessionBridgeProvider><ChatPageStandIn /><SidebarHistory /></SessionBridgeProvider></LocaleProvider></MemoryRouter>);
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

it("opens a chat, and names which chat each delete button removes", async () => {
  fireEvent.click(await screen.findByRole("button", { name: /^Circulation/ }));
  expect(opened).toHaveBeenCalledWith("1");
  fireEvent.click(screen.getByRole("button", { name: "Delete conversation: Daylight" }));
  await waitFor(() => expect(screen.queryByText("Daylight")).not.toBeInTheDocument());
  expect(screen.getByText("Circulation")).toBeInTheDocument();
});

it("does not open a chat when the delete button is used from the keyboard", async () => {
  fireEvent.keyDown(await screen.findByRole("button", { name: "Delete conversation: Daylight" }), { key: "Enter" });
  expect(opened).not.toHaveBeenCalled();
});

it("keeps a chat in the list when the server could not delete it", async () => {
  deleteStatus = 503;
  fireEvent.click(await screen.findByRole("button", { name: "Delete conversation: Daylight" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("This chat could not be deleted. Please try again.");
  expect(screen.getByText("Daylight")).toBeInTheDocument();
});

it("asks before deleting, because a deleted chat cannot be recovered", async () => {
  vi.mocked(window.confirm).mockReturnValue(false);
  fireEvent.click(await screen.findByRole("button", { name: "Delete conversation: Daylight" }));
  expect(window.confirm).toHaveBeenCalledWith("Delete “Daylight”? This cannot be undone.");
  expect(fetch).toHaveBeenCalledTimes(1);
  expect(screen.getByText("Daylight")).toBeInTheDocument();
});
