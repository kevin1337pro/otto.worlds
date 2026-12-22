import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { handleCheckout, type CheckoutEnv } from '../worker/checkout';
import { shippingCents, testPrices } from '../src/data/checkout';

const origin = 'https://testshop.example';
const post = (body:unknown, headers?:HeadersInit) => new Request(origin + '/api/checkout/order', {
  method:'POST', headers:{Origin:origin, 'Content-Type':'application/json', ...headers}, body:JSON.stringify(body),
});
const cart = () => ({
  attemptId:crypto.randomUUID(), items:[{id:'aeropress', quantity:2}, {id:'moka-express', quantity:1}],
  delivery:'berlin', payment:'approved', expectedTotalCents:testPrices.aeropress*2 + testPrices['moka-express'] + shippingCents,
});

function database(seedBeforeHistory?: (sqlite: DatabaseSync) => void) {
  const sqlite = new DatabaseSync(':memory:');
  const migrations = new URL('../drizzle/', import.meta.url);
  const journal = JSON.parse(readFileSync(new URL('meta/_journal.json', migrations), 'utf8')) as {
    entries: { tag: string }[];
  };
  for (const { tag } of journal.entries) {
    sqlite.exec(readFileSync(new URL(tag + '.sql', migrations), 'utf8'));
    if (tag === '0000_demo_orders') seedBeforeHistory?.(sqlite);
  }
  class Prepared {
    args:string[] = [];
    constructor(readonly sql:string) {}
    bind(...args:string[]) {this.args=args; return this;}
  }
  const env = { DB:{
    prepare:(sql:string)=>new Prepared(sql),
    async batch(statements:Prepared[]) {
      sqlite.exec('BEGIN');
      try {
        const results=statements.map(statement=>({success:true, results:sqlite.prepare(statement.sql).all(...statement.args)}));
        sqlite.exec('COMMIT');
        return results;
      } catch(error) {
        sqlite.exec('ROLLBACK');
        throw error;
      }
    },
  }} satisfies CheckoutEnv;
  return {sqlite, env, count:()=>sqlite.prepare('SELECT COUNT(*) AS n FROM demo_orders').get()!.n};
}

test('configuration exposes fixed demo prices without credentials and never caches checkout data',async()=>{
  const config=await handleCheckout(new Request(origin+'/api/checkout/config'),{});
  assert.equal(config.status,200);
  assert.equal(config.headers.get('Cache-Control'),'no-store');
  assert.deepEqual(await config.json(),{mode:'demo', prices:testPrices, seller:'OTTO World Testshop', country:'DE', shippingCents});
  assert.equal((await handleCheckout(new Request(origin+'/api/checkout/order'),{})).status,405);
  assert.equal((await handleCheckout(new Request(origin+'/api/checkout/order/any-reference'),{})).status,404);
});

test('server rejects unknown payload fields, items, altered totals and third-party requests before writing',async t=>{
  const {sqlite,env,count}=database();t.after(()=>sqlite.close());
  const order=cart();
  const invalid=[
    {...order,expectedTotalCents:0.1},{...order,amount:10},{...order,delivery:{email:'example@example.test'}},
    {...order,payment:'real'},{...order,attemptId:'1234'},{...order,email:'example@example.test'},
    {...order,items:[]},{...order,items:[order.items[0],order.items[0]]},
    ...['avant-423','enbergs-arbeitsbuehne','__proto__','does-not-exist'].map(id=>({...order,items:[{id,quantity:1}]})),
    ...[0,-1,100,1.5,'1'].map(quantity=>({...order,items:[{id:'wd3',quantity}]})),
    {...order,items:[{id:'wd3',quantity:1,unitCents:1}]},
  ];
  for(const payload of invalid) assert.equal((await handleCheckout(post(payload),env)).status,400);
  assert.equal((await handleCheckout(post({...order,expectedTotalCents:1}),env)).status,409);
  assert.equal((await handleCheckout(post(order,{Origin:'https://other.example'}),env)).status,403);
  assert.equal((await handleCheckout(post(order,{'Content-Type':'text/plain'}),env)).status,415);
  assert.equal((await handleCheckout(post({...order,extra:'a'.repeat(13000)}),env)).status,400);
  assert.equal(count(),0);
});

