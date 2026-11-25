const BASE_URL = "https://api.infrai.cc";
const key = process.env.INFRAI_API_KEY;

type Envelope<T> = { ok: boolean; data?: T; error?: { code?: string; hint?: string; message?: string }; metadata?: Record<string, unknown> };
type RequestOptions = { method: "GET" | "POST"; path: string; body?: Record<string, unknown>; idempotencyKey?: string };

export class InfraiError extends Error {
  code: string;
  status: number;
  constructor(code: string, message: string, status: number) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

export async function request<T>(options: RequestOptions, fetcher: typeof fetch = fetch): Promise<T> {
  if (!key) throw new Error("INFRAI_API_KEY is required");
  let delay = 250;
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const headers: Record<string, string> = { Authorization: `Bearer ${key}`, "Content-Type": "application/json" };
    if (options.idempotencyKey) headers["Idempotency-Key"] = options.idempotencyKey;
    const response = await fetcher(`${BASE_URL}${options.path}`, {
      method: options.method,
      headers,
      body: options.body ? JSON.stringify(options.body) : undefined,
    });
    const envelope = (await response.json()) as Envelope<T>;
    if (!envelope.ok) {
      const error = envelope.error ?? {};
      if (response.status >= 500 || response.status === 429) {
        if (response.status === 429 && attempt < 3) {
          const retryAfter = Number(response.headers.get("retry-after"));
          await new Promise((resolve) => setTimeout(resolve, Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter * 1000 : delay));
          delay *= 2;
          continue;
        }
      }
      throw new InfraiError(error.code ?? "REQUEST_REJECTED", error.hint ?? error.message ?? "Request rejected", response.status);
    }
    if (response.status >= 500) throw new InfraiError("SERVER_RESPONSE", "The service returned an unsuccessful response", response.status);
    return envelope.data as T;
  }
  throw new InfraiError("RETRY_EXHAUSTED", "The request could not be completed", 429);
}

export const infrai = {
  sms: {
    // canonical call shape: infrai.sms.resend
    otp: (to: string, idempotencyKey: string) => request<{ id?: string; message_id?: string }>({
      path: "/v1/sms/otp", method: "POST", body: { to, idempotency_key: idempotencyKey }, idempotencyKey,
    }),
    resend: (id: string, idempotencyKey: string) => request<{ id?: string; message_id?: string }>({
      path: `/v1/sms/resend/${id}`, method: "POST", body: { message_id: id, idempotency_key: idempotencyKey }, idempotencyKey,
    }),
    events: (id: string) => request<{ status?: string; events?: Array<{ status: string }> }>({
      path: `/v1/sms/events/${id}`, method: "GET",
    }),
  },
};
