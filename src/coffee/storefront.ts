import { icon } from '../ui/icons';
import { byId, departmentOf, departmentNames, inventory, offerFor, ottoLink, selectItems, type Department, type Sort, type StoreItem, type World } from '../data/store';
import { ottoOffers } from '../data/otto-offers';
import { addCartButton } from './cart';
import { testPrices, hasTestPrice, shippingCents } from '../data/checkout';

const money = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' });
const shoppingKey = 'phinix.spatial.einkaufsliste.v1';
export const photo = (p: StoreItem) => 'ottoUrl' in p ? '/catalog/otto-originals/'+p.id+'.jpg' : ottoOffers[p.id]?.image ?? '/catalog/' + p.id + '.webp';

export function offerLink(p: StoreItem, className: string) {
  const link=ottoLink(p);
  if(link) return `<a class="${className} original-link" href="${link}" target="_blank" rel="noopener noreferrer">Original auf otto.de ansehen ${icon('ArrowUpRight',16)}</a>`;
  if ('similarAtOtto' in p) return `<a class="${className}" href="${p.similarAtOtto}" target="_blank" rel="noopener noreferrer">Ähnliche Produkte auf otto.de ${icon('ArrowUpRight',15)}</a>`;
  const offer = offerFor(p);
  if (!offer) return '';
  return `<a class="${className}" href="${offer.url}" target="_blank" rel="noopener noreferrer"
    aria-label="${p.name} bei ${offer.merchant} ansehen (öffnet in neuem Tab)">Produktseite bei ${offer.merchant}</a>`;
}

export function priceText(p: StoreItem) {
  return hasTestPrice(p.id) ? money.format(testPrices[p.id] / 100) : 'comparisonOnly' in p ? 'Vergleich' : 'Ausstellungsstück';
}

export function unitPrice(p: StoreItem) {
  return 'litres' in p && p.litres && hasTestPrice(p.id)
    ? `<small class="unit-price">${money.format(testPrices[p.id] / 100 / p.litres)}/l</small>` : '';
}

function loadSaved(): Set<string> {
  try {
    const ids: unknown = JSON.parse(localStorage.getItem(shoppingKey) || '[]');
    return new Set(Array.isArray(ids) ? ids.filter((id): id is string => typeof id === 'string' && byId.has(id)) : []);
  } catch { return new Set(); }
}

function favoriteButton(p: StoreItem, withText = false) {
  return `<button type="button" class="${withText ? 'save-detail' : 'save-item'}" data-save="${p.id}" aria-pressed="false"
    aria-label="${p.name} merken">${icon('Heart', 19)}${withText ? '<span>Merken</span>' : ''}</button>`;
}

export const detailFavorite = (p: StoreItem) => favoriteButton(p, true);
export function compactProduct(p: StoreItem) {
  return `<button class="item-row" data-product="${p.id}"><img width="74" height="56" alt="" src="${photo(p)}">
    <span class="item-titles"><small>${p.maker}</small><strong>${p.name}</strong><span>${p.kind}</span></span>${icon('Box', 16)}</button>`;
}
function productCard(p: StoreItem) {
  const sellable = hasTestPrice(p.id);
  return `<article class="product-card">
    <div class="card-photo"><button data-product="${p.id}" aria-label="${p.maker} ${p.name} in 3D ansehen" ${ottoLink(p)?'class="otto-card"':''}>
      <img src="${photo(p)}" alt="" width="640" height="480" loading="lazy" decoding="async"></button>${favoriteButton(p)}</div>
    <div class="card-info"><span class="card-maker">${p.maker}</span>
      <h3><button data-product="${p.id}">${p.name}</button></h3><p class="card-kind">${p.kind}</p>
      <div class="card-commerce"><div><strong>${priceText(p)}</strong>${unitPrice(p)}<small>${sellable ? 'Testpreis' : departmentNames[departmentOf(p)]}</small></div>
      ${sellable ? addCartButton(p.id, 'buy-small') : `<button class="buy-small" data-product="${p.id}">3D-Ansicht ${icon('Box', 16)}</button>`}</div>
    </div></article>`;
}

