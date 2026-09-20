import { describe, expect, it } from "vitest";
import {
  getRequestStatusLabel,
  isRequestStatus,
  normalizeRequestStatus,
} from "../src/lib/request-status";

describe("request status lifecycle", () => {
  it("accepts the supported lifecycle states", () => {
    expect(isRequestStatus("NEW")).toBe(true);
    expect(isRequestStatus("IN_PROGRESS")).toBe(true);
    expect(isRequestStatus("WAITING")).toBe(true);
    expect(isRequestStatus("COMPLETED")).toBe(true);
    expect(isRequestStatus("ARCHIVED")).toBe(false);
  });

  it("normalizes case and whitespace before returning a valid status", () => {
    expect(normalizeRequestStatus(" in_progress ")).toBe("IN_PROGRESS");
    expect(normalizeRequestStatus("completed")).toBe("COMPLETED");
    expect(normalizeRequestStatus("unknown")).toBe("NEW");
  });

  it("formats a readable label for display", () => {
    expect(getRequestStatusLabel("WAITING")).toBe("WAITING");
    expect(getRequestStatusLabel("in_progress")).toBe("IN PROGRESS");
  });
});
