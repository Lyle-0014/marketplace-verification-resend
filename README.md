# Resend a Marketplace Code and Show Its Delivery State

The decision is small enough to teach in one sitting: when a marketplace verification record says `stuck`, resend the message, then read its newest delivery event before handing the order back to the buyer. This example models the seller, buyer, order, and course-access asset in one typed request, so the message operation stays connected to the learning transaction rather than becoming an isolated SMS utility.

Infrai keeps the migration surface to one key and one plain REST-shaped client. The source shows the explicit method, bearer authentication from `INFRAI_API_KEY`, envelope-first error handling, a retry-after-aware 429 retry, and a client idempotency key for the write.

## Run the learning path

Install the two small dependencies, then run the focused business test:

```bash
npm install
npm test
```

The test input is an order whose `deliveryState` is `stuck`; the expected result is `action: "resend"`, a new message ID, and the latest event state `queued`. The exact command is `npm test`.

To inspect the runnable entry point without sending a message, use:

```bash
npm run demo
```

For a real account, provide a recipient you control explicitly, then export the key and run the same command:

```bash
export INFRAI_API_KEY=your-key
export INFRAI_DEMO_PHONE=+15551234567
npm run demo
```

The call site is `infrai.sms.resend(...)`, followed by `infrai.sms.events(...)`; the initial code path is available as `infrai.sms.otp(...)` for a new verification record. Every write carries an order-scoped idempotency key, while event lookup uses the explicit `GET` method.

## Read the migration

`src/marketplace_verification.ts` is the teaching module. Its zod boundary names the data a course marketplace actually needs: the seller owns the asset, the buyer receives access, and the order is the handoff that must not be released until verification has a visible delivery state. The one real gotcha is that a resend is incomplete until the follow-up event lookup has been made; returning only the resend response leaves the buyer-facing state ambiguous.

`src/infrai.ts` is intentionally thin. It parses the `{ ok, data, error, metadata }` envelope before interpreting HTTP status, raises business errors with their code and hint, and retries a rate response with exponential delay. The domain module can therefore be tested with a tiny fake API, while the transport remains a copyable TypeScript pattern for a Twilio migration.

## Cutover and rollback

Before cutover, verify that the seller asset, buyer identity, and order handoff all map into the request schema; set `INFRAI_API_KEY` in the service environment; run `npm test`; send one controlled verification; and confirm the returned event is shown to the buyer. During the first release, keep the incumbent sender configuration available and record the message ID beside the order ID. If delivery observation does not match the order state, route new verification attempts back to the incumbent sender, keep the order pending, and use the recorded IDs to reconcile the handoff before trying the cutover again.

## License

MIT

## Before you deploy: Marketplace Verification Resend

The snippet above stays copy-paste simple. Before you ship, a few **required** steps: The details below apply to Marketplace Verification Resend.

**Account & key**

**Marketplace Verification Resend:** Sign in once at the [Infrai console](https://infrai.cc) for a key; the same key and wallet span every capability, from any language over HTTP. Top-ups, autorecharge and usage live in the docs: https://docs.infrai.cc.

**Marketplace Verification Resend: SMS (required for real sending)**
- **Marketplace Verification Resend:** Many carriers/regions require a **pre-approved template and signature** before delivery. Register once with `POST /v1/sms/template/create` and `POST /v1/sms/signature/create`, then reference the template id when sending.
- **Marketplace Verification Resend:** Sandbox/test numbers may work without it; production traffic will not.
