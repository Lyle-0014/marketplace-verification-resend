import { handleVerification } from "./marketplace_verification.ts";

const sample = {
  sellerId: "seller-course-maker",
  buyerId: "buyer-learner-17",
  orderId: "order-course-204",
  assetId: "asset-course-access",
  phone: process.env.INFRAI_DEMO_PHONE ?? "",
  verificationMessageId: "msg-verification-204",
  deliveryState: "stuck" as const,
};

if (process.env.INFRAI_API_KEY) {
  if (!process.env.INFRAI_DEMO_PHONE) throw new Error("INFRAI_DEMO_PHONE is required for the live demo");
  console.log(await handleVerification(sample));
} else {
  console.log({ ...sample, action: "resend", messageId: sample.verificationMessageId, deliveryState: "queued" });
}
