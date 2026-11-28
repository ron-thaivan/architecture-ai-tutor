// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import StudioBrainstorm from "../StudioBrainstorm";
import * as images from "./promptImages";
import { normalizeDraft } from "./model";
import { buildProjectNotes } from "./exportNotes";

const sketch = { id: "sketch-1", name: "arrival.png", data: "data:image/jpeg;base64,/9j/" };
const upload = () => fireEvent.change(screen.getByLabelText("Image for Work with an edge"), { target: { files: [new File(["image"], "arrival.png", { type: "image/png" })] } });
function openEdgeExercise() {
  fireEvent.click(screen.getByRole("button", { name: "Explore" }));
  fireEvent.click(screen.getByText("Work with an edge"));
}
beforeEach(() => localStorage.clear());
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

it("attaches, restores, exports a reference, and removes a sketch without losing notes", async () => {
  vi.spyOn(images, "readSketch").mockResolvedValue(sketch);
  const view = render(<StudioBrainstorm ownerId="guest" />);
  openEdgeExercise();
  fireEvent.change(screen.getByLabelText("Your response to “Work with an edge”"), { target: { value: "Keep the welcoming entrance." } });
  upload();
  expect(await screen.findByAltText(/Sketch for Work with an edge/)).toBeInTheDocument();
  const saved = normalizeDraft(JSON.parse(localStorage.getItem("studio-brainstorm:v1:guest")!));
  expect(buildProjectNotes(saved)).toContain("Work with an edge: arrival.png");
  view.unmount();
  render(<StudioBrainstorm ownerId="guest" />);
  openEdgeExercise();
  expect(screen.getByAltText(/Sketch for Work with an edge/)).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Remove arrival.png" }));
  expect(screen.queryByAltText(/Sketch for Work with an edge/)).not.toBeInTheDocument();
  expect(screen.getByLabelText("Your response to “Work with an edge”")).toHaveValue("Keep the welcoming entrance.");
});

it("does not attach a late image to a different project", async () => {
  let resolve!: (value: images.PromptImage) => void;
  vi.spyOn(images, "readSketch").mockImplementation(() => new Promise(done => { resolve = done; }));
  render(<StudioBrainstorm ownerId="guest" />);
  openEdgeExercise();
  upload();
  fireEvent.click(screen.getByText("Projects")); fireEvent.click(screen.getByRole("button", { name: "New project" }));
  await act(async () => resolve(sketch));
  openEdgeExercise();
  expect(screen.queryByAltText(/Sketch for Work with an edge/)).not.toBeInTheDocument();
});

it("rejects unsupported files and unsafe saved image URLs, and caps attachment count", async () => {
  await expect(images.readSketch(new File(["svg"], "image.svg", { type: "image/svg+xml" }))).rejects.toThrow("JPG");
  const draft = normalizeDraft({ promptImages: { "people-arrival": [
    { ...sketch, id: "bad", data: "https://example.com/image.jpg" },
    ...Array.from({ length: 8 }, (_, i) => ({ ...sketch, id: String(i) })),
  ] } });
  expect(draft.promptImages["people-arrival"].length).toBeLessThanOrEqual(6);
  expect(draft.promptImages["people-arrival"].some(image => image.id === "bad")).toBe(false);
});
