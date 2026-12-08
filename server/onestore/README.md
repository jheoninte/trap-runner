# ONE store receipt adapter (server only, not deployed)

`receipt-client.mjs` implements V7 OAuth, purchase details validation and
acknowledgement for the permanent remove-ads product. It never calls consume.
Tests: `node --test tools/onestore-receipt.test.mjs`.

The caller must supply credentials through server secret storage, explicitly
choose sandbox/production and MKT_ONE/MKT_GLB, authenticate the user, and read
expectedPayload from a durable order associated with that authenticated user.
Never accept expectedPayload or a customer identifier as proof of ownership
from an untrusted client. This module intentionally exposes no HTTP endpoint.

`order-ledger.mjs` adds durable SQLite orders/entitlements, AES-256-GCM encrypted
receipt storage, verified settlement and revalidation on restore. Refunds seen
through receipt revalidation revoke the matching order permanently; a stale
successful worker cannot reactivate that same receipt. Node 24 is required.
The server encryption key must persist securely across restarts and be backed up
separately from the database; do not generate a new key at every startup.

`pns-verifier.mjs` verifies ONE's SHA512withRSA / PKCS#1 v1.5 signed JSON,
then validates the configured app, product, environment and market. It follows
the official field-order-preserving compact UTF-8 serialization after removing
the signature. Supply the ONE console License public key. Tests use dummy keys.
A verified notification is NOT an entitlement grant: the eventual handler must
match its developerPayload to a server-created order, requery V7, match purchaseId,
and persist the verified result before acknowledging notification delivery.
Test all three modules with `npm run test:onestore-server` (17 mocked tests).

Not implemented here: customer authentication, PNS HTTP handler/processing,
scheduled refunds/voided polling, scheduling retries for unconfirmed orders,
API rate limiting and deployment. Restore requires the caller's authenticated
stable principal; no client-side restore UI is connected. The current game does
not import this module and still cannot sell/restore the registered product.
Do not put the client secret in VITE_* variables or a Pages static upload.
See [deployment prerequisites](DEPLOYMENT.md) for the concrete remaining work.

A cancelled receipt returns `owned:false`; the caller must revoke the ledger
entry. Network/schema/acknowledgement failures throw a redacted error and must
not grant ownership. Successful acknowledgement alone is not a durable grant;
the caller must commit the verified purchase atomically and reconcile later
cancellations. Sandbox tests use mocked responses and do not prove that the
production ONE store API or a real payment works.

Protocol sources checked in the official ONE documentation:
https://onestore-dev.gitbook.io/dev/tools/web-sdk/iap
https://onestore-dev.gitbook.io/dev/tools/billing/v21/serverapi
https://onestore-dev.gitbook.io/dev/tools/billing/v21/pns
