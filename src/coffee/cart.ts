import './cart.css';
import { deliveryChoices, hasTestPrice, shippingCents, testPrices, type CartLine } from '../data/checkout';
import { byId } from '../data/store';
import { icon } from '../ui/icons';
import { cartStorageKey as storageKey } from './recover-orders';
import { ordersPath } from './shop-chrome';

type Delivery = keyof typeof deliveryChoices;
type Payment = 'approved' | 'declined';
type Screen = 'cart' | 'options' | 'review' | 'retry' | 'receipt';

// A token identifies one unit even if that SKU is removed and later added again.
interface Unit { id: string; token: string }
interface Draft { units: Unit[]; delivery: Delivery; payment: Payment }
interface Attempt extends Draft { attemptId: string; expectedTotalCents: number }
interface Receipt { attemptId: string; reference: string; totalCents: number; count: number }
interface Basket { units: Unit[]; pending?: Attempt; receipt?: Receipt }

const currency = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' });
const euros = (cents: number) => currency.format(cents / 100);
const note = 'Im Testshop werden Zahlung und Versand simuliert.';
const uuidPattern = /^[a-f\d]{8}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{12}$/i;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function readUnits(raw: unknown) {
  const units: Unit[] = [];
  if (!Array.isArray(raw)) return units;
  const seen = new Set<string>();
  const counts = new Map<string, number>();
  for (const unit of raw) {
    if (!isRecord(unit) || typeof unit.id !== 'string' || !hasTestPrice(unit.id) ||
        typeof unit.token !== 'string' || !uuidPattern.test(unit.token) || seen.has(unit.token)) continue;
    const count = counts.get(unit.id) ?? 0;
    if (count === 99) continue;
    seen.add(unit.token);
    counts.set(unit.id, count + 1);
    units.push({ id: unit.id, token: unit.token });
  }
  return units;
}

function readBasket(raw: string | null): Basket {
  const data: unknown = raw ? JSON.parse(raw) : {};
  if (!isRecord(data)) return { units: [] };
  const basket: Basket = { units: readUnits(data.units) };
  const p = data.pending;
  if (isRecord(p) && typeof p.attemptId === 'string' && uuidPattern.test(p.attemptId) &&
      (p.delivery === 'hamburg' || p.delivery === 'berlin') && (p.payment === 'approved' || p.payment === 'declined') &&
      typeof p.expectedTotalCents === 'number' && Number.isSafeInteger(p.expectedTotalCents)) {
    const units = readUnits(p.units);
    if (units.length) basket.pending = { units, attemptId: p.attemptId, delivery: p.delivery, payment: p.payment, expectedTotalCents: p.expectedTotalCents };
  }
  const r = data.receipt;
  if (isRecord(r) && typeof r.attemptId === 'string' && uuidPattern.test(r.attemptId) &&
      typeof r.reference === 'string' && r.reference.length <= 100 && typeof r.totalCents === 'number' &&
      Number.isSafeInteger(r.totalCents) && typeof r.count === 'number' && Number.isSafeInteger(r.count)) {
    basket.receipt = { attemptId: r.attemptId, reference: r.reference, totalCents: r.totalCents, count: r.count };
  }
  return basket;
}

function summarize(units: Unit[]): CartLine[] {
  const quantities = new Map<string, number>();
  for (const { id } of units) quantities.set(id, (quantities.get(id) ?? 0) + 1);
  return [...quantities].map(([id, quantity]) => ({ id, quantity }));
}

function subtotal(units: Unit[]) {
  return units.reduce((sum, unit) => sum + testPrices[unit.id], 0);
}