test('concurrent submissions return one immutable original receipt and only the delivery preset is persisted',async t=>{
  const {sqlite,env,count}=database();t.after(()=>sqlite.close());
  const order=cart();
  const receipts=await Promise.all([order,{...order,items:[...order.items].reverse()},order].map(async payload=>{
    const response=await handleCheckout(post(payload),env);
    assert.equal(response.status,200);return response.json();
  }));
  assert.deepEqual(receipts[0],receipts[1]);assert.deepEqual(receipts[1],receipts[2]);
  const receipt=receipts[0];
  assert.match(receipt.reference,/^TEST-[A-F0-9]{16}$/);
  assert.equal(receipt.mode,'demo');assert.equal(receipt.status,'paid_demo');
  assert.equal(receipt.subtotalCents,order.expectedTotalCents-shippingCents);
  assert.equal(receipt.totalCents,order.expectedTotalCents);assert.equal(receipt.shippingCents,shippingCents);
  assert.deepEqual(receipt.items,order.items.map(line=>({...line,unitCents:testPrices[line.id],lineTotalCents:testPrices[line.id]*line.quantity})));
  assert(!JSON.stringify(receipt).includes(order.attemptId));
  assert.equal(count(),1);
  const stored=sqlite.prepare('SELECT * FROM demo_orders').get()!;
  assert.equal(stored.delivery,'berlin');
  assert.deepEqual(JSON.parse(stored.receipt_json as string),receipt);
  assert.match(stored.fingerprint as string,/^[0-9a-f]{64}$/);

  for(const changed of [{delivery:'hamburg'}, {payment:'declined'}, {expectedTotalCents:0},
    {items:[{id:'wd3',quantity:1}],expectedTotalCents:testPrices.wd3+shippingCents}]) {
    const response=await handleCheckout(post({...order,...changed}),env);
    assert.equal(response.status,409);
    assert.equal((await response.json()).code,'attempt_conflict');
  }
  assert.equal(count(),1);
});

test('decline creates no order, an approved retry works and a storage outage never reports success',async t=>{
  const {sqlite,env,count}=database();t.after(()=>sqlite.close());
  const order=cart();
  const decline=await handleCheckout(post({...order,payment:'declined'}),env);
  assert.equal(decline.status,402);assert.equal((await decline.json()).code,'payment_declined');assert.equal(count(),0);
  assert.equal((await handleCheckout(post(order),{})).status,503);
  assert.equal((await handleCheckout(post(order),env)).status,200);assert.equal(count(),1);
  sqlite.exec('DROP TABLE demo_orders');
  const failure=await handleCheckout(post(cart()),env);
  assert.equal(failure.status,503);assert.equal((await failure.json()).code,'unavailable');
});


type ListedOrder = {
  reference: string;
  createdAt: string;
  subtotalCents: number;
  shippingCents: number;
  totalCents: number;
  items: { id: string; quantity: number; unitCents: number; lineTotalCents: number; department?: string }[];
};

const accountA = 'user-account-a';
const accountB = 'user-account-b';
const identity = (account?: string): Record<string, string> =>
  account ? { 'oai-authenticated-user-id': account } : {};

function historyRequest(account?: string, cursor?: string) {
  const url = new URL('/api/checkout/orders', origin);
  if (cursor !== undefined) url.searchParams.set('cursor', cursor);
  return new Request(url, { headers: identity(account) });
}

async function history(env: CheckoutEnv, account: string, cursor?: string) {
  const response = await handleCheckout(historyRequest(account, cursor), env);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('Cache-Control'), 'no-store');
  return await response.json() as { orders: ListedOrder[]; nextCursor: string | null };
}

function recover(env: CheckoutEnv, account: string | undefined, proof: unknown) {
  return handleCheckout(new Request(origin + '/api/checkout/orders/recover', {
    method: 'POST',
    headers: { Origin: origin, 'Content-Type': 'application/json', ...identity(account) },
    body: JSON.stringify(proof),
  }), env);
}

const historicalOrder = {
  reference: 'TEST-9876543210ABCDEF', mode: 'demo', status: 'paid_demo',
  items: [{ id: 'moka-express', quantity: 2, unitCents: 2134, lineTotalCents: 4268 }],
  subtotalCents: 4268, shippingCents: 200, totalCents: 4468,
};
const historicalDate = '2026-03-16T08:03:04.000Z';

function seedLegacyOrder(sqlite: DatabaseSync, attemptId: string, reference = historicalOrder.reference) {
  sqlite.prepare(
    'INSERT INTO demo_orders (attempt_id, fingerprint, reference, receipt_json, delivery, created_at) VALUES (?, ?, ?, ?, ?, ?)',
  ).run(attemptId, 'a'.repeat(64), reference, JSON.stringify({ ...historicalOrder, reference }), 'berlin', historicalDate);
}

