import type { CartSummary } from '../../src/cart/cart';
import type { Route } from './router';

/** Quello che le viste possono chiedere all'applicazione. */
export interface ViewContext {
  /** Va a un'altra pagina. */
  go(route: Route): void;
  /** Ridisegna la pagina corrente (es. dopo un pagamento). */
  reload(): void;
  /** Aggiorna il contatore del carrello nell'intestazione. */
  cartChanged(summary: CartSummary): void;
  /** Mostra l'errore di un'azione; se la sessione è scaduta porta all'accesso. */
  fail(error: unknown): void;
  /** Porta all'accesso, con ritorno alla pagina corrente; il messaggio spiega perché. */
  askLogin(message?: string): void;
}
