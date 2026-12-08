import { describe, expect, it } from "vitest";
import { readExactContentCount } from "./admin-content";

describe("readExactContentCount", () => {
  it("preserves exact zero counts", () => {
    expect(readExactContentCount("Pending submissions", 0, null)).toBe(0);
  });

  it("rejects a missing exact count instead of displaying a false zero", () => {
    expect(() => readExactContentCount("Pending submissions", null, null))
      .toThrow("Pending submissions: the database did not return an exact count.");
  });

  it("surfaces database errors", () => {
    expect(() => readExactContentCount("Pending submissions", null, { message: "permission denied" }))
      .toThrow("Pending submissions: permission denied");
  });
});
