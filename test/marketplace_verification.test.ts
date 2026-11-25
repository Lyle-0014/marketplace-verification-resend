import test from "node:test";
import assert from "node:assert/strict";
import { handleVerification } from "../src/marketplace_verification.ts";

test("a stuck verification is resent and its newest delivery event becomes the result", async () => {
  const calls: string[] = [];
  const api = { sms: {
    resend: async (id: string, key: string) => { calls.push(`resend:${id}:${key}`); return { message_id: "msg-new" }; },
    events: async (id: string) => { calls.push(`events:${id}`); return { events: [{ status: "queued" }] }; },
    otp: async () => ({ id: "unused" }),
  } };
  const result = await handleVerification({ sellerId: "s1", buyerId: "b1", orderId: "o1", assetId: "a1", phone: "+14155550123", verificationMessageId: "msg-old", deliveryState: "stuck" }, api);
  assert.equal(result.action, "resend");
  assert.equal(result.messageId, "msg-new");
  assert.equal(result.deliveryState, "queued");
  assert.deepEqual(calls, ["resend:msg-old:order-o1-verification-resend", "events:msg-new"]);
});