export const catalogMarkup = `<section class="shop-shelf" id="sortiment" aria-labelledby="shelf-heading">
  <div class="shelf-heading"><div><h2 id="shelf-heading">Alle Produkte</h2><span class="catalog-count" aria-live="polite"></span></div>
    <div class="rail-tools"><a href="#sortiment">Alle Produkte</a>
      <button data-slide="-1" aria-label="Vorherige Produkte">${icon('ChevronLeft',20)}</button>
      <button data-slide="1" aria-label="Nächste Produkte">${icon('ChevronRight',20)}</button>
    </div>
    <label class="sorting"><span>Sortieren</span><select id="sort-order" aria-label="Artikel sortieren">
      <option value="featured">Empfohlen</option><option value="price">Preis aufsteigend</option><option value="name">Name A–Z</option></select></label></div>
  <div class="department-tabs" role="group" aria-label="Sortiment nach Abteilung filtern">
    ${Object.entries(departmentNames).map(([id, name]) => `<button data-department="${id}" aria-pressed="${id === 'all'}">${name}</button>`).join('')}
  </div>
  <div id="product-grid"></div>
  <p class="price-note">Testpreise zzgl. ${money.format(shippingCents / 100)} Versand pro Bestellung. Die Wohnloft-Produkte sind Konzeptmodelle.</p>
</section>`;

export const savedMarkup = `<dialog id="saved-list" aria-labelledby="saved-title"><header class="drawer-header">
  <h2 id="saved-title">Einkaufsliste</h2><button class="round" data-close aria-label="Einkaufsliste schließen">${icon('X')}</button></header>
  <div class="saved-body"></div></dialog><div class="sr-only" role="status" id="store-status"></div>`;

