import { expect, it } from "vitest";
import { resendConnectorDefinition } from "../definition";

it("links Resend settings to the email provider list", () => {
  expect(resendConnectorDefinition.settingsHref).toBe("/connectors/email");
});
