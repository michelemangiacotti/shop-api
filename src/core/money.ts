const euro = new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' });

/** Gli importi viaggiano in centesimi interi: si convertono in euro solo per mostrarli. */
export function formatEuro(cents: number): string {
  return euro.format(cents / 100);
}