test('signed-in history contains only the shopper’s successful orders and protects replays across accounts', async t => {
  const { sqlite, env } = database();
  t.after(() => sqlite.close());

  const noIdentity = await handleCheckout(historyRequest(), env);
  assert.equal(noIdentity.status, 401);
  assert.equal(noIdentity.headers.get('Cache-Control'), 'no-store');
  const queryIdentity = new Request(origin + '/api/checkout/orders?owner_id=' + accountA);
  assert.equal((await handleCheckout(queryIdentity, env)).status, 401);

  const first = cart();
  const saved = await handleCheckout(post(first, identity(accountA)), env);
  assert.equal(saved.status, 200);
  const receipt = await saved.json();
  const retry = await handleCheckout(post(first, identity(accountA)), env);
  assert.equal(retry.status, 200);
  assert.deepEqual(await retry.json(), receipt);

  const anotherShopper = await handleCheckout(post(cart(), identity(accountB)), env);
  assert.equal(anotherShopper.status, 200);
  const otherReceipt = await anotherShopper.json();
  const declined = await handleCheckout(post({ ...cart(), payment: 'declined' }, identity(accountA)), env);
  assert.equal(declined.status, 402);
  const changedPrice = await handleCheckout(post({ ...cart(), expectedTotalCents: 1 }, identity(accountA)), env);
  assert.equal(changedPrice.status, 409);

  for (const actor of [accountB, undefined]) {
    const replay = await handleCheckout(post(first, identity(actor)), env);
    assert.equal(replay.status, 409);
    assert.ok(!(await replay.text()).includes(receipt.reference));
  }

  const pageA = await history(env, accountA);
  assert.equal(pageA.nextCursor, null);
  assert.deepEqual(pageA.orders.map(order => order.reference), [receipt.reference]);
  const [entry] = pageA.orders;
  assert.ok(Number.isFinite(Date.parse(entry.createdAt)));
  assert.equal(entry.totalCents, receipt.totalCents);
  assert.equal(entry.subtotalCents, receipt.subtotalCents);
  assert.equal(entry.shippingCents, receipt.shippingCents);
  for (const key of ['attemptId', 'fingerprint', 'owner_id', 'delivery']) assert.ok(!(key in entry));
  const pageB = await history(env, accountB);
  assert.deepEqual(pageB.orders.map(order => order.reference), [otherReceipt.reference]);
});

test('a mixed cart from all seven departments appears as one order with one shipping charge in its owner’s history', async t => {
  const { sqlite, env } = database();
  t.after(() => sqlite.close());

  const selection = [
    { id: 'cod-bo6', quantity: 1, department: 'electronics' },
    { id: 'cod-mw2', quantity: 1, department: 'electronics' },
    { id: 'cod-mw3', quantity: 1, department: 'electronics' },
    { id: 'kitchen-artisan-red', quantity: 1, department: 'kitchen' },
    { id: 'moka-express', quantity: 2, department: 'coffee' },
    { id: 'otto-sofa', quantity: 1, department: 'loft' },
    { id: 'perfume-rose', quantity: 2, department: 'perfume' },
    { id: 'stream-deck-mini', quantity: 1, department: 'electronics' },
    { id: 'tool-drill', quantity: 1, department: 'tools' },
    { id: 'wd3', quantity: 1, department: 'dealership' },
  ];
  const expectedLines = selection.map(line => ({
    ...line, unitCents: testPrices[line.id], lineTotalCents: testPrices[line.id] * line.quantity,
  }));
  const subtotalCents = expectedLines.reduce((sum, line) => sum + line.lineTotalCents, 0);
  const items = selection.map(({ id, quantity }) => ({ id, quantity }));
  const response = await handleCheckout(post({
    ...cart(), items, expectedTotalCents: subtotalCents + shippingCents,
  }, identity(accountA)), env);
  assert.equal(response.status, 200);
  const receipt = await response.json();
  assert.equal(receipt.totalCents, subtotalCents + shippingCents);
  assert.deepEqual(receipt.items, expectedLines.map(({ department, ...line }) => line));

  const { orders } = await history(env, accountA);
  assert.equal(orders.length, 1);
  const [entry] = orders;
  assert.equal(entry.reference, receipt.reference);
  assert.equal(entry.subtotalCents, subtotalCents);
  assert.equal(entry.shippingCents, shippingCents);
  assert.equal(entry.totalCents, subtotalCents + shippingCents);
  assert.deepEqual(entry.items.map(({ id, quantity, department, unitCents, lineTotalCents }) =>
    ({ id, quantity, department, unitCents, lineTotalCents })), expectedLines);
  assert.deepEqual((await history(env, accountB)).orders, []);
});