function safe(text: string) {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export function addCartButton(id: string, className = '') {
  const item = byId.get(id);
  if (!item || !hasTestPrice(id)) return '';
  return `<button type="button" class="cart-add ${safe(className)}" data-cart-add="${safe(id)}"
    aria-label="${safe(item.name)} in den Warenkorb legen">${icon('ShoppingBag', 16)}<span>In den Warenkorb</span></button>`;
}

export const cartMarkup = `<dialog id="cart-drawer" aria-labelledby="cart-title">
  <header class="cart-head"><div><p class="cart-kicker">OTTO World · Testshop</p>
  <h2 id="cart-title" tabindex="-1">Warenkorb</h2></div>
  <button type="button" class="round" data-cart-close aria-label="Warenkorb schließen">${icon('X', 20)}</button></header>
  <div class="cart-body"></div><p class="sr-only" role="status" data-cart-announce></p>
</dialog><p class="sr-only" role="status" data-cart-page-status></p>`;

export function mountCart(root: HTMLElement) {
  const drawer = root.querySelector<HTMLDialogElement>('#cart-drawer')!;
  const body = drawer.querySelector<HTMLElement>('.cart-body')!;
  const title = drawer.querySelector<HTMLElement>('#cart-title')!;
  const statuses = root.querySelectorAll<HTMLElement>('[data-cart-announce], [data-cart-page-status]');
  let basket: Basket = { units: [] };
  let screen: Screen = 'cart';
  let draft: Draft | undefined;
  let submitting = false;
  let notice = '';
  let returnTo: HTMLElement | null = null;
  let lastPendingId: string | undefined;
  let storageAvailable = true;
  const feedback = new WeakMap<HTMLButtonElement, ReturnType<typeof setTimeout>>();

  function refreshBasket() {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw !== null || storageAvailable) basket = readBasket(raw);
    } catch { storageAvailable = false; }
  }

  // Read, modify and write under one origin-wide lock to keep tabs from overwriting one another.
  async function changeBasket<T>(change: (state: Basket) => T): Promise<T> {
    const update = () => {
      refreshBasket();
      const result = change(basket);
      try { localStorage.setItem(storageKey, JSON.stringify(basket)); storageAvailable = true; }
      catch { storageAvailable = false; }
      updateCounts();
      return result;
    };
    return navigator.locks ? navigator.locks.request(storageKey, update) : update();
  }

  function updateCounts() {
    const count = basket.units.length;
    const label = `Warenkorb öffnen, ${count} Artikel`;
    root.querySelectorAll<HTMLElement>('[data-cart-count]').forEach(node => {
      if (node.textContent !== String(count)) node.textContent = String(count);
    });
    root.querySelectorAll<HTMLElement>('[data-cart-open]').forEach(node => {
      if (node.getAttribute('aria-label') !== label) node.setAttribute('aria-label', label);
    });
  }

  function announce(text: string) {
    for (const status of statuses) status.textContent = text;
    // A lower-level modal makes the page-level status region inert.
    const activeDialog = document.activeElement?.closest('dialog[open]');
    if (activeDialog && activeDialog !== drawer) {
      let status = activeDialog.querySelector<HTMLElement>('.cart-modal-status');
      if (!status) {
        status = document.createElement('span');
        status.className = 'sr-only cart-modal-status';
        status.setAttribute('role', 'status');
        activeDialog.append(status);
      }
      status.textContent = text;
    }
  }

  function totals(units: Unit[]) {
    const amount = subtotal(units);
    return `<dl class="cart-totals"><div><dt>Zwischensumme</dt><dd>${euros(amount)}</dd></div>
      <div><dt>Versand · Deutschland</dt><dd>${euros(shippingCents)}</dd></div>
      <div class="cart-total"><dt>Gesamtbetrag</dt><dd>${euros(amount + shippingCents)}</dd></div></dl>`;
  }

  function lines(units: Unit[], editable: boolean) {
    return `<ul class="cart-lines">${summarize(units).map(({ id, quantity }) => {
      const item = byId.get(id)!;
      return `<li><img width="74" height="62" src="/catalog/${id}.webp" alt="">
        <div class="cart-product"><small>${safe(item.maker)}</small><strong>${safe(item.name)}</strong>
        <span>${editable ? 'Stückpreis ' : quantity + ' × '}${euros(testPrices[id])}</span>
        ${editable ? `<div class="cart-quantity">
          <button type="button" data-cart-less="${id}" aria-label="Einmal ${safe(item.name)} abziehen">${icon('Minus', 14)}</button>
          <span aria-label="Menge">${quantity}</span>
          <button type="button" data-cart-more="${id}" aria-label="Einmal ${safe(item.name)} hinzufügen" ${quantity === 99 ? 'disabled' : ''}>${icon('Plus', 14)}</button>
          </div>` : ''}</div>
        <div class="cart-line-end"><strong>${euros(testPrices[id] * quantity)}</strong>
        ${editable ? `<button type="button" data-cart-remove="${id}" aria-label="${safe(item.name)} aus dem Warenkorb entfernen">${icon('Trash2', 17)}</button>` : ''}</div></li>`;
    }).join('')}</ul>`;
  }

  function address(choice: Delivery) {
    const location = deliveryChoices[choice];
    return `${location.name} · ${location.street} · ${location.city}`;
  }

  const paymentText = (payment: Payment) => payment === 'approved' ? 'Freigabe simulieren' : 'Ablehnung simulieren';

  function optionsForm(current: Draft) {
    return `<div class="cart-progress">Schritt 1 von 2</div>
      <fieldset class="cart-options"><legend>Musteradresse</legend>
      ${(Object.keys(deliveryChoices) as Delivery[]).map(key => {
        const d = deliveryChoices[key];
        return `<label><input type="radio" name="cart-delivery" value="${key}" ${key === current.delivery ? 'checked' : ''}>
          <span><strong>${key === 'berlin' ? 'Berlin' : 'Hamburg'}</strong><small>${d.name} · ${d.street} · ${d.city}</small></span></label>`;
      }).join('')}</fieldset>
      <fieldset class="cart-options"><legend>Demo-Zahlung</legend>
        ${(['approved', 'declined'] as const).map(method => `<label>
          <input type="radio" name="cart-payment" value="${method}" ${method === current.payment ? 'checked' : ''}>
          <span><strong>${paymentText(method)}</strong><small>Testkarte · ${method === 'approved' ? 'Zahlung erfolgreich' : 'Zahlung abgelehnt'}</small></span></label>`).join('')}</fieldset>
      <div class="cart-actions"><button type="button" class="primary" data-cart-review>Weiter zur Übersicht</button>
      <button type="button" class="cart-link" data-cart-show>Zurück zum Warenkorb</button></div>`;
  }

  function review(current: Draft) {
    return `<div class="cart-progress">Schritt 2 von 2</div>
      ${lines(current.units, false)}
      <dl class="cart-review"><div><dt>Musteradresse</dt><dd>${address(current.delivery)}</dd></div>
      <div><dt>Demo-Zahlung</dt><dd>${paymentText(current.payment)}</dd></div></dl>
      ${totals(current.units)}
      <div class="cart-actions"><button type="button" class="primary" data-cart-pay ${submitting ? 'disabled' : ''}>${submitting ? 'Testzahlung läuft …' : 'Testbestellung bezahlen'}</button>
      <button type="button" class="cart-link" data-cart-edit ${submitting ? 'disabled' : ''}>Auswahl ändern</button></div>`;
  }

  function retry(pending: Attempt) {
    return `<p>Die Bestätigung für deine Testbestellung steht noch aus. Rufe das Ergebnis für denselben Vorgang erneut ab.</p>
      ${lines(pending.units, false)}
      <div class="cart-summary-row"><span>Testbetrag</span><strong>${euros(pending.expectedTotalCents)}</strong></div>
      <div class="cart-actions"><button class="primary" type="button" data-cart-retry ${submitting ? 'disabled' : ''}>${submitting ? 'Ergebnis wird abgerufen …' : 'Ergebnis erneut abrufen'}</button>
      <button type="button" class="cart-link" data-cart-close>Schließen</button></div>`;
  }

  function render(focusHeading = false) {
    const names: Record<Screen, string> = { cart: 'Warenkorb', options: 'Lieferung & Zahlung', review: 'Bestellung prüfen', retry: 'Testzahlung prüfen', receipt: 'Bestellung bestätigt' };
    title.textContent = names[screen];
    if (!drawer.open && !focusHeading) return;
    let content = '';
    if (screen === 'options' && draft) content = optionsForm(draft);
    else if (screen === 'review' && draft) content = review(draft);
    else if (screen === 'retry' && basket.pending) content = retry(basket.pending);
    else if (screen === 'receipt' && basket.receipt) {
      const r = basket.receipt;
      content = `<div class="cart-confirm-icon">${icon('Check', 26)}</div><p>Deine Testzahlung war erfolgreich.</p>
        <dl class="cart-review"><div><dt>Bestellnummer</dt><dd class="cart-ref">${safe(r.reference)}</dd></div>
        <div><dt>Artikel</dt><dd>${r.count}</dd></div><div><dt>Simuliert bezahlt</dt><dd>${euros(r.totalCents)}</dd></div></dl>
        <div class="cart-actions"><a class="primary" href="${ordersPath}">Meine Bestellungen</a>
        <button type="button" class="cart-link" data-cart-browse>Zum Sortiment</button>
        ${basket.units.length ? '<button type="button" class="cart-link" data-cart-show>Weitere Artikel im Warenkorb ansehen</button>' : ''}</div>`;
    } else {
      screen = 'cart'; title.textContent = names.cart;
      content = basket.units.length ? `${lines(basket.units, true)}${totals(basket.units)}
        <div class="cart-actions"><button type="button" class="primary" data-cart-checkout>Zur Testkasse</button>
        <button type="button" class="cart-link" data-cart-close>Weiter einkaufen</button></div>`
        : `<div class="cart-empty">${icon('ShoppingBag', 38)}<h3>Dein Warenkorb ist leer</h3><p>Wähle deine Artikel in den Showrooms oder im Sortiment aus.</p>
        <button type="button" class="primary" data-cart-browse>Sortiment entdecken</button></div>`;
    }
    if (screen === 'cart') content += `<a class="cart-link cart-history-link" href="${ordersPath}">Meine Bestellungen</a>`;
    body.innerHTML = `<p class="cart-demo">${note}</p>${notice ? `<p class="cart-notice" role="alert">${safe(notice)}</p>` : ''}${content}`;
    updateCounts();
    if (focusHeading) {
      body.scrollTop = 0;
      title.focus({ preventScroll: true });
    }
  }

  function openCart(trigger: HTMLElement) {
    refreshBasket();
    returnTo = trigger;
    notice = '';
    screen = basket.pending ? 'retry' : 'cart';
    lastPendingId = basket.pending?.attemptId;
    if (!drawer.open) drawer.showModal();
    render(true);
  }

  async function adjust(id: string, delta: number | 'remove') {
    if (!hasTestPrice(id) || !byId.has(id)) return false;
    return changeBasket(state => {
      const match = state.units.filter(u => u.id === id);
      if (delta === 'remove') state.units = state.units.filter(u => u.id !== id);
      else if (delta === 1 && match.length < 99) state.units.push({ id, token: crypto.randomUUID() });
      else if (delta === -1 && match.length) state.units.splice(state.units.indexOf(match[match.length - 1]), 1);
      else return false;
      return true;
    });
  }

  function afterStorage() {
    refreshBasket(); updateCounts();
    if (!drawer.open || submitting) return;
    if (basket.pending) { screen = 'retry'; lastPendingId = basket.pending.attemptId; }
    else if (screen === 'retry') screen = lastPendingId === basket.receipt?.attemptId ? 'receipt' : 'cart';
    if (screen === 'cart' || screen === 'retry' || screen === 'receipt') render();
  }

  function validReceipt(data: unknown, p: Attempt, items: CartLine[]) {
    if (!isRecord(data) || data.status !== 'paid_demo' || data.mode !== 'demo' || typeof data.reference !== 'string' ||
      !data.reference.trim() || data.reference.length > 100 || data.totalCents !== p.expectedTotalCents ||
      data.shippingCents !== shippingCents || data.subtotalCents !== p.expectedTotalCents - shippingCents ||
      !Array.isArray(data.items) || data.items.length !== items.length) return;
    const matches = data.items.every(row => isRecord(row) && items.some(item => item.id === row.id && item.quantity === row.quantity));
    if (matches && new Set(data.items.map(row => row.id)).size === items.length) return data.reference;
  }

  async function submit() {
    if (submitting) return;
    const current = draft;
    submitting = true;
    notice = '';
    render();
    let attempt: Attempt | undefined;
    try {
      attempt = await changeBasket(state => {
        if (state.pending) return state.pending;
        if (screen !== 'review' || !current?.units.length) return;
        const tokens = new Set(state.units.map(unit => unit.token));
        if (!current.units.every(unit => tokens.has(unit.token))) return;
        return state.pending = { ...current, attemptId: crypto.randomUUID(), expectedTotalCents: subtotal(current.units) + shippingCents };
      });
      if (!attempt) {
        screen = 'cart';
        notice = 'Dein Warenkorb hat sich geändert. Prüfe die Mengen vor dem nächsten Schritt.';
        return;
      }
      lastPendingId = attempt.attemptId;
      if (!storageAvailable) {
        await changeBasket(state => { if (state.pending?.attemptId === attempt!.attemptId) delete state.pending; });
        screen = 'cart';
        notice = 'Aktiviere den Websitespeicher und versuche es erneut. So bleibt deine Testbestellung beim Neuladen erhalten.';
        return;
      }
      const { attemptId, expectedTotalCents, delivery, payment } = attempt;
      const items = summarize(attempt.units);
      const response = await fetch('/api/checkout/order', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ attemptId, expectedTotalCents, delivery, payment, items }),
        signal: AbortSignal.timeout(20000),
      });
      const data: unknown = await response.json();
      const reference = response.ok && validReceipt(data, attempt, items);
      if (reference) {
        const ordered = new Set(attempt.units.map(unit => unit.token));
        await changeBasket(state => {
          if (state.pending?.attemptId !== attemptId) return;
          state.units = state.units.filter(unit => !ordered.has(unit.token));
          delete state.pending;
          state.receipt = { attemptId, reference, totalCents: expectedTotalCents, count: ordered.size };
        });
        screen = basket.receipt?.attemptId === attemptId ? 'receipt' : 'cart';
        draft = undefined;
        return;
      }
      if ([400, 402, 409, 422].includes(response.status) && isRecord(data) && typeof data.code === 'string') {
        await changeBasket(state => { if (state.pending?.attemptId === attemptId) delete state.pending; });
        if (basket.receipt?.attemptId === attemptId) { screen = 'receipt'; return; }
        if (response.status === 402) {
          screen = 'options';
          draft = { units: [...attempt.units], delivery, payment };
          notice = 'Die Testkarte wurde abgelehnt. Wähle „Freigabe simulieren“, um die Bestellung erneut zu prüfen.';
        } else {
          screen = 'cart';
          notice = 'Die Bestellung konnte mit diesen Angaben nicht bestätigt werden. Prüfe deinen Warenkorb erneut.';
        }
        return;
      }
      throw new Error('Unconfirmed test order');
    } catch {
      refreshBasket();
      if (basket.pending) {
        screen = 'retry';
        notice = 'Der Shop konnte das Zahlungsergebnis noch nicht bestätigen.';
      } else if (attempt && basket.receipt?.attemptId === attempt.attemptId) screen = 'receipt';
      else {
        screen = 'cart';
        notice = 'Die Testkasse ist gerade nicht erreichbar. Deine Artikel bleiben im Warenkorb.';
      }
    } finally { submitting = false; render(drawer.open); }
  }

  root.addEventListener('click', async event => {
    const button = (event.target as Element).closest<HTMLButtonElement>('button');
    if (!button) return;
    if (button.dataset.cartAdd) {
      const id = button.dataset.cartAdd;
      if (!hasTestPrice(id)) return;
      const added = await adjust(id, 1);
      const count = basket.units.filter(unit => unit.id === id).length;
      announce(added ? `${byId.get(id)!.name} hinzugefügt, Menge ${count}.` : 'Die maximale Menge von 99 ist erreicht.');
      clearTimeout(feedback.get(button));
      button.innerHTML = icon('Check', 16) + '<span>' + (added ? 'Hinzugefügt' : 'Max. 99') + '</span>';
      feedback.set(button, setTimeout(() => { button.innerHTML = icon('ShoppingBag', 16) + '<span>In den Warenkorb</span>'; }, 1400));
      return;
    }
    if (button.hasAttribute('data-cart-open')) { openCart(button); return; }
    if (!drawer.contains(button)) return;
    if (button.hasAttribute('data-cart-close')) { drawer.close(); return; }
    if (button.hasAttribute('data-cart-browse')) {
      returnTo = null;
      root.querySelectorAll<HTMLDialogElement>('dialog[open]').forEach(dialog => dialog.close());
      const shelf = root.querySelector<HTMLElement>('#sortiment');
      shelf?.scrollIntoView(); shelf?.querySelector<HTMLElement>('h2')?.focus({ preventScroll: true });
      return;
    }
    if (submitting) return;
    const id = button.dataset.cartLess || button.dataset.cartMore || button.dataset.cartRemove;
    if (id) {
      const attr = button.dataset.cartMore ? 'data-cart-more' : button.dataset.cartLess ? 'data-cart-less' : 'data-cart-remove';
      await adjust(id, attr === 'data-cart-more' ? 1 : attr === 'data-cart-less' ? -1 : 'remove');
      render();
      const next = body.querySelector<HTMLButtonElement>(`[${attr}="${CSS.escape(id)}"]:not(:disabled)`) ?? body.querySelector<HTMLButtonElement>('button:not(:disabled)');
      next?.focus({ preventScroll: true });
      announce(`${byId.get(id)!.name}, Menge ${basket.units.filter(unit => unit.id === id).length}.`);
      return;
    }
    if (button.hasAttribute('data-cart-pay') || button.hasAttribute('data-cart-retry')) { await submit(); return; }
    notice = '';
    if (button.hasAttribute('data-cart-checkout')) {
      refreshBasket();
      if (basket.pending) screen = 'retry';
      else if (basket.units.length) { draft = { units: [...basket.units], delivery: 'berlin', payment: 'approved' }; screen = 'options'; }
      else screen = 'cart';
    } else if (button.hasAttribute('data-cart-show')) screen = 'cart';
    else if (button.hasAttribute('data-cart-edit')) screen = 'options';
    else if (button.hasAttribute('data-cart-review') && draft) screen = 'review';
    else return;
    render(true);
  });

  drawer.addEventListener('change', event => {
    const input = event.target as HTMLInputElement;
    if (!draft) return;
    if (input.name === 'cart-delivery' && (input.value === 'berlin' || input.value === 'hamburg')) draft.delivery = input.value;
    if (input.name === 'cart-payment' && (input.value === 'approved' || input.value === 'declined')) draft.payment = input.value;
    if (notice) { notice = ''; body.querySelector('.cart-notice')?.remove(); }
  });
  drawer.addEventListener('click', event => {
    if (event.target !== drawer) return;
    const r = drawer.getBoundingClientRect();
    if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) drawer.close();
  });
  drawer.addEventListener('close', () => { if (!drawer.open && returnTo?.isConnected) returnTo.focus({ preventScroll: true }); });
  window.addEventListener('storage', event => { if (event.key === storageKey || event.key === null) afterStorage(); });
  const observer = new MutationObserver(records => {
    if (records.some(record => Array.from(record.addedNodes).some(node => node instanceof Element &&
        (node.matches('[data-cart-count],[data-cart-open]') || node.querySelector('[data-cart-count],[data-cart-open]'))))) updateCounts();
  });
  observer.observe(root, { subtree: true, childList: true });
  refreshBasket();
  updateCounts();
  return { updateCounts };
}
