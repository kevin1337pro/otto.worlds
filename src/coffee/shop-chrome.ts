export const ordersPath = '/meine-bestellungen/';

export function shopHeader(tools: string, ordersPage = false) {
  const shop = ordersPage ? '/' : '';
  return `<header class="mast">
    <a class="sig" href="/" aria-label="OTTO World, Startseite"><img src="/brand/otto.svg" width="104" height="36" alt="OTTO"></a>
    <nav aria-label="Hauptnavigation">
      <a href="${shop}#showrooms"${ordersPage ? '' : ' aria-current="page"'}>3D-Store</a><a href="${shop}#sortiment">Produkte</a>
      <a href="${ordersPath}"${ordersPage ? ' aria-current="page"' : ''}>Meine Bestellungen</a>
    </nav>
    <div class="header-tools">${tools}</div></header>`;
}

export const shopFooter = '<footer><strong>OTTO World</strong><span>Unabhängiger Testshop · Preise, Zahlung und Versand sind simuliert.</span></footer>';