test('legacy orders stay unlisted until claimed, preserve their original item and shipping prices, and can be claimed by only one account', async t => {
  const legacyAttempt = crypto.randomUUID();
  const { sqlite, env, count } = database(db => seedLegacyOrder(db, legacyAttempt));
  t.after(() => sqlite.close());

  assert.deepEqual((await history(env, accountA)).orders, []);
  assert.deepEqual((await history(env, accountB)).orders, []);
  const proof = { reference: historicalOrder.reference };
  assert.equal((await recover(env, undefined, proof)).status, 401);
  assert.equal((await recover(env, accountA, { reference: 'broken' })).status, 400);
  const results = await Promise.all([accountA, accountB].map(user => recover(env, user, proof)));
  assert.deepEqual(results.map(r => r.status).sort(), [200, 404]);
  const winner = results[0].status === 200 ? accountA : accountB;
  const loser = winner === accountA ? accountB : accountA;

  const again = await recover(env, winner, { attemptId: legacyAttempt, ...proof });
  assert.equal(again.status, 200);
  const page = await history(env, winner);
  assert.equal(page.nextCursor, null);
  assert.equal(page.orders.length, 1);
  const [item] = page.orders;
  assert.equal(item.reference, historicalOrder.reference);
  assert.equal(item.createdAt, historicalDate);
  assert.equal(item.shippingCents, historicalOrder.shippingCents);
  assert.equal(item.subtotalCents, historicalOrder.subtotalCents);
  assert.equal(item.totalCents, historicalOrder.totalCents);
  assert.deepEqual(item.items.map(({ id, quantity, unitCents, lineTotalCents }) =>
    ({ id, quantity, unitCents, lineTotalCents })), historicalOrder.items);
  assert.equal((await again.json()).order.reference, historicalOrder.reference);
  assert.deepEqual((await history(env, loser)).orders, []);
  assert.equal((await recover(env, loser, { attemptId: legacyAttempt, ...proof })).status, 404);
  assert.equal(count(), 1);
});

test('the legacy receipt recovery accepts matching proof and rejects orders created after the migration', async t => {
  const legacyAttempt = crypto.randomUUID();
  const { sqlite, env } = database(db => seedLegacyOrder(db, legacyAttempt));
  t.after(() => sqlite.close());

  const reference = historicalOrder.reference;
  const wrongAttempt = await recover(env, accountA, { reference, attemptId: crypto.randomUUID() });
  assert.equal(wrongAttempt.status, 404);
  const claimed = await recover(env, accountA, { reference, attemptId: legacyAttempt });
  assert.equal(claimed.status, 200);

  for (const actor of [undefined, accountB]) {
    const order = cart();
    const response = await handleCheckout(post(order, identity(actor)), env);
    assert.equal(response.status, 200);
    const { reference } = await response.json();
    for (const proof of [{ reference }, { attemptId: order.attemptId, reference }]) {
      assert.equal((await recover(env, accountA, proof)).status, 404);
    }
  }
  assert.deepEqual((await history(env, accountA)).orders.map(order => order.reference), [reference]);
});

test('history paginates equal timestamps deterministically and newer purchases cannot shift an in-progress page', async t => {
  const { sqlite, env } = database();
  t.after(() => sqlite.close());
  const references: string[] = [];
  for (let i = 0; i < 23; i++) {
    const response = await handleCheckout(post(cart(), identity(accountA)), env);
    assert.equal(response.status, 200);
    references.push((await response.json()).reference as string);
  }
  sqlite.prepare('UPDATE demo_orders SET created_at = ?').run(historicalDate);
  references.sort().reverse();
  const pageOne = await history(env, accountA);
  assert.deepEqual(pageOne.orders.map(order => order.reference), references.slice(0, 20));
  assert.ok(pageOne.nextCursor);
  assert.deepEqual((await history(env, accountB, pageOne.nextCursor)).orders, []);
  assert.equal((await handleCheckout(post(cart(), identity(accountA)), env)).status, 200);
  const pageTwo = await history(env, accountA, pageOne.nextCursor);
  assert.deepEqual(pageTwo.orders.map(order => order.reference), references.slice(20));
  assert.equal(pageTwo.nextCursor, null);
  const invalidCursor = await handleCheckout(historyRequest(accountA, 'not-a-cursor'), env);
  assert.equal(invalidCursor.status, 400);
});
