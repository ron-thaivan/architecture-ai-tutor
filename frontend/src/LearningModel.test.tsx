// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { CurriculumProvider } from "./context/CurriculumContext";
import { SessionBridgeProvider, useSessionBridge } from "./context/SessionBridge";
import { LocaleProvider } from "./i18n/LocaleContext";
import LearningModel from "./LearningModel";

const auth = vi.hoisted(() => ({ user: { uid: "ana" } as object | null, token: "ana-token" as string | null, loading: false }));
vi.mock("./context/AuthContext", () => ({ useAuth: () => auth }));
vi.mock("./ProgressiveReply", () => ({ default: ({ children }: { children: string }) => <p>{children}</p> }));
vi.mock("./utils/chatImage", async original => ({
  ...await original<typeof import("./utils/chatImage")>(),
  chatImageFromFile: async (file: File) => {
    if (file.name.endsWith(".heic")) throw new Error("unreadable");
    return `data:image/jpeg;base64,${btoa(file.name)}`;
  },
}));

type Sent = { url: string; body: Record<string, unknown> };
let sent: Sent[];
let answer: (url: string, body: Record<string, unknown>) => Response | Promise<Response>;
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

beforeEach(() => {
  sent = [];
  answer = () => json({ reply: "Think about arrival first." });
  Element.prototype.scrollTo = () => {};
  vi.stubGlobal("fetch", vi.fn(async (url: string, init?: RequestInit) => {
    const body = init?.body ? JSON.parse(String(init.body)) : {};
    if (init?.method === "POST") sent.push({ url, body });
    return answer(url, body);
  }));
});
afterEach(() => { cleanup(); localStorage.clear(); vi.unstubAllGlobals(); });

function SidebarStandIn() {
  const bridge = useSessionBridge();
  return <>
    <button onClick={() => bridge.newChat()}>sidebar new chat</button>
    <button onClick={() => bridge.select("chat-9")}>sidebar open chat</button>
    <output aria-label="open chat">{bridge.activeSessionId ?? "none"}</output>
  </>;
}
function open() {
  return render(<MemoryRouter initialEntries={["/learning"]}><LocaleProvider><CurriculumProvider><SessionBridgeProvider>
    <SidebarStandIn /><LearningModel />
  </SessionBridgeProvider></CurriculumProvider></LocaleProvider></MemoryRouter>);
}
async function ask(text: string) {
  fireEvent.change(screen.getByRole("textbox"), { target: { value: text } });
  fireEvent.click(screen.getByRole("button", { name: "Send" }));
  await waitFor(() => expect(screen.getByRole("textbox")).toBeEnabled());
}
function attach(view: ReturnType<typeof open>, ...names: string[]) {
  const files = names.map(name => new File(["x"], name, { type: name.endsWith(".pdf") ? "application/pdf" : "image/png" }));
  fireEvent.change(view.container.querySelector("input[type=file]")!, { target: { files } });
  return files;
}

it("keeps adding to the saved chat the backend started", async () => {
  answer = () => json({ reply: "Think about arrival first.", session_id: "chat-1" });
  open();
  await ask("How do I plan circulation?");
  await waitFor(() => expect(screen.getByLabelText("open chat")).toHaveTextContent("chat-1"));
  await ask("And for wheelchairs?");
  expect(sent.map(s => [s.url, s.body.session_id, s.body.student_text])).toEqual([
    ["/api/studio/learning-chat", null, "How do I plan circulation?"],
    ["/api/studio/learning-chat", "chat-1", "And for wheelchairs?"],
  ]);
});

it("opens a saved architecture chat and continues it", async () => {
  answer = url => url.endsWith("/api/sessions/chat-9")
    ? json({ id: "chat-9", textbook_id: "architecture", messages: [{ sender: "user", text: "What is a parti?" }, { sender: "ai", text: "An organizing idea." }] })
    : json({ reply: "Yes.", session_id: "chat-9" });
  open();
  fireEvent.click(screen.getByText("sidebar open chat"));
  expect(await screen.findByText("An organizing idea.")).toBeInTheDocument();
  await ask("Can it change?");
  expect(sent[0].body).toMatchObject({ session_id: "chat-9", history: [{ sender: "user", text: "What is a parti?" }, { sender: "ai", text: "An organizing idea." }] });
});

