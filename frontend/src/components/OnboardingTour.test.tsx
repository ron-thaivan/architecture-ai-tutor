// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { OnboardingProvider } from "../context/OnboardingContext";
import { LocaleProvider } from "../i18n/LocaleContext";
import { ONBOARDING_STEPS } from "../onboarding/onboardingSteps";
import OnboardingTour from "./OnboardingTour";

vi.mock("../context/AuthContext", () => ({ useAuth: () => ({ user: null, loading: false }) }));

const visit = () => render(<MemoryRouter initialEntries={["/learning"]}><LocaleProvider><OnboardingProvider>
  <OnboardingTour />
</OnboardingProvider></LocaleProvider></MemoryRouter>);
const wait = () => act(async () => { await vi.advanceTimersByTimeAsync(1000); });

beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { cleanup(); localStorage.clear(); vi.useRealTimers(); });

it("walks a new student through the architecture chat, once", async () => {
  visit();
  await wait();
  const titles: string[] = [];
  for (let i = 0; i < ONBOARDING_STEPS.length; i++) {
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    titles.push(screen.getByRole("heading").textContent!);
    expect(screen.getByRole("dialog")).not.toHaveTextContent(/math|induction|mersenne|chapter/i);
    fireEvent.click(screen.getByRole("button", { name: i < ONBOARDING_STEPS.length - 1 ? "Next" : "Done" }));
  }
  expect(titles).toEqual(["Learning Progress", "Recent Chats", "Start a new session", "Let's start — ask a question"]);
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

  cleanup();
  visit();
  await wait();
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
});

it("can be left from the keyboard", async () => {
  visit();
  await wait();
  fireEvent(screen.getByRole("dialog"), new Event("cancel"));
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
});
