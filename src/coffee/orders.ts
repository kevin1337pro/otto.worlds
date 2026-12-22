import './orders.css';
import { byId, departmentNames, departmentOf } from '../data/store';
import { icon } from '../ui/icons';
import { recoverSavedOrder } from './recover-orders';

interface OrderItem {
  id: string;
  quantity: number;
  unitCents: number;
  lineTotalCents: number;
  name?: string;
  maker?: string;
  department?: string;
}

interface Order {
  reference: string;
  createdAt: string;
  items: OrderItem[];
  subtotalCents: number;
  shippingCents: number;
  totalCents: number;
}

const money = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' });
const date = new Intl.DateTimeFormat('de-DE', { dateStyle: 'long', timeZone: 'Europe/Berlin' });
const time = new Intl.DateTimeFormat('de-DE', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Berlin' });
const euros = (cents: number) => money.format(cents / 100);
const signIn = '<a class="primary" target="_top" href="/signin-with-chatgpt?return_to=%2Fmeine-bestellungen%2F">Mit ChatGPT anmelden</a>';
const isReference = (text: string) => /^TEST-[A-F0-9]{16}$/i.test(text);
const isCents = (x: unknown) => typeof x === 'number' && Number.isSafeInteger(x) && x >= 0;
const record = (x: unknown): x is Record<string, unknown> => x !== null && typeof x === 'object';

function validOrder(order: unknown): order is Order {
  return record(order) && typeof order.reference === 'string' && isReference(order.reference) &&
    typeof order.createdAt === 'string' && Number.isFinite(Date.parse(order.createdAt)) &&
    isCents(order.totalCents) && isCents(order.subtotalCents) && isCents(order.shippingCents) &&
    Array.isArray(order.items) && order.items.length > 0 && order.items.every(item =>
      record(item) && typeof item.id === 'string' && typeof item.quantity === 'number' &&
      Number.isInteger(item.quantity) && item.quantity > 0 && isCents(item.unitCents) && isCents(item.lineTotalCents));
}

function escape(text: string) {
  return text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
}

function orderLine(item: OrderItem) {
  const product = byId.get(item.id);
  const maker = typeof item.maker === 'string' && item.maker.trim() ? item.maker : product?.maker;
  const name = typeof item.name === 'string' && item.name.trim() ? item.name : product?.name ?? item.id;
  const department = item.department === 'coffee' || item.department === 'electronics' || item.department === 'dealership' || item.department === 'loft' || item.department === 'kitchen'
    ? departmentNames[item.department] : product ? departmentNames[departmentOf(product)] : '';
  const label = [maker, department].filter(Boolean).join(' · ');
  return `<li class="order-line">
    ${product ? `<img width="74" height="58" alt="" loading="lazy" src="/catalog/${product.id}.webp">`
      : `<span class="order-line-image">${icon('ShoppingBag', 20)}</span>`}
    <div><p class="order-line-label">${escape(label)}</p><strong>${escape(name)}</strong>
    <p class="order-line-qty">${item.quantity} × ${euros(item.unitCents)}</p></div>
    <span class="order-line-price">${euros(item.lineTotalCents)}</span></li>`;
}

function orderCard(order: Order) {
  const timestamp = new Date(order.createdAt);
  const quantity = order.items.reduce((sum, item) => sum + item.quantity, 0);
  return `<article class="order-card" aria-label="Bestellung ${escape(order.reference)}">
    <header class="order-card-head">
      <div><time datetime="${timestamp.toISOString()}">${date.format(timestamp)}</time><p>${time.format(timestamp)} Uhr · ${quantity} Artikel</p></div>
      <div><span>Bestellnummer</span><strong class="order-number">${escape(order.reference)}</strong></div>
    </header>
    <ul class="order-lines" aria-label="Bestellte Artikel">${order.items.map(orderLine).join('')}</ul>
    <dl class="order-costs"><div><dt>Zwischensumme</dt><dd>${euros(order.subtotalCents)}</dd></div>
      <div><dt>Versand</dt><dd>${euros(order.shippingCents)}</dd></div>
      <div class="order-paid"><dt>Gesamtbetrag</dt><dd>${euros(order.totalCents)}</dd></div></dl>
  </article>`;
}

export const ordersMarkup = `<section class="orders-page" aria-labelledby="orders-title">
  <header class="orders-title"><h1 id="orders-title">Meine Bestellungen</h1>
    <p>Deine bestätigten Testkäufe aus allen Welten, neueste zuerst.</p></header>
  <div class="orders-recovery-note" hidden><span>Ein gespeicherter Testbeleg konnte noch nicht zugeordnet werden.</span>
    <button type="button" class="orders-text-button" data-orders-retry-recovery>Zuordnung erneut versuchen</button></div>
  <div class="orders-history" aria-busy="true"><div class="orders-list"></div>
    <div class="orders-state"><p role="status">Bestellungen werden geladen …</p></div></div>
  <p class="sr-only" role="status" data-orders-announce></p>
  <details class="orders-recover" hidden><summary>Frühere Bestellung hinzufügen</summary>
    <form><label for="old-order-number">Bestellnummer vom Testbeleg</label>
      <div><input id="old-order-number" name="reference" type="text" placeholder="TEST-…" maxlength="48"
        autocomplete="off" autocapitalize="characters" spellcheck="false" aria-describedby="old-order-help" required>
      <button type="submit" class="orders-secondary">Bestellung hinzufügen</button></div>
      <p id="old-order-help">Die Nummer beginnt mit TEST- und endet mit 16 Zeichen.</p>
      <p class="orders-recover-result" role="status"></p></form></details>
</section>`;

export function mountOrders(root: HTMLElement) {
  const page = root.matches('.orders-page') ? root : root.querySelector<HTMLElement>('.orders-page')!;
  const history = page.querySelector<HTMLElement>('.orders-history')!;
  const list = page.querySelector<HTMLElement>('.orders-list')!;
  const controls = page.querySelector<HTMLElement>('.orders-state')!;
  const live = page.querySelector<HTMLElement>('[data-orders-announce]')!;
  const recoveryNote = page.querySelector<HTMLElement>('.orders-recovery-note')!;
  const manual = page.querySelector<HTMLDetailsElement>('.orders-recover')!;
  const input = manual.querySelector<HTMLInputElement>('input')!;
  const form = manual.querySelector<HTMLFormElement>('form')!;
  const submit = manual.querySelector<HTMLButtonElement>('[type=submit]')!;
  const result = manual.querySelector<HTMLElement>('.orders-recover-result')!;
  const known = new Set<string>();
  let generation = 0;
  let nextCursor: string | null = null;
  let loading = false;
  let retryCursor: string | null = null;
  let recovering = false;
  let anonymous = false;

  function showSignIn() {
    generation++;
    loading = false;
    anonymous = true;
    nextCursor = null;
    known.clear();
    list.replaceChildren();
    history.setAttribute('aria-busy', 'false');
    manual.hidden = true;
    recoveryNote.hidden = true;
    controls.innerHTML = `<div class="orders-placeholder">${icon('ShoppingBag', 32)}
      <h2>Melde dich für deine Bestellungen an</h2><p>Mit deinem ChatGPT-Konto kannst du deine Testbelege hier wieder aufrufen.</p>${signIn}</div>`;
  }

  async function load(cursor: string | null = null) {
    if (cursor && loading) return;
    const run = ++generation;
    loading = true;
    retryCursor = cursor;
    history.setAttribute('aria-busy', 'true');
    controls.innerHTML = '<p role="status">Bestellungen werden geladen …</p>';
    let added = 0;
    try {
      const url = '/api/checkout/orders' + (cursor ? '?' + new URLSearchParams({ cursor }).toString() : '');
      const response = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(15000) });
      if (run !== generation) return;
      if (response.status === 401) { showSignIn(); return; }
      if (!response.ok) throw new Error();
      const data: unknown = await response.json();
      if (run !== generation) return;
      if (!record(data) || !Array.isArray(data.orders) || !data.orders.every(validOrder) ||
          !(data.nextCursor === null || typeof data.nextCursor === 'string')) throw new Error();
      anonymous = false;
      manual.hidden = false;
      if (!cursor) { list.replaceChildren(); known.clear(); }
      for (const order of data.orders) {
        if (known.has(order.reference)) continue;
        list.insertAdjacentHTML('beforeend', orderCard(order));
        known.add(order.reference);
        added++;
      }
      nextCursor = data.nextCursor && data.nextCursor !== cursor ? data.nextCursor : null;
      if (!known.size) controls.innerHTML = `<div class="orders-placeholder">${icon('ShoppingBag', 32)}
        <h2>Noch keine Bestellungen</h2><p>Nach deiner ersten Testzahlung erscheint hier der Beleg.</p>
        <a class="primary" href="/#sortiment">Sortiment entdecken</a></div>`;
      else controls.innerHTML = nextCursor ? '<button type="button" class="orders-secondary" data-orders-more>Weitere Bestellungen laden</button>' : '';
      if (cursor) {
        live.textContent = `${added} weitere ${added === 1 ? 'Bestellung geladen' : 'Bestellungen geladen'}.`;
        const firstNew = added ? list.children.item(list.children.length - added) : undefined;
        if (firstNew instanceof HTMLElement) {
          firstNew.tabIndex = -1;
          firstNew.focus({ preventScroll: true });
        }
      }
    } catch {
      if (run !== generation) return;
      controls.innerHTML = '<div class="orders-error" role="alert"><p>Die Bestellungen konnten gerade nicht geladen werden.</p><button type="button" class="orders-secondary" data-orders-retry>Erneut versuchen</button></div>';
    } finally {
      if (run === generation) {
        loading = false;
        history.setAttribute('aria-busy', 'false');
      }
    }
  }

  async function recoverAndLoad() {
    if (recovering) return;
    recovering = true;
    recoveryNote.hidden = true;
    try { await recoverSavedOrder(); }
    catch { recoveryNote.hidden = false; }
    finally { recovering = false; }
    await load();
  }

  page.addEventListener('click', event => {
    const button = (event.target as Element).closest('button');
    if (!button) return;
    if (button.hasAttribute('data-orders-more') && nextCursor) void load(nextCursor);
    else if (button.hasAttribute('data-orders-retry')) void load(retryCursor);
    else if (button.hasAttribute('data-orders-retry-recovery')) void recoverAndLoad();
  });

  input.addEventListener('input', () => {
    input.removeAttribute('aria-invalid');
    result.textContent = '';
  });
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (submit.disabled || anonymous) return;
    const reference = input.value.trim().toUpperCase();
    if (!isReference(reference)) {
      result.textContent = 'Gib TEST- gefolgt von 16 Ziffern oder Buchstaben von A bis F ein.';
      input.setAttribute('aria-invalid', 'true');
      input.focus();
      return;
    }
    submit.disabled = true;
    input.readOnly = true;
    result.textContent = 'Bestellung wird zugeordnet …';
    try {
      const response = await fetch('/api/checkout/orders/recover', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reference }), signal: AbortSignal.timeout(15000),
      });
      if (response.status === 401) { showSignIn(); return; }
      if (response.status === 404) {
        result.textContent = 'Diese Bestellung konnte deinem Konto nicht zugeordnet werden. Prüfe die Bestellnummer auf dem Beleg.';
        return;
      }
      if (!response.ok) throw new Error();
      input.value = '';
      result.textContent = 'Die Bestellung ist deinem Konto zugeordnet.';
      await load();
    } catch {
      result.textContent = 'Die Zuordnung ist gerade nicht möglich. Versuche es erneut.';
    } finally { submit.disabled = false; input.readOnly = false; }
  });
  void recoverAndLoad();
}
