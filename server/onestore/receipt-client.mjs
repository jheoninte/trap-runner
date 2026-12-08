// Server-only ONE store V7 adapter. Never import into a Vite/channel entry.
// This is not an HTTP endpoint: callers must authenticate the customer and load
// the expected developerPayload from their own durable order record.
export class ReceiptVerificationError extends Error {
  constructor() { super('ONE store receipt verification unavailable'); }
}

export class OneStoreReceiptClient {
  #token;
  #tokenRequest;
  #clientSecret;
  constructor({ clientId, clientSecret, environment, market, productId, fetch: transport = fetch, now = Date.now }) {
    if (!clientId || !clientSecret || !productId || !['sandbox', 'production'].includes(environment)
      || !['MKT_ONE', 'MKT_GLB'].includes(market)) throw new ReceiptVerificationError();
    this.clientId = clientId; this.#clientSecret = clientSecret; this.productId = productId;
    this.host = environment === 'sandbox' ? 'https://sbpp.onestore.net' : 'https://iap-apis.onestore.net';
    this.market = market; this.transport = transport; this.now = now;
  }
  async #json(path, init) {
    try {
      const response = await this.transport(this.host + path, {
        ...init, redirect: 'error', signal: AbortSignal.timeout(10_000),
      });
      if (!response.ok) return { status: response.status };
      return { status: response.status, body: await response.json() };
    } catch { throw new ReceiptVerificationError(); }
  }
  async #accessToken() {
    if (this.#token && this.#token.expiresAt - this.now() > 600_000) return this.#token.value;
    if (this.#tokenRequest) return this.#tokenRequest;
    this.#tokenRequest = (async () => {
      const result = await this.#json('/v7/oauth/token', {
        method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'x-market-code': this.market },
        body: new URLSearchParams({ client_id: this.clientId, client_secret: this.#clientSecret, grant_type: 'client_credentials' }),
      });
      const body = result.body;
      if (!body || typeof body.access_token !== 'string' || !body.access_token
        || !Number.isFinite(body.expires_in) || body.expires_in <= 0) throw new ReceiptVerificationError();
      this.#token = { value: body.access_token, expiresAt: this.now() + body.expires_in * 1000 };
      return this.#token.value;
    })();
    try { return await this.#tokenRequest; } finally { this.#tokenRequest = undefined; }
  }
  async #authorized(path, method, body) {
    for (let attempt = 0; attempt < 2; attempt++) {
      const token = await this.#accessToken();
      const result = await this.#json(path, { method,
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', 'x-market-code': this.market },
        ...(body ? { body: JSON.stringify(body) } : {}),
      });
      if (result.status === 401 && attempt === 0) { this.#token = undefined; continue; }
      if (result.status !== 200 || !result.body) throw new ReceiptVerificationError();
      return result.body;
    }
    throw new ReceiptVerificationError();
  }
  async verifyAndAcknowledge({ purchaseToken, expectedPayload }) {
    if (typeof purchaseToken !== 'string' || !purchaseToken || purchaseToken.length > 256
      || typeof expectedPayload !== 'string' || !expectedPayload || new TextEncoder().encode(expectedPayload).length > 200) {
      throw new ReceiptVerificationError();
    }
    const path = `/v7/apps/${encodeURIComponent(this.clientId)}/purchases/inapp/products/${encodeURIComponent(this.productId)}/${encodeURIComponent(purchaseToken)}`;
    const receipt = await this.#authorized(path, 'GET');
    if (receipt.developerPayload !== expectedPayload || ![0, 1].includes(receipt.purchaseState)
      || ![0, 1].includes(receipt.consumptionState) || ![0, 1].includes(receipt.acknowledgeState)
      || typeof receipt.purchaseId !== 'string' || !receipt.purchaseId
      || !Number.isFinite(receipt.purchaseTime) || receipt.purchaseTime <= 0 || receipt.quantity !== 1) {
      throw new ReceiptVerificationError();
    }
    // A cancelled receipt must revoke an existing entitlement in the caller's ledger.
    if (receipt.purchaseState === 1) return { owned: false, purchaseId: receipt.purchaseId };
    // Permanent remove-ads must not be consumed; never acknowledge invalid receipts.
    if (receipt.consumptionState !== 0) throw new ReceiptVerificationError();
    if (receipt.acknowledgeState === 0) {
      const acknowledged = await this.#authorized(path.replace('/inapp/', '/all/') + '/acknowledge',
        'POST', { developerPayload: expectedPayload });
      if (acknowledged.result?.code !== 'Success') throw new ReceiptVerificationError();
    }
    return { owned: true, purchaseId: receipt.purchaseId, purchaseTime: receipt.purchaseTime };
  }
}
