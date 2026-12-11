// @vitest-environment jsdom
import { act, cleanup, render } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import ProgressiveReply from "./ProgressiveReply";

const reply = "Place the reading room beside the courtyard. Frame the view with a deep window seat.";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it("reveals a new reply in pieces and finishes with its full text", () => {
  vi.useFakeTimers();
  const { container } = render(<ProgressiveReply onReveal={() => {}}>{reply}</ProgressiveReply>);
  act(() => vi.advanceTimersByTime(135));
  const partial = container.textContent || "";
  expect(partial.length).toBeGreaterThan(0);
  expect(partial.length).toBeLessThan(reply.length);
  expect(reply.startsWith(partial)).toBe(true);
  act(() => vi.advanceTimersByTime(1000));
  expect(container.textContent).toBe(reply);
});

it("shows the full reply immediately for reduced motion", () => {
  vi.stubGlobal("matchMedia", () => ({ matches: true }));
  const { container } = render(<ProgressiveReply onReveal={() => {}}>{reply}</ProgressiveReply>);
  expect(container.textContent).toBe(reply);
});
