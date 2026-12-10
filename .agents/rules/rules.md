# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Progetto

API REST di un piccolo negozio online (Express 5 + TypeScript + Zod 4), progetto d'esempio del workshop «Claude Code nello sviluppo quotidiano». Node ≥ 20, moduli ESM, eseguito direttamente con `tsx` (nessuna build: `tsc` serve solo per il typecheck). Testi, messaggi d'errore, nomi dei test e commenti sono **in italiano**: mantenere la stessa lingua.

## Comandi

```bash
npm run dev          # server con watch su http://localhost:3000 (PORT per cambiarla)
npm test             # vitest run, tutta la suite
npx vitest run test/cart.test.ts          # un solo file
npx vitest run -t "somma le quantità"     # un solo test per nome
npm run lint         # eslint
npm run typecheck    # tsc --noEmit
npm run format       # prettier --write (singleQuote, trailingComma all, printWidth 100)
```

Utenti di prova: `anna@example.com` / `marco@example.com`, password `password123`. `POST /auth/login` restituisce un token da passare come `Authorization: Bearer <token>`.

## Architettura

Strati con dipendenze a senso unico: `api/` → `schemas/` + `core/` + `cart/` → `data/store`.

- **`src/api/`**: router Express sottili. Le convenzioni di rotte, autenticazione ed errori HTTP sono nella sezione «Regole per le rotte HTTP» più sotto.
- **Errori**: il dominio lancia solo `DomainError` tramite le factory `badRequest`/`unauthorized`/`notFound`/`conflict` di `src/core/errors.ts` e non conosce HTTP. La traduzione in risposta avviene solo in `src/api/errors.ts`.
- **`src/core/`**: logica di dominio (catalogo e magazzino, utenti e sessioni, ordini, mailer, password con scrypt). `src/cart/` contiene carrello, totali (`computeTotals`) e coupon (`discount.ts`).
- **`src/data/store.ts`**: un oggetto `store` in memoria al posto del database, popolato da `seed.ts`. Le funzioni del dominio leggono e **mutano direttamente** `store`. A ogni avvio i dati ripartono dal seed.
- **Mailer**: `sendMail` non invia nulla, accoda in `store.outbox` (stampa in console solo fuori dai test). Nei test le email si verificano leggendo `store.outbox`.

## Convenzioni di dominio

- Gli importi sono **centesimi interi** (`priceCents`, `totalCents`, …); in euro si convertono solo per mostrarli (`formatEuro`).
- Spedizione 490 cent, gratuita se il subtotale **già scontato** è ≥ 5000 cent (`FREE_SHIPPING_FROM_CENTS` in `cart/cart.ts`).
- Coupon: codici normalizzati in maiuscolo; `expiresAt` (YYYY-MM-DD) è l'ultimo giorno valido, incluso; lo sconto non supera mai il subtotale.
- Ordini: prima si verifica la disponibilità di tutte le righe, poi si scala il magazzino (tutto o niente); il carrello si svuota alla creazione. Stati `pending` → `paid` (il pagamento invia l'email di conferma). L'ordine di un altro utente risponde 404, come se non esistesse.
- Gli enum condivisi (es. `CATEGORIES`) stanno in `core/types.ts` e sono riusati dagli schemi Zod.

## Test

Test d'integrazione HTTP con supertest su `createApp()` (in `test/helpers.ts`: `app`, `loginAs`, `auth`, `placeOrder`). `test/setup.ts` chiama `resetStore()` prima di ogni test, quindi ogni caso parte dai dati del seed e può contare su id e stock noti (es. `p12` ha stock 0). ESLint vieta `any` e consente in console solo `info`, `warn` ed `error`.

## Regole per le rotte HTTP (src/api, src/schemas, src/app.ts)

- **Router sottili**: un handler valida l'input, chiama una funzione del dominio e restituisce il risultato. Niente logica di business nelle rotte: va in `src/core/` o `src/cart/`.
- **Validazione**: input del body e della query con uno schema Zod in `src/schemas/`, letto con `schema.parse(req.body)` o `schema.parse(req.query)` direttamente nell'handler. Per i numeri in query usare `z.coerce`. Un input non valido lancia `ZodError`, che diventa 400 `VALIDATION_ERROR`.
- **Autenticazione**: le rotte protette usano il middleware `requireAuth` (`src/api/auth.ts`), con `router.use(requireAuth)` se tutto il router è protetto. Negli handler l'utente si legge con `currentUserId(res)`, mai da `req.body`.
- **Errori**: niente `try/catch` e niente `res.status(4xx)` scritti a mano. Il dominio lancia `DomainError` e Express 5 inoltra da solo all'`errorHandler` anche le eccezioni async. Un nuovo codice d'errore va aggiunto sia a `DomainErrorCode` (`src/core/errors.ts`) sia a `STATUS_BY_CODE` (`src/api/errors.ts`).
- **Formato delle risposte d'errore**: `{ error: { code, message, details? } }`, con `message` in italiano.
- **Status di successo**: 201 per le creazioni (`POST /auth/login`, `POST /orders`), 204 senza corpo per `POST /auth/logout`, 200 altrimenti.
- **Nuova rotta**: montarla in `src/app.ts` prima di `unknownRoute` ed `errorHandler`, aggiungerla alla tabella degli endpoint del `README.md` e coprirla con un test in `test/`.
