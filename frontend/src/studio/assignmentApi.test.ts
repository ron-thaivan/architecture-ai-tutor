import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { request } from "./assignmentApi";

const firebase = vi.hoisted(() => ({ auth: null as null | { currentUser: null | { getIdToken: () => Promise<string> } } }));
vi.mock("../firebase", () => firebase);

const fetchMock = vi.fn();
const sentHeaders = () => fetchMock.mock.calls[0][1].headers as Record<string, string>;

beforeEach(() => {
  fetchMock.mockReset().mockResolvedValue(new Response("{}", { status: 200 }));
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => { firebase.auth = null; vi.unstubAllGlobals(); });

describe("Studio requests", () => {
  it("tells the backend who is signed in, so students have their own AI allowance", async () => {
    firebase.auth = { currentUser: { getIdToken: async () => "token-1" } };
    await request("analyze", {}, new AbortController().signal);
    expect(sentHeaders().Authorization).toBe("Bearer token-1");
  });

  it("works signed out, without Firebase, and when the token cannot be renewed", async () => {
    for (const auth of [null, { currentUser: null }, { currentUser: { getIdToken: () => Promise.reject(new Error("offline")) } }]) {
      fetchMock.mockReset().mockResolvedValue(new Response("{}", { status: 200 }));
      firebase.auth = auth;
      await request("analyze", {}, new AbortController().signal);
      expect(sentHeaders()).not.toHaveProperty("Authorization");
    }
  });

  it("shows the backend's explanation when a limit is reached", async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ detail: "You have reached the AI limit for this hour." }), { status: 429 }));
    await expect(request("analyze", {}, new AbortController().signal)).rejects.toThrow("You have reached the AI limit for this hour.");
  });
});