it("says so when a saved chat cannot be opened", async () => {
  answer = () => json({ detail: "Session not found" }, 404);
  open();
  fireEvent.click(screen.getByText("sidebar open chat"));
  expect(await screen.findByText("This chat could not be opened. Please try again.")).toBeInTheDocument();
});

it("drops an answer that arrives after the student started a new chat", async () => {
  let finish: (response: Response) => void = () => {};
  answer = () => new Promise<Response>(resolve => { finish = resolve; });
  open();
  fireEvent.change(screen.getByRole("textbox"), { target: { value: "Old question" } });
  fireEvent.click(screen.getByRole("button", { name: "Send" }));
  await waitFor(() => expect(sent).toHaveLength(1));
  fireEvent.click(screen.getByText("sidebar new chat"));
  await act(async () => { finish(json({ reply: "Late answer", session_id: "chat-1" })); });
  expect(screen.queryByText("Late answer")).not.toBeInTheDocument();
  expect(screen.getByLabelText("open chat")).toHaveTextContent("none");
  expect(screen.getByRole("textbox")).toBeEnabled();
});

it("never tells the tutor that it said an error message", async () => {
  answer = () => json({ detail: "The tutor is busy." }, 503);
  open();
  await ask("First question");
  expect(screen.getByText("The tutor is busy.")).toBeInTheDocument();
  answer = () => json({ reply: "Hello." });
  await ask("Second question");
  expect(sent[1].body.history).toEqual([{ sender: "user", text: "First question" }]);
});

it("remembers earlier answers about air intakes, and shortens very long ones", async () => {
  const long = "Place the air intake away from the loading bay. " + "x".repeat(20000);
  answer = () => json({ reply: long });
  open();
  await ask("Where does the intake go?");
  await ask("Why?");
  const history = sent[1].body.history as { sender: string; text: string }[];
  expect(history.map(turn => turn.sender)).toEqual(["user", "ai"]);
  expect(history[1].text).toMatch(/^Place the air intake/);
  expect(history[1].text.length).toBeLessThanOrEqual(16000);
});

it("sends a picture on its own with a question that is not about maths", async () => {
  const view = open();
  attach(view, "plan.png");
  await screen.findByRole("button", { name: "Remove image" });
  await ask("");
  expect(sent[0].body.message).toBe("Please look at the attached image(s) and help me with what they show.");
  expect(sent[0].body.images_b64).toEqual([btoa("plan.png")]);
});

it("explains attachment limits before anything is uploaded", async () => {
  const view = open();
  attach(view, "1.png", "2.png", "3.png", "4.png", "5.png");
  expect(await screen.findByRole("alert")).toHaveTextContent("You can attach up to 4 images.");
  expect(screen.getAllByRole("button", { name: "Remove image" })).toHaveLength(4);

  const pdf = new File(["x"], "brief.pdf", { type: "application/pdf" });
  Object.defineProperty(pdf, "size", { value: 11 * 1024 * 1024 });
  fireEvent.change(view.container.querySelector("input[type=file]")!, { target: { files: [pdf] } });
  await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("PDF too large (max 10 MB)."));
  expect(screen.queryByText("brief.pdf")).not.toBeInTheDocument();
});

it("explains a picture the browser cannot open, and starts a new chat without old attachments", async () => {
  const view = open();
  attach(view, "phone.heic", "plan.png");
  expect(await screen.findByRole("alert")).toHaveTextContent("This image could not be opened.");
  await screen.findByRole("button", { name: "Remove image" });
  fireEvent.click(screen.getByRole("button", { name: "Start a new session" }));
  expect(screen.queryByRole("button", { name: "Remove image" })).not.toBeInTheDocument();
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
});
