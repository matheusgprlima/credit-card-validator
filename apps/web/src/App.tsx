import { useState } from "react";
import { type InvalidReason, type ValidateCardResponse, validateCard } from "./api";

const invalidReasonMessages: Record<InvalidReason, string> = {
  EMPTY_INPUT: "Enter a card number before validating.",
  INVALID_CHARACTERS: "Only digits, whitespace, and hyphens can be validated.",
  INVALID_LENGTH: "Card numbers must contain between 12 and 19 digits.",
  REJECTED_SEQUENCE: "This number uses a sequence that is not accepted.",
  LUHN_CHECK_FAILED: "This number did not pass the checksum validation."
};

type PreviewCell = { char: string; filled: boolean };

// Visual only: build the grouped card preview from the typed value. This never
// mutates the input and never decides validity — the backend owns that.
// Hidden: a 4x4 grid of bullets (typed) and dim placeholders (missing).
// Revealed: the typed characters (up to 19) grouped in chunks of four.
function buildPreviewGroups(value: string, revealed: boolean): PreviewCell[][] {
  const chars = value.replace(/[\s-]/g, "").slice(0, 19);

  if (revealed && chars.length > 0) {
    const groups: PreviewCell[][] = [];
    for (let index = 0; index < chars.length; index += 4) {
      groups.push(
        Array.from(chars.slice(index, index + 4), (char) => ({ char, filled: true }))
      );
    }
    return groups;
  }

  const typed = Math.min(chars.length, 16);
  return [0, 4, 8, 12].map((start) =>
    [0, 1, 2, 3].map((offset) => {
      const filled = start + offset < typed;
      return { char: filled ? "•" : "·", filled };
    })
  );
}

function EyeIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M1.5 12S5.5 5 12 5s10.5 7 10.5 7-4 7-10.5 7S1.5 12 1.5 12Z" />
      <circle cx="12" cy="12" r="3.2" />
    </svg>
  );
}

function EyeOffIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M9.9 5.2A10.6 10.6 0 0 1 12 5c6.5 0 10.5 7 10.5 7a18 18 0 0 1-3.4 3.9M6.2 6.7A18 18 0 0 0 1.5 12S5.5 19 12 19a10.3 10.3 0 0 0 4.2-.9" />
      <path d="M3 3l18 18" />
    </svg>
  );
}

export function App() {
  const [cardNumber, setCardNumber] = useState("");
  const [revealed, setRevealed] = useState(false);
  const [result, setResult] = useState<ValidateCardResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  async function handleSubmit() {
    setIsLoading(true);
    setError(null);

    try {
      setResult(await validateCard(cardNumber));
    } catch {
      setResult(null);
      setError("Something went wrong while checking the number. Please try again.");
    } finally {
      setIsLoading(false);
    }
  }

  const status = error
    ? "error"
    : result?.valid === true
      ? "valid"
      : result?.valid === false
        ? "invalid"
        : "idle";

  const previewGroups = buildPreviewGroups(cardNumber, revealed);

  return (
    <main className="app-shell">
      <section className="panel" aria-labelledby="page-title">
        <header className="panel-head">
          <p className="eyebrow">Secure Check</p>
          <h1 id="page-title">Credit Card Validator</h1>
        </header>

        <div className={`card-visual card-visual--${status}`}>
          <div className="card-top" aria-hidden="true">
            <span className="card-brand">Card Validator</span>
            <span className="card-tag">Test Mode</span>
          </div>
          <div className="card-chip" aria-hidden="true" />
          <div className="card-number-row">
            <div className="card-number" aria-hidden="true">
              {previewGroups.map((group, groupIndex) => (
                <span className="card-number__group" key={groupIndex}>
                  {group.map((cell, cellIndex) => (
                    <span
                      key={cellIndex}
                      className={
                        cell.filled ? "card-dot card-dot--filled" : "card-dot card-dot--empty"
                      }
                    >
                      {cell.char}
                    </span>
                  ))}
                </span>
              ))}
            </div>
            <button
              type="button"
              className="card-eye"
              aria-label={revealed ? "Hide card number" : "Show card number"}
              aria-pressed={revealed}
              onClick={() => setRevealed((value) => !value)}
            >
              {revealed ? <EyeOffIcon /> : <EyeIcon />}
            </button>
          </div>
          <div className="card-bottom" aria-hidden="true">
            <span className="card-label">Secure Check</span>
            <span className="card-valid">VALID THRU&nbsp;&nbsp;••/••</span>
          </div>
        </div>

        <form
          className="form"
          onSubmit={(event) => {
            event.preventDefault();
            void handleSubmit();
          }}
        >
          <label htmlFor="card-number">Card number</label>
          <input
            id="card-number"
            type="text"
            inputMode="numeric"
            autoComplete="off"
            value={cardNumber}
            onChange={(event) => {
              setCardNumber(event.target.value);
              setResult(null);
              setError(null);
            }}
            placeholder="4111 1111 1111 1111"
          />
          <button type="submit" disabled={cardNumber.length === 0 || isLoading}>
            {isLoading ? "Checking…" : "Validate"}
          </button>

          <div className="result" aria-live="polite">
            {result?.valid === true ? (
              <p className="result-msg result-msg--valid">
                This card number passes validation.
              </p>
            ) : null}

            {result?.valid === false ? (
              <p className="result-msg result-msg--invalid">
                {invalidReasonMessages[result.reason]}
              </p>
            ) : null}

            {error ? <p className="result-msg result-msg--error">{error}</p> : null}
          </div>
        </form>
      </section>
    </main>
  );
}
