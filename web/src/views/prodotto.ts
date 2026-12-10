import { formatEuro } from '../../../src/core/money';
import { addToCart, getProduct } from '../api';
import type { ViewContext } from '../context';
import { hrefFor } from '../router';
import { getSession } from '../session';
import { busy, CATEGORY_LABELS, fragment, h, notify, pageTitle, pictogram } from '../ui';

/** Massimo di pezzi per singola aggiunta, come da schema dell'API. */
const MAX_PER_ADD = 20;

export async function productView(ctx: ViewContext, id: string): Promise<Node> {
  const product = await getProduct(id);
  const soldOut = product.stock === 0;

  const back = h(
    'p',
    { class: 'indietro' },
    h(
      'a',
      { href: hrefFor({ name: 'catalogo', category: product.category, page: 1 }) },
      `Torna a ${CATEGORY_LABELS[product.category]}`,
    ),
  );

  let purchase: HTMLElement;
  if (soldOut) {
    purchase = h('p', { class: 'esaurito' }, 'Esaurito: al momento non è disponibile.');
  } else {
    const quantity = h('input', {
      id: 'quantita',
      type: 'number',
      inputmode: 'numeric',
      min: 1,
      max: Math.min(product.stock, MAX_PER_ADD),
      value: 1,
      required: true,
    });
    const button = h('button', { type: 'submit', class: 'bottone' }, 'Aggiungi al carrello');
    purchase = h(
      'form',
      {
        class: 'acquisto',
        onsubmit: (event: Event) => {
          event.preventDefault();
          if (!getSession()) {
            ctx.askLogin('Accedi per aggiungere prodotti al carrello.');
            return;
          }
          void busy(button, async () => {
            try {
              const count = quantity.valueAsNumber;
              ctx.cartChanged(await addToCart(product.id, count));
              notify(
                count === 1
                  ? `${product.name} è nel carrello.`
                  : `${count} × ${product.name} nel carrello.`,
              );
            } catch (error) {
              ctx.fail(error);
            }
          });
        },
      },
      h('label', { for: 'quantita' }, 'Quantità'),
      quantity,
      button,
    );
  }

  return fragment(
    back,
    h(
      'article',
      { class: 'scheda' },
      h(
        'p',
        { class: `prodotto__fascia cat--${product.category}` },
        pictogram(product.category),
        CATEGORY_LABELS[product.category],
      ),
      pageTitle(product.name),
      h('p', { class: 'prezzo prezzo--grande' }, formatEuro(product.priceCents)),
      soldOut ? null : h('p', { class: 'disponibili' }, `${product.stock} disponibili`),
      purchase,
    ),
  );
}
