import type { CartLine, CartSummary } from '../../../src/cart/cart';
import { formatEuro } from '../../../src/core/money';
import { addToCart, applyCoupon, createOrder, getCart, removeFromCart } from '../api';
import type { ViewContext } from '../context';
import { hrefFor } from '../router';
import { busy, fragment, h, notify, pageTitle } from '../ui';

export async function cartView(ctx: ViewContext): Promise<Node> {
  const summary = await getCart();
  ctx.cartChanged(summary);
  return fragment(
    h('header', { class: 'intestazione-pagina' }, pageTitle('Carrello')),
    cartBody(ctx, summary),
  );
}

/**
 * Ridisegna il carrello con i totali calcolati dall'API. `focus` è il selettore del controllo
 * che riceve il focus nel carrello nuovo, così chi usa la tastiera non perde il punto.
 */
type Update = (next: CartSummary, message: string, focus?: string) => void;

function cartBody(ctx: ViewContext, summary: CartSummary): HTMLElement {
  if (summary.items.length === 0) {
    return h(
      'div',
      { class: 'vuoto' },
      h('p', {}, 'Il carrello è vuoto.'),
      h('a', { class: 'bottone', href: hrefFor({ name: 'catalogo', page: 1 }) }, 'Vai al catalogo'),
    );
  }

  const container = h('div', { class: 'carrello' });

  const update: Update = (next, message, focus) => {
    ctx.cartChanged(next);
    const replacement = cartBody(ctx, next);
    container.replaceWith(replacement);
    notify(message);
    const target =
      (focus ? replacement.querySelector<HTMLElement>(focus) : null) ??
      document.querySelector<HTMLElement>('main h1');
    target?.focus();
  };

  const lines = h(
    'ul',
    { class: 'righe', 'aria-label': 'Prodotti nel carrello' },
    ...summary.items.map((line) => lineItem(ctx, line, update)),
  );

  container.append(lines, totalsPanel(ctx, summary, update));
  return container;
}

function lineItem(ctx: ViewContext, line: CartLine, update: Update): HTMLElement {
  const moreId = `piu-${line.productId}`;
  const more = h(
    'button',
    {
      type: 'button',
      class: 'bottone bottone--piccolo bottone--secondario',
      'aria-label': `Aggiungi uno: ${line.name}`,
      'data-focus': moreId,
    },
    'Aggiungi uno',
  );
  more.addEventListener('click', () => {
    void busy(more, async () => {
      try {
        const next = await addToCart(line.productId, 1);
        const quantity = next.items.find((item) => item.productId === line.productId)?.quantity;
        update(
          next,
          `${line.name}: ora ${quantity ?? line.quantity + 1} nel carrello.`,
          `[data-focus="${CSS.escape(moreId)}"]`,
        );
      } catch (error) {
        ctx.fail(error);
      }
    });
  });

  const remove = h(
    'button',
    {
      type: 'button',
      class: 'bottone bottone--piccolo bottone--testo',
      'aria-label': `Rimuovi: ${line.name}`,
    },
    'Rimuovi',
  );
  remove.addEventListener('click', () => {
    void busy(remove, async () => {
      try {
        update(await removeFromCart(line.productId), `Hai tolto ${line.name} dal carrello.`);
      } catch (error) {
        ctx.fail(error);
      }
    });
  });

  return h(
    'li',
    { class: 'riga' },
    h(
      'div',
      { class: 'riga__testo' },
      h(
        'a',
        { class: 'riga__nome', href: hrefFor({ name: 'prodotto', id: line.productId }) },
        line.name,
      ),
      h('p', { class: 'riga__dettaglio' }, `${line.quantity} × ${formatEuro(line.unitPriceCents)}`),
    ),
    h('p', { class: 'riga__totale' }, formatEuro(line.lineTotalCents)),
    h('div', { class: 'riga__azioni' }, more, remove),
  );
}

function totalsPanel(ctx: ViewContext, summary: CartSummary, update: Update): HTMLElement {
  const code = h('input', {
    id: 'coupon',
    type: 'text',
    autocomplete: 'off',
    autocapitalize: 'characters',
    spellcheck: false,
    required: true,
  });
  const apply = h('button', { type: 'submit', class: 'bottone bottone--secondario' }, 'Applica');
  const couponForm = h(
    'form',
    {
      class: 'coupon',
      onsubmit: (event: Event) => {
        event.preventDefault();
        void busy(apply, async () => {
          try {
            const next = await applyCoupon(code.value.trim());
            const applied = next.couponCode ?? code.value.trim().toUpperCase();
            const message =
              next.discountCents > 0
                ? `Codice ${applied} applicato: risparmi ${formatEuro(next.discountCents)}.`
                : `Codice ${applied} salvato, ma con questo subtotale non dà sconto.`;
            update(next, message, '#coupon');
          } catch (error) {
            ctx.fail(error);
          }
        });
      },
    },
    h('label', { for: 'coupon' }, 'Codice sconto'),
    h('div', { class: 'coupon__riga' }, code, apply),
  );

  const couponNote =
    summary.couponCode && summary.discountCents === 0
      ? h(
          'p',
          { class: 'nota-breve' },
          `Il codice ${summary.couponCode} non dà sconto con questo subtotale.`,
        )
      : null;

  const confirm = h(
    'button',
    { type: 'button', class: 'bottone bottone--pieno' },
    'Conferma ordine',
  );
  confirm.addEventListener('click', () => {
    void busy(confirm, async () => {
      try {
        const order = await createOrder();
        ctx.cartChanged({ ...summary, items: [] });
        notify(`Ordine ${order.id} confermato. Ora puoi pagarlo.`);
        ctx.go({ name: 'ordine', id: order.id });
      } catch (error) {
        ctx.fail(error);
      }
    });
  });

  return h(
    'aside',
    { class: 'riepilogo', 'aria-label': 'Riepilogo' },
    h(
      'dl',
      { class: 'totali' },
      totalRow('Subtotale', formatEuro(summary.subtotalCents)),
      summary.discountCents > 0
        ? totalRow(
            `Sconto ${summary.couponCode ?? ''}`.trim(),
            `−${formatEuro(summary.discountCents)}`,
          )
        : null,
      totalRow(
        'Spedizione',
        summary.shippingCents === 0 ? 'Gratuita' : formatEuro(summary.shippingCents),
      ),
      totalRow('Totale', formatEuro(summary.totalCents), true),
    ),
    couponNote,
    couponForm,
    confirm,
  );
}

function totalRow(label: string, value: string, strong = false): HTMLElement {
  return h(
    'div',
    { class: strong ? 'totali__riga totali__riga--totale' : 'totali__riga' },
    h('dt', {}, label),
    h('dd', {}, value),
  );
}
