import { byId, departmentOf } from '../src/data/store';
import type { CartLine } from '../src/data/checkout';
import type { CheckoutEnv } from './checkout';

type Database = NonNullable<CheckoutEnv['DB']>;
type StoredLine = CartLine & { unitCents:number; lineTotalCents:number };
type ItemLabel = {name:string; maker:string; department:ReturnType<typeof departmentOf>};
type HistoryRow = {reference:string; created_at:string; receipt_json:string; item_labels_json:string | null};
const pageSize = 20;
const columns = 'reference, created_at, receipt_json, item_labels_json';
export const referencePattern = /^TEST-[A-F0-9]{16}$/i;

// A future catalogue rename or removal must not rename an item on an existing receipt.
export function snapshotLabels(items:CartLine[]): string {
  const labels:Record<string,ItemLabel> = {};
  for (const {id} of items) {
    const product = byId.get(id);
    if (product) labels[id] = {name:product.name, maker:product.maker, department:departmentOf(product)};
  }
  return JSON.stringify(labels);
}

function historyEntry(row:HistoryRow) {
  const receipt = JSON.parse(row.receipt_json) as {
    items:StoredLine[]; subtotalCents:number; shippingCents:number; totalCents:number;
  };
  const labels:Record<string,ItemLabel> = row.item_labels_json ? JSON.parse(row.item_labels_json) : {};
  return {
    reference:row.reference, createdAt:row.created_at,
    items:receipt.items.map(({id,quantity,unitCents,lineTotalCents}) => ({
      id, quantity, unitCents, lineTotalCents, ...labels[id],
    })),
    subtotalCents:receipt.subtotalCents, shippingCents:receipt.shippingCents, totalCents:receipt.totalCents,
  };
}

function encodeCursor(row:HistoryRow) {
  return btoa(row.created_at+'|'+row.reference).replace(/=/g,'').replace(/\+/g,'-').replace(/\//g,'_');
}

function decodeCursor(cursor:string): [string,string] | undefined {
  if (!/^[\w-]{1,128}$/.test(cursor)) return;
  try {
    const [date, reference, extra] = atob(cursor.replace(/-/g,'+').replace(/_/g,'/')).split('|');
    if (extra !== undefined || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(date) ||
      !referencePattern.test(reference) || new Date(date).toISOString() !== date) return;
    return [date, reference];
  } catch {return;}
}

export async function listOrders(db:Database, owner:string, cursor:string | null) {
  const after = cursor === null ? undefined : decodeCursor(cursor);
  if (cursor !== null && !after) return;
  const query = db.prepare('SELECT '+columns+' FROM demo_orders WHERE owner_id = ?' +
    (after ? ' AND (created_at, reference) < (?, ?)' : '') +
    ' ORDER BY created_at DESC, reference DESC LIMIT '+(pageSize+1));
  const [result] = await db.batch([query.bind(owner, ...(after ?? []))]);
  if (!result?.success) throw new Error('Bestellverlauf nicht verfügbar.');
  const rows = result.results as HistoryRow[];
  const page = rows.slice(0,pageSize);
  return {orders:page.map(historyEntry), nextCursor:rows.length>pageSize ? encodeCursor(page[page.length-1]) : null};
}

export async function recoverOrder(db:Database, owner:string, reference:string, attemptId?:string) {
  const proof = attemptId ? ' AND attempt_id = ?' : '';
  const args = attemptId ? [reference,attemptId] : [reference];
  // The condition is evaluated in D1, so only the first claimant can win.
  // Repeating the same claim returns the original receipt to its owner.
  const [update, lookup] = await db.batch([
    db.prepare('UPDATE demo_orders SET owner_id = ? WHERE history_version IS NULL AND owner_id IS NULL AND reference = ?'+proof).bind(owner,...args),
    db.prepare('SELECT '+columns+' FROM demo_orders WHERE history_version IS NULL AND owner_id = ? AND reference = ?'+proof).bind(owner,...args),
  ]);
  if (!update?.success || !lookup?.success) throw new Error('Wiederherstellung nicht verfügbar.');
  const row = lookup.results[0] as HistoryRow | undefined;
  return row ? historyEntry(row) : undefined;
}
