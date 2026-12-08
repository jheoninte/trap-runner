import { DatabaseSync } from 'node:sqlite';
import { randomUUID, randomBytes, createHash, createCipheriv, createDecipheriv } from 'node:crypto';

const fail = () => { throw new Error('Purchase order unavailable'); };
const digest = value => createHash('sha256').update(value).digest('hex');

// Server-only durable store. `principal` MUST come from verified authentication,
// not a client playerId or arbitrary request field. No public HTTP routes here.
export class OneStoreOrderLedger {
  #db;
  #key;
  constructor({ path, encryptionKey, environment, market, productId, now = Date.now }) {
    if (!Buffer.isBuffer(encryptionKey) || encryptionKey.length !== 32
      || !['sandbox', 'production'].includes(environment) || !['MKT_ONE', 'MKT_GLB'].includes(market)
      || !productId) fail();
    this.#key = Buffer.from(encryptionKey); this.now = now;
    this.scope = `${environment}:${market}:${productId}`;
    this.#db = new DatabaseSync(path);
    this.#db.exec(`PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000;
      CREATE TABLE IF NOT EXISTS purchase_orders (
        id TEXT PRIMARY KEY, scope TEXT NOT NULL, principal TEXT NOT NULL,
        state TEXT NOT NULL DEFAULT 'pending' CHECK(state IN ('pending','active','revoked')),
        token_hash TEXT, token_cipher TEXT, purchase_id TEXT, verified_at INTEGER,
        UNIQUE(scope,token_hash), UNIQUE(scope,purchase_id)
      );`);
  }
  close() { this.#db.close(); this.#key.fill(0); }
  #seal(value) {
    const iv = randomBytes(12), cipher = createCipheriv('aes-256-gcm', this.#key, iv);
    cipher.setAAD(Buffer.from(this.scope));
    const body = Buffer.concat([cipher.update(value, 'utf8'), cipher.final()]);
    return Buffer.concat([iv, cipher.getAuthTag(), body]).toString('base64');
  }
  #open(value) {
    try {
      const bytes = Buffer.from(value, 'base64');
      const cipher = createDecipheriv('aes-256-gcm', this.#key, bytes.subarray(0,12));
      cipher.setAAD(Buffer.from(this.scope)); cipher.setAuthTag(bytes.subarray(12,28));
      return Buffer.concat([cipher.update(bytes.subarray(28)), cipher.final()]).toString('utf8');
    } catch { fail(); }
  }
  #get(id, principal) {
    const row = this.#db.prepare('SELECT * FROM purchase_orders WHERE id=? AND scope=? AND principal=?')
      .get(id, this.scope, principal);
    if (!row) fail(); return row;
  }
  create(principal) {
    if (typeof principal !== 'string' || !principal || principal.length > 256) fail();
    const id = randomUUID();
    this.#db.prepare('INSERT INTO purchase_orders(id,scope,principal) VALUES(?,?,?)').run(id,this.scope,principal);
    return { orderId: id, developerPayload: id };
  }
  attach(principal, id, token) {
    const row = this.#get(id,principal);
    if (typeof token !== 'string' || !token || token.length > 256) fail();
    const tokenHash = digest(token);
    if (row.token_hash && row.token_hash !== tokenHash) fail();
    try {
      // A competing attachment must not replace the first token for this order.
      const result = this.#db.prepare(`UPDATE purchase_orders SET token_hash=?,token_cipher=?
        WHERE id=? AND scope=? AND (token_hash IS NULL OR token_hash=?)`)
        .run(tokenHash,this.#seal(token),id,this.scope,tokenHash);
      if (result.changes !== 1) fail();
    } catch { fail(); }
    return { purchaseToken: token, expectedPayload: row.id };
  }
  record(principal, id, token, result) {
    const row = this.#get(id,principal);
    if (!row.token_hash || row.token_hash !== digest(token) || typeof result.owned !== 'boolean'
      || typeof result.purchaseId !== 'string' || !result.purchaseId
      || (row.purchase_id && row.purchase_id !== result.purchaseId)) fail();
    try {
      // Revocation is terminal for this receipt, even if an older worker finishes later.
      const updated = this.#db.prepare(`UPDATE purchase_orders SET
        state=CASE WHEN state='revoked' OR ?=0 THEN 'revoked' ELSE 'active' END,
        purchase_id=?,verified_at=? WHERE id=? AND scope=? AND token_hash=?
          AND (purchase_id IS NULL OR purchase_id=?)`)
        .run(result.owned ? 1 : 0,result.purchaseId,this.now(),id,this.scope,row.token_hash,result.purchaseId);
      if (updated.changes !== 1) fail();
    } catch { fail(); }
  }
  receipts(principal) {
    return this.#db.prepare('SELECT id,token_cipher FROM purchase_orders WHERE scope=? AND principal=? AND token_hash IS NOT NULL')
      .all(this.scope,principal).map(row => ({orderId:row.id,purchaseToken:this.#open(row.token_cipher),expectedPayload:row.id}));
  }
  entitlement(principal, maxAgeMs = 300_000) {
    if (!Number.isFinite(maxAgeMs) || maxAgeMs < 0) fail();
    const row = this.#db.prepare("SELECT MAX(verified_at) AS checked FROM purchase_orders WHERE scope=? AND principal=? AND state='active'")
      .get(this.scope,principal);
    if (row.checked === null) return { owned: false };
    if (this.now() - row.checked > maxAgeMs || this.now() < row.checked) fail();
    return { owned: true };
  }
}

export class OneStorePurchaseService {
  constructor(ledger, receiptClient) { this.ledger=ledger; this.receiptClient=receiptClient; }
  createOrder(authenticatedPrincipal) { return this.ledger.create(authenticatedPrincipal); }
  async settle(authenticatedPrincipal, orderId, purchaseToken) {
    const expected = this.ledger.attach(authenticatedPrincipal, orderId, purchaseToken);
    const verified = await this.receiptClient.verifyAndAcknowledge(expected);
    this.ledger.record(authenticatedPrincipal,orderId,purchaseToken,verified);
    return this.ledger.entitlement(authenticatedPrincipal);
  }
  async restore(authenticatedPrincipal) {
    // Re-query receipts; do not return a possibly refunded local ownership flag.
    for (const receipt of this.ledger.receipts(authenticatedPrincipal)) {
      const verified = await this.receiptClient.verifyAndAcknowledge(receipt);
      this.ledger.record(authenticatedPrincipal,receipt.orderId,receipt.purchaseToken,verified);
    }
    return this.ledger.entitlement(authenticatedPrincipal);
  }
}
