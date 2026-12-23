import { describe, expect, it } from "vitest";
import { apiErrorMessage } from "./apiBase";

describe("apiErrorMessage", () => {
  it("uses the message the backend wrote", () => {
    expect(apiErrorMessage({ detail: "Choose a PDF under 10 MB." })).toBe("Choose a PDF under 10 MB.");
    expect(apiErrorMessage({ error: "OCR failed." })).toBe("OCR failed.");
  });

  it("reads validation errors instead of printing [object Object]", () => {
    const body = { detail: [{ loc: ["body", "pdf_b64"], msg: "String should have at most 14000000 characters" }] };
    expect(apiErrorMessage(body)).toBe("String should have at most 14000000 characters");
  });

  it("falls back when there is nothing readable", () => {
    expect(apiErrorMessage(null)).toBe("Something went wrong. Please try again.");
    expect(apiErrorMessage({ detail: [{}] }, "Try again.")).toBe("Try again.");
  });
});
