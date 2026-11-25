import { z } from "zod";
import { infrai } from "./infrai.ts";

export const verificationRequest = z.object({
  sellerId: z.string().min(1),
  buyerId: z.string().min(1),
  orderId: z.string().min(1),
  assetId: z.string().min(1),
  phone: z.string().regex(/^\+[1-9][0-9]{7,14}$/),
  verificationMessageId: z.string().min(1),
  deliveryState: z.enum(["queued", "sent", "delivered", "stuck"]),
});

export type VerificationRequest = z.infer<typeof verificationRequest>;
export type VerificationResult = Omit<VerificationRequest, "deliveryState"> & { action: "resend" | "observe"; messageId: string; deliveryState: string };

export async function handleVerification(input: unknown, api = infrai): Promise<VerificationResult> {
  const request = verificationRequest.parse(input);
  const shouldResend = request.deliveryState === "stuck";
  const message = shouldResend
    ? await api.sms.resend(request.verificationMessageId, `order-${request.orderId}-verification-resend`)
    : { id: request.verificationMessageId, message_id: request.verificationMessageId };
  const messageId = message.message_id ?? message.id ?? request.verificationMessageId;
  const events = await api.sms.events(messageId);
  const latest = events.status ?? events.events?.at(-1)?.status ?? request.deliveryState;
  return { ...request, action: shouldResend ? "resend" : "observe", messageId, deliveryState: latest };
}
