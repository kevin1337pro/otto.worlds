import { listOrders, recoverOrder, referencePattern, snapshotLabels } from './history';
import { deliveryChoices, hasTestPrice, shippingCents, testPrices, type CartLine } from '../src/data/checkout';

interface Statement {
  bind(...values: string[]): Statement;
}

export interface CheckoutEnv {
  DB?: {
    prepare(sql: string): Statement;
    batch(statements: Statement[]): Promise<{ success: boolean; results: unknown[] }[]>;
  };
}

interface OrderRequest {
  attemptId: string;
  items: CartLine[];
  expectedTotalCents: number;
  delivery: keyof typeof deliveryChoices;
  payment: 'approved' | 'declined';
}

const jsonHeaders = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store',
  'Cross-Origin-Resource-Policy': 'same-origin',
  'X-Content-Type-Options': 'nosniff',
};
const respond = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: jsonHeaders });
const fail = (status: number, code: string, error: string) => respond({ code, error }, status);
const unavailable = () => fail(503, 'unavailable', 'Der Testshop kann die Bestellung gerade nicht speichern. Bitte erneut versuchen.');
const invalid = () => fail(400, 'invalid_order', 'Bitte Warenkorb, Lieferadresse und Testzahlungsart prüfen.');
const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const uuidV4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function fields(value: unknown, keys: string[]): value is Record<string, unknown> {
  return isRecord(value) && Object.keys(value).length === keys.length && keys.every(key => Object.hasOwn(value, key));
}

function parseOrder(value: unknown): OrderRequest | undefined {
  if (!fields(value, ['attemptId', 'items', 'expectedTotalCents', 'delivery', 'payment'])) return;
  const {attemptId, items, expectedTotalCents, delivery, payment} = value;
  if (typeof attemptId !== 'string' || !uuidV4.test(attemptId)) return;
  if (typeof expectedTotalCents !== 'number' || !Number.isSafeInteger(expectedTotalCents) || expectedTotalCents < 0) return;
  if (delivery !== 'berlin' && delivery !== 'hamburg') return;
  if (payment !== 'approved' && payment !== 'declined') return;
  if (!Array.isArray(items) || !items.length || items.length > Object.keys(testPrices).length) return;
  const unique = new Set<string>();
  const lines: CartLine[] = [];
  for (const item of items) {
    if (!fields(item, ['id', 'quantity'])) return;
    const {id, quantity} = item;
    if (typeof id !== 'string' || !hasTestPrice(id) || unique.has(id)) return;
    if (typeof quantity !== 'number' || !Number.isInteger(quantity) || quantity < 1 || quantity > 99) return;
    unique.add(id);
    lines.push({id, quantity});
  }
  lines.sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
  return {attemptId: attemptId.toLowerCase(), items: lines, expectedTotalCents, delivery, payment};
}

// The shop accepts a small fixed schema. Bound the reader even when Content-Length is absent.
async function readJson(request: Request): Promise<unknown> {
  const maxBytes = 8192;
  const reader = request.body?.getReader();
  if (!reader) return;
  let length = 0, text = '';
  const decoder = new TextDecoder('utf-8', { fatal: true });
  try {
    for (;;) {
      const chunk = await reader.read();
      if (chunk.done) break;
      length += chunk.value.byteLength;
      if (length > maxBytes) { await reader.cancel(); return; }
      text += decoder.decode(chunk.value, {stream:true});
    }
    return JSON.parse(text + decoder.decode());
  } catch {
    return;
  } finally {
    reader.releaseLock();
  }
}

