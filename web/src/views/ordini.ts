import { formatEuro } from '../../../src/core/money';
import type { Order } from '../../../src/core/types';
import { getOrder, listOrders, payOrder } from '../api';
import type { ViewContext } from '../context';
import { hrefFor } from '../router';
import { busy, formatDate, fragment, h, notify, pageTitle, STATUS_LABELS } from '../ui';

export async function ordersView(): Promise<Node> {
  const orders = await listOrders();
  const body =
    orders.length === 0
      ? h(
          'div',
          { class: 'vuoto' },
          h('p', {}, 'Non hai ancora fatto ordini.'),
          h(
            'a',
            { class: 'bottone', href: hrefFor({ name: 'catalogo', page: 1 }) },
            'Vai al catalogo',
          ),
        )
      : h('ul', { class: 'ordini' }, ...orders.map(orderItem));

  return fragment(h('header', { class: 'intestazione-pagina' }, pageTitle('I tuoi ordini')), body);
}

function orderItem(order: Order): HTMLElement {
  const pieces = order.items.reduce((sum, item) => sum + item.quantity, 0);
  return h(
    'li',
    { class: 'ordine' },
    h(
      'a',
      { class: 'ordine__codice', href: hrefFor({ name: 'ordine', id: order.id }) },
      `Ordine ${order.id}`,
    ),
    h('p', { class: 'ordine__data' }, formatDate(order.createdAt)),
    h('p', { class: 'ordine__pezzi' }, pieces === 1 ? '1 articolo' : `${pieces} articoli`),
    statusBadge(order),
    h('p', { class: 'ordine__totale' }, formatEuro(order.totalCents)),
  );
}

function statusBadge(order: Order): HTMLElement {
  return h('p', { class: `stato stato--${order.status}` }, STATUS_LABELS[order.status]);
}

export async function orderView(ctx: ViewContext, id: string): Promise<Node> {
  const order = await getOrder(id);

  let payment: HTMLElement | null = null;
  if (order.status === 'pending') {
    const pay = h(
      'button',
      { type: 'button', class: 'bottone bottone--pieno' },
      `Paga ${formatEuro(order.totalCents)}`,
    );
    pay.addEventListener('click', () => {
      void busy(pay, async () => {
        try {
          await payOrder(order.id);
          notify('Pagamento ricevuto. Ti abbiamo mandato un’email di conferma.');
          ctx.reload();
        } catch (error) {
          ctx.fail(error);
        }
      });
    });
    payment = h(
      'div',
      { class: 'pagamento' },
      pay,
      h(
        'p',
        { class: 'nota-breve' },
        'Negozio dimostrativo: il pagamento è simulato e non addebita nulla.',
      ),
    );
  }

  const lines = h(
    'ul',
    { class: 'righe' },
    ...order.items.map((item) =>
      h(
        'li',
        { class: 'riga' },
        h(
          'div',
          { class: 'riga__testo' },
          h(
            'a',
            { class: 'riga__nome', href: hrefFor({ name: 'prodotto', id: item.productId }) },
            item.name,
          ),
          h(
            'p',
            { class: 'riga__dettaglio' },
            `${item.quantity} × ${formatEuro(item.unitPriceCents)}`,
          ),
        ),
        h('p', { class: 'riga__totale' }, formatEuro(item.unitPriceCents * item.quantity)),
      ),
    ),
  );

  const row = (label: string, value: string, strong = false): HTMLElement =>
    h(
      'div',
      { class: strong ? 'totali__riga totali__riga--totale' : 'totali__riga' },
      h('dt', {}, label),
      h('dd', {}, value),
    );

  return fragment(
    h(
      'p',
      { class: 'indietro' },
      h('a', { href: hrefFor({ name: 'ordini' }) }, 'Tutti i tuoi ordini'),
    ),
    h(
      'header',
      { class: 'intestazione-pagina' },
      pageTitle(`Ordine ${order.id}`),
      h(
        'div',
        { class: 'ordine__meta' },
        statusBadge(order),
        h('p', {}, `Creato il ${formatDate(order.createdAt)}`),
        order.paidAt ? h('p', {}, `Pagato il ${formatDate(order.paidAt)}`) : null,
      ),
    ),
    h(
      'div',
      { class: 'carrello' },
      lines,
      h(
        'aside',
        { class: 'riepilogo', 'aria-label': 'Importi' },
        h(
          'dl',
          { class: 'totali' },
          row('Subtotale', formatEuro(order.subtotalCents)),
          order.discountCents > 0
            ? row(`Sconto ${order.couponCode ?? ''}`.trim(), `−${formatEuro(order.discountCents)}`)
            : null,
          row(
            'Spedizione',
            order.shippingCents === 0 ? 'Gratuita' : formatEuro(order.shippingCents),
          ),
          row('Totale', formatEuro(order.totalCents), true),
        ),
        payment,
      ),
    ),
  );
}
