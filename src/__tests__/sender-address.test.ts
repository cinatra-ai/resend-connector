import { beforeEach, describe, expect, it, vi } from "vitest";

// `email-connector.ts` imports `server-only`, which throws outside a Next bundle.
vi.mock("server-only", () => ({}));

const { sendMock } = vi.hoisted(() => ({
  sendMock: vi.fn(async (_message: { from: string }) => ({ data: { id: "msg_123" }, error: null })),
}));
vi.mock("resend", () => ({
  Resend: function FakeResend() {
    return { emails: { send: sendMock } };
  },
}));

import { registerResendConnector } from "../deps";
import { resendEmailConnector } from "../email-connector";

// cinatra#7121: Resend sends from its configured address only. A mail that
// names another sender used to go out from the configured address without a
// word; it is refused now.

const message = (fromEmail?: string) => ({
  to: ["ada@example.com"],
  subject: "Hello",
  textBody: "Body",
  fromEmail,
});

beforeEach(() => {
  sendMock.mockClear();
  registerResendConnector({
    readConnectorConfigFromDatabase: (() => ({ fromEmail: "News@example.com", fromName: "Example" })) as never,
    writeConnectorConfigToDatabase: vi.fn(),
    encryptSecret: vi.fn(),
    decryptSecret: vi.fn(),
    resolveEnvOverrides: () => ({ apiKey: "test-key-not-real" }),
  });
});

describe("the sender of a Resend message", () => {
  it("refuses another address and sends nothing", async () => {
    await expect(resendEmailConnector.send(message("ada@other.example"))).rejects.toThrow(
      "No email was sent: Resend sends from News@example.com only, not from ada@other.example.",
    );
    expect(sendMock).not.toHaveBeenCalled();
  });

  it.each([undefined, "  ", "news@EXAMPLE.com"])("sends from the configured address when the call names %j", async (from) => {
    await resendEmailConnector.send(message(from));
    expect(sendMock.mock.calls.map(([sent]) => sent.from)).toEqual(["Example <News@example.com>"]);
  });
});
