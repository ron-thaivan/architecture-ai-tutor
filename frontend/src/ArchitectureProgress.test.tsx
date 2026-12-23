// @vitest-environment jsdom
import { beforeEach, expect, it, vi } from "vitest";
import { fireEvent, render, screen, cleanup } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import ArchitectureProgress from "./ArchitectureProgress";
import { readSelectedTextbookId, getTextbookTree } from "./learningTextbooks";
vi.mock("./context/AuthContext", () => ({ useAuth: () => ({ user: null }) }));
beforeEach(() => { cleanup(); localStorage.clear(); });

it("defaults old FOCS selection to architecture without exposing its outline", () => {
  localStorage.setItem("ai_tutor_selected_textbook_id", "focs");
  expect(readSelectedTextbookId()).toBe("architecture");
  expect(getTextbookTree("architecture")).toEqual({});
});

it("opens an architecture reference and persists only self-marked architecture progress", () => {
  localStorage.setItem("legacy-progress", "keep");
  const preview = vi.fn();
  const view = render(<ArchitectureProgress variant="embed" onOutlineSectionPreview={preview} />, { wrapper: MemoryRouter });
  fireEvent.click(screen.getByRole("button", { name: "Lighting strategies" }));
  expect(preview).toHaveBeenCalledWith(expect.objectContaining({ sectionHint: "lighting" }));
  fireEvent.click(screen.getByRole("checkbox", { name: "Reviewed Lighting strategies" }));
  expect(screen.getByText("1 / 7 reviewed")).toBeTruthy();
  view.unmount();
  render(<ArchitectureProgress variant="page" />, { wrapper: MemoryRouter });
  expect((screen.getByRole("checkbox", { name: "Reviewed Lighting strategies" }) as HTMLInputElement).checked).toBe(true);
  expect(screen.getByRole("heading", { level: 1, name: "Architecture topics" })).toBeTruthy();
  expect(localStorage.getItem("legacy-progress")).toBe("keep");
});
