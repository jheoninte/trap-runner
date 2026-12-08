# ONE purchase backend deployment prerequisites

Prepared locally on 2026-12-09; no payment endpoint has been deployed.

1. Select a Node 24 server with persistent SQLite storage, HTTPS, backups and
   server secret storage. Static Cloudflare Pages alone cannot run this ledger.
2. Establish a stable authenticated user principal and an approved account
   recovery flow. A client-supplied ONE playerId is not authentication proof.
3. Configure ONE V7 client credentials, the console License public key and a
   durable 32-byte AES key in server secret storage. Never expose these in
   VITE variables, browser code, logs, source control or a static web upload.
4. Instantiate isolated sandbox/production and MKT_ONE/MKT_GLB services.
   Create the order server-side; pass only its developerPayload to checkout.
   Settlement must authenticate the same owner and use the stored payload.
5. Add authenticated, rate-limited create/settle/restore routes. Do not return
   encrypted or plain stored receipt tokens to another customer. Return
   ownership only after V7 verification, acknowledgement and ledger commit.
6. Add a size-limited PNS HTTP route using pns-verifier.mjs. Match the signed
   developerPayload to a durable order, requery V7 and match purchaseId before
   recording. A signed CANCELED event with a still-completed V7 result needs
   retry/reconciliation; do not grant on that inconsistency. Accept delivery
   only after durable processing. Unknown orders must never grant ownership.
   Duplicate or late events must preserve terminal revocation.
7. Schedule unconfirmed purchase retries and refund/voided receipt polling.
   PNS alone can be delayed or dropped. Test crashes between acknowledgment
   and ledger commit, API outages, expired authentication and database recovery.
8. Configure separate sandbox/production PNS URLs only after the handlers work.
   Verify real sandbox completion, cancellation, interrupted checkout,
   restoration, refunds and duplicate/out-of-order notifications on a device.
9. Connect the UI, recheck IARC purchase disclosure and the final data flow,
   then prepare the final store build. Preserve the current reviewed host until
   a complete replacement is ready. The local tests use mock API responses.

These steps require hosting/authentication configuration and private server
credentials. No public endpoint or client ownership shortcut is supplied here.
