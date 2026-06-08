export type InvalidReason =
  | "EMPTY_INPUT"
  | "INVALID_CHARACTERS"
  | "INVALID_LENGTH"
  | "REJECTED_SEQUENCE"
  | "LUHN_CHECK_FAILED";

export type ValidateCardResponse =
  | { valid: true }
  | { valid: false; reason: InvalidReason };

export async function validateCard(cardNumber: string): Promise<ValidateCardResponse> {
  const response = await fetch("/api/validate-card", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ cardNumber })
  });

  if (!response.ok) {
    throw new Error("Validation request failed");
  }

  return (await response.json()) as ValidateCardResponse;
}
