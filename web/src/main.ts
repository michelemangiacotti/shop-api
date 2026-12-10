import './styles/app.css';
import type { CartSummary } from '../../src/cart/cart';
import { ApiError, getCart, isSessionError, logout } from './api';
import type { ViewContext } from './context';
import { hrefFor, parseRoute, type Route } from './router';
import { clearSession, getSession } from './session';
import { fragment, h, notify, pageTitle } from './ui';
import { loginView } from './views/accedi';
import { cartView } from './views/carrello';
import { catalogView } from './views/catalogo';
import { orderView, ordersView } from './views/ordini';
import { productView } from './views/prodotto';

function element(id: string): HTMLElement {
  const found = document.getElementById(id);
  if (!found) throw new Error(`Manca l'elemento #${id} in index.html`);
  return found;
}

const main = element('contenuto');
const nav = element('navigazione');

/** Numero dell'ultimo disegno: un caricamento superato da una nuova navigazione viene scartato. */
let renderId = 0;
let firstRender = true;

const ctx: ViewContext = {
  go(route) {
    const href = hrefFor(route);
    if (location.hash === href) void render();
    else location.hash = href;
  },
  reload() {
    void render();
  },
  cartChanged(summary) {
    setCartCount(summary);
  },
  fail(error) {
    if (isSessionError(error)) {
      ctx.askLogin(error.message);
      return;
    }
    notify(
      error instanceof Error ? error.message : 'Qualcosa non ha funzionato. Riprova.',
      'errore',
    );
  },
  askLogin(message) {
    if (message) notify(message);
    const current = parseRoute(location.hash);
    const returnTo = current.name === 'accedi' ? undefined : location.hash || '#/';
    ctx.go({ name: 'accedi', returnTo });
  },
};

function needsLogin(route: Route): boolean {
  return route.name === 'carrello' || route.name === 'ordini' || route.name === 'ordine';
}

function view(route: Route): Promise<Node> | Node {
  switch (route.name) {
    case 'catalogo':
      return catalogView(ctx, route.page, route.category);
    case 'prodotto':
      return productView(ctx, route.id);
    case 'carrello':
      return cartView(ctx);
    case 'ordini':
      return ordersView();
    case 'ordine':
      return orderView(ctx, route.id);
    case 'accedi':
      return loginView(ctx, route.returnTo);
    case 'sconosciuta':
      return fragment(
        h('header', { class: 'intestazione-pagina' }, pageTitle('Sentiero interrotto')),
        h('p', {}, 'Questa pagina non esiste. ', h('a', { href: '#/' }, 'Torna al catalogo')),
      );
  }
}

/** Pagina d'errore quando il contenuto non si carica (es. prodotto inesistente, API spenta). */
function errorView(error: unknown): Node {
  const notFound = error instanceof ApiError && error.status === 404;
  const message = error instanceof Error ? error.message : 'Qualcosa non ha funzionato.';
  return fragment(
    h(
      'header',
      { class: 'intestazione-pagina' },
      pageTitle(notFound ? 'Non trovato' : 'Errore di caricamento'),
    ),
    h('p', { class: 'errore-pagina' }, message),
    h(
      'p',
      {},
      notFound
        ? h('a', { href: '#/' }, 'Torna al catalogo')
        : h(
            'button',
            { type: 'button', class: 'bottone', onclick: () => void render() },
            'Riprova',
          ),
    ),
  );
}

async function render(): Promise<void> {
  const id = ++renderId;
  const route = parseRoute(location.hash);
  updateNav(route);

  if (needsLogin(route) && !getSession()) {
    ctx.askLogin('Accedi per vedere il carrello e i tuoi ordini.');
    return;
  }

  main.setAttribute('aria-busy', 'true');
  let content: Node;
  try {
    content = await view(route);
  } catch (error) {
    if (isSessionError(error)) {
      if (id === renderId) ctx.askLogin(error.message);
      return;
    }
    content = errorView(error);
  }
  if (id !== renderId) return;

  main.replaceChildren(content);
  main.removeAttribute('aria-busy');
  if (!firstRender) {
    window.scrollTo(0, 0);
    main.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true });
  }
  firstRender = false;
}

const cartCount = h('span', { class: 'contatore' });

function setCartCount(summary: CartSummary | undefined): void {
  const pieces = summary?.items.reduce((sum, item) => sum + item.quantity, 0) ?? 0;
  cartCount.textContent = pieces > 0 ? String(pieces) : '';
  cartCount.setAttribute('aria-label', pieces === 1 ? '1 articolo' : `${pieces} articoli`);
  cartCount.hidden = pieces === 0;
}

function updateNav(route: Route): void {
  const session = getSession();
  const link = (label: string, target: Route, active: boolean, extra?: Node): HTMLElement =>
    h(
      'li',
      {},
      h('a', { href: hrefFor(target), 'aria-current': active ? 'page' : undefined }, label, extra),
    );

  const account = session
    ? h(
        'li',
        {},
        h(
          'button',
          {
            type: 'button',
            class: 'nav__esci',
            title: `Collegato come ${session.email}`,
            onclick: () => void signOut(),
          },
          'Esci',
        ),
      )
    : link('Accedi', { name: 'accedi' }, route.name === 'accedi');

  nav.replaceChildren(
    h(
      'ul',
      {},
      link(
        'Catalogo',
        { name: 'catalogo', page: 1 },
        route.name === 'catalogo' || route.name === 'prodotto',
      ),
      link(
        'Carrello',
        { name: 'carrello' },
        route.name === 'carrello',
        session ? cartCount : undefined,
      ),
      link('Ordini', { name: 'ordini' }, route.name === 'ordini' || route.name === 'ordine'),
      account,
    ),
  );
}

async function signOut(): Promise<void> {
  try {
    await logout();
  } catch {
    // Anche se l'API non risponde, la sessione locale va chiusa.
  }
  clearSession();
  notify('Sei uscito. A presto.');
  ctx.go({ name: 'catalogo', page: 1 });
}

async function loadCartCount(): Promise<void> {
  if (!getSession()) {
    setCartCount(undefined);
    return;
  }
  try {
    setCartCount(await getCart());
  } catch {
    // Il contatore è un di più: se non si carica la pagina resta usabile.
  }
}

window.addEventListener('hashchange', () => void render());
window.addEventListener('sessione', () => {
  updateNav(parseRoute(location.hash));
  void loadCartCount();
});

element('anno').textContent = String(new Date().getFullYear());
void loadCartCount();
void render();
