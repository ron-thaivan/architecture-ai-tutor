// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import LearningMode from "./LearningMode";

vi.mock("./LearningModel", () => ({ default: () => <p>Existing textbook learning</p> }));
vi.mock("./context/AuthContext", () => ({ useAuth: () => ({ user: { uid: "student-a" }, loading: false }) }));
afterEach(() => { cleanup(); localStorage.clear(); });

it("opens the default chat and keeps sketchbook reflections separate from project notes", () => {
  const draft = JSON.stringify({ lessonNotes: { site: { reflection: "Project observations" } } });
  localStorage.setItem("studio-brainstorm:v1:student-a", draft);
  localStorage.setItem("architecture-learning:v1:student-a", JSON.stringify({ site: { reflection: "My site notes" } }));
  render(<MemoryRouter initialEntries={["/learning"]}><LearningMode /></MemoryRouter>);
  expect(screen.getByText("Existing textbook learning")).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText("Chat with a Tutor"), { target: { value: "architecture" } });
  expect(screen.getByLabelText(/^Your reflection:/)).toHaveValue("My site notes");
  fireEvent.change(screen.getByLabelText(/^Your reflection:/), { target: { value: "A new observation" } });
  expect(screen.queryByText("Existing textbook learning")).not.toBeInTheDocument();
  fireEvent.change(screen.getByLabelText("Chat with a Tutor"), { target: { value: "textbook" } });
  expect(screen.getByText("Existing textbook learning")).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText("Chat with a Tutor"), { target: { value: "architecture" } });
  expect(screen.getByLabelText(/^Your reflection:/)).toHaveValue("A new observation");
  expect(localStorage.getItem("studio-brainstorm:v1:student-a")).toBe(draft);
});

it("opens architecture lessons directly from the course URL", () => {
  render(<MemoryRouter initialEntries={["/learning?course=architecture"]}><LearningMode /></MemoryRouter>);
  expect(screen.getByRole("heading", { name: "Learn architecture" })).toBeInTheDocument();
  expect(screen.getByLabelText("Chat with a Tutor")).toHaveValue("architecture");
});
