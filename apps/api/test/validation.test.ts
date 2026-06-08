import { describe, expect, it } from "vitest";
import { isValidLuhn, normalizeCardNumber, validateCardNumber } from "../src/validation.js";

describe("normalizeCardNumber", () => {
  it("trims and removes formatting whitespace and hyphens", () => {
    expect(normalizeCardNumber("  4111 1111 1111 1111  ")).toBe("4111111111111111");
    expect(normalizeCardNumber("4111\t1111\n1111 1111")).toBe("4111111111111111");
    expect(normalizeCardNumber("4111-1111-1111-1111")).toBe("4111111111111111");
  });

  it("leaves letters and unsupported symbols for validation", () => {
    expect(normalizeCardNumber("4111x1111")).toBe("4111x1111");
    expect(normalizeCardNumber("4111_1111")).toBe("4111_1111");
  });
});

describe("isValidLuhn", () => {
  it("accepts valid checksum examples", () => {
    expect(isValidLuhn("4111111111111111")).toBe(true);
    expect(isValidLuhn("5555555555554444")).toBe(true);
    expect(isValidLuhn("378282246310005")).toBe(true);
  });

  it("rejects invalid checksum and non-digit input", () => {
    expect(isValidLuhn("4111111111111112")).toBe(false);
    expect(isValidLuhn("abc")).toBe(false);
    expect(isValidLuhn("4111x11111111111")).toBe(false);
  });

  it("keeps all-zero behavior at the checksum layer", () => {
    // Luhn is a checksum, not a real-card validity oracle.
    expect(isValidLuhn("0000000000000000")).toBe(true);
  });
});

describe("validateCardNumber", () => {
  it.each([
    ["", { valid: false, reason: "EMPTY_INPUT" }],
    ["   ", { valid: false, reason: "EMPTY_INPUT" }],
    ["\t\n ", { valid: false, reason: "EMPTY_INPUT" }],
    ["4111 1111 1111 1111", { valid: true }],
    ["4111-1111-1111-1111", { valid: true }],
    ["4111\t1111\n1111 1111", { valid: true }],
    ["4111-1111-1111-111a", { valid: false, reason: "INVALID_CHARACTERS" }],
    ["4111_1111_1111_1111", { valid: false, reason: "INVALID_CHARACTERS" }],
    ["abc", { valid: false, reason: "INVALID_CHARACTERS" }],
    ["4111", { valid: false, reason: "INVALID_LENGTH" }],
    ["41111111111111111111", { valid: false, reason: "INVALID_LENGTH" }],
    ["0000000000000000", { valid: false, reason: "REJECTED_SEQUENCE" }],
    ["4111111111111112", { valid: false, reason: "LUHN_CHECK_FAILED" }],
    ["123456789015", { valid: true }],
    ["4111111111111111", { valid: true }],
    ["1234567890123456785", { valid: true }],
    ["5555555555554444", { valid: true }],
    ["378282246310005", { valid: true }]
  ] as const)("returns the expected result for %j", (input, expected) => {
    expect(validateCardNumber(input)).toEqual(expected);
  });

  it("preserves validation precedence", () => {
    expect(validateCardNumber("abc")).toEqual({ valid: false, reason: "INVALID_CHARACTERS" });
    expect(validateCardNumber("123")).toEqual({ valid: false, reason: "INVALID_LENGTH" });
    expect(validateCardNumber("0000000000000000")).toEqual({
      valid: false,
      reason: "REJECTED_SEQUENCE"
    });
  });
});
