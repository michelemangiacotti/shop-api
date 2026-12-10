import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, getCart, isSessionError, login, request, toApiError } from '../../web/src/api';

describe('toApiError', () => {
  it("usa codice e messaggio della risposta d'errore dell'API", () => {
    const error = toApiError(409, {
      error: { code: 'CONFLICT', message: 'Il coupon ESTATE2025 è scaduto' },
    });
    expect(error).toBeInstanceOf(ApiError);
    expect(error.status).toBe(409);
    expect(error.code).toBe('CONFLICT');
    expect(error.message).toBe('Il coupon ESTATE2025 è scaduto');
  });

  it('aggiunge i dettagli degli errori di validazione al messaggio', () => {
    const error = toApiError(400, {
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Richiesta non valida',
        details: [{ path: 'email', message: 'Email non valida' }],
      },
    });
    expect(error.message).toBe('Richiesta non valida: Email non valida');
  });

  it('dà un messaggio generico se il corpo non è nel formato atteso', () => {
    const error = toApiError(502, '<html>Bad gateway</html>');
    expect(error.code).toBe('HTTP_502');
    expect(error.message).toBe('Il negozio non risponde (errore 502). Riprova tra poco.');
  });
});

describe('request', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('manda il token e restituisce il JSON della risposta', async () => {
    const fetchMock = vi.fn(async () => Response.json({ token: 'abc' }, { status: 201 }));
    vi.stubGlobal('fetch', fetchMock);

    const body = await request<{ token: string }>('/auth/login', {
      method: 'POST',
      body: { email: 'anna@example.com' },
      token: 't-123',
    });

    expect(body).toEqual({ token: 'abc' });
    expect(fetchMock).toHaveBeenCalledWith('/auth/login', {
      method: 'POST',
      headers: { Authorization: 'Bearer t-123', 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'anna@example.com' }),
    });
  });

  it('restituisce undefined per le risposte 204', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(null, { status: 204 })),
    );
    await expect(request('/auth/logout', { method: 'POST', token: 't' })).resolves.toBeUndefined();
  });

  it("lancia ApiError con il messaggio dell'API", async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        Response.json(
          { error: { code: 'NOT_FOUND', message: 'Prodotto p99 non trovato' } },
          { status: 404 },
        ),
      ),
    );
    await expect(request('/products/p99')).rejects.toMatchObject({
      status: 404,
      code: 'NOT_FOUND',
      message: 'Prodotto p99 non trovato',
    });
  });

  it('trasforma un errore di rete in ApiError', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new TypeError('Failed to fetch');
      }),
    );
    await expect(request('/products')).rejects.toMatchObject({
      code: 'NETWORK_ERROR',
      message: 'Impossibile raggiungere il negozio. Controlla la connessione e riprova.',
    });
  });
});

/** localStorage e window minimi: nei test gira Node, non il browser. */
function stubBrowser(saved: Record<string, string> = {}): Map<string, string> {
  const storage = new Map(Object.entries(saved));
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, value),
    removeItem: (key: string) => storage.delete(key),
  });
  vi.stubGlobal('window', new EventTarget());
  return storage;
}

const SESSIONE = {
  'rifugio.sessione': JSON.stringify({ token: 't-1', email: 'anna@example.com' }),
};

describe('sessione', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("senza sessione una rotta protetta non chiama l'API", async () => {
    stubBrowser();
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    const error = await getCart().catch((caught: unknown) => caught);

    expect(isSessionError(error)).toBe(true);
    expect(error).toMatchObject({ code: 'SESSIONE_ASSENTE' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('un 401 su una rotta protetta chiude la sessione', async () => {
    const storage = stubBrowser(SESSIONE);
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        Response.json(
          { error: { code: 'UNAUTHORIZED', message: 'Autenticazione richiesta' } },
          { status: 401 },
        ),
      ),
    );

    const error = await getCart().catch((caught: unknown) => caught);

    expect(isSessionError(error)).toBe(true);
    expect(error).toMatchObject({
      code: 'SESSIONE_SCADUTA',
      message: 'La sessione è scaduta: accedi di nuovo per continuare.',
    });
    expect(storage.has('rifugio.sessione')).toBe(false);
  });

  it('le credenziali sbagliate non sono un errore di sessione', async () => {
    stubBrowser();
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        Response.json(
          { error: { code: 'UNAUTHORIZED', message: 'Email o password non corretti' } },
          { status: 401 },
        ),
      ),
    );

    const error = await login('anna@example.com', 'sbagliata').catch((caught: unknown) => caught);

    expect(isSessionError(error)).toBe(false);
    expect(error).toMatchObject({ message: 'Email o password non corretti' });
  });
});
