import './atelier.css';
import './storefront.css';
import './world.css';
import { icon } from '../ui/icons';
import { shopFooter, shopHeader } from './shop-chrome';
import { mountOrders, ordersMarkup } from './orders';

const root = document.querySelector<HTMLElement>('#atelier')!;
const cartLink = `<a class="header-cart" href="/#warenkorb" aria-label="Warenkorb öffnen">${icon('ShoppingCart', 22)} Warenkorb</a>`;
root.innerHTML = `${shopHeader(cartLink, true)}<main>${ordersMarkup}</main>${shopFooter}`;
mountOrders(root.querySelector('main')!);
