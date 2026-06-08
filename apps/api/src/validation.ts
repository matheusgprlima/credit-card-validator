export type InvalidReason =
  | "EMPTY_INPUT"
  | "INVALID_CHARACTERS"
  | "INVALID_LENGTH"
  | "REJECTED_SEQUENCE"
  | "LUHN_CHECK_FAILED";

export type CardValidationResult =
  | { valid: true }
  | { valid: false; reason: InvalidReason };

/** Trims surrounding whitespace and removes whitespace and hyphens. Letters and
 * other characters pass through and are rejected later by validateCardNumber. */
export function normalizeCardNumber(input: string): string {
  return input.trim().replace(/[\s-]/g, "");
}

/** Pure Luhn checksum over a digit string. This is a checksum, not a real-card
 * oracle, so "0000000000000000" passes here and is rejected one layer up. */
export function isValidLuhn(value: string): boolean {
  if (!/^\d+$/.test(value)) {
    return false;
  }

  let sum = 0;
  let shouldDouble = false;

  for (let index = value.length - 1; index >= 0; index -= 1) {
    let addend = value.charCodeAt(index) - 48;

    if (shouldDouble) {
      addend *= 2;
      if (addend > 9) {
        addend -= 9;
      }
    }

    sum += addend;
    shouldDouble = !shouldDouble;
  }

  return sum % 10 === 0;
}

export function validateCardNumber(input: string): CardValidationResult {
  const normalized = normalizeCardNumber(input);

  if (normalized.length === 0) {
    return { valid: false, reason: "EMPTY_INPUT" };
  }

  if (!/^\d+$/.test(normalized)) {
    return { valid: false, reason: "INVALID_CHARACTERS" };
  }

  if (normalized.length < 12 || normalized.length > 19) {
    return { valid: false, reason: "INVALID_LENGTH" };
  }

  if (/^0+$/.test(normalized)) {
    return { valid: false, reason: "REJECTED_SEQUENCE" };
  }

  if (!isValidLuhn(normalized)) {
    return { valid: false, reason: "LUHN_CHECK_FAILED" };
  }

  return { valid: true };
}
