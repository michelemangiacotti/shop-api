import type { Category, OrderStatus } from '../../src/core/types';

type Child = Node | string | number | null | undefined | false;
type AttrValue = string | number | boolean | undefined | ((event: Event) => void);

/**
 * Crea un elemento. I testi diventano nodi di testo: i dati dell'API non passano mai da innerHTML.
 * Gli attributi `on…` con una funzione diventano listener (es. `onclick`).
 */
export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs: Record<string, AttrValue> = {},
  ...children: Child[]
): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  for (const [name, value] of Object.entries(attrs)) {
    if (typeof value === 'function') element.addEventListener(name.slice(2), value);
    else if (value === true) element.setAttribute(name, '');
    else if (value !== false && value !== undefined) element.setAttribute(name, String(value));
  }
  append(element, children);
  return element;
}

function append(parent: Node, children: Child[]): void {
  for (const child of children) {
    if (child === null || child === undefined || child === false) continue;
    parent.appendChild(child instanceof Node ? child : document.createTextNode(String(child)));
  }
}

export function fragment(...children: Child[]): DocumentFragment {
  const result = document.createDocumentFragment();
  append(result, children);
  return result;
}

/** Titolo di pagina a forma di tabella segnavia. Riceve il focus dopo ogni cambio di pagina. */
export function pageTitle(text: string): HTMLHeadingElement {
  return h('h1', { class: 'tabella', tabindex: -1 }, h('span', {}, text));
}

let noticeTimer: number | undefined;

/** Messaggio nella regione aria-live in cima alla pagina. */
export function notify(message: string, kind: 'ok' | 'errore' = 'ok'): void {
  const region = document.getElementById('avvisi');
  if (!region) return;
  window.clearTimeout(noticeTimer);
  region.replaceChildren(h('p', { class: `avviso avviso--${kind}` }, message));
  noticeTimer = window.setTimeout(() => region.replaceChildren(), kind === 'errore' ? 9000 : 5000);
}

/** Disattiva un pulsante finché l'azione non è finita. */
export async function busy(button: HTMLButtonElement, action: () => Promise<void>): Promise<void> {
  button.disabled = true;
  button.setAttribute('aria-busy', 'true');
  try {
    await action();
  } finally {
    button.disabled = false;
    button.removeAttribute('aria-busy');
  }
}

export const CATEGORY_LABELS: Record<Category, string> = {
  outdoor: 'Outdoor',
  cucina: 'Cucina da campo',
  abbigliamento: 'Abbigliamento',
};

export const STATUS_LABELS: Record<OrderStatus, string> = {
  pending: 'In attesa di pagamento',
  paid: 'Pagato',
  shipped: 'Spedito',
};

const dateTime = new Intl.DateTimeFormat('it-IT', { dateStyle: 'medium', timeStyle: 'short' });

export function formatDate(iso: string): string {
  return dateTime.format(new Date(iso));
}

// Pittogrammi fissi per categoria: SVG costanti, non dati dell'API.
const PICTOGRAMS: Record<Category, string> = {
  outdoor:
    '<path d="M6 52 32 12l26 40Z"/><path d="M32 12v40"/><path d="M24 52l8-14 8 14"/><path d="M2 52h60"/>',
  cucina:
    '<path d="M12 28h40v16a10 10 0 0 1-10 10H22a10 10 0 0 1-10-10Z"/><path d="M6 28h52"/><path d="M52 32h6"/><path d="M24 20c0-4 4-4 4-8M34 20c0-4 4-4 4-8"/>',
  abbigliamento:
    '<path d="M24 8h16l14 10-6 10-6-4v32H22V24l-6 4-6-10Z"/><path d="M24 8a8 8 0 0 0 16 0"/><path d="M32 18v38"/>',
};

/** Pittogramma della categoria, nella fascia colorata sopra il nome del prodotto. */
export function pictogram(category: Category): HTMLElement {
  const wrapper = h('span', { class: 'pittogramma' });
  wrapper.innerHTML = `<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false">${PICTOGRAMS[category]}</svg>`;
  return wrapper;
}
