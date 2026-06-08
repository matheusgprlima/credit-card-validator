import "@testing-library/jest-dom/vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../src/App";
import { validateCard } from "../src/api";

vi.mock("../src/api", () => ({ validateCard: vi.fn() }));

const validateCardMock = vi.mocked(validateCard);

beforeEach(() => {
  validateCardMock.mockReset();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

async function submit(value: string) {
  const user = userEvent.setup();
  await user.type(screen.getByLabelText("Card number"), value);
  await user.click(screen.getByRole("button", { name: /validate/i }));
  return user;
}

describe("App", () => {
  it("renders the input and submit button", () => {
    render(<App />);
    expect(screen.getByLabelText("Card number")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /validate/i })).toBeInTheDocument();
  });

  it("calls the API on submit and renders a valid message", async () => {
    validateCardMock.mockResolvedValue({ valid: true });
    render(<App />);
    await submit("4111 1111 1111 1111");

    expect(validateCardMock).toHaveBeenCalledWith("4111 1111 1111 1111");
    expect(await screen.findByText(/passes validation/i)).toBeInTheDocument();
  });

  it("renders an invalid message from the API response", async () => {
    validateCardMock.mockResolvedValue({ valid: false, reason: "LUHN_CHECK_FAILED" });
    render(<App />);
    await submit("4111111111111112");

    expect(await screen.findByText(/did not pass the checksum/i)).toBeInTheDocument();
  });

  it("renders a generic error when the API call fails", async () => {
    validateCardMock.mockRejectedValue(new Error("network"));
    render(<App />);
    await submit("4111111111111111");

    expect(await screen.findByText(/something went wrong/i)).toBeInTheDocument();
  });

  it("clears the previous result when the input changes", async () => {
    validateCardMock.mockResolvedValue({ valid: true });
    render(<App />);
    const user = await submit("4111111111111111");
    expect(await screen.findByText(/passes validation/i)).toBeInTheDocument();

    await user.type(screen.getByLabelText("Card number"), "2");
    await waitFor(() =>
      expect(screen.queryByText(/passes validation/i)).not.toBeInTheDocument()
    );
  });

  it("sends obviously invalid input like 'abc' to the API", async () => {
    validateCardMock.mockResolvedValue({ valid: false, reason: "INVALID_CHARACTERS" });
    render(<App />);
    await submit("abc");

    expect(validateCardMock).toHaveBeenCalledWith("abc");
  });

  it("reflects typed input in the card preview without revealing the number", async () => {
    const { container } = render(<App />);
    const mask = () => container.querySelector(".card-number")?.textContent ?? "";

    // Starts as placeholder dots only.
    expect(mask()).toBe("·".repeat(16));
    expect(mask()).not.toContain("•");

    await userEvent.setup().type(screen.getByLabelText("Card number"), "4111 1111");

    // Eight typed characters fill eight positions; the rest stay placeholders.
    expect(mask()).toBe("•".repeat(8) + "·".repeat(8));
    // The real digits never reach the card preview.
    expect(mask()).not.toMatch(/\d/);
    expect(container.querySelector(".card-visual")?.textContent ?? "").not.toContain("4111");
  });

  it("reveals and hides the typed digits with the eye toggle", async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);
    const preview = () => container.querySelector(".card-number")?.textContent ?? "";

    await user.type(screen.getByLabelText("Card number"), "4111 1111");

    // Masked by default — digits are not shown.
    expect(preview()).toBe("•".repeat(8) + "·".repeat(8));
    expect(preview()).not.toContain("4111");

    // Reveal: grouped digits appear.
    await user.click(screen.getByRole("button", { name: /show card number/i }));
    expect(preview()).toContain("41111111");

    // Hide again: back to the mask.
    await user.click(screen.getByRole("button", { name: /hide card number/i }));
    expect(preview()).toBe("•".repeat(8) + "·".repeat(8));
  });

  it("does not submit the form when toggling card visibility", async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.type(screen.getByLabelText("Card number"), "4111 1111");

    await user.click(screen.getByRole("button", { name: /show card number/i }));

    expect(validateCardMock).not.toHaveBeenCalled();
  });

  it("keeps the card number out of the result message even when revealed", async () => {
    validateCardMock.mockResolvedValue({ valid: true });
    const user = userEvent.setup();
    const { container } = render(<App />);

    await user.type(screen.getByLabelText("Card number"), "4111111111111111");
    await user.click(screen.getByRole("button", { name: /show card number/i }));
    await user.click(screen.getByRole("button", { name: /validate/i }));

    await screen.findByText(/passes validation/i);
    expect(container.querySelector(".result")?.textContent ?? "").not.toContain("4111");
  });
});
