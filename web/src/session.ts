/** Sessione del browser: il token dell'API e l'email con cui si è entrati. */
export interface Session {
  token: string;
  email: string;
}

const KEY = 'rifugio.sessione';

export function getSession(): Session | undefined {
  const saved = localStorage.getItem(KEY);
  if (!saved) return undefined;
  try {
    const parsed: unknown = JSON.parse(saved);
    if (
      typeof parsed === 'object' &&
      parsed !== null &&
      'token' in parsed &&
      'email' in parsed &&
      typeof parsed.token === 'string' &&
      typeof parsed.email === 'string'
    ) {
      return { token: parsed.token, email: parsed.email };
    }
  } catch {
    // Dato rovinato: lo si scarta come una sessione assente.
  }
  localStorage.removeItem(KEY);
  return undefined;
}

export function saveSession(session: Session): void {
  localStorage.setItem(KEY, JSON.stringify(session));
  window.dispatchEvent(new Event('sessione'));
}

export function clearSession(): void {
  localStorage.removeItem(KEY);
  window.dispatchEvent(new Event('sessione'));
}
