import { formatEuro } from '../../../src/core/money';
import { CATEGORIES, type Category, type Product } from '../../../src/core/types';
import { addToCart, listProducts } from '../api';
import type { ViewContext } from '../context';
import { hrefFor } from '../router';
import { getSession } from '../session';
import { busy, CATEGORY_LABELS, fragment, h, notify, pageTitle, pictogram } from '../ui';

export async function catalogView(
  ctx: ViewContext,
  page: number,
  category?: Category,
): Promise<Node> {
  const result = await listProducts(page, category);

  const filters = h(
    'nav',
    { class: 'filtri', 'aria-label': 'Categorie' },
    h(
      'ul',
      {},
      filterLink('Tutto', undefined, category),
      ...CATEGORIES.map((c) => filterLink(CATEGORY_LABELS[c], c, category)),
    ),
  );

  const list =
    result.items.length > 0
      ? h('ul', { class: 'prodotti' }, ...result.items.map((product) => productItem(ctx, product)))
      : h(
          'p',
          { class: 'vuoto' },
          'Nessun prodotto in questa pagina. ',
          h('a', { href: hrefFor({ name: 'catalogo', page: 1 }) }, 'Torna al catalogo completo'),
        );

  const pager =
    page > 1 || result.hasNext
      ? h(
          'nav',
          { class: 'pagine', 'aria-label': 'Pagine del catalogo' },
          page > 1
            ? h(
                'a',
                { href: hrefFor({ name: 'catalogo', category, page: page - 1 }) },
                'Pagina precedente',
              )
            : h('span', {}),
          h('span', { class: 'pagine__numero' }, `Pagina ${page}`),
          result.hasNext
            ? h(
                'a',
                { href: hrefFor({ name: 'catalogo', category, page: page + 1 }) },
                'Pagina successiva',
              )
            : h('span', {}),
        )
      : null;

  return fragment(
    h(
      'header',
      { class: 'intestazione-pagina' },
      pageTitle(category ? CATEGORY_LABELS[category] : 'Catalogo'),
      h(
        'p',
        { class: 'sottotitolo' },
        'Attrezzatura per camminare, dormire in tenda e cucinare all’aperto.',
      ),
    ),
    filters,
    list,
    pager,
  );
}

function filterLink(
  label: string,
  value: Category | undefined,
  current: Category | undefined,
): HTMLElement {
  const active = value === current;
  return h(
    'li',
    {},
    h(
      'a',
      {
        href: hrefFor({ name: 'catalogo', category: value, page: 1 }),
        'aria-current': active ? 'page' : undefined,
      },
      label,
    ),
  );
}

function productItem(ctx: ViewContext, product: Product): HTMLElement {
  const soldOut = product.stock === 0;
  const action = soldOut
    ? h('p', { class: 'esaurito' }, 'Esaurito')
    : h(
        'button',
        // Il nome accessibile comincia col testo visibile e dice quale prodotto si aggiunge.
        { type: 'button', class: 'bottone', 'aria-label': `Aggiungi al carrello: ${product.name}` },
        'Aggiungi al carrello',
      );

  if (action instanceof HTMLButtonElement) {
    action.addEventListener('click', () => {
      if (!getSession()) {
        ctx.askLogin('Accedi per aggiungere prodotti al carrello.');
        return;
      }
      void busy(action, async () => {
        try {
          ctx.cartChanged(await addToCart(product.id, 1));
          notify(`${product.name} è nel carrello.`);
        } catch (error) {
          ctx.fail(error);
        }
      });
    });
  }

  return h(
    'li',
    { class: 'prodotto' },
    h(
      'p',
      { class: `prodotto__fascia cat--${product.category}` },
      pictogram(product.category),
      CATEGORY_LABELS[product.category],
    ),
    h(
      'h2',
      { class: 'prodotto__nome' },
      h('a', { href: hrefFor({ name: 'prodotto', id: product.id }) }, product.name),
    ),
    h(
      'div',
      { class: 'prodotto__acquisto' },
      h('p', { class: 'prezzo' }, formatEuro(product.priceCents)),
      soldOut ? null : h('p', { class: 'disponibili' }, `${product.stock} disponibili`),
      action,
    ),
  );
}