export function mountStore(root: HTMLElement) {
  let department: Department = 'all';
  let saved = loadSaved();
  const search = root.querySelector<HTMLInputElement>('#store-search')!;
  const sort = root.querySelector<HTMLSelectElement>('#sort-order')!;
  const drawer = root.querySelector<HTMLDialogElement>('#saved-list')!;
  const grid = root.querySelector<HTMLElement>('#product-grid')!;
  const section = root.querySelector<HTMLElement>('#sortiment')!;
  const heading = section.querySelector<HTMLElement>('h2')!;
  const prev = section.querySelector<HTMLButtonElement>('[data-slide="-1"]')!;
  const next = section.querySelector<HTMLButtonElement>('[data-slide="1"]')!;
  const showroomsLink = root.querySelector<HTMLElement>('nav a[href="#showrooms"]')!;
  const productsLink = root.querySelector<HTMLElement>('nav a[href="#sortiment"]')!;

  function setLayout(highlights: boolean) {
    section.classList.toggle('highlights', highlights);
    const active = highlights ? showroomsLink : productsLink;
    for (const link of [showroomsLink, productsLink]) {
      if (link === active) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    }
    grid.scrollLeft = 0;
  }

  function setRailButtons() {
    prev.disabled = grid.scrollLeft < 2;
    next.disabled = grid.scrollLeft + grid.clientWidth >= grid.scrollWidth - 2;
  }
  grid.addEventListener('scroll', setRailButtons, { passive: true });
  new ResizeObserver(setRailButtons).observe(grid);
  function showHighlights(world: World | 'atrium', label: string) {
    search.value = '';
    department = world==='atrium'?'otto':world;
    setLayout(true);
    heading.textContent = world==='atrium'?'Highlights bei OTTO':'Highlights ' + label;
    grid.innerHTML = (world==='atrium'?selectItems('otto','','featured'):inventory[world]).map(productCard).join('');
    root.querySelector('.price-note')!.removeAttribute('hidden');
    setRailButtons();
    updateButtons();
  }

  function updateButtons() {
    root.querySelectorAll<HTMLButtonElement>('[data-save]').forEach(button => {
      const item = byId.get(button.dataset.save!);
      if (!item) return;
      const active = saved.has(item.id);
      button.setAttribute('aria-pressed', String(active));
      button.setAttribute('aria-label', item.name + (active ? ' von der Einkaufsliste entfernen' : ' merken'));
      button.title = button.getAttribute('aria-label')!;
      const text = button.querySelector('span');
      if (text) text.textContent = active ? 'Gemerkt' : 'Merken';
    });
    const counter = root.querySelector<HTMLElement>('[data-saved-count]')!;
    counter.textContent = String(saved.size);
    counter.hidden = !saved.size;
    root.querySelector('[data-saved-open]')!.setAttribute('aria-label', `Einkaufsliste öffnen, ${saved.size} Artikel`);
  }

  function renderCatalog() {
    setLayout(false);
    heading.textContent = search.value.trim() ? 'Suchergebnisse' : department==='otto'?'Produkte bei OTTO':'Alle Produkte';
    const matches = selectItems(department, search.value, sort.value as Sort);
    grid.innerHTML = matches.length ? matches.map(productCard).join('') :
      '<div class="no-results"><h3>Keine passenden Artikel</h3><p>Versuche einen anderen Suchbegriff oder zeige das gesamte Sortiment.</p><button class="text-action" data-clear>Alle Artikel anzeigen</button></div>';
    root.querySelector('.catalog-count')!.textContent = `${matches.length} Artikel`;
    root.querySelector('.price-note')!.toggleAttribute('hidden', !matches.length);
    root.querySelectorAll<HTMLButtonElement>('[data-department]').forEach(b =>
      b.setAttribute('aria-pressed', String(b.dataset.department === department)));
    updateButtons();
  }

  function renderSaved() {
    const body = drawer.querySelector('.saved-body')!;
    const items = [...saved].map(id => byId.get(id)!).filter(Boolean);
    body.innerHTML = items.length ? `<p>Übernimm deine gemerkten Artikel in den gemeinsamen Warenkorb.</p>
      <ul>${items.map(p => `<li><div class="saved-item">${compactProduct(p)}<button class="remove-saved" data-save="${p.id}"
        aria-label="${p.name} entfernen">${icon('Trash2', 17)}</button></div>
        <div class="saved-offer"><div><strong>${priceText(p)}</strong>${unitPrice(p)}<small>${hasTestPrice(p.id) ? 'Testpreis' : departmentNames[departmentOf(p)]}</small></div>${addCartButton(p.id, 'buy-small')}</div></li>`).join('')}</ul><button class="primary list-cart-open" data-cart-open>${icon('ShoppingBag', 18)} Warenkorb öffnen</button>` :
      `<div class="empty-list">${icon('Heart', 35)}<h3>Deine Einkaufsliste ist leer</h3><p>Tippe am Artikel auf das Herz, um ihn hier zu speichern.</p>
        <button class="primary" data-browse>Sortiment entdecken</button></div>`;
    updateButtons();
  }

  function setDepartment(next: Department) {
    department = next;
    renderCatalog();
  }
  function openCatalog() {
    search.value = '';
    setDepartment('all');
  }
  search.addEventListener('input', () => { department = 'all'; renderCatalog(); });
  root.querySelector('form[role="search"]')!.addEventListener('submit', event => {
    event.preventDefault();
    if (section.classList.contains('highlights')) openCatalog();
    section.scrollIntoView();
    section.querySelector<HTMLElement>('h2')!.focus({ preventScroll: true });
  });
  sort.addEventListener('change', renderCatalog);
  root.addEventListener('click', event => {
    const button = (event.target as Element).closest<HTMLButtonElement>('button');
    if (!button) return;
    if (button.dataset.slide) {
      const card = grid.querySelector<HTMLElement>('.product-card');
      if (card) grid.scrollBy({ left: Number(button.dataset.slide) * (card.offsetWidth + parseFloat(getComputedStyle(grid).columnGap)), behavior: 'smooth' });
    } else if (button.dataset.department) setDepartment(button.dataset.department as Department);
    else if (button.hasAttribute('data-clear')) { search.value = ''; setDepartment('all'); }
    else if (button.hasAttribute('data-saved-open')) { renderSaved(); drawer.showModal(); }
    else if (button.hasAttribute('data-browse')) { drawer.close(); section.scrollIntoView(); }
    else if (button.dataset.save) {
      const item = byId.get(button.dataset.save);
      if (!item) return;
      const removed = saved.delete(item.id);
      if (!removed) saved.add(item.id);
      try { localStorage.setItem(shoppingKey, JSON.stringify([...saved])); } catch { /* The list remains usable in this tab. */ }
      root.querySelector('#store-status')!.textContent = item.name + (removed ? ' entfernt.' : ' gemerkt.');
      if (drawer.open) {
        const refocus = drawer.contains(button);
        renderSaved();
        if (refocus) (drawer.querySelector<HTMLButtonElement>('.remove-saved') ?? drawer.querySelector<HTMLButtonElement>('[data-close]'))?.focus();
      } else updateButtons();
    }
  });
  window.addEventListener('storage', event => {
    if (event.key !== shoppingKey && event.key !== null) return;
    saved = loadSaved();
    if (drawer.open) renderSaved(); else updateButtons();
  });
  drawer.addEventListener('click', event => {
    if (event.target !== drawer) return;
    const rect = drawer.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) drawer.close();
  });
  section.querySelector('h2')!.setAttribute('tabindex', '-1');
  return { setDepartment, updateButtons, showHighlights, openCatalog };
}