async function orderResponse(order: OrderRequest, db: NonNullable<CheckoutEnv['DB']>, owner:string | null) {
  const {attemptId, expectedTotalCents, delivery, payment} = order;
  const items = order.items.map(line => ({
    ...line, unitCents: testPrices[line.id], lineTotalCents: testPrices[line.id] * line.quantity,
  }));
  const subtotalCents = items.reduce((sum, line) => sum + line.lineTotalCents, 0);
  const totalCents = subtotalCents + shippingCents;

  // A random UUIDv4 is the shopper's private retry capability. It never appears in
  // a URL or receipt. A retry must also match the complete original request.
  const bytes = new TextEncoder().encode(JSON.stringify(order));
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  const fingerprint = Array.from(hash, byte => byte.toString(16).padStart(2, '0')).join('');

  const statements: Statement[] = [];
  if (payment === 'approved' && expectedTotalCents === totalCents) {
    const reference = 'TEST-' + crypto.randomUUID().replace(/-/g, '').slice(0, 16).toUpperCase();
    const receipt = {reference, mode:'demo', status:'paid_demo', totalCents, subtotalCents, shippingCents, items};
    statements.push(db.prepare(
      'INSERT INTO demo_orders (attempt_id, fingerprint, reference, receipt_json, delivery, created_at, owner_id, item_labels_json, history_version) ' +
      "VALUES (?, ?, ?, ?, ?, ?, NULLIF(?, ''), ?, 1) ON CONFLICT(attempt_id) DO NOTHING"
    ).bind(attemptId, fingerprint, reference, JSON.stringify(receipt), delivery, new Date().toISOString(), owner ?? '', snapshotLabels(items)));
  }
  // D1 executes a batch as a transaction. Competing retries read the originally committed receipt.
  statements.push(db.prepare('SELECT fingerprint, receipt_json, owner_id FROM demo_orders WHERE attempt_id = ?').bind(attemptId));
  const results = await db.batch(statements);
  if (!results.length || results.some(result => !result.success)) return unavailable();
  const saved = results[results.length - 1].results[0];
  if (isRecord(saved)) {
    if ((saved.owner_id !== null && saved.owner_id !== owner) || saved.fingerprint !== fingerprint) return fail(409, 'attempt_conflict', 'Dieser Bestellversuch gehört zu einem anderen Warenkorb oder einer anderen Auswahl.');
    if (typeof saved.receipt_json !== 'string') return unavailable();
    return respond(JSON.parse(saved.receipt_json));
  }
  if (expectedTotalCents !== totalCents) return fail(409, 'price_changed', 'Der Gesamtpreis hat sich geändert. Bitte den Warenkorb prüfen.');
  if (payment === 'declined') return fail(402, 'payment_declined', 'Die Testzahlung wurde abgelehnt. Bitte eine erfolgreiche Testzahlung wählen.');
  return unavailable();
}

export async function handleCheckout(request: Request, env: CheckoutEnv): Promise<Response> {
  const url = new URL(request.url);
  const origin = request.headers.get('Origin');
  if ((origin !== null && origin !== url.origin) || ['cross-site','same-site'].includes(request.headers.get('Sec-Fetch-Site') ?? '')) {
    return fail(403, 'foreign_origin', 'Diese Anfrage muss direkt aus dem Testshop kommen.');
  }
  if (url.pathname === '/api/checkout/config' && request.method === 'GET') {
    return respond({mode:'demo', prices:testPrices, shippingCents, country:'DE', seller:'OTTO World Testshop'});
  }
  const paths = {
    order:'/api/checkout/order', history:'/api/checkout/orders', recover:'/api/checkout/orders/recover',
  };
  const path = url.pathname;
  if (path !== paths.order && path !== paths.history && path !== paths.recover && path !== '/api/checkout/config') {
    return fail(404, 'not_found', 'Diesen Checkout-Endpunkt gibt es nicht.');
  }
  const method = path === paths.order || path === paths.recover ? 'POST' : 'GET';
  if (request.method !== method) return fail(405, 'method_not_allowed', 'Anfragemethode nicht unterstützt.');
  // The Sites gateway supplies the site-scoped account ID; anonymous and service calls have none.
  const owner = request.headers.get('oai-authenticated-user-id')?.trim() || null;
  if (path === paths.history || path === paths.recover) {
    if (!owner) return fail(401, 'sign_in_required', 'Melde dich an, um deine Bestellungen zu sehen.');
    if (!env.DB) return unavailable();
    if (path === paths.history) {
      try {
        const cursors = url.searchParams.getAll('cursor');
        const page = cursors.length < 2 && await listOrders(env.DB,owner,cursors[0] ?? null);
        return page ? respond(page) : fail(400, 'invalid_cursor', 'Diese Folgeseite ist ungültig.');
      } catch {return unavailable();}
    }
  }
  if (request.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase() !== 'application/json') {
    return fail(415, 'content_type', 'Die Anfrage muss als JSON gesendet werden.');
  }
  const body = await readJson(request);
  if (path === paths.recover && owner && env.DB) {
    if (!(fields(body,['reference']) || fields(body,['reference','attemptId'])) ||
      typeof body.reference !== 'string' || !referencePattern.test(body.reference.trim()) ||
      (Object.hasOwn(body,'attemptId') && (typeof body.attemptId !== 'string' || !uuidV4.test(body.attemptId)))) {
      return fail(400,'invalid_reference','Die Angaben zum Bestellbeleg sind ungültig.');
    }
    try {
      const order = await recoverOrder(env.DB,owner,body.reference.trim().toUpperCase(),
        typeof body.attemptId === 'string' ? body.attemptId.toLowerCase() : undefined);
      return order ? respond({order}) : fail(404, 'not_found', 'Dieser Beleg kann nicht übernommen werden.');
    } catch {return unavailable();}
  }
  const order = parseOrder(body);
  if (!order) return invalid();
  if (!env.DB) return unavailable();
  try {
    return await orderResponse(order, env.DB, owner);
  } catch {
    return unavailable();
  }
}
